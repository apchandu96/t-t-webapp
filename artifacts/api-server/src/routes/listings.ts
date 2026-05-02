import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { listingsTable, businessProfilesTable, usersTable } from "@workspace/db";
import { eq, and, sql, ilike } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/requireAuth";
import {
  CreateListingBody,
  UpdateListingBody,
  GetListingParams,
  UpdateListingParams,
  GetListingsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatListing(listing: typeof listingsTable.$inferSelect, businessName: string) {
  return {
    id: listing.id,
    businessId: listing.businessId,
    businessName,
    title: listing.title,
    description: listing.description,
    category: listing.category,
    imageUrl: listing.imageUrl,
    sampleQty: listing.sampleQty,
    claimedCount: listing.claimedCount,
    pickupAddress: listing.pickupAddress,
    pickupPostcode: listing.pickupPostcode,
    status: listing.status,
    rejectionReason: listing.rejectionReason ?? null,
    feePaid: listing.feePaid,
    stripePaymentIntent: listing.stripePaymentIntent ?? null,
    reviewsPublic: listing.reviewsPublic,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  };
}

// Consumer: browse live listings
router.get("/v1/listings", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = GetListingsQueryParams.safeParse(req.query);
  const postcode = params.success ? params.data.postcode : undefined;
  const category = params.success ? params.data.category : undefined;
  const page = params.success ? (params.data.page ?? 1) : 1;
  const limit = params.success ? (params.data.limit ?? 20) : 20;
  const offset = (page - 1) * limit;

  const conditions = [
    eq(listingsTable.status, "live"),
    sql`${listingsTable.claimedCount} < ${listingsTable.sampleQty}`,
  ];

  if (postcode) {
    conditions.push(ilike(listingsTable.pickupPostcode, `${postcode.slice(0, 3)}%`));
  }
  if (category && category !== "All") {
    conditions.push(eq(listingsTable.category, category));
  }

  const rows = await db
    .select({
      listing: listingsTable,
      businessName: businessProfilesTable.businessName,
    })
    .from(listingsTable)
    .innerJoin(businessProfilesTable, eq(listingsTable.businessId, businessProfilesTable.id))
    .where(and(...conditions))
    .limit(limit)
    .offset(offset);

  const total = rows.length;

  res.json({
    listings: rows.map((r) => formatListing(r.listing, r.businessName)),
    total,
    page,
    limit,
  });
});

// Business: get own listings
router.get("/v1/listings/my", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const [profile] = await db
    .select()
    .from(businessProfilesTable)
    .where(eq(businessProfilesTable.userId, req.userId!));

  if (!profile) {
    res.json([]);
    return;
  }

  const rows = await db
    .select({ listing: listingsTable, businessName: businessProfilesTable.businessName })
    .from(listingsTable)
    .innerJoin(businessProfilesTable, eq(listingsTable.businessId, businessProfilesTable.id))
    .where(eq(listingsTable.businessId, profile.id));

  res.json(rows.map((r) => formatListing(r.listing, r.businessName)));
});

// Get single listing
router.get("/v1/listings/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = GetListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid listing ID" });
    return;
  }

  const [row] = await db
    .select({ listing: listingsTable, businessName: businessProfilesTable.businessName })
    .from(listingsTable)
    .innerJoin(businessProfilesTable, eq(listingsTable.businessId, businessProfilesTable.id))
    .where(eq(listingsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const { reviewsTable } = await import("@workspace/db");

  let reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    consumerName: string;
    createdAt: Date;
  }> = [];

  if (row.listing.reviewsPublic || req.userRole === "business" || req.userRole === "admin") {
    const reviewRows = await db
      .select({ review: reviewsTable, user: usersTable })
      .from(reviewsTable)
      .innerJoin(usersTable, eq(reviewsTable.consumerId, usersTable.id))
      .where(eq(reviewsTable.listingId, params.data.id));

    reviews = reviewRows.map((r) => ({
      id: r.review.id,
      rating: r.review.rating,
      comment: r.review.comment,
      consumerName: `${r.user.fullName.split(" ")[0]} ${r.user.fullName.split(" ").slice(-1)[0]?.[0] ?? ""}.`,
      createdAt: r.review.createdAt,
    }));
  }

  res.json({
    ...formatListing(row.listing, row.businessName),
    reviews,
  });
});

// Business: create listing
router.post("/v1/listings", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [profile] = await db
    .select()
    .from(businessProfilesTable)
    .where(eq(businessProfilesTable.userId, req.userId!));

  if (!profile) {
    res.status(400).json({ error: "Complete business onboarding first" });
    return;
  }

  const [listing] = await db.insert(listingsTable).values({
    businessId: profile.id,
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
    imageUrl: parsed.data.imageUrl,
    sampleQty: parsed.data.sampleQty,
    pickupAddress: parsed.data.pickupAddress,
    pickupPostcode: parsed.data.pickupPostcode,
    status: parsed.data.isDraft ? "draft" : "draft",
  }).returning();

  res.status(201).json(formatListing(listing, profile.businessName));
});

// Business: update listing
router.patch("/v1/listings/:id", requireAuth, requireRole("business", "admin"), async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid listing ID" });
    return;
  }

  const parsed = UpdateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(listingsTable).where(eq(listingsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  if (req.userRole === "business") {
    const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
    if (!profile || existing.businessId !== profile.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }

  const updates: Partial<typeof listingsTable.$inferInsert> = {};
  if (parsed.data.title != null) updates.title = parsed.data.title;
  if (parsed.data.description != null) updates.description = parsed.data.description;
  if (parsed.data.category != null) updates.category = parsed.data.category;
  if (parsed.data.imageUrl != null) updates.imageUrl = parsed.data.imageUrl;
  if (parsed.data.sampleQty != null) updates.sampleQty = parsed.data.sampleQty;
  if (parsed.data.pickupAddress != null) updates.pickupAddress = parsed.data.pickupAddress;
  if (parsed.data.pickupPostcode != null) updates.pickupPostcode = parsed.data.pickupPostcode;
  if (parsed.data.status != null) updates.status = parsed.data.status as "draft" | "pending" | "live" | "rejected" | "inactive";
  if (parsed.data.reviewsPublic != null) updates.reviewsPublic = parsed.data.reviewsPublic;

  const [updated] = await db.update(listingsTable).set(updates).where(eq(listingsTable.id, params.data.id)).returning();

  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.id, updated.businessId));

  res.json(formatListing(updated, profile?.businessName ?? ""));
});

export default router;
