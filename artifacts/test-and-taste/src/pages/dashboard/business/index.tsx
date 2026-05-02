import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetMyListings, getGetMyListingsQueryKey, useUpdateListing } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus, Edit, Eye, EyeOff } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-[var(--color-tt-mango)]/20 text-[#9B6A00] border border-[var(--color-tt-mango)]/40",
  pending: "bg-[var(--color-tt-blueberry)]/10 text-[var(--color-tt-blueberry)] border border-[var(--color-tt-blueberry)]/30",
  live: "bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)] border border-[var(--color-tt-leaf)]/30",
  rejected: "bg-[var(--color-tt-strawberry)]/10 text-[var(--color-tt-strawberry)] border border-[var(--color-tt-strawberry)]/30",
  inactive: "bg-[var(--color-tt-ink-soft)]/10 text-[var(--color-tt-ink-soft)] border border-[var(--color-tt-ink-soft)]/20",
};

export default function BusinessListings() {
  const { data: listings, isLoading } = useGetMyListings();
  const queryClient = useQueryClient();
  const updateListing = useUpdateListing();

  const handleSubmitForReview = (id: string) => {
    updateListing.mutate(
      { id, data: { status: "pending" } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetMyListingsQueryKey() }) }
    );
  };

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl font-bold">My Listings</h1>
          <p className="text-[var(--color-tt-ink-soft)] mt-1">Manage your sample offerings</p>
        </div>
        <Button asChild className="bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full gap-2">
          <Link href="/dashboard/business/create">
            <Plus size={16} /> New Listing
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : listings?.length === 0 ? (
        <div className="text-center py-24 bg-[var(--color-tt-surface)] rounded-2xl border border-[var(--color-tt-border)]">
          <h3 className="font-serif text-2xl font-bold mb-3">No listings yet</h3>
          <p className="text-[var(--color-tt-ink-soft)] mb-6">Create your first sample listing and start connecting with local consumers.</p>
          <Button asChild className="bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full gap-2">
            <Link href="/dashboard/business/create"><Plus size={16} /> Create Listing</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {listings?.map((listing) => (
            <div key={listing.id} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl p-6 flex gap-4 items-start hover:border-[var(--color-tt-coral)]/30 transition-colors">
              {listing.imageUrl && (
                <img src={listing.imageUrl} alt={listing.title} className="w-20 h-20 object-cover rounded-xl flex-shrink-0 bg-[var(--color-tt-surface-2)]" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <h3 className="font-bold text-lg">{listing.title}</h3>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[listing.status] ?? ""}`}>
                    {listing.status}
                  </span>
                </div>
                <p className="text-[var(--color-tt-ink-soft)] text-sm line-clamp-2 mb-3">{listing.description}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--color-tt-ink-soft)]">
                  <span>{listing.claimedCount}/{listing.sampleQty} claimed</span>
                  <span>{listing.category}</span>
                  <span>{listing.pickupPostcode}</span>
                </div>
                {listing.status === "rejected" && listing.rejectionReason && (
                  <div className="mt-3 p-3 bg-[var(--color-tt-strawberry)]/10 text-[var(--color-tt-strawberry)] rounded-xl text-sm">
                    Rejection reason: {listing.rejectionReason}
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 flex-shrink-0">
                {(listing.status === "draft" || listing.status === "rejected") && (
                  <>
                    <Button asChild size="sm" variant="outline" className="rounded-xl gap-1 text-xs">
                      <Link href={`/dashboard/business/listings/${listing.id}/edit`}><Edit size={13} /> Edit</Link>
                    </Button>
                    {listing.feePaid && listing.status === "draft" && (
                      <Button
                        size="sm"
                        onClick={() => handleSubmitForReview(listing.id)}
                        disabled={updateListing.isPending}
                        className="bg-[var(--color-tt-blueberry)] hover:bg-[var(--color-tt-blueberry)]/80 text-white rounded-xl text-xs"
                      >
                        Submit for Review
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
