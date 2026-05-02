import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetMyClaims, useCreateReview, getGetMyClaimsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, CheckCircle, Clock } from "lucide-react";

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onMouseEnter={() => setHovered(i)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(i)}
        >
          <Star
            size={24}
            className={(hovered || value) >= i
              ? "fill-[var(--color-tt-mango)] text-[var(--color-tt-mango)]"
              : "text-[var(--color-tt-border)]"}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewDialog({ claimId, listingTitle, onClose }: { claimId: string; listingTitle: string; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const queryClient = useQueryClient();
  const createReview = useCreateReview();

  const handleSubmit = () => {
    if (!rating) return;
    createReview.mutate(
      { data: { claimId, rating, comment } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyClaimsQueryKey() });
          onClose();
        },
        onError: (err) => alert((err as { message?: string }).message ?? "Failed to submit review"),
      }
    );
  };

  return (
    <DialogContent className="max-w-md bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)]">
      <DialogHeader>
        <DialogTitle className="font-serif text-2xl">Leave a Review</DialogTitle>
      </DialogHeader>
      <div className="py-4 space-y-4">
        <p className="text-sm text-[var(--color-tt-ink-soft)]">{listingTitle}</p>
        <div>
          <div className="text-sm font-bold mb-2">Rating</div>
          <StarPicker value={rating} onChange={setRating} />
        </div>
        <div>
          <div className="text-sm font-bold mb-2">Comment</div>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience..."
            className="bg-white resize-none"
            rows={4}
          />
        </div>
      </div>
      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose} className="rounded-full">Cancel</Button>
        <Button
          onClick={handleSubmit}
          disabled={createReview.isPending || !rating}
          className="bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full"
        >
          {createReview.isPending ? "Submitting..." : "Submit Review"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export default function ConsumerClaims() {
  const { data: claims, isLoading } = useGetMyClaims();
  const [reviewClaim, setReviewClaim] = useState<{ id: string; title: string } | null>(null);

  const unredeemed = claims?.filter((c) => !c.redeemed) ?? [];
  const redeemed = claims?.filter((c) => c.redeemed) ?? [];

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">My Claims</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-8">Your claimed samples and redemption status</p>

      {isLoading ? (
        <div className="space-y-4">{[1, 2].map(i => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>
      ) : claims?.length === 0 ? (
        <div className="text-center py-20 bg-[var(--color-tt-surface)] rounded-2xl border border-[var(--color-tt-border)]">
          <h3 className="font-serif text-2xl font-bold mb-3">No claims yet</h3>
          <p className="text-[var(--color-tt-ink-soft)]">Head to Discover to find and claim your first free sample!</p>
        </div>
      ) : (
        <div className="space-y-8">
          {unredeemed.length > 0 && (
            <div>
              <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Clock size={18} className="text-[var(--color-tt-mango)]" /> Awaiting Redemption</h2>
              <div className="space-y-4">
                {unredeemed.map((claim) => (
                  <div key={claim.id} className="bg-[var(--color-tt-surface)] border-2 border-[var(--color-tt-coral)]/30 rounded-2xl p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                      <div>
                        <h3 className="font-bold text-lg">{claim.listingTitle}</h3>
                        <p className="text-sm text-[var(--color-tt-coral)]">{claim.businessName}</p>
                        <p className="text-xs text-[var(--color-tt-ink-soft)] mt-1">Claimed {new Date(claim.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 bg-white border-2 border-[var(--color-tt-coral)] rounded-2xl p-4 flex flex-col items-center gap-2">
                        <div className="text-xs font-bold text-[var(--color-tt-ink-soft)] uppercase tracking-wide">QR Code</div>
                        {claim.qrDataUri && <img src={claim.qrDataUri} alt="QR code" className="w-28 h-28" />}
                      </div>
                      <div className="flex-1 bg-white border-2 border-[var(--color-tt-coral)] rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
                        <div className="text-xs font-bold text-[var(--color-tt-ink-soft)] uppercase tracking-wide">Code</div>
                        <div className="font-mono font-bold text-3xl tracking-widest text-[var(--color-tt-coral)]">{claim.claimCode}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {redeemed.length > 0 && (
            <div>
              <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><CheckCircle size={18} className="text-[var(--color-tt-leaf)]" /> Redeemed</h2>
              <div className="space-y-3">
                {redeemed.map((claim) => (
                  <div key={claim.id} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold">{claim.listingTitle}</h3>
                      <p className="text-sm text-[var(--color-tt-ink-soft)]">{claim.businessName} · Redeemed {claim.redeemedAt ? new Date(claim.redeemedAt).toLocaleDateString() : ""}</p>
                    </div>
                    {!claim.hasReview && (
                      <Button
                        size="sm"
                        onClick={() => setReviewClaim({ id: claim.id, title: claim.listingTitle })}
                        variant="outline"
                        className="rounded-full gap-1 flex-shrink-0 border-[var(--color-tt-mango)] text-[#9B6A00] hover:bg-[var(--color-tt-mango)]/10"
                      >
                        <Star size={12} /> Review
                      </Button>
                    )}
                    {claim.hasReview && <span className="text-xs text-[var(--color-tt-leaf)] font-medium flex-shrink-0">Reviewed</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={!!reviewClaim} onOpenChange={() => setReviewClaim(null)}>
        {reviewClaim && (
          <ReviewDialog
            claimId={reviewClaim.id}
            listingTitle={reviewClaim.title}
            onClose={() => setReviewClaim(null)}
          />
        )}
      </Dialog>
    </DashboardLayout>
  );
}
