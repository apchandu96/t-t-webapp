import { pgTable, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businessProfilesTable } from "./business_profiles";

export const listingsTable = pgTable("listings", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  businessId: text("business_id").notNull().references(() => businessProfilesTable.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url").notNull(),
  sampleQty: integer("sample_qty").notNull(),
  claimedCount: integer("claimed_count").notNull().default(0),
  pickupAddress: text("pickup_address").notNull(),
  pickupPostcode: text("pickup_postcode").notNull(),
  status: text("status").notNull().default("draft").$type<"draft" | "pending" | "live" | "rejected" | "inactive">(),
  rejectionReason: text("rejection_reason"),
  feePaid: boolean("fee_paid").notNull().default(false),
  stripePaymentIntent: text("stripe_payment_intent"),
  reviewsPublic: boolean("reviews_public").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertListingSchema = createInsertSchema(listingsTable).omit({
  id: true,
  claimedCount: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;
