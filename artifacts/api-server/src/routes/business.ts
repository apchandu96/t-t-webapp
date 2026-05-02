import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { businessProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/requireAuth";
import { CreateBusinessProfileBody, UpdateBusinessProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/v1/business/profile", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const [profile] = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (!profile) {
    res.status(404).json({ error: "Business profile not found" });
    return;
  }
  res.json({
    id: profile.id,
    userId: profile.userId,
    businessName: profile.businessName,
    description: profile.description ?? null,
    postcode: profile.postcode,
    stripeCustomerId: profile.stripeCustomerId ?? null,
    createdAt: profile.createdAt,
  });
});

router.post("/v1/business/profile", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateBusinessProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db.select().from(businessProfilesTable).where(eq(businessProfilesTable.userId, req.userId!));
  if (existing.length > 0) {
    res.status(400).json({ error: "Business profile already exists" });
    return;
  }

  const [profile] = await db.insert(businessProfilesTable).values({
    userId: req.userId!,
    businessName: parsed.data.businessName,
    description: parsed.data.description ?? null,
    postcode: parsed.data.postcode,
  }).returning();

  res.status(201).json({
    id: profile.id,
    userId: profile.userId,
    businessName: profile.businessName,
    description: profile.description ?? null,
    postcode: profile.postcode,
    stripeCustomerId: profile.stripeCustomerId ?? null,
    createdAt: profile.createdAt,
  });
});

router.patch("/v1/business/profile", requireAuth, requireRole("business"), async (req: AuthRequest, res): Promise<void> => {
  const parsed = UpdateBusinessProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Partial<typeof businessProfilesTable.$inferInsert> = {};
  if (parsed.data.businessName != null) updates.businessName = parsed.data.businessName;
  if (parsed.data.description != null) updates.description = parsed.data.description;
  if (parsed.data.postcode != null) updates.postcode = parsed.data.postcode;

  const [profile] = await db.update(businessProfilesTable)
    .set(updates)
    .where(eq(businessProfilesTable.userId, req.userId!))
    .returning();

  if (!profile) {
    res.status(404).json({ error: "Business profile not found" });
    return;
  }

  res.json({
    id: profile.id,
    userId: profile.userId,
    businessName: profile.businessName,
    description: profile.description ?? null,
    postcode: profile.postcode,
    stripeCustomerId: profile.stripeCustomerId ?? null,
    createdAt: profile.createdAt,
  });
});

export default router;
