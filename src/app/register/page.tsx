"use client";

import { Busy } from "@/components/ui/Skeleton";
import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  Brain,
  User,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useRefusal } from "@/components/ui/useRefusal";
import { Card, CardContent } from "@/components/ui/Card";

export default function RegisterPage() {
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);

    const result = await signUp(email, password, fullName);
    setLoading(false);

    if (result.error) {
      setErrorMessage(result.error);
    } else if (result.needsEmailConfirmation) {
      setSuccessMessage("Check your email and open the link to finish. If you already joined with Google, you can also continue with Google and set your password there.");
    } else {
      // A full load. The router may have prepared these pages while nobody was signed in, and would show the sign-in page again.
      window.location.assign("/resume-analysis");
    }
  };

  const card = useRefusal(errorMessage);
  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Create your InterviewX account</h1>
          <p className="text-xs text-soft">
            Create an account to save your interview practice
          </p>
        </div>

        {/* Card */}
        <div ref={card}><Card className="shadow-2xl shadow-shade">
          <CardContent className="pt-6">
            <div className="mb-5 grid grid-cols-2 rounded-xl bg-panel p-1" aria-label="Account access">
              <Link href="/login" className="rounded-lg px-3 py-2 text-center text-sm font-medium text-soft hover:bg-raised">Sign in</Link>
              <Link href="/register" aria-current="page" className="rounded-lg bg-lamp px-3 py-2 text-center text-sm font-semibold text-night">Create account</Link>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div className="p-3 rounded-xl bg-bad/12 border border-bad/40 text-bad text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-bad" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {successMessage && (
                <div role="status" className="p-3 rounded-xl bg-good/12 border border-good/40 text-good text-xs">
                  {successMessage}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-soft">Full Legal / Professional Name</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Elena Rostova"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-panel border border-line text-sm text-ink focus:outline-none focus:border-beam transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-soft">Candidate Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-panel border border-line text-sm text-ink focus:outline-none focus:border-beam transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-soft">Master Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-11 py-2.5 rounded-xl bg-panel border border-line text-sm text-ink focus:outline-none focus:border-beam transition-colors"
                  />
                  <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-beam">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-panel/60 border border-line text-[11px] text-faint space-y-1">
                <div className="flex items-center gap-1.5 text-beam font-semibold font-mono">
                  <ShieldCheck className="w-3.5 h-3.5" /> Private by default
                </div>
                <div>Other users cannot see your resume or your interview reports.</div>
              </div>

              <Button
                type="submit"
                variant="gradient"
                size="md"
                disabled={loading}
                className="w-full h-11 text-sm font-semibold mt-2 shadow-lg "
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Busy />
                    Provisioning Account & RLS...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Create Profile & Start Simulation
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </Button>
            </form>
          </CardContent>
        </Card></div>

        {/* Login Link */}
        <div className="text-center text-xs text-faint">
          Already registered as a candidate?{" "}
          <Link href="/login" className="text-beam hover:underline font-semibold">
            Sign In &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
