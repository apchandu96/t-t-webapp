import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAdminGetListings, getAdminGetListingsQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin } from "lucide-react";

const STATUSES = ["All", "draft", "pending", "live", "rejected", "inactive"];
const STATUS_STYLES: Record<string, string> = {
  draft: "bg-[var(--color-tt-mango)]/20 text-[#9B6A00]",
  pending: "bg-[var(--color-tt-blueberry)]/10 text-[var(--color-tt-blueberry)]",
  live: "bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]",
  rejected: "bg-[var(--color-tt-strawberry)]/10 text-[var(--color-tt-strawberry)]",
  inactive: "bg-[var(--color-tt-ink-soft)]/10 text-[var(--color-tt-ink-soft)]",
};

export default function AdminListings() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const { data: listings, isLoading } = useAdminGetListings(
    statusFilter !== "All" ? { status: statusFilter as "draft" | "pending" | "live" | "rejected" | "inactive" } : {},
    {
      query: {
        queryKey: getAdminGetListingsQueryKey(statusFilter !== "All" ? { status: statusFilter } : {}),
      },
    }
  );

  const filtered = listings?.filter((l) =>
    search === "" ||
    l.title.toLowerCase().includes(search.toLowerCase()) ||
    l.businessName.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">All Listings</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-6">Browse and search all listings on the platform</p>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-tt-ink-soft)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search listings or businesses..."
            className="pl-9 bg-white rounded-xl"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap border flex-shrink-0 capitalize transition-all ${
                statusFilter === s
                  ? "border-[var(--color-tt-coral)] bg-[var(--color-tt-coral)]/10 text-[var(--color-tt-coral)] font-bold"
                  : "border-[var(--color-tt-border)] bg-white"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-[var(--color-tt-ink-soft)]">No listings found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((listing) => (
            <div key={listing.id} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-xl p-4 flex gap-3 items-start">
              {listing.imageUrl && (
                <img src={listing.imageUrl} alt={listing.title} className="w-12 h-12 object-cover rounded-lg flex-shrink-0"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-bold text-sm">{listing.title}</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${STATUS_STYLES[listing.status] ?? ""}`}>{listing.status}</span>
                </div>
                <div className="text-xs text-[var(--color-tt-coral)] font-medium mb-1">{listing.businessName}</div>
                <div className="flex flex-wrap gap-3 text-xs text-[var(--color-tt-ink-soft)]">
                  <span>{listing.category}</span>
                  <span className="flex items-center gap-1"><MapPin size={10} />{listing.pickupPostcode}</span>
                  <span>{listing.claimedCount}/{listing.sampleQty} claimed</span>
                  <span>{new Date(listing.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
