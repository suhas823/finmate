import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Result = { error: { message: string } | null; needsConfirmation: boolean };

type AuthCtx = {
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<Result>;
  signIn: (email: string, password: string) => Promise<Result>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  session: null,
  loading: true,
  signUp: async () => ({ error: null, needsConfirmation: false }),
  signIn: async () => ({ error: null, needsConfirmation: false }),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string): Promise<Result> => {
    if (!supabase) return { error: { message: "Supabase not configured" }, needsConfirmation: false };
    const { data, error } = await supabase.auth.signUp({ email, password });
    // When email confirmation is ON, signUp succeeds but no session is created.
    return { error: error ? { message: error.message } : null, needsConfirmation: !error && !data.session };
  };

  const signIn = async (email: string, password: string): Promise<Result> => {
    if (!supabase) return { error: { message: "Supabase not configured" }, needsConfirmation: false };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? { message: error.message } : null, needsConfirmation: false };
  };

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
  };

  return <Ctx.Provider value={{ session, loading, signUp, signIn, signOut }}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(Ctx);
