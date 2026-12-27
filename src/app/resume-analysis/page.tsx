"use client";

import { Busy } from "@/components/ui/Skeleton";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview } from "@/context/InterviewContext";
import { useAuth } from "@/context/AuthContext";
import SetupStepper from "@/components/SetupStepper";
import ResumeHistoryModal from "@/components/ResumeHistoryModal";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Cpu,
  ShieldCheck,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function ResumeAnalysisPage() {
  const router = useRouter();
  const { resume, setResume } = useInterview();
  const { uploadResumePdf, user, resumes, fetchResumes } = useAuth();
  useEffect(() => { void fetchResumes(); }, [fetchResumes]);

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(100);
  const [selectedFile, setSelectedFile] = useState<string | null>(resume.fileName);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileUpload = async (file: File) => {
    setSelectedFile(file.name);
    setUploadError(null);
    setIsScanning(true);
    setScanProgress(15);

    // Simulated parsing progress while uploading to Supabase storage
    const interval = setInterval(() => {
      setScanProgress((prev) => (prev < 80 ? prev + 20 : prev));
    }, 200);

    const uploadRes = await uploadResumePdf(file);
    clearInterval(interval);

    if (!uploadRes.success) {
      setIsScanning(false);
      setUploadError(uploadRes.error || "Failed to upload resume to secure storage");
      return;
    }

    setScanProgress(100);
    setTimeout(() => {
      setIsScanning(false);
      setResume({
        ...resume,
        uploaded: true,
        fileName: file.name,
        truthScore: uploadRes.resume?.truth_score ?? 0,
        verifiedClaims: uploadRes.resume?.verified_claims_count ?? 0,
        questionableClaims: uploadRes.resume?.flagged_claims_count ?? 0,
        summary: uploadRes.resume?.parsed_summary || "",
      });
    }, 400);
  };

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="text-3xl font-extrabold text-ink">Upload your resume</h1>
          <p className="text-sm text-soft max-w-2xl mx-auto">
            Your resume is stored privately, so no other user can open it. The interviewer uses it to ask about your own work.
          </p>
        </div>

        {/* Upload Box & Presets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Upload Dropzone */}
          <div className="md:col-span-2 space-y-4">
            <div className="relative border-2 border-dashed border-beam/40 hover:border-beam/40 rounded-2xl bg-panel backdrop-blur-md p-8 text-center transition-all">
              <input
                type="file"
                id="resume-file"
                className="hidden"
                accept=".pdf,application/pdf"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />
              <label htmlFor="resume-file" className="cursor-pointer block space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-glow border border-beam/40 flex items-center justify-center mx-auto text-beam group-hover:scale-105 transition-transform">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-ink">
                    {selectedFile ? selectedFile : "Click to select or drag and drop your resume PDF"}
                  </h3>
                  <p className="text-xs text-faint mt-1">
                    PDF, up to 5 MB
                  </p>
                </div>
              </label>

              {uploadError && (
                <div className="mt-4 p-3 rounded-xl bg-bad/12 border border-bad/40 text-bad text-xs">
                  {uploadError}
                </div>
              )}

              {/* Instant sample button & Vault Trigger */}
              <div className="mt-6 pt-6 border-t border-line flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setHistoryModalOpen(true)}
                >
                  <FolderOpen className="w-3.5 h-3.5 mr-1 text-beam" />
                  Saved resumes ({resumes.length})
                </Button>
              </div>

              {/* Scanning status banner */}
              {isScanning && (
                <div className="mt-6 p-4 rounded-xl bg-panel border border-beam/40 space-y-2">
                  <div className="flex justify-between text-xs font-mono text-beam">
                    <span className="flex items-center gap-2">
                      <Busy /> Saving and reading your resume...
                    </span>
                    <span>{scanProgress}%</span>
                  </div>
                  <div className="w-full bg-well h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-lamp transition-all duration-300"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Forensic Audit & Security Specs */}
          <div className="space-y-4">
            <Card className="border-beam/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-1.5 text-beam">
                  <ShieldCheck className="w-4 h-4" /> Who can see it
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-soft">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-good mt-0.5 shrink-0" />
                  <span><strong>Only you.</strong> The database itself refuses everyone else.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-good mt-0.5 shrink-0" />
                  <span><strong>You can delete it.</strong> Open your saved resumes to remove one.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-good mt-0.5 shrink-0" />
                  <span><strong>Used for one thing.</strong> Questions about your work, and a comparison of your skills with your answers.</span>
                </div>
              </CardContent>
            </Card>

            <div className="p-4 rounded-xl bg-glow border border-beam/40 text-xs text-soft space-y-1.5">
              <div className="font-semibold text-beam flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" /> Signed in as
              </div>
              <p className="text-[11px] text-faint leading-relaxed font-mono">
                {user?.email || "Not signed in"}
              </p>
            </div>
          </div>
        </div>

        {/* Summary read from the uploaded resume */}
        {resume.uploaded && !isScanning && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><FileText className="w-5 h-5 text-beam" /> {resume.fileName}</CardTitle>
              <CardDescription>Your resume is saved. Its skills are compared with your answers after an interview, in the resume truth map.</CardDescription>
            </CardHeader>
            {resume.summary && <CardContent><p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{resume.summary}</p></CardContent>}
          </Card>
        )}

        {/* Navigation Controls */}
        <div className="flex items-center justify-between pt-6 border-t border-edge">
          <Link href="/dashboard">
            <Button variant="ghost" size="md">
              &larr; Back to Dashboard
            </Button>
          </Link>
          <Link href="/setup/role">
            <Button variant="gradient" size="lg" className="px-8">
              Choose a role
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Resume Vault Modal */}
      <ResumeHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
      />
    </div>
  );
}
