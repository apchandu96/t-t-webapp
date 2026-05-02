import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  useGetListing,
  getGetListingQueryKey,
  useCreateClaim,
  getGetMyClaimsQueryKey,
  getGetListingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, ChevronLeft, Star, Package } from "lucide-react";
import { MapView } from "@/components/MapView";

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={13} className={i <= rating ? "fill-[var(--color-tt-mango)] text-[var(--color-tt-mango)]" : "text-[var(--color-tt-border)]"} />
      ))}
    </div>
  );
}

export default function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [claimResult, setClaimResult] = useState<{ qrDataUri: string; claimCode: string; listingTitle: string } | null>(null);
  const queryClient = useQueryClient();
  const { data: listing, isLoading } = useGetListing(id, { query: { enabled: !!id, queryKey: getGetListingQueryKey(id) } });
  const createClaim = useCreateClaim();

  const handleClaim = () => {
    createClaim.mutate(
      { data: { listingId: id, disclaimerAccepted: true } },
      {
        onSuccess: (claim) => {
          setShowDisclaimer(false);
          setClaimResult({ qrDataUri: claim.qrDataUri, claimCode: claim.claimCode, listingTitle: claim.listingTitle });
          queryClient.invalidateQueries({ queryKey: getGetMyClaimsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey() });
        },
        onError: (err) => {
          setShowDisclaimer(false);
          alert((err as { message?: string }).message ?? "Failed to claim");
        },
      }
    );
  };

  const remaining = listing ? listing.sampleQty - listing.claimedCount : 0;

  return (
    <DashboardLayout>
      <button onClick={() => setLocation("/dashboard/consumer")} className="flex items-center gap-1 text-[var(--color-tt-ink-soft)] hover:text-[var(--color-tt-ink)] mb-6 text-sm">
        <ChevronLeft size={16} /> Back to discover
      </button>

      {isLoading ? (
        <div className="space-y-4"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-8 w-1/2" /><Skeleton className="h-24" /></div>
      ) : listing ? (
        <div className="max-w-2xl">
          {listing.imageUrl && (
            <img src={listing.imageUrl} alt={listing.title} className="w-full h-64 object-cover rounded-2xl mb-6 bg-[var(--color-tt-surface-2)]"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          )}

          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="font-serif text-3xl font-bold">{listing.title}</h1>
              <p className="text-[var(--color-tt-coral)] font-medium mt-1">{listing.businessName}</p>
            </div>
            <div className="text-right">
              <div className="font-bold text-2xl text-[var(--color-tt-leaf)]">Free</div>
              <div className="text-sm text-[var(--color-tt-ink-soft)]">{remaining} of {listing.sampleQty} remaining</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mb-6">
            <span className="text-sm bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] px-3 py-1.5 rounded-full">{listing.category}</span>
            <span className="text-sm bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <MapPin size={12} /> {listing.pickupAddress}, {listing.pickupPostcode}
            </span>
          </div>

          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl p-6 mb-6">
            <p className="text-[var(--color-tt-ink-soft)] leading-relaxed">{listing.description}</p>
          </div>

          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl p-5 mb-6">
            <h2 className="font-semibold text-sm uppercase tracking-wide text-[var(--color-tt-ink-soft)] mb-3 flex items-center gap-2">
              <MapPin size={14} /> Pickup Location
            </h2>
            <p className="text-sm text-[var(--color-tt-ink)] mb-4">{listing.pickupAddress}, {listing.pickupPostcode}</p>
            <MapView
              address={listing.pickupAddress}
              postcode={listing.pickupPostcode}
              businessName={listing.businessName}
            />
          </div>

          {remaining > 0 ? (
            <Button
              onClick={() => setShowDisclaimer(true)}
              className="w-full bg-[var(--color-tt-leaf)] hover:bg-[#237349] text-white rounded-full py-6 text-lg"
            >
              <Package size={18} className="mr-2" /> Claim Free Sample
            </Button>
          ) : (
            <div className="text-center py-4 bg-[var(--color-tt-surface-2)] rounded-2xl text-[var(--color-tt-ink-soft)] font-medium">
              All samples claimed
            </div>
          )}

          {/* Public reviews */}
          {listing.reviewsPublic && listing.reviews && listing.reviews.length > 0 && (
            <div className="mt-10">
              <h2 className="font-serif text-2xl font-bold mb-4">Reviews</h2>
              <div className="space-y-4">
                {listing.reviews.map((review: { id: string; consumerName: string; rating: number; comment: string; createdAt: string }) => (
                  <div key={review.id} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{review.consumerName}</span>
                        <StarRating rating={review.rating} />
                      </div>
                      <span className="text-xs text-[var(--color-tt-ink-soft)]">{new Date(review.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-[var(--color-tt-ink-soft)]">{review.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-16">Listing not found</div>
      )}

      {/* Disclaimer modal */}
      <Dialog open={showDisclaimer} onOpenChange={setShowDisclaimer}>
        <DialogContent className="max-w-md bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)]">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Claim this sample?</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-3 text-sm text-[var(--color-tt-ink-soft)]">
            <p>By claiming this sample, you agree to:</p>
            <ul className="space-y-2 list-disc list-inside">
              <li>Visit the business in person to collect your sample</li>
              <li>Present your QR code or 6-character code at the venue</li>
              <li>Understand that samples are provided at the sole discretion of the business</li>
              <li>Not resell or transfer your claim code</li>
            </ul>
            <p className="font-medium text-[var(--color-tt-ink)]">Test & Taste is a marketplace facilitator only and is not responsible for the quality of samples.</p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDisclaimer(false)} className="rounded-full">Cancel</Button>
            <Button
              onClick={handleClaim}
              disabled={createClaim.isPending}
              className="bg-[var(--color-tt-leaf)] hover:bg-[#237349] text-white rounded-full"
            >
              {createClaim.isPending ? "Claiming..." : "I Agree — Claim Sample"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Claim success modal */}
      <Dialog open={!!claimResult} onOpenChange={() => setClaimResult(null)}>
        <DialogContent className="max-w-md bg-[var(--color-tt-surface)] border-2 border-[var(--color-tt-coral)]">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-center">Sample Claimed!</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-center space-y-4">
            <p className="text-[var(--color-tt-ink-soft)] text-sm">Show this to the business when you visit. You can also find it in My Claims.</p>
            <div className="flex flex-col sm:flex-row gap-4 items-stretch justify-center">
              <div className="flex-1 bg-white border-2 border-[var(--color-tt-coral)] rounded-2xl p-4 flex flex-col items-center gap-2">
                <div className="text-xs font-bold text-[var(--color-tt-ink-soft)] uppercase tracking-wide">QR Code</div>
                {claimResult?.qrDataUri && <img src={claimResult.qrDataUri} alt="QR code" className="w-32 h-32" />}
              </div>
              <div className="flex-1 bg-white border-2 border-[var(--color-tt-coral)] rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
                <div className="text-xs font-bold text-[var(--color-tt-ink-soft)] uppercase tracking-wide">Code</div>
                <div className="font-mono font-bold text-3xl tracking-widest text-[var(--color-tt-coral)]">{claimResult?.claimCode}</div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setLocation("/dashboard/consumer/claims")} className="w-full bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full">
              View My Claims
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
