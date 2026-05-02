import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  useGetMyListings,
  useGetListingReviews,
  useUpdateListing,
  useReplyToReview,
  getGetListingReviewsQueryKey,
  getGetMyListingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Star, ChevronDown, ChevronRight, MessageSquare } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={14} className={i <= rating ? "fill-[var(--color-tt-mango)] text-[var(--color-tt-mango)]" : "text-[var(--color-tt-border)]"} />
      ))}
    </div>
  );
}

function ListingReviews({ listingId, listingTitle }: { listingId: string; listingTitle: string }) {
  const [expanded, setExpanded] = useState(false);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();
  const { data: reviews, isLoading } = useGetListingReviews(listingId, { query: { enabled: expanded, queryKey: getGetListingReviewsQueryKey(listingId) } });
  const replyMutation = useReplyToReview();

  const handleReply = (reviewId: string) => {
    const text = replyText[reviewId] ?? "";
    if (!text.trim()) return;
    replyMutation.mutate(
      { id: reviewId, data: { reply: text } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetListingReviewsQueryKey(listingId) });
          setReplyText((prev) => ({ ...prev, [reviewId]: "" }));
        },
      }
    );
  };

  return (
    <div>
      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-2 text-sm text-[var(--color-tt-blueberry)] font-medium hover:underline">
        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        {expanded ? "Hide reviews" : "View reviews"}
      </button>
      {expanded && (
        <div className="mt-4 space-y-4 pl-4 border-l-2 border-[var(--color-tt-border)]">
          {isLoading ? (
            <Skeleton className="h-20 rounded-xl" />
          ) : reviews?.length === 0 ? (
            <p className="text-sm text-[var(--color-tt-ink-soft)]">No reviews yet for this listing.</p>
          ) : (
            reviews?.map((review) => (
              <div key={review.id} className="bg-white border border-[var(--color-tt-border)] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{review.consumerName}</span>
                    <StarRating rating={review.rating} />
                  </div>
                  <span className="text-xs text-[var(--color-tt-ink-soft)]">{new Date(review.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-[var(--color-tt-ink-soft)]">{review.comment}</p>
                {review.businessReply ? (
                  <div className="mt-3 p-3 bg-[var(--color-tt-surface)] rounded-lg border border-[var(--color-tt-border)]">
                    <div className="text-xs font-bold text-[var(--color-tt-coral)] mb-1">Your reply</div>
                    <p className="text-sm">{review.businessReply}</p>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    <Textarea
                      placeholder="Reply to this review..."
                      value={replyText[review.id] ?? ""}
                      onChange={(e) => setReplyText((prev) => ({ ...prev, [review.id]: e.target.value }))}
                      className="bg-white resize-none text-sm"
                      rows={2}
                    />
                    <Button
                      size="sm"
                      onClick={() => handleReply(review.id)}
                      disabled={replyMutation.isPending || !(replyText[review.id]?.trim())}
                      className="bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-xl gap-1 text-xs"
                    >
                      <MessageSquare size={12} /> Post Reply
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function BusinessReviews() {
  const { data: listings, isLoading } = useGetMyListings();
  const queryClient = useQueryClient();
  const updateListing = useUpdateListing();

  const handleToggle = (id: string, reviewsPublic: boolean) => {
    updateListing.mutate(
      { id, data: { reviewsPublic } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetMyListingsQueryKey() }) }
    );
  };

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">Reviews</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-8">Manage consumer feedback and control what's visible publicly</p>

      {isLoading ? (
        <div className="space-y-4">{[1, 2].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
      ) : listings?.length === 0 ? (
        <div className="text-center py-16 text-[var(--color-tt-ink-soft)]">No listings yet</div>
      ) : (
        <div className="space-y-4">
          {listings?.map((listing) => (
            <div key={listing.id} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-bold text-lg">{listing.title}</h3>
                  <p className="text-sm text-[var(--color-tt-ink-soft)]">{listing.category} · {listing.status}</p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`text-xs font-medium ${listing.reviewsPublic ? "text-[var(--color-tt-leaf)]" : "text-[var(--color-tt-ink-soft)]"}`}>
                    {listing.reviewsPublic ? "Reviews public" : "Reviews private"}
                  </span>
                  <Switch
                    checked={listing.reviewsPublic}
                    onCheckedChange={(checked) => handleToggle(listing.id, checked)}
                    disabled={updateListing.isPending}
                  />
                </div>
              </div>
              <div className={`text-xs p-3 rounded-xl ${listing.reviewsPublic ? "bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]" : "bg-[var(--color-tt-surface-2)] text-[var(--color-tt-ink-soft)]"}`}>
                {listing.reviewsPublic
                  ? "Reviews are public — consumers browsing this listing can see all reviews."
                  : "Reviews are private — only you can see reviews for this listing."}
              </div>
              <ListingReviews listingId={listing.id} listingTitle={listing.title} />
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
