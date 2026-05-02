import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetPaymentHistory, useCreateBillingPortal } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ExternalLink, Receipt } from "lucide-react";

export default function BusinessBilling() {
  const { data: history, isLoading } = useGetPaymentHistory();
  const portalMutation = useCreateBillingPortal();

  const handlePortal = () => {
    portalMutation.mutate(undefined, {
      onSuccess: (data) => {
        window.open(data.url, "_blank");
      },
      onError: () => {
        alert("Stripe billing portal not configured. Add STRIPE_SECRET_KEY to enable this feature.");
      },
    });
  };

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl font-bold">Billing</h1>
          <p className="text-[var(--color-tt-ink-soft)] mt-1">Your payment history for listing fees</p>
        </div>
        <Button
          onClick={handlePortal}
          disabled={portalMutation.isPending}
          variant="outline"
          className="rounded-full gap-2 border-[var(--color-tt-border)]"
        >
          <ExternalLink size={14} /> Billing Portal
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : history?.length === 0 ? (
        <div className="text-center py-16 bg-[var(--color-tt-surface)] rounded-2xl border border-[var(--color-tt-border)]">
          <Receipt size={40} className="mx-auto text-[var(--color-tt-border)] mb-4" />
          <h3 className="font-bold text-lg mb-2">No payments yet</h3>
          <p className="text-[var(--color-tt-ink-soft)]">Payment records will appear here once you pay for a listing.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {history?.map((item) => (
            <div key={item.stripePaymentIntent} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-sm">{item.listingTitle}</div>
                <div className="text-xs text-[var(--color-tt-ink-soft)] mt-0.5">
                  {new Date(item.paidAt).toLocaleDateString()} · {item.stripePaymentIntent}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-lg">£{(item.amount / 100).toFixed(2)}</div>
                <div className="text-xs text-[var(--color-tt-leaf)] font-medium">Paid</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
