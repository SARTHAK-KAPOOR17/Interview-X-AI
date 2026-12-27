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
      <div className="relative w-full max-w-2xl rounded-3xl bg-panel border border-beam/40 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-glow border border-beam/40 flex items-center justify-center text-beam">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                User Resume Vault & Version History
                <Badge variant="beam">{resumes.length} In Vault</Badge>
              </h2>
              <p className="text-xs text-faint font-mono">
                Storage: <span className="text-beam">resumes/{user?.id ? user.id.slice(0, 8) + "..." : "vault"}</span> (Protected by RLS)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-faint hover:text-ink hover:bg-raised transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resumes List */}
        <div className="space-y-3">
          {resumes.length === 0 ? (
            <div className="p-8 rounded-2xl bg-panel border border-line text-center space-y-2">
              <UploadCloud className="w-8 h-8 text-faint mx-auto" />
              <div className="text-sm font-semibold text-soft">No Resumes in Secure Vault</div>
              <p className="text-xs text-faint max-w-xs mx-auto">
                Upload a PDF resume from the analysis page and it will appear here.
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
                      ? "bg-glow border-beam ring-1 ring-beam/40 shadow-lg "
                      : "bg-panel/60 border-line hover:border-line"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink text-sm truncate max-w-xs sm:max-w-md">
                        {item.file_name}
                      </span>
                      {isActive && <Badge variant="emerald">In use</Badge>}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-faint font-mono">
                      <span>{(item.file_size / 1024).toFixed(1)} KB</span>
                      <span>•</span>
                      <span className="text-faint">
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
                      className="text-xs text-bad hover:text-bad hover:bg-bad/12"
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
        <div className="p-3.5 rounded-xl bg-well/80 border border-line flex items-center gap-2.5 text-xs text-faint">
          <ShieldCheck className="w-4 h-4 text-good shrink-0" />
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
