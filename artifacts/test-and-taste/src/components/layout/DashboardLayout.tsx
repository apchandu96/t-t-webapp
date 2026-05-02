import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { MapPin, ShoppingBag, LayoutDashboard, QrCode, Star, CreditCard, LogOut, Users, BarChart3 } from "lucide-react";

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const businessLinks = [
    { href: "/dashboard/business", label: "My Listings", icon: LayoutDashboard },
    { href: "/dashboard/business/claims", label: "Claims & Scanner", icon: QrCode },
    { href: "/dashboard/business/reviews", label: "Reviews", icon: Star },
    { href: "/dashboard/business/billing", label: "Billing", icon: CreditCard },
  ];

  const consumerLinks = [
    { href: "/dashboard/consumer", label: "Discover", icon: MapPin },
    { href: "/dashboard/consumer/claims", label: "My Claims", icon: ShoppingBag },
  ];

  const adminLinks = [
    { href: "/dashboard/admin", label: "Approvals", icon: LayoutDashboard },
    { href: "/dashboard/admin/listings", label: "All Listings", icon: ShoppingBag },
    { href: "/dashboard/admin/users", label: "Users", icon: Users },
    { href: "/dashboard/admin/stats", label: "Stats", icon: BarChart3 },
  ];

  let links = consumerLinks;
  if (user?.role === "business") links = businessLinks;
  if (user?.role === "admin") links = adminLinks;

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-[var(--color-tt-bg)] text-[var(--color-tt-ink)]">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[var(--color-tt-surface)] border-b md:border-b-0 md:border-r border-[var(--color-tt-border)] flex flex-col">
        <div className="p-6">
          <Link href="/" className="font-serif text-2xl font-bold tracking-tight text-[var(--color-tt-ink)] block">
            Test & Taste
          </Link>
          <div className="mt-2 text-xs font-bold uppercase tracking-wider text-[var(--color-tt-ink-soft)] bg-[var(--color-tt-surface-2)] inline-block px-2 py-1 rounded-md">
            {user?.role} Portal
          </div>
        </div>

        <nav className="flex-1 px-4 pb-4 overflow-y-auto space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const active = location === link.href || location.startsWith(link.href + "/");
            return (
              <Link 
                key={link.href} 
                href={link.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                  active 
                    ? "bg-white text-[var(--color-tt-coral)] font-bold shadow-sm border border-[var(--color-tt-border)]" 
                    : "text-[var(--color-tt-ink-soft)] hover:bg-[var(--color-tt-surface-2)]"
                }`}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--color-tt-border)] mt-auto">
          <div className="px-4 py-3 mb-2">
            <div className="text-sm font-bold truncate">{user?.fullName}</div>
            <div className="text-xs text-[var(--color-tt-ink-soft)] truncate">{user?.email}</div>
          </div>
          <button 
            onClick={() => logout()}
            className="flex items-center gap-3 px-4 py-3 w-full text-left rounded-xl text-[var(--color-tt-ink-soft)] hover:bg-[var(--color-tt-surface-2)] transition-colors"
          >
            <LogOut size={18} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 max-h-[100dvh] overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
