"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { safeNextPath } from "@/lib/safe-next-path";
import {
  Brain,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

const subscribeToLocation = (callback: () => void) => {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
};

const getOAuthError = () => new URLSearchParams(window.location.search).get("error");
const getServerOAuthError = () => null;
const getNextPath = () => safeNextPath(new URLSearchParams(window.location.search).get("next"));

const oauthErrorMessages: Record<string, string> = {
  oauth_cancelled: "Google sign-in was cancelled. You can try again or use email and password.",
  password_link_error: "This password link has expired or was already used. Request a new one, and open it in this same browser.",
  signup_link_error: "This confirmation link has expired or was already used. Try to sign in. If that does not work, create the account again to get a new link.",
  signup_other_browser: "Your email address is confirmed. Sign in to continue.",
  oauth_error: "Google sign-in could not be completed. Please try again.",
  auth_code_error: "Google sign-in could not be verified. Please try again.",
  auth_network_error: "We could not reach the sign-in service. Check your internet connection, then try again.",
  supabase_not_configured: "Supabase is not configured. Set the Supabase project URL and public publishable key, then restart the development server.",
  profile_sync_error: "Your account was authenticated, but its profile could not be saved. Please try again or contact support.",
};

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signInWithGoogle, isConfigured } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const oauthError = useSyncExternalStore(subscribeToLocation, getOAuthError, getServerOAuthError);
  const visibleError = errorMessage || (oauthError ? oauthErrorMessages[oauthError] || "Sign-in could not be completed. Please try again." : null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    const result = await signIn(email, password);
    setLoading(false);

    if (result.error) {
      setErrorMessage(result.error);
    } else {
      router.push(getNextPath());
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setGoogleLoading(true);
    const next = getNextPath();
    const result = await signInWithGoogle(next);
    if (result.error) {
      setErrorMessage(result.error);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-violet-600 p-[1px] shadow-xl shadow-cyan-500/20 mb-2">
            <div className="w-full h-full bg-[#070b1a] rounded-2xl flex items-center justify-center">
              <Brain className="w-6 h-6 text-cyan-400" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Sign in to InterviewX AI</h1>
          <p className="text-xs text-slate-600">
            Sign in securely to continue your interview practice
          </p>
        </div>

        {/* Card */}
        <Card className="border-cyan-500/30 bg-[#090e24]/90 backdrop-blur-xl shadow-2xl">
          <CardContent className="pt-6">
            <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-900 p-1" aria-label="Account access">
              <Link href="/login" aria-current="page" className="rounded-lg bg-cyan-500 px-3 py-2 text-center text-sm font-semibold text-slate-950">Sign in</Link>
              <Link href="/register" className="rounded-lg px-3 py-2 text-center text-sm font-medium text-slate-300 hover:bg-slate-800">Create account</Link>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {visibleError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{visibleError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
                  <span>Email address</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="candidate@company.io"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
                  <span>Password</span>
                  <Link href="/set-password" className="font-normal text-cyan-400 hover:underline">Forgot or never set a password?</Link>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full pl-9 pr-11 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                  <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true"><div className="w-full border-t border-slate-700" /></div>
                <div className="relative flex justify-center"><span className="bg-[#090e24] px-3 text-[10px] text-slate-500">or sign in with</span></div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={loading || googleLoading}
                onClick={() => void handleGoogleSignIn()}
                className="w-full h-11 border-slate-700 bg-slate-900/80 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {googleLoading ? (
                  <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />Connecting to Google...</span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-4 w-4">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.88c-.58 2.96-2.26 5.47-4.73 7.16l7.65 5.93c4.47-4.13 7.18-10.2 7.18-17.56Z" />
                      <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.65-5.93C30.13 37.82 27.3 38.75 24 38.75c-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
                    </svg>
                    Continue with Google
                  </span>
                )}
              </Button>
              {!isConfigured && <p className="text-center text-[11px] text-amber-300">Configure the Supabase project URL and public publishable key to enable email and Google authentication.</p>}

              <Button
                type="submit"
                variant="gradient"
                size="md"
                disabled={loading || googleLoading}
                className="w-full h-11 text-sm font-semibold mt-2 shadow-lg shadow-cyan-500/25"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    Authenticating Session...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Enter Candidate Portal
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </Button>

            </form>
          </CardContent>
        </Card>

        {/* Register Footer Link */}
        <div className="text-center text-xs text-slate-600">
          New to InterviewX AI?{" "}
          <Link href="/register" className="text-cyan-400 hover:underline font-semibold">
            Create Profile &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
