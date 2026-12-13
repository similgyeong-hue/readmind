"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { Session, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const syncedUserIdRef = useRef<string | null>(null);

  const syncUserProfile = useCallback(
    async (authUser: User) => {
      if (syncedUserIdRef.current === authUser.id) return;
      syncedUserIdRef.current = authUser.id;

      const metadata = authUser.user_metadata ?? {};
      const fullName =
        (metadata.full_name as string | undefined) ??
        (metadata.name as string | undefined) ??
        null;
      const avatarUrl =
        (metadata.avatar_url as string | undefined) ??
        (metadata.picture as string | undefined) ??
        null;

      const { error } = await supabase.from("users").upsert(
        {
          id: authUser.id,
          email: authUser.email ?? "",
          full_name: fullName,
          avatar_url: avatarUrl,
        },
        { onConflict: "id" }
      );

      if (error) {
        syncedUserIdRef.current = null;
        console.error("Failed to sync user profile:", error.message);
      }
    },
    [supabase]
  );

  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      const {
        data: { session: initialSession },
      } = await supabase.auth.getSession();

      if (!isMounted) return;

      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      setIsLoading(false);

      if (initialSession?.user) {
        void syncUserProfile(initialSession.user);
      }
    };

    void initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsLoading(false);

      if (nextSession?.user) {
        void syncUserProfile(nextSession.user);
      } else {
        syncedUserIdRef.current = null;
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, syncUserProfile]);

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      console.error("Google sign-in error:", error.message);
    }
  }, [supabase]);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign-out error:", error.message);
      return;
    }
    syncedUserIdRef.current = null;
    router.push("/login");
    router.refresh();
  }, [supabase, router]);

  const value = useMemo(
    () => ({
      user,
      session,
      isLoading,
      signInWithGoogle,
      signOut,
    }),
    [user, session, isLoading, signInWithGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
