import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { ReactNode, useEffect } from "react";
import { useGetBusinessProfile, getGetBusinessProfileQueryKey } from "@workspace/api-client-react";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: ("business" | "consumer" | "admin")[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  const { data: businessProfile, isLoading: isProfileLoading } = useGetBusinessProfile({
    query: {
      enabled: user?.role === "business",
      retry: false,
      queryKey: getGetBusinessProfileQueryKey(),
    }
  });

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    } else if (!isLoading && user && allowedRoles && !allowedRoles.includes(user.role)) {
      // Redirect to correct dashboard based on role
      if (user.role === "business") setLocation("/dashboard/business");
      else if (user.role === "consumer") setLocation("/dashboard/consumer");
      else if (user.role === "admin") setLocation("/dashboard/admin");
    }
  }, [isLoading, user, allowedRoles, setLocation]);

  useEffect(() => {
    if (user?.role === "business" && !isProfileLoading && !businessProfile && location.pathname !== "/onboarding/business") {
      setLocation("/onboarding/business");
    }
  }, [user, isProfileLoading, businessProfile, setLocation]);

  if (isLoading || (user?.role === "business" && isProfileLoading)) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--color-tt-bg)]">
        <div className="w-8 h-8 border-4 border-[var(--color-tt-coral)] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) return null;
  if (allowedRoles && !allowedRoles.includes(user.role)) return null;

  return <>{children}</>;
}
