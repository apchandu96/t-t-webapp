import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { MainLayout } from "@/components/layout/MainLayout";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useCreateBusinessProfile, getGetBusinessProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

const schema = z.object({
  businessName: z.string().min(2, "Business name must be at least 2 characters"),
  description: z.string().optional(),
  postcode: z.string().min(3, "Please enter a valid postcode"),
});

export default function OnboardingBusiness() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createProfile = useCreateBusinessProfile();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { businessName: "", description: "", postcode: "" },
  });

  const onSubmit = (values: z.infer<typeof schema>) => {
    createProfile.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBusinessProfileQueryKey() });
        setLocation("/dashboard/business");
      },
      onError: (err) => {
        form.setError("root", { message: (err as { message?: string }).message ?? "Failed to create profile" });
      },
    });
  };

  return (
    <MainLayout>
      <div className="flex-1 flex flex-col items-center justify-center p-6 py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="font-serif text-4xl font-bold mb-3">Set up your business</h1>
            <p className="text-[var(--color-tt-ink-soft)]">Tell us about your business so consumers can find you</p>
          </div>
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl shadow-sm relative z-10">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField
                  control={form.control}
                  name="businessName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Name</FormLabel>
                      <FormControl>
                        <Input placeholder="The Coffee Roaster" {...field} className="bg-white" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description <span className="text-[var(--color-tt-ink-soft)] font-normal">(optional)</span></FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Tell consumers what makes your business special..."
                          className="bg-white resize-none"
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="postcode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Postcode</FormLabel>
                      <FormControl>
                        <Input placeholder="EC1A 1BB" {...field} className="bg-white" />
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
                  disabled={createProfile.isPending}
                  className="w-full bg-[var(--color-tt-coral)] text-[var(--color-tt-cream)] hover:bg-[var(--color-tt-coral-deep)] rounded-full py-6 text-lg mt-2"
                >
                  {createProfile.isPending ? "Saving..." : "Continue to Dashboard"}
                </Button>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
