import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetAdminStats } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Store, Package, ShoppingBag, CheckSquare, PoundSterling } from "lucide-react";

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl p-6">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${color}`}>
        <Icon size={20} />
      </div>
      <div className="text-3xl font-bold font-serif mb-1">{value}</div>
      <div className="text-sm text-[var(--color-tt-ink-soft)]">{label}</div>
    </div>
  );
}

export default function AdminStats() {
  const { data: stats, isLoading } = useGetAdminStats();

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">Platform Stats</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-8">Overview of Test & Taste platform activity</p>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-36 rounded-2xl" />)}
        </div>
      ) : stats ? (
        <div className="space-y-8">
          <div>
            <h2 className="font-bold text-sm uppercase tracking-wider text-[var(--color-tt-ink-soft)] mb-4">Users</h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard label="Businesses" value={stats.totalBusinesses} icon={Store} color="bg-[var(--color-tt-coral)]/10 text-[var(--color-tt-coral)]" />
              <StatCard label="Consumers" value={stats.totalConsumers} icon={Users} color="bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]" />
            </div>
          </div>

          <div>
            <h2 className="font-bold text-sm uppercase tracking-wider text-[var(--color-tt-ink-soft)] mb-4">Listings</h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard label="Total Listings" value={stats.totalListings} icon={Package} color="bg-[var(--color-tt-mango)]/20 text-[#9B6A00]" />
              <StatCard label="Live" value={stats.liveListings} icon={Package} color="bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]" />
              <StatCard label="Pending Review" value={stats.pendingListings} icon={Package} color="bg-[var(--color-tt-blueberry)]/10 text-[var(--color-tt-blueberry)]" />
              <StatCard label="Drafts" value={stats.draftListings} icon={Package} color="bg-[var(--color-tt-surface-2)] text-[var(--color-tt-ink-soft)]" />
              <StatCard label="Rejected" value={stats.rejectedListings} icon={Package} color="bg-[var(--color-tt-strawberry)]/10 text-[var(--color-tt-strawberry)]" />
            </div>
          </div>

          <div>
            <h2 className="font-bold text-sm uppercase tracking-wider text-[var(--color-tt-ink-soft)] mb-4">Activity & Revenue</h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard label="Total Claims" value={stats.totalClaims} icon={ShoppingBag} color="bg-[var(--color-tt-coral)]/10 text-[var(--color-tt-coral)]" />
              <StatCard label="Redemptions" value={stats.totalRedemptions} icon={CheckSquare} color="bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]" />
              <StatCard label="Revenue" value={`£${(stats.totalRevenuePence / 100).toFixed(2)}`} icon={PoundSterling} color="bg-[var(--color-tt-mango)]/20 text-[#9B6A00]" />
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-[var(--color-tt-ink-soft)]">Failed to load stats</div>
      )}
    </DashboardLayout>
  );
}
