import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { MainLayout } from "@/components/layout/MainLayout";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { setAuthToken } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMeQueryKey } from "@workspace/api-client-react";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const loginMutation = useLogin();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data: values }, {
      onSuccess: (data) => {
        setAuthToken(data.token);
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        // The ProtectedRoute or App logic handles redirection after user is fetched.
        // But we can eagerly redirect based on role if it was in the token or just send them to root to route them.
        setLocation("/");
      },
      onError: (err) => {
        form.setError("root", { message: (err.data as { error?: string })?.error || "Invalid credentials" });
      }
    });
  };

  return (
    <MainLayout>
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl shadow-sm relative z-10">
          <h2 className="font-serif text-3xl font-bold text-center mb-6">Welcome Back</h2>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="hello@example.com" {...field} className="bg-white" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} className="bg-white" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.formState.errors.root && (
                <div className="p-3 text-sm text-[var(--color-tt-strawberry)] bg-[var(--color-tt-strawberry)]/10 rounded-xl">
                  {form.formState.errors.root.message}
                </div>
              )}

              <Button 
                type="submit" 
                disabled={loginMutation.isPending}
                className="w-full bg-[var(--color-tt-coral)] text-[var(--color-tt-cream)] hover:bg-[var(--color-tt-coral-deep)] rounded-full py-6 text-lg mt-4"
              >
                {loginMutation.isPending ? "Logging in..." : "Log In"}
              </Button>
            </form>
          </Form>

          <p className="text-center mt-6 text-[var(--color-tt-ink-soft)]">
            Don't have an account? <Link href="/register" className="text-[var(--color-tt-coral)] font-bold hover:underline">Sign up</Link>
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
