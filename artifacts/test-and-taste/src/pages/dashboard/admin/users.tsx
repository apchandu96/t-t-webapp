import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAdminGetUsers, useAdminUpdateUser, getAdminGetUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, UserX, UserCheck } from "lucide-react";

const ROLE_STYLES: Record<string, string> = {
  business: "bg-[var(--color-tt-coral)]/10 text-[var(--color-tt-coral)]",
  consumer: "bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]",
  admin: "bg-[var(--color-tt-blueberry)]/10 text-[var(--color-tt-blueberry)]",
};

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const { data: users, isLoading } = useAdminGetUsers();
  const queryClient = useQueryClient();
  const updateUser = useAdminUpdateUser();

  const handleToggle = (id: string, disabled: boolean) => {
    updateUser.mutate(
      { id, data: { disabled } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getAdminGetUsersQueryKey() }) }
    );
  };

  const filtered = users?.filter((u) =>
    search === "" ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.fullName.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">Users</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-6">Manage all registered users</p>

      <div className="relative mb-6">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-tt-ink-soft)]" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="pl-9 bg-white rounded-xl"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-[var(--color-tt-ink-soft)]">No users found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((user) => (
            <div key={user.id} className={`bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-xl p-4 flex items-center justify-between gap-4 ${user.disabled ? "opacity-60" : ""}`}>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-0.5">
                  <span className="font-bold text-sm">{user.fullName}</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${ROLE_STYLES[user.role] ?? ""}`}>{user.role}</span>
                  {user.disabled && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--color-tt-strawberry)]/10 text-[var(--color-tt-strawberry)]">Disabled</span>}
                </div>
                <div className="text-xs text-[var(--color-tt-ink-soft)]">{user.email} · Joined {new Date(user.createdAt).toLocaleDateString()}</div>
              </div>
              {user.role !== "admin" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleToggle(user.id, !user.disabled)}
                  disabled={updateUser.isPending}
                  className={`rounded-xl flex-shrink-0 gap-1 text-xs ${user.disabled ? "border-[var(--color-tt-leaf)] text-[var(--color-tt-leaf)]" : "border-[var(--color-tt-strawberry)] text-[var(--color-tt-strawberry)]"}`}
                >
                  {user.disabled ? <><UserCheck size={12} /> Reactivate</> : <><UserX size={12} /> Disable</>}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
