import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function Home() {
  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-6 py-20 flex flex-col items-center text-center">
        <h1 className="font-serif text-5xl md:text-7xl font-bold tracking-tight mb-6">
          Discover hidden gems <br />
          <span className="text-[var(--color-tt-coral)] font-accent font-normal text-6xl md:text-8xl block mt-2">in your neighborhood</span>
        </h1>
        <p className="text-xl md:text-2xl text-[var(--color-tt-ink-soft)] max-w-2xl mb-12 leading-relaxed">
          Test & Taste connects you with local artisan businesses offering free product samples. Claim, visit, and discover your new favorite spots.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Button asChild className="bg-[var(--color-tt-leaf)] hover:bg-[#237349] text-white rounded-full px-8 py-6 text-lg">
            <Link href="/register">I want free samples</Link>
          </Button>
          <Button asChild variant="outline" className="border-[var(--color-tt-coral)] text-[var(--color-tt-coral)] hover:bg-[var(--color-tt-surface-2)] rounded-full px-8 py-6 text-lg">
            <Link href="/register">I have a business</Link>
          </Button>
        </div>

        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 text-left w-full">
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl shadow-sm">
            <div className="w-12 h-12 bg-[var(--color-tt-mango)]/20 text-[var(--color-tt-mango)] rounded-full flex items-center justify-center mb-6 text-2xl font-bold">1</div>
            <h3 className="font-serif text-2xl font-bold mb-3">Discover</h3>
            <p className="text-[var(--color-tt-ink-soft)]">Find exciting local businesses offering free samples near you.</p>
          </div>
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl shadow-sm">
            <div className="w-12 h-12 bg-[var(--color-tt-coral)]/20 text-[var(--color-tt-coral)] rounded-full flex items-center justify-center mb-6 text-2xl font-bold">2</div>
            <h3 className="font-serif text-2xl font-bold mb-3">Claim</h3>
            <p className="text-[var(--color-tt-ink-soft)]">Reserve your sample instantly. Limited quantities available!</p>
          </div>
          <div className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] p-8 rounded-2xl shadow-sm">
            <div className="w-12 h-12 bg-[var(--color-tt-leaf)]/20 text-[var(--color-tt-leaf)] rounded-full flex items-center justify-center mb-6 text-2xl font-bold">3</div>
            <h3 className="font-serif text-2xl font-bold mb-3">Taste</h3>
            <p className="text-[var(--color-tt-ink-soft)]">Visit the business, scan your code, and enjoy your free sample.</p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
