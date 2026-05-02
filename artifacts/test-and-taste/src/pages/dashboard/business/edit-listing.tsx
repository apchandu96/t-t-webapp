import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useGetListing, getGetListingQueryKey, useUpdateListing, getGetMyListingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { ChevronLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const CATEGORIES = ["Food & Drink", "Beauty & Wellbeing", "Home & Garden", "Health & Nutrition", "Craft & Art", "Other"];

const schema = z.object({
  title: z.string().min(3),
  category: z.string().min(1),
  description: z.string().min(20),
  imageUrl: z.string().url().or(z.string().length(0)),
  sampleQty: z.coerce.number().int().min(1).max(500),
  pickupAddress: z.string().min(5),
  pickupPostcode: z.string().min(3),
});

export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: listing, isLoading } = useGetListing(id, { query: { enabled: !!id, queryKey: getGetListingQueryKey(id) } });
  const updateListing = useUpdateListing();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", category: "", description: "", imageUrl: "", sampleQty: 10, pickupAddress: "", pickupPostcode: "" },
  });

  useEffect(() => {
    if (listing) {
      form.reset({
        title: listing.title,
        category: listing.category,
        description: listing.description,
        imageUrl: listing.imageUrl ?? "",
        sampleQty: listing.sampleQty,
        pickupAddress: listing.pickupAddress,
        pickupPostcode: listing.pickupPostcode,
      });
    }
  }, [listing, form]);

  const onSubmit = (values: z.infer<typeof schema>) => {
    updateListing.mutate(
      { id, data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyListingsQueryKey() });
          setLocation("/dashboard/business");
        },
        onError: (err) => {
          form.setError("root", { message: (err as { message?: string }).message ?? "Failed to update listing" });
        },
      }
    );
  };

  return (
    <DashboardLayout>
      <div className="max-w-xl mx-auto">
        <button onClick={() => setLocation("/dashboard/business")} className="flex items-center gap-1 text-[var(--color-tt-ink-soft)] hover:text-[var(--color-tt-ink)] mb-6 text-sm">
          <ChevronLeft size={16} /> Back to listings
        </button>
        <h1 className="font-serif text-3xl font-bold mb-8">Edit Listing</h1>

        {isLoading ? (
          <div className="space-y-4"><Skeleton className="h-12 rounded-xl" /><Skeleton className="h-12 rounded-xl" /><Skeleton className="h-24 rounded-xl" /></div>
        ) : (
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField control={form.control} name="title" render={({ field }) => (
                  <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} className="bg-white" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <div className="flex flex-wrap gap-2">
                      {CATEGORIES.map(cat => (
                        <button key={cat} type="button" onClick={() => form.setValue("category", cat, { shouldValidate: true })}
                          className={`px-3 py-1.5 rounded-full text-sm border transition-all ${field.value === cat ? "border-[var(--color-tt-coral)] bg-[var(--color-tt-coral)]/10 text-[var(--color-tt-coral)] font-bold" : "border-[var(--color-tt-border)] bg-white hover:border-[var(--color-tt-coral)]/40"}`}>
                          {cat}
                        </button>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea className="bg-white resize-none" rows={4} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="imageUrl" render={({ field }) => (
                  <FormItem><FormLabel>Image URL</FormLabel><FormControl><Input {...field} className="bg-white" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="sampleQty" render={({ field }) => (
                  <FormItem><FormLabel>Sample Quantity</FormLabel><FormControl><Input type="number" min={1} max={500} {...field} className="bg-white" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="pickupAddress" render={({ field }) => (
                  <FormItem><FormLabel>Pickup Address</FormLabel><FormControl><Input {...field} className="bg-white" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="pickupPostcode" render={({ field }) => (
                  <FormItem><FormLabel>Postcode</FormLabel><FormControl><Input {...field} className="bg-white" /></FormControl><FormMessage /></FormItem>
                )} />
                {(form.formState.errors as { root?: { message?: string } }).root && (
                  <div className="p-3 text-sm text-[var(--color-tt-strawberry)] bg-[var(--color-tt-strawberry)]/10 rounded-xl">
                    {(form.formState.errors as { root?: { message?: string } }).root?.message}
                  </div>
                )}
                <Button type="submit" disabled={updateListing.isPending} className="w-full bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full py-6">
                  {updateListing.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </Form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
