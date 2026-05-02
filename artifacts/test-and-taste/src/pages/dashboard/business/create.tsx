import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useCreateListing, useCreatePaymentIntent, getGetMyListingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";

const CATEGORIES = ["Food & Drink", "Beauty & Wellbeing", "Home & Garden", "Health & Nutrition", "Craft & Art", "Other"];

const step1Schema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  category: z.string().min(1, "Please select a category"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  imageUrl: z.string().url("Please enter a valid image URL").or(z.string().length(0)),
  sampleQty: z.coerce.number().int().min(1, "Must offer at least 1 sample").max(500),
});

const step2Schema = z.object({
  pickupAddress: z.string().min(5, "Please enter a full address"),
  pickupPostcode: z.string().min(3, "Please enter a valid postcode"),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;

export default function CreateListing() {
  const [step, setStep] = useState(1);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);
  const [createdListingId, setCreatedListingId] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createListing = useCreateListing();
  const createPaymentIntent = useCreatePaymentIntent();

  const form1 = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    defaultValues: { title: "", category: "", description: "", imageUrl: "", sampleQty: 10 },
  });

  const form2 = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    defaultValues: { pickupAddress: "", pickupPostcode: "" },
  });

  const handleStep1 = (values: Step1Data) => {
    setStep1Data(values);
    setStep(2);
  };

  const handleStep2 = (values: Step2Data) => {
    if (!step1Data) return;
    createListing.mutate(
      {
        data: {
          ...step1Data,
          ...values,
          imageUrl: step1Data.imageUrl || "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400",
          isDraft: true,
        },
      },
      {
        onSuccess: (listing) => {
          setCreatedListingId(listing.id);
          setStep(3);
        },
        onError: (err) => {
          form2.setError("root", { message: (err as { message?: string }).message ?? "Failed to create listing" });
        },
      }
    );
  };

  const handlePayment = () => {
    if (!createdListingId) return;
    createPaymentIntent.mutate(
      { data: { listingId: createdListingId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyListingsQueryKey() });
          setLocation("/dashboard/business");
        },
        onError: (err) => {
          console.error("Payment error:", err);
        },
      }
    );
  };

  const steps = ["Details", "Location", "Review & Pay"];

  return (
    <DashboardLayout>
      <div className="max-w-xl mx-auto">
        <div className="mb-8">
          <button onClick={() => setLocation("/dashboard/business")} className="flex items-center gap-1 text-[var(--color-tt-ink-soft)] hover:text-[var(--color-tt-ink)] mb-4 text-sm">
            <ChevronLeft size={16} /> Back to listings
          </button>
          <h1 className="font-serif text-3xl font-bold">Create New Listing</h1>
        </div>

        {/* Step indicators */}
        <div className="flex items-center gap-0 mb-10">
          {steps.map((label, i) => {
            const num = i + 1;
            const done = step > num;
            const active = step === num;
            return (
              <div key={label} className="flex items-center flex-1 last:flex-none">
                <div className={`flex items-center gap-2 ${active ? "text-[var(--color-tt-coral)]" : done ? "text-[var(--color-tt-leaf)]" : "text-[var(--color-tt-ink-soft)]"}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${active ? "border-[var(--color-tt-coral)] bg-[var(--color-tt-coral)] text-white" : done ? "border-[var(--color-tt-leaf)] bg-[var(--color-tt-leaf)] text-white" : "border-current bg-transparent"}`}>
                    {done ? <Check size={14} /> : num}
                  </div>
                  <span className="text-sm font-medium hidden sm:block">{label}</span>
                </div>
                {i < steps.length - 1 && <div className={`flex-1 h-0.5 mx-2 ${step > num ? "bg-[var(--color-tt-leaf)]" : "bg-[var(--color-tt-border)]"}`} />}
              </div>
            );
          })}
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl">
            <h2 className="font-bold text-xl mb-6">Product Details</h2>
            <Form {...form1}>
              <form onSubmit={form1.handleSubmit(handleStep1)} className="space-y-5">
                <FormField control={form1.control} name="title" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sample Title</FormLabel>
                    <FormControl><Input placeholder="e.g. Single Origin Ethiopian Espresso" {...field} className="bg-white" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form1.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <div className="flex flex-wrap gap-2">
                      {CATEGORIES.map(cat => (
                        <button key={cat} type="button" onClick={() => form1.setValue("category", cat, { shouldValidate: true })}
                          className={`px-3 py-1.5 rounded-full text-sm border transition-all ${field.value === cat ? "border-[var(--color-tt-coral)] bg-[var(--color-tt-coral)]/10 text-[var(--color-tt-coral)] font-bold" : "border-[var(--color-tt-border)] bg-white hover:border-[var(--color-tt-coral)]/40"}`}>
                          {cat}
                        </button>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form1.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea placeholder="Describe your sample — what it is, how it tastes, what makes it special..." className="bg-white resize-none" rows={4} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form1.control} name="imageUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image URL <span className="font-normal text-[var(--color-tt-ink-soft)]">(optional)</span></FormLabel>
                    <FormControl><Input placeholder="https://..." {...field} className="bg-white" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form1.control} name="sampleQty" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number of Samples</FormLabel>
                    <FormControl><Input type="number" min={1} max={500} {...field} className="bg-white" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" className="w-full bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full py-6 gap-2">
                  Next: Location <ChevronRight size={16} />
                </Button>
              </form>
            </Form>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl">
            <h2 className="font-bold text-xl mb-6">Pickup Location</h2>
            <Form {...form2}>
              <form onSubmit={form2.handleSubmit(handleStep2)} className="space-y-5">
                <FormField control={form2.control} name="pickupAddress" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Street Address</FormLabel>
                    <FormControl><Input placeholder="12 Market Street, Shoreditch" {...field} className="bg-white" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form2.control} name="pickupPostcode" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Postcode</FormLabel>
                    <FormControl><Input placeholder="EC2A 4BT" {...field} className="bg-white" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                {(form2.formState.errors as { root?: { message?: string } }).root && (
                  <div className="p-3 text-sm text-[var(--color-tt-strawberry)] bg-[var(--color-tt-strawberry)]/10 rounded-xl">
                    {(form2.formState.errors as { root?: { message?: string } }).root?.message}
                  </div>
                )}
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep(1)} className="flex-1 rounded-full gap-1">
                    <ChevronLeft size={16} /> Back
                  </Button>
                  <Button type="submit" disabled={createListing.isPending} className="flex-1 bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full gap-2">
                    {createListing.isPending ? "Saving..." : "Next: Pay"} {!createListing.isPending && <ChevronRight size={16} />}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {/* Step 3: Review & Pay */}
        {step === 3 && step1Data && (
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl">
            <h2 className="font-bold text-xl mb-6">Review & Pay</h2>
            <div className="space-y-4 mb-8">
              <div className="bg-white border border-[var(--color-tt-border)] rounded-xl p-4">
                <div className="text-sm text-[var(--color-tt-ink-soft)] mb-1">Listing</div>
                <div className="font-bold">{step1Data.title}</div>
                <div className="text-sm text-[var(--color-tt-ink-soft)]">{step1Data.category} · {step1Data.sampleQty} samples</div>
              </div>
              <div className="bg-white border border-[var(--color-tt-border)] rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm text-[var(--color-tt-ink-soft)] mb-1">Listing fee</div>
                  <div className="font-bold text-2xl">£10.00</div>
                  <div className="text-xs text-[var(--color-tt-ink-soft)]">One-time fee per listing</div>
                </div>
                <div className="text-[var(--color-tt-leaf)] font-bold text-sm bg-[var(--color-tt-leaf)]/10 px-3 py-1.5 rounded-full">
                  Go live after admin review
                </div>
              </div>
              <div className="p-4 bg-[var(--color-tt-mango)]/10 border border-[var(--color-tt-mango)]/30 rounded-xl text-sm">
                <strong>Note:</strong> Stripe payments are not configured yet. Clicking Pay will simulate payment success for development.
              </div>
            </div>
            <Button
              onClick={handlePayment}
              disabled={createPaymentIntent.isPending}
              className="w-full bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full py-6 text-lg"
            >
              {createPaymentIntent.isPending ? "Processing..." : "Pay £10 & Submit for Review"}
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
