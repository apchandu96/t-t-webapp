import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  useAdminGetListings,
  useApproveListing,
  useRejectListing,
  getAdminGetListingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle, MapPin } from "lucide-react";
import { useState } from "react";

export default function AdminApprovals() {
  const queryClient = useQueryClient();
  const { data: listings, isLoading } = useAdminGetListings(
    { status: "pending" },
    {
      query: {
        queryKey: getAdminGetListingsQueryKey({ status: "pending" }),
      },
    }
  );
  const approve = useApproveListing();
  const reject = useRejectListing();
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({});
  const [rejecting, setRejecting] = useState<string | null>(null);

  const handleApprove = (id: string) => {
    approve.mutate(
      { id },
      {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getAdminGetListingsQueryKey({ status: "pending" }) }),
        onError: (err) => alert((err as { message?: string }).message ?? "Failed to approve"),
      }
    );
  };

  const handleReject = (id: string) => {
    const reason = rejectReason[id] ?? "";
    if (reason.length < 20) {
      alert("Please provide a rejection reason of at least 20 characters");
      return;
    }
    reject.mutate(
      { id, data: { reason } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAdminGetListingsQueryKey({ status: "pending" }) });
          setRejecting(null);
        },
        onError: (err) => alert((err as { message?: string }).message ?? "Failed to reject"),
      }
    );
  };

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">Approval Queue</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-8">Review and approve new listing submissions</p>

      {isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>
      ) : listings?.length === 0 ? (
        <div className="text-center py-20 bg-[var(--color-tt-surface)] rounded-2xl border border-[var(--color-tt-border)]">
          <CheckCircle size={40} className="mx-auto text-[var(--color-tt-leaf)] mb-4" />
          <h3 className="font-serif text-2xl font-bold mb-2">Queue is clear</h3>
          <p className="text-[var(--color-tt-ink-soft)]">No listings pending review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {listings?.map((listing) => (
            <div key={listing.id} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl p-6">
              <div className="flex gap-4 mb-4">
                {listing.imageUrl && (
                  <img src={listing.imageUrl} alt={listing.title} className="w-20 h-20 object-cover rounded-xl flex-shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-bold text-lg">{listing.title}</h3>
                    <span className="text-xs bg-[var(--color-tt-blueberry)]/10 text-[var(--color-tt-blueberry)] border border-[var(--color-tt-blueberry)]/30 px-2 py-0.5 rounded-full font-bold">pending</span>
                  </div>
                  <p className="text-sm text-[var(--color-tt-coral)] font-medium mb-1">{listing.businessName}</p>
                  <p className="text-sm text-[var(--color-tt-ink-soft)] line-clamp-2">{listing.description}</p>
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-[var(--color-tt-ink-soft)]">
                    <span>{listing.category}</span>
                    <span className="flex items-center gap-1"><MapPin size={10} /> {listing.pickupPostcode}</span>
                    <span>{listing.sampleQty} samples</span>
                    <span>Submitted {new Date(listing.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {rejecting === listing.id ? (
                <div className="space-y-3">
                  <Textarea
                    value={rejectReason[listing.id] ?? ""}
                    onChange={(e) => setRejectReason((prev) => ({ ...prev, [listing.id]: e.target.value }))}
                    placeholder="Reason for rejection (min 20 characters)..."
                    className="bg-white resize-none"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setRejecting(null)} className="rounded-xl">Cancel</Button>
                    <Button
                      onClick={() => handleReject(listing.id)}
                      disabled={reject.isPending}
                      className="bg-[var(--color-tt-strawberry)] hover:bg-[var(--color-tt-strawberry)]/80 text-white rounded-xl gap-1"
                    >
                      <XCircle size={14} /> Confirm Rejection
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3 pt-2 border-t border-[var(--color-tt-border)]">
                  <Button
                    onClick={() => handleApprove(listing.id)}
                    disabled={approve.isPending}
                    className="bg-[var(--color-tt-leaf)] hover:bg-[#237349] text-white rounded-xl gap-1"
                  >
                    <CheckCircle size={14} /> Approve
                  </Button>
                  <Button
                    onClick={() => setRejecting(listing.id)}
                    variant="outline"
                    className="border-[var(--color-tt-strawberry)] text-[var(--color-tt-strawberry)] hover:bg-[var(--color-tt-strawberry)]/10 rounded-xl gap-1"
                  >
                    <XCircle size={14} /> Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
