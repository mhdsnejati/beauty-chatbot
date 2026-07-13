import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { LoaderCircle } from "lucide-react";
import { useUserSession } from "@/hooks/use-user-session";

export function AuthGate({ children }: { children: ReactNode }) {
  const { ready, isAuthenticated } = useUserSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !isAuthenticated) navigate({ to: "/auth" });
  }, [isAuthenticated, navigate, ready]);

  if (!ready || !isAuthenticated) {
    return (
      <div
        className="flex min-h-[52vh] items-center justify-center"
        role="status"
        aria-live="polite"
      >
        <LoaderCircle className="h-6 w-6 animate-spin text-primary" />
        <span className="sr-only">Checking your secure session</span>
      </div>
    );
  }

  return <>{children}</>;
}
