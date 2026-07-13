import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useUserSession() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const sync = async () => {
      try {
        const [{ data }, { data: sessionData }] = await Promise.all([
          supabase.auth.getUser(),
          supabase.auth.getSession(),
        ]);
        if (!mounted) return;
        setUser(data.user ?? sessionData.session?.user ?? null);
        setReady(true);
      } catch {
        if (mounted) {
          setUser(null);
          setReady(true);
        }
      }
    };

    void sync();

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setReady(true);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return { user, ready, isAuthenticated: Boolean(user) };
}
