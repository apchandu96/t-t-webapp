import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  listingsTable,
  businessProfilesTable,
  usersTable,
  claimsTable,
  reviewsTable,
} from "@workspace/db";
import { eq, and, ilike, count, sql } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/requireAuth";
import {
  AdminGetListingsQueryParams,
  ApproveListingParams,
  RejectListingParams,
  RejectListingBody,
  AdminUpdateUserParams,
  AdminUpdateUserBody,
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

// Get all listings
router.get("/v1/admin/listings", requireAuth, requireRole("admin"), async (req: AuthRequest, res): Promise<void> => {
  const params = AdminGetListingsQueryParams.safeParse(req.query);
  const status = params.success ? params.data.status : undefined;
  const category = params.success ? params.data.category : undefined;

  const conditions = [];
  if (status) conditions.push(eq(listingsTable.status, status as "draft" | "pending" | "live" | "rejected" | "inactive"));
  if (category) conditions.push(eq(listingsTable.category, category));

  const rows = await db
    .select({ listing: listingsTable, businessName: businessProfilesTable.businessName })
    .from(listingsTable)
    .innerJoin(businessProfilesTable, eq(listingsTable.businessId, businessProfilesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  res.json(rows.map((r) => formatListing(r.listing, r.businessName)));
});

// Approve listing
router.post("/v1/admin/listings/:id/approve", requireAuth, requireRole("admin"), async (req: AuthRequest, res): Promise<void> => {
  const params = ApproveListingParams.safeParse(req.params);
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

  const [updated] = await db
    .update(listingsTable)
    .set({ status: "live", rejectionReason: null })
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  res.json(formatListing(updated, row.businessName));
});

// Reject listing
router.post("/v1/admin/listings/:id/reject", requireAuth, requireRole("admin"), async (req: AuthRequest, res): Promise<void> => {
  const params = RejectListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid listing ID" });
    return;
  }

  const parsed = RejectListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.reason.length < 20) {
    res.status(400).json({ error: "Rejection reason must be at least 20 characters" });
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

  const [updated] = await db
    .update(listingsTable)
    .set({ status: "rejected", rejectionReason: parsed.data.reason })
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  res.json(formatListing(updated, row.businessName));
});

// Get all users
router.get("/v1/admin/users", requireAuth, requireRole("admin"), async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  res.json(
    users.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      disabled: u.disabled,
      createdAt: u.createdAt,
    }))
  );
});

// Deactivate/reactivate user
router.patch("/v1/admin/users/:id", requireAuth, requireRole("admin"), async (req: AuthRequest, res): Promise<void> => {
  const params = AdminUpdateUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }

  const parsed = AdminUpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set({ disabled: parsed.data.disabled })
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: updated.id,
    email: updated.email,
    fullName: updated.fullName,
    role: updated.role,
    disabled: updated.disabled,
    createdAt: updated.createdAt,
  });
});

// Platform stats
router.get("/v1/admin/stats", requireAuth, requireRole("admin"), async (_req, res): Promise<void> => {
  const [businessCount] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(eq(usersTable.role, "business"));

  const [consumerCount] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(eq(usersTable.role, "consumer"));

  const listingsByStatus = await db
    .select({ status: listingsTable.status, count: count() })
    .from(listingsTable)
    .groupBy(listingsTable.status);

  const statusMap = Object.fromEntries(listingsByStatus.map((r) => [r.status, r.count]));
  const totalListings = listingsByStatus.reduce((sum, r) => sum + r.count, 0);

  const [claimCount] = await db.select({ count: count() }).from(claimsTable);
  const [redemptionCount] = await db
    .select({ count: count() })
    .from(claimsTable)
    .where(eq(claimsTable.redeemed, true));

  const paidListings = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.feePaid, true));
  const LISTING_FEE_PENCE = parseInt(process.env.LISTING_FEE_PENCE ?? "1000", 10);
  const totalRevenuePence = paidListings.length * LISTING_FEE_PENCE;

  res.json({
    totalBusinesses: businessCount?.count ?? 0,
    totalConsumers: consumerCount?.count ?? 0,
    totalListings,
    liveListings: statusMap["live"] ?? 0,
    pendingListings: statusMap["pending"] ?? 0,
    draftListings: statusMap["draft"] ?? 0,
    rejectedListings: statusMap["rejected"] ?? 0,
    totalClaims: claimCount?.count ?? 0,
    totalRedemptions: redemptionCount?.count ?? 0,
    totalRevenuePence,
  });
});

export default router;
