"use client";

import React, { useState } from "react";
import { useAuth, DBResume } from "@/context/AuthContext";
import { useInterview } from "@/context/InterviewContext";
import {
  FileText,
  CheckCircle2,
  Trash2,
  UploadCloud,
  ShieldCheck,
  Clock,
  X,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function ResumeHistoryModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { resumes, activeResume, selectActiveResume, deleteResumeRecord, user } = useAuth();
  const { setResume, resume: currentContextResume } = useInterview();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSelect = async (r: DBResume) => {
    await selectActiveResume(r.id);
    setResume({
      ...currentContextResume,
      fileName: r.file_name,
      truthScore: r.truth_score ?? 0,
      verifiedClaims: r.verified_claims_count ?? 0,
      questionableClaims: r.flagged_claims_count ?? 0,
      summary: r.parsed_summary || currentContextResume.summary,
    });
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await deleteResumeRecord(id);
    setDeletingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#090e24] border border-cyan-500/30 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                User Resume Vault & Version History
                <Badge variant="cyan">{resumes.length} In Vault</Badge>
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Storage: <span className="text-cyan-300">resumes/{user?.id ? user.id.slice(0, 8) + "..." : "vault"}</span> (Protected by RLS)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resumes List */}
        <div className="space-y-3">
          {resumes.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center space-y-2">
              <UploadCloud className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-sm font-semibold text-slate-300">No Resumes in Secure Vault</div>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Upload a PDF resume from the analysis page to begin forensic CV truth-mapping.
              </p>
            </div>
          ) : (
            resumes.map((item) => {
              const isActive = activeResume?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    isActive
                      ? "bg-cyan-950/30 border-cyan-400 ring-1 ring-cyan-400/40 shadow-lg shadow-cyan-950/50"
                      : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm truncate max-w-xs sm:max-w-md">
                        {item.file_name}
                      </span>
                      {isActive && <Badge variant="emerald">ACTIVE FOR SIMULATION</Badge>}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>{(item.file_size / 1024).toFixed(1)} KB</span>
                      <span>•</span>
                      <span className="text-cyan-300 font-semibold">{typeof item.truth_score === "number" ? `Truth: ${item.truth_score}%` : "No evaluation"}</span>
                      <span>•</span>
                      <span className="text-emerald-400">{item.verified_claims_count ?? "—"} Verified</span>
                      <span>•</span>
                      <span className="text-slate-500">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    {!isActive && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                        onClick={() => handleSelect(item)}
                      >
                        Set as Active
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/30"
                      onClick={() => handleDelete(item.id)}
                      disabled={deletingId === item.id || resumes.length <= 1}
                      title={resumes.length <= 1 ? "At least one resume must remain in vault" : "Delete resume"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Security Notice */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-2.5 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Resumes are stored in a private Supabase Storage bucket with strict Row Level Security. Cross-tenant reads are permanently blocked at the PostgreSQL database level.
          </span>
        </div>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <Button variant="secondary" size="md" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
