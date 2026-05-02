import { createContext, useContext, ReactNode, useEffect } from "react";
import { User, useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { getAuthToken, clearAuthToken } from "@/lib/api";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: User | null | undefined;
  isLoading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const token = getAuthToken();
  const queryClient = useQueryClient();
  const { data: user, isLoading: isUserLoading, error } = useGetMe({
    query: {
      enabled: !!token,
      retry: false,
      queryKey: getGetMeQueryKey(),
    }
  });

  const [, setLocation] = useLocation();

  useEffect(() => {
    if (error) {
      clearAuthToken();
      queryClient.setQueryData(getGetMeQueryKey(), null);
    }
  }, [error, queryClient]);

  const logout = () => {
    clearAuthToken();
    queryClient.setQueryData(getGetMeQueryKey(), null);
    setLocation("/login");
  };

  const isLoading = !!token && isUserLoading;

  return (
    <AuthContext.Provider value={{ user, isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
