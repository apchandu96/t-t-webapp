import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { claimsTable, listingsTable, businessProfilesTable, usersTable, reviewsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/requireAuth";
import { generateClaimCode, generateQrDataUri } from "../lib/qr";
import { CreateClaimBody, RedeemClaimBody, GetClaimParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function formatClaimWithQR(
  claim: typeof claimsTable.$inferSelect,
  listingTitle: string,
  businessName: string,
  hasReview: boolean
) {
  const qrDataUri = claim.redeemed ? "" : await generateQrDataUri(claim.claimCode);
  return {
    id: claim.id,
    listingId: claim.listingId,
    listingTitle,
    businessName,
    claimCode: claim.claimCode,
    qrDataUri,
    disclaimerAcceptedAt: claim.disclaimerAcceptedAt,
    redeemed: claim.redeemed,
    redeemedAt: claim.redeemedAt ?? null,
    createdAt: claim.createdAt,
    hasReview,
  };
}

// Consumer: claim a sample
router.post("/v1/claims", requireAuth, requireRole("consumer"), async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (!parsed.data.disclaimerAccepted) {
    res.status(400).json({ error: "You must accept the disclaimer to claim a sample" });
    return;
  }

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, parsed.data.listingId));
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  if (listing.status !== "live") {
    res.status(400).json({ error: "This listing is not currently available" });
    return;
  }
  if (listing.claimedCount >= listing.sampleQty) {
    res.status(400).json({ error: "No samples remaining" });
    return;
  }

  // Check if consumer already claimed this listing
  const [existingClaim] = await db
    .select()
    .from(claimsTable)
    .where(and(eq(claimsTable.listingId, parsed.data.listingId), eq(claimsTable.consumerId, req.userId!)));
  if (existingClaim) {
    res.status(400).json({ error: "You have already claimed this sample" });
    return;
  }

  // Generate unique claim code
  let claimCode = generateClaimCode();
  let attempts = 0;
  while (attempts < 10) {
    const [existing] = await db.select().from(claimsTable).where(eq(claimsTable.claimCode, claimCode));
    if (!existing) break;
    claimCode = generateClaimCode();
    attempts++;
  }

  const [claim] = await db.insert(claimsTable).values({
    listingId: parsed.data.listingId,
    consumerId: req.userId!,
    claimCode,
    disclaimerAcceptedAt: new Date(),
    redeemed: false,
  }).returning();

  // Increment claimed count
  await db.update(listingsTable)
    .set({ claimedCount: sql`${listingsTable.claimedCount} + 1` })
    .where(eq(listingsTable.id, parsed.data.listingId));

  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.id, listing.businessId));
  const qrDataUri = await generateQrDataUri(claimCode);

  res.status(201).json({
    id: claim.id,
    listingId: claim.listingId,
    listingTitle: listing.title,
    businessName: profile?.businessName ?? "",
    claimCode: claim.claimCode,
    qrDataUri,
    disclaimerAcceptedAt: claim.disclaimerAcceptedAt,
    redeemed: claim.redeemed,
    redeemedAt: null,
    createdAt: claim.createdAt,
    hasReview: false,
  });
});

// Consumer: get own claims
router.get("/v1/claims/my", requireAuth, requireRole("consumer"), async (req: AuthRequest, res): Promise<void> => {
  const rows = await db
    .select({
      claim: claimsTable,
      listing: listingsTable,
      profile: businessProfilesTable,
    })
    .from(claimsTable)
    .innerJoin(listingsTable, eq(claimsTable.listingId, listingsTable.id))
    .innerJoin(businessProfilesTable, eq(listingsTable.businessId, businessProfilesTable.id))
    .where(eq(claimsTable.consumerId, req.userId!));

  const reviewRows = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.consumerId, req.userId!));
  const reviewedClaimIds = new Set(reviewRows.map((r) => r.claimId));

  const result = await Promise.all(
    rows.map((r) =>
      formatClaimWithQR(r.claim, r.listing.title, r.profile.businessName, reviewedClaimIds.has(r.claim.id))
    )
  );

  res.json(result);
});

// Business: get all claims
router.get("/v1/claims/business", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile) {
    res.json([]);
    return;
  }

  const rows = await db
    .select({
      claim: claimsTable,
      listing: listingsTable,
      consumer: usersTable,
    })
    .from(claimsTable)
    .innerJoin(listingsTable, eq(claimsTable.listingId, listingsTable.id))
    .innerJoin(usersTable, eq(claimsTable.consumerId, usersTable.id))
    .where(eq(listingsTable.businessId, profile.id));

  res.json(
    rows.map((r) => {
      const nameParts = r.consumer.fullName.split(" ");
      const firstName = nameParts[0];
      const lastInitial = nameParts.slice(-1)[0]?.[0] ?? "";
      return {
        id: r.claim.id,
        listingId: r.claim.listingId,
        listingTitle: r.listing.title,
        consumerName: `${firstName} ${lastInitial}.`,
        claimCode: r.claim.claimCode,
        claimedAt: r.claim.createdAt,
        redeemed: r.claim.redeemed,
        redeemedAt: r.claim.redeemedAt ?? null,
      };
    })
  );
});

// Business: redeem a claim by code
router.post("/v1/claims/redeem", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const parsed = RedeemClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [claim] = await db.select().from(claimsTable).where(eq(claimsTable.claimCode, parsed.data.claimCode.toUpperCase()));
  if (!claim) {
    res.status(404).json({ error: "Claim code not found" });
    return;
  }

  if (claim.redeemed) {
    res.status(400).json({ error: "This claim has already been redeemed" });
    return;
  }

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, claim.listingId));
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile || listing.businessId !== profile.id) {
    res.status(403).json({ error: "This claim does not belong to your business" });
    return;
  }

  const redeemedAt = new Date();
  await db.update(claimsTable)
    .set({ redeemed: true, redeemedAt })
    .where(eq(claimsTable.id, claim.id));

  res.json({
    success: true,
    message: "Claim redeemed successfully",
    claimCode: claim.claimCode,
    listingTitle: listing.title,
    redeemedAt,
  });
});

// Consumer: get single claim
router.get("/v1/claims/:id", requireAuth, requireRole("consumer"), async (req: AuthRequest, res): Promise<void> => {
  const params = GetClaimParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid claim ID" });
    return;
  }

  const [row] = await db
    .select({
      claim: claimsTable,
      listing: listingsTable,
      profile: businessProfilesTable,
    })
    .from(claimsTable)
    .innerJoin(listingsTable, eq(claimsTable.listingId, listingsTable.id))
    .innerJoin(businessProfilesTable, eq(listingsTable.businessId, businessProfilesTable.id))
    .where(and(eq(claimsTable.id, params.data.id), eq(claimsTable.consumerId, req.userId!)));

  if (!row) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }

  const [reviewRow] = await db.select().from(reviewsTable).where(eq(reviewsTable.claimId, params.data.id));
  const result = await formatClaimWithQR(row.claim, row.listing.title, row.profile.businessName, !!reviewRow);

  res.json(result);
});

export default router;
