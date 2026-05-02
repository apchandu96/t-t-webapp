import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetListings, getGetListingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin } from "lucide-react";

const CATEGORIES = ["All", "Food & Drink", "Beauty & Wellbeing", "Home & Garden", "Health & Nutrition", "Craft & Art", "Other"];

export default function ConsumerDiscover() {
  const [postcode, setPostcode] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchPostcode, setSearchPostcode] = useState("");

  const { data, isLoading } = useGetListings(
    {
      ...(searchPostcode ? { postcode: searchPostcode } : {}),
      ...(activeCategory !== "All" ? { category: activeCategory } : {}),
    },
    {
      query: {
        queryKey: getGetListingsQueryKey({
          ...(searchPostcode ? { postcode: searchPostcode } : {}),
          ...(activeCategory !== "All" ? { category: activeCategory } : {}),
        }),
      },
    }
  );

  const listings = data?.listings ?? [];

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">Discover Samples</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-6">Find free samples from local businesses near you</p>

      {/* Search */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-tt-ink-soft)]" />
          <Input
            value={postcode}
            onChange={(e) => setPostcode(e.target.value.toUpperCase())}
            placeholder="Enter postcode (e.g. EC1A)"
            className="pl-9 bg-white rounded-xl"
            onKeyDown={(e) => e.key === "Enter" && setSearchPostcode(postcode)}
          />
        </div>
        <Button onClick={() => setSearchPostcode(postcode)} className="bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-xl gap-2">
          <Search size={16} /> Search
        </Button>
        {searchPostcode && (
          <Button variant="outline" onClick={() => { setPostcode(""); setSearchPostcode(""); }} className="rounded-xl">
            Clear
          </Button>
        )}
      </div>

      {/* Category chips */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap border transition-all flex-shrink-0 ${
              activeCategory === cat
                ? "border-[var(--color-tt-coral)] bg-[var(--color-tt-coral)]/10 text-[var(--color-tt-coral)] font-bold"
                : "border-[var(--color-tt-border)] bg-white hover:border-[var(--color-tt-coral)]/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-56 rounded-2xl" />)}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-20 bg-[var(--color-tt-surface)] rounded-2xl border border-[var(--color-tt-border)]">
          <h3 className="font-serif text-2xl font-bold mb-3">No samples found</h3>
          <p className="text-[var(--color-tt-ink-soft)]">
            {searchPostcode ? `No listings near ${searchPostcode}. Try a different postcode.` : "No samples available right now. Check back soon!"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((listing) => {
            const remaining = listing.sampleQty - listing.claimedCount;
            return (
              <Link key={listing.id} href={`/dashboard/consumer/listings/${listing.id}`}>
                <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-2xl overflow-hidden hover:border-[var(--color-tt-coral)]/40 hover:-translate-y-1 transition-all cursor-pointer group">
                  <div className="h-40 bg-[var(--color-tt-surface-2)] overflow-hidden">
                    <img
                      src={listing.imageUrl || "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400"}
                      alt={listing.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400"; }}
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-bold leading-tight">{listing.title}</h3>
                      <span className="text-xs bg-[var(--color-tt-mango)]/20 text-[#9B6A00] px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 font-bold">{remaining} left</span>
                    </div>
                    <p className="text-xs text-[var(--color-tt-coral)] font-medium mb-2">{listing.businessName}</p>
                    <p className="text-xs text-[var(--color-tt-ink-soft)] line-clamp-2 mb-3">{listing.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-[var(--color-tt-ink-soft)]">
                        <MapPin size={11} />
                        <span>{listing.pickupPostcode}</span>
                        <span className="mx-1">·</span>
                        <span>{listing.category}</span>
                      </div>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${listing.pickupAddress}, ${listing.pickupPostcode}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs text-[var(--color-tt-coral)] hover:underline font-medium flex items-center gap-0.5 flex-shrink-0"
                      >
                        Directions ↗
                      </a>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
