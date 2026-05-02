import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { reviewsTable, claimsTable, listingsTable, businessProfilesTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/requireAuth";
import { CreateReviewBody, GetListingReviewsParams, ReplyToReviewParams, ReplyToReviewBody } from "@workspace/api-zod";

const router: IRouter = Router();

function formatReview(
  review: typeof reviewsTable.$inferSelect,
  listingTitle: string,
  consumerName: string
) {
  return {
    id: review.id,
    claimId: review.claimId,
    listingId: review.listingId,
    listingTitle,
    consumerId: review.consumerId,
    consumerName,
    rating: review.rating,
    comment: review.comment,
    businessReply: review.businessReply ?? null,
    createdAt: review.createdAt,
  };
}

// Consumer: submit review
router.post("/v1/reviews", requireAuth, requireRole("consumer"), async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateReviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.rating < 1 || parsed.data.rating > 5) {
    res.status(400).json({ error: "Rating must be between 1 and 5" });
    return;
  }

  const [claim] = await db.select().from(claimsTable).where(
    and(eq(claimsTable.id, parsed.data.claimId), eq(claimsTable.consumerId, req.userId!))
  );
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  if (!claim.redeemed) {
    res.status(400).json({ error: "You can only review after redeeming a sample" });
    return;
  }

  const [existingReview] = await db.select().from(reviewsTable).where(eq(reviewsTable.claimId, parsed.data.claimId));
  if (existingReview) {
    res.status(400).json({ error: "You have already reviewed this claim" });
    return;
  }

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, claim.listingId));
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));

  const [review] = await db.insert(reviewsTable).values({
    claimId: parsed.data.claimId,
    listingId: claim.listingId,
    consumerId: req.userId!,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  }).returning();

  const nameParts = user?.fullName.split(" ") ?? [""];
  const firstName = nameParts[0];
  const lastInitial = nameParts.slice(-1)[0]?.[0] ?? "";

  res.status(201).json(formatReview(review, listing?.title ?? "", `${firstName} ${lastInitial}.`));
});

// Business: get all reviews for a listing
router.get("/v1/reviews/listing/:id", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const params = GetListingReviewsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid listing ID" });
    return;
  }

  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, params.data.id));
  if (!listing || listing.businessId !== profile.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const rows = await db
    .select({ review: reviewsTable, user: usersTable })
    .from(reviewsTable)
    .innerJoin(usersTable, eq(reviewsTable.consumerId, usersTable.id))
    .where(eq(reviewsTable.listingId, params.data.id));

  res.json(
    rows.map((r) => {
      const nameParts = r.user.fullName.split(" ");
      const firstName = nameParts[0];
      const lastInitial = nameParts.slice(-1)[0]?.[0] ?? "";
      return formatReview(r.review, listing.title, `${firstName} ${lastInitial}.`);
    })
  );
});

// Business: reply to a review
router.patch("/v1/reviews/:id/reply", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const params = ReplyToReviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid review ID" });
    return;
  }

  const parsed = ReplyToReviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [row] = await db
    .select({ review: reviewsTable, listing: listingsTable, user: usersTable })
    .from(reviewsTable)
    .innerJoin(listingsTable, eq(reviewsTable.listingId, listingsTable.id))
    .innerJoin(usersTable, eq(reviewsTable.consumerId, usersTable.id))
    .where(eq(reviewsTable.id, params.data.id));

  if (!row || row.listing.businessId !== profile.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [updated] = await db
    .update(reviewsTable)
    .set({ businessReply: parsed.data.reply })
    .where(eq(reviewsTable.id, params.data.id))
    .returning();

  const nameParts = row.user.fullName.split(" ");
  const firstName = nameParts[0];
  const lastInitial = nameParts.slice(-1)[0]?.[0] ?? "";

  res.json(formatReview(updated, row.listing.title, `${firstName} ${lastInitial}.`));
});

export default router;
