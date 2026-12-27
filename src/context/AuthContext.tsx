"use client";

import { forgetInterviews } from "@/lib/client/browser-data";
import { belongsTo } from "@/lib/client/data";
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { authErrorMessage } from "@/lib/supabase/auth-errors";
import { PASSWORD_OFFERED_KEY } from "@/lib/supabase/password-offer";
import { User, Session } from "@supabase/supabase-js";

export interface DBResume {
  id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  storage_bucket: string;
  parsed_summary?: string | null;
  truth_score?: number | null;
  verified_claims_count?: number | null;
  flagged_claims_count?: number | null;
  is_active: boolean;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: "candidate" | "interviewer" | "admin";
}

interface AuthContextType {
  user: UserProfile | null;
  supabaseUser: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: (nextPath?: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  /** Emails a link that signs the person in to choose a new password. */
  sendPasswordLink: (email: string) => Promise<{ error: string | null }>;
  /** Sets the password of the signed-in account, including accounts created with Google. */
  setPassword: (password: string) => Promise<{ error: string | null }>;
  /** Do not offer a password again after the next Google sign-in. */
  skipPassword: () => Promise<void>;
  signOut: () => Promise<void>;
  resumes: DBResume[];
  activeResume: DBResume | null;
  uploadResumePdf: (file: File) => Promise<{ success: boolean; resume?: DBResume; error?: string }>;
  selectActiveResume: (resumeId: string) => Promise<void>;
  deleteResumeRecord: (resumeId: string) => Promise<{ success: boolean; error?: string }>;
  fetchResumes: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isConfigured] = useState(() => isSupabaseConfigured());
  const [resumes, setResumes] = useState<DBResume[]>([]);
  const [activeResume, setActiveResumeState] = useState<DBResume | null>(null);

  const [supabase] = useState(() => createClient());

  const fetchUserResumes = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("resumes")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (data && !error) {
        setResumes(data);
        setActiveResumeState(data.find((r) => r.is_active) || data[0] || null);
      }
    } catch {
      // Fallback to state
    }
  }, [supabase]);

  const syncUserProfile = useCallback((sUser: User) => {
    const metadata = sUser.user_metadata || {};
    setUser({
      id: sUser.id,
      email: sUser.email || "",
      full_name: metadata.full_name || metadata.name || sUser.email?.split("@")[0] || "Candidate",
      avatar_url: metadata.avatar_url || metadata.picture || undefined,
      // Authorization roles must come from trusted server-side policy, not
      // candidate-editable auth metadata or an optional public.users mirror.
      role: "candidate",
    });
  }, []);

  // Initialize auth state
  useEffect(() => {
    let active = true;

    if (!isConfigured) {
      // Without Supabase there is no signed JWT session, so do not treat a
      // locally stored demo profile as an authenticated user.
      queueMicrotask(() => {
        if (!active) return;
        setUser(null);
        setSupabaseUser(null);
        setSession(null);
        setResumes([]);
        setActiveResumeState(null);
        setLoading(false);
      });
      return () => { active = false; };
    }

    // When configured with live Supabase:
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      belongsTo(session?.user?.id ?? null);
      setSession(session);
      if (session?.user) {
        setSupabaseUser(session.user);
        syncUserProfile(session.user);
      } else {
        setUser(null);
      }
      setLoading(false);
    }).catch(() => {
      // A failed Supabase request should not leave the app stuck in its
      // initial loading state or create an unhandled promise rejection.
      if (!active) return;
      setSession(null);
      setSupabaseUser(null);
      setUser(null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      belongsTo(session?.user?.id ?? null);
      setSession(session);
      if (session?.user) {
        setSupabaseUser(session.user);
        syncUserProfile(session.user);
      } else {
        setSupabaseUser(null);
        setUser(null);
        setResumes([]);
        setActiveResumeState(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, supabase, syncUserProfile]);

  // Only the resume page shows them, so only that page asks for them.
  const userId = user?.id;
  const fetchResumes = useCallback(async () => {
    if (userId && isConfigured) await fetchUserResumes(userId);
  }, [userId, isConfigured, fetchUserResumes]);

  const signIn = async (email: string, password: string) => {
    if (!isConfigured) {
      return { error: "Authentication is unavailable until the Supabase project URL and public key are configured." };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) return { error: authErrorMessage(error, "Failed to sign in") };
      setSession(data.session);
      if (data.user) {
        setSupabaseUser(data.user);
        syncUserProfile(data.user);
      }
      return { error: null };
    } catch (err: unknown) {
      return { error: authErrorMessage(err, "Failed to sign in") };
    }
  };

  const signInWithGoogle = async (nextPath = "/dashboard") => {
    if (!isSupabaseConfigured()) {
      return { error: "Google sign-in needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or the legacy NEXT_PUBLIC_SUPABASE_ANON_KEY)." };
    }

    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl.toString() },
      });

      return { error: error ? authErrorMessage(error, "Could not start Google sign-in.") : null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Could not start Google sign-in." };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (!isConfigured) {
      return { error: "Account creation is unavailable until the Supabase project URL and public key are configured." };
    }

    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", "/resume-analysis");
      callbackUrl.searchParams.set("flow", "signup");
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: callbackUrl.toString(),
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) return { error: authErrorMessage(error, "Failed to register") };
      // Supabase reports an existing account as a user without identities. Email its
      // owner a link to set a password, so people who joined with Google can add one.
      if (data.user && !data.session && data.user.identities?.length === 0) await sendPasswordLink(email);
      if (data.session) {
        setSession(data.session);
      }
      if (data.user && data.session) {
        setSupabaseUser(data.user);
        syncUserProfile(data.user);
      }
      return { error: null, needsEmailConfirmation: Boolean(data.user && !data.session) };
    } catch (err: unknown) {
      return { error: authErrorMessage(err, "Failed to register") };
    }
  };

  const sendPasswordLink = async (email: string) => {
    if (!isConfigured) return { error: "Authentication is not configured." };
    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", "/set-password?from=email");
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: callbackUrl.toString() });
      return { error: error ? authErrorMessage(error, "Could not send the email.") : null };
    } catch (err: unknown) {
      return { error: authErrorMessage(err, "Could not send the email.") };
    }
  };

  const setPassword = async (password: string) => {
    try {
      const { error } = await supabase.auth.updateUser({ password, data: { [PASSWORD_OFFERED_KEY]: true } });
      return { error: error ? authErrorMessage(error, "Could not save the password.") : null };
    } catch (err: unknown) {
      return { error: authErrorMessage(err, "Could not save the password.") };
    }
  };

  const skipPassword = async () => {
    // If this fails, the person is simply offered a password again next time.
    await supabase.auth.updateUser({ data: { [PASSWORD_OFFERED_KEY]: true } }).catch(() => undefined);
  };

  const signOut = async () => {
    if (isConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSupabaseUser(null);
    setSession(null);
    forgetInterviews();
  };

  // Resume files are parsed and stored server-side; accept PDF and DOCX.
  const uploadResumePdf = async (file: File) => {
    if (!file) return { success: false, error: "No file provided" };
    if (!user) return { success: false, error: "You must be logged in to upload a resume" };
    if (!isConfigured) return { success: false, error: "Resume storage requires a configured Supabase account." };
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/resumes/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) return { success: false, error: result.error || "Failed to upload resume." };
      const createdResume = result.resume as DBResume;
      setResumes((prev) => [createdResume, ...prev.map((r) => ({ ...r, is_active: false }))]);
      setActiveResumeState(createdResume);
      return { success: true, resume: createdResume };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Failed to upload resume." };
    }
  };

  const selectActiveResume = async (resumeId: string) => {
    if (isConfigured && user) {
      await supabase.from("resumes").update({ is_active: false }).eq("user_id", user.id);
      await supabase.from("resumes").update({ is_active: true }).eq("id", resumeId);
    }
    const updated = resumes.map((r) => ({
      ...r,
      is_active: r.id === resumeId,
    }));
    setResumes(updated);
    const chosen = updated.find((r) => r.id === resumeId) || null;
    setActiveResumeState(chosen);
    localStorage.setItem("interviewx_resumes", JSON.stringify(updated));
  };

  const deleteResumeRecord = async (resumeId: string) => {
    const target = resumes.find((r) => r.id === resumeId);
    if (!target) return { success: false, error: "Resume not found" };

    if (isConfigured) {
      await supabase.storage.from("resumes").remove([target.file_path]);
      await supabase.from("resumes").delete().eq("id", resumeId);
    }

    const updated = resumes.filter((r) => r.id !== resumeId);
    setResumes(updated);
    if (activeResume?.id === resumeId) {
      setActiveResumeState(updated[0] || null);
    }
    localStorage.setItem("interviewx_resumes", JSON.stringify(updated));

    return { success: true };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        supabaseUser,
        session,
        loading,
        isConfigured,
        signIn,
        signInWithGoogle,
        signUp,
        sendPasswordLink,
        setPassword,
        skipPassword,
        signOut,
        resumes,
        activeResume,
        uploadResumePdf,
        selectActiveResume,
        deleteResumeRecord,
        fetchResumes,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
