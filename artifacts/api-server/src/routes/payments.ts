import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { listingsTable, businessProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/requireAuth";
import { CreatePaymentIntentBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const LISTING_FEE_PENCE = parseInt(process.env.LISTING_FEE_PENCE ?? "1000", 10);
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

function getStripe() {
  if (!STRIPE_SECRET_KEY) return null;
  const Stripe = require("stripe");
  return new Stripe(STRIPE_SECRET_KEY, { apiVersion: "2024-11-20.acacia" });
}

// Create PaymentIntent for listing fee
router.post("/v1/payments/intent", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreatePaymentIntentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const stripe = getStripe();
  if (!stripe) {
    // Stripe not configured — simulate payment for development
    const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, parsed.data.listingId));
    if (!listing) {
      res.status(404).json({ error: "Listing not found" });
      return;
    }
    res.json({
      clientSecret: "dev_client_secret_stripe_not_configured",
      paymentIntentId: "dev_pi_stripe_not_configured",
      amount: LISTING_FEE_PENCE,
    });
    return;
  }

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, parsed.data.listingId));
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile || listing.businessId !== profile.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  let customerId = profile.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: req.userId,
      metadata: { userId: req.userId!, businessId: profile.id },
    });
    customerId = customer.id;
    await db.update(businessProfilesTable)
      .set({ stripeCustomerId: customerId })
      .where(eq(businessProfilesTable.id, profile.id));
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: LISTING_FEE_PENCE,
    currency: "gbp",
    customer: customerId,
    metadata: { listing_id: listing.id, business_id: profile.id },
  });

  res.json({
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
    amount: LISTING_FEE_PENCE,
  });
});

// Stripe webhook
router.post("/v1/payments/webhook", async (req, res): Promise<void> => {
  const stripe = getStripe();
  if (!stripe || !STRIPE_WEBHOOK_SECRET) {
    res.json({ received: true });
    return;
  }

  const sig = req.headers["stripe-signature"];
  let event: { type: string; data: { object: { id: string; metadata: { listing_id?: string } } } };
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    logger.error({ err }, "Webhook signature verification failed");
    res.status(400).json({ error: "Webhook error" });
    return;
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object;
    const listingId = pi.metadata.listing_id;
    if (listingId) {
      await db.update(listingsTable)
        .set({ feePaid: true, stripePaymentIntent: pi.id, status: "pending" })
        .where(eq(listingsTable.id, listingId));
      logger.info({ listingId, paymentIntentId: pi.id }, "Listing payment succeeded, status set to pending");
    }
  }

  if (event.type === "payment_intent.payment_failed") {
    logger.warn({ paymentIntentId: event.data.object.id }, "Payment failed");
  }

  res.json({ received: true });
});

// Create Stripe billing portal
router.post("/v1/payments/portal", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const stripe = getStripe();
  if (!stripe) {
    res.status(503).json({ error: "Stripe not configured. Add STRIPE_SECRET_KEY to enable billing portal." });
    return;
  }

  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile?.stripeCustomerId) {
    res.status(400).json({ error: "No Stripe customer found" });
    return;
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripeCustomerId,
    return_url: `${process.env.FRONTEND_URL ?? ""}/dashboard/business/billing`,
  });

  res.json({ url: session.url });
});

// Payment history
router.get("/v1/payments/history", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile) {
    res.json([]);
    return;
  }

  const listings = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.businessId, profile.id));

  const paid = listings.filter((l) => l.feePaid && l.stripePaymentIntent);
  res.json(
    paid.map((l) => ({
      listingId: l.id,
      listingTitle: l.title,
      amount: LISTING_FEE_PENCE,
      currency: "gbp",
      stripePaymentIntent: l.stripePaymentIntent!,
      paidAt: l.updatedAt,
    }))
  );
});

export default router;
