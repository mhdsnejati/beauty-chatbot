import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Menu, Sparkles, UserRound, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { NAV_ITEMS } from "@/data/skincare";
import { Button } from "@/components/ui/button";
import { useUserSession } from "@/hooks/use-user-session";
import { supabase } from "@/integrations/supabase/client";

type PlatformShellProps = {
  children: ReactNode;
  padded?: boolean;
};

export function PlatformShell({ children, padded = true }: PlatformShellProps) {
  return (
    <div className="luxury-page text-foreground">
      <SiteHeader />
      <main className={padded ? "pt-24" : ""}>{children}</main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user, ready } = useUserSession();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      toast.success("Signed out successfully");
      navigate({ to: "/" });
    } catch {
      toast.error("We could not sign you out right now.");
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div className="glass-strong flex min-h-14 items-center justify-between rounded-full px-4 shadow-glass">
          <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Aura Beauty AI home">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-gradient text-primary-foreground shadow-glow">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="truncate font-display text-sm font-semibold tracking-wide sm:text-base">
              Aura Beauty AI
            </span>
          </Link>

          <nav
            className="hidden items-center gap-1 text-sm lg:flex"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-full px-3 py-2 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
                activeProps={{ className: "rounded-full bg-white/10 px-3 py-2 text-foreground" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {ready && user ? (
              <>
                <Link to="/dashboard" className="hidden sm:inline-flex">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
                  >
                    <UserRound className="mr-2 h-4 w-4" />
                    Workspace
                  </Button>
                </Link>
                <button
                  type="button"
                  className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-white/10 hover:text-foreground sm:inline-flex"
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : ready ? (
              <Link to="/auth" className="hidden sm:inline-flex">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full border-white/15 bg-white/[0.06]"
                >
                  Sign in
                </Button>
              </Link>
            ) : null}
            <Link to="/analysis" className="hidden sm:inline-flex">
              <Button
                size="sm"
                className="rounded-full bg-primary-gradient text-primary-foreground shadow-glow hover:opacity-90"
              >
                Start Analysis
              </Button>
            </Link>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-white/10 hover:text-foreground lg:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label="Toggle navigation menu"
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-3 max-w-7xl px-4 sm:px-6 lg:hidden"
          >
            <nav
              className="glass-strong grid gap-1 rounded-2xl p-3 shadow-glass"
              aria-label="Mobile navigation"
            >
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to={user ? "/dashboard" : "/auth"}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2 text-sm text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
              >
                {user ? "Workspace" : "Sign in"}
              </Link>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="section-band">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-10 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="font-display font-medium text-foreground">Aura Beauty AI</span>
          <span>Sharif University of Technology graduation project</span>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link to="/analysis" className="hover:text-foreground">
            Analysis
          </Link>
          <Link to="/ingredients" className="hover:text-foreground">
            Ingredients
          </Link>
          <Link to="/routine" className="hover:text-foreground">
            Routine
          </Link>
          <Link to="/knowledge" className="hover:text-foreground">
            Knowledge
          </Link>
          <Link to="/contact" className="hover:text-foreground">
            Contact
          </Link>
        </div>
      </div>
    </footer>
  );
}
