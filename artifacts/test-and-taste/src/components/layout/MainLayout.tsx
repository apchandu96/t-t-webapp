import { ReactNode } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col relative overflow-hidden bg-[var(--color-tt-bg)] text-[var(--color-tt-ink)]">
      {/* Animated Blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] max-w-[600px] max-h-[600px] rounded-full bg-[var(--color-tt-coral)] opacity-20 filter blur-[70px] animate-float" style={{ animationDelay: '0s' }} />
        <div className="absolute top-[20%] right-[-5%] w-[40vw] h-[40vw] max-w-[500px] max-h-[500px] rounded-full bg-[var(--color-tt-mango)] opacity-20 filter blur-[70px] animate-float" style={{ animationDelay: '-4s' }} />
        <div className="absolute bottom-[-10%] left-[20%] w-[45vw] h-[45vw] max-w-[550px] max-h-[550px] rounded-full bg-[var(--color-tt-leaf)] opacity-20 filter blur-[70px] animate-float" style={{ animationDelay: '-8s' }} />
      </div>

      <header className="relative z-10 py-6 px-6 md:px-12 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-serif text-3xl font-bold tracking-tight text-[var(--color-tt-ink)]">Test & Taste</span>
        </Link>
        <nav className="flex items-center gap-4">
          <Link href="/login" className="text-[var(--color-tt-ink-soft)] hover:text-[var(--color-tt-coral)] font-medium transition-colors">
            Log in
          </Link>
          <Button asChild className="bg-[var(--color-tt-coral)] text-[var(--color-tt-cream)] hover:bg-[var(--color-tt-coral-deep)] rounded-full px-6 py-2">
            <Link href="/register">Sign up</Link>
          </Button>
        </nav>
      </header>

      <main className="flex-1 relative z-10 flex flex-col">
        {children}
      </main>

      <footer className="relative z-10 py-8 text-center text-[var(--color-tt-ink-soft)] border-t border-[var(--color-tt-border)] mt-auto">
        <p className="text-sm">© {new Date().getFullYear()} Test & Taste. All rights reserved.</p>
      </footer>
    </div>
  );
}
