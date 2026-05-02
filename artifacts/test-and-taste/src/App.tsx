import "@/lib/api";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import OnboardingBusiness from "@/pages/onboarding-business";

import BusinessListings from "@/pages/dashboard/business/index";
import CreateListing from "@/pages/dashboard/business/create";
import EditListing from "@/pages/dashboard/business/edit-listing";
import BusinessClaims from "@/pages/dashboard/business/claims";
import BusinessReviews from "@/pages/dashboard/business/reviews";
import BusinessBilling from "@/pages/dashboard/business/billing";

import ConsumerDiscover from "@/pages/dashboard/consumer/index";
import ListingDetail from "@/pages/dashboard/consumer/listing-detail";
import ConsumerClaims from "@/pages/dashboard/consumer/claims";

import AdminApprovals from "@/pages/dashboard/admin/index";
import AdminListings from "@/pages/dashboard/admin/listings";
import AdminUsers from "@/pages/dashboard/admin/users";
import AdminStats from "@/pages/dashboard/admin/stats";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />

      <Route path="/onboarding/business">
        <ProtectedRoute allowedRoles={["business"]}>
          <OnboardingBusiness />
        </ProtectedRoute>
      </Route>

      {/* Business Dashboard */}
      <Route path="/dashboard/business">
        <ProtectedRoute allowedRoles={["business"]}>
          <BusinessListings />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/business/create">
        <ProtectedRoute allowedRoles={["business"]}>
          <CreateListing />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/business/listings/:id/edit">
        <ProtectedRoute allowedRoles={["business"]}>
          <EditListing />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/business/claims">
        <ProtectedRoute allowedRoles={["business"]}>
          <BusinessClaims />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/business/reviews">
        <ProtectedRoute allowedRoles={["business"]}>
          <BusinessReviews />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/business/billing">
        <ProtectedRoute allowedRoles={["business"]}>
          <BusinessBilling />
        </ProtectedRoute>
      </Route>

      {/* Consumer Dashboard */}
      <Route path="/dashboard/consumer">
        <ProtectedRoute allowedRoles={["consumer"]}>
          <ConsumerDiscover />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/consumer/listings/:id">
        <ProtectedRoute allowedRoles={["consumer"]}>
          <ListingDetail />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/consumer/claims">
        <ProtectedRoute allowedRoles={["consumer"]}>
          <ConsumerClaims />
        </ProtectedRoute>
      </Route>

      {/* Admin Dashboard */}
      <Route path="/dashboard/admin">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminApprovals />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/admin/listings">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminListings />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/admin/users">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminUsers />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/admin/stats">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminStats />
        </ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
