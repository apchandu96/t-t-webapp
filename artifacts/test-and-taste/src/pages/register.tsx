import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { MainLayout } from "@/components/layout/MainLayout";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { useRegister } from "@workspace/api-client-react";
import { setAuthToken } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMeQueryKey } from "@workspace/api-client-react";

const registerSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export default function Register() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const registerMutation = useRegister();
  const [role, setRole] = useState<"consumer" | "business">("consumer");

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = (values: z.infer<typeof registerSchema>) => {
    registerMutation.mutate({ data: { ...values, role } }, {
      onSuccess: (data) => {
        setAuthToken(data.token);
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        // The ProtectedRoute or App logic handles redirection
        setLocation("/");
      },
      onError: (err) => {
        form.setError("root", { message: (err.data as { error?: string })?.error || "Registration failed" });
      }
    });
  };

  return (
    <MainLayout>
      <div className="flex-1 flex flex-col items-center justify-center p-6 py-12">
        <div className="w-full max-w-md bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl shadow-sm relative z-10">
          <h2 className="font-serif text-3xl font-bold text-center mb-2">Join Test & Taste</h2>
          <p className="text-center text-[var(--color-tt-ink-soft)] mb-6">Choose how you want to use the platform</p>
          
          <div className="grid grid-cols-2 gap-4 mb-8">
            <button
              type="button"
              onClick={() => setRole("consumer")}
              className={`p-4 rounded-2xl border-2 text-center transition-all ${
                role === "consumer" 
                  ? "border-[var(--color-tt-leaf)] bg-[var(--color-tt-leaf)]/10" 
                  : "border-transparent bg-white hover:border-[var(--color-tt-leaf)]/30"
              }`}
            >
              <div className="font-bold text-[var(--color-tt-leaf)] mb-1">Consumer</div>
              <div className="text-xs text-[var(--color-tt-ink-soft)]">I want free samples</div>
            </button>
            <button
              type="button"
              onClick={() => setRole("business")}
              className={`p-4 rounded-2xl border-2 text-center transition-all ${
                role === "business" 
                  ? "border-[var(--color-tt-coral)] bg-[var(--color-tt-coral)]/10" 
                  : "border-transparent bg-white hover:border-[var(--color-tt-coral)]/30"
              }`}
            >
              <div className="font-bold text-[var(--color-tt-coral)] mb-1">Business</div>
              <div className="text-xs text-[var(--color-tt-ink-soft)]">I want to list products</div>
            </button>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} className="bg-white" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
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
                disabled={registerMutation.isPending}
                className={`w-full text-[var(--color-tt-cream)] rounded-full py-6 text-lg mt-4 ${
                  role === "business" 
                    ? "bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)]"
                    : "bg-[var(--color-tt-leaf)] hover:bg-[#237349]"
                }`}
              >
                {registerMutation.isPending ? "Creating account..." : "Sign Up"}
              </Button>
            </form>
          </Form>

          <p className="text-center mt-6 text-[var(--color-tt-ink-soft)]">
            Already have an account? <Link href="/login" className="text-[var(--color-tt-coral)] font-bold hover:underline">Log in</Link>
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
