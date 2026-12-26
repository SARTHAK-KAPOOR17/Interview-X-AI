"use client";

import React, { useState } from "react";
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
  AlertTriangle,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Cpu,
  Layers,
  ShieldCheck,
  FolderOpen,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function ResumeAnalysisPage() {
  const router = useRouter();
  const { resume, setResume, loadSampleResume } = useInterview();
  const { uploadResumePdf, user, activeResume, resumes } = useAuth();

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

  const handleSimulateSample = () => {
    loadSampleResume();
    setSelectedFile("Alex_Rivera_Staff_Distributed_Eng.pdf");
    setIsScanning(true);
    setScanProgress(0);

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          return 100;
        }
        return prev + 25;
      });
    }, 200);
  };

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="cyanOnLight">STEP 1 OF 6: FORENSIC CV PARSING & STORAGE</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">Resume Ingestion & Verification Scan</h1>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            Uploaded resumes are stored in a private Supabase Storage bucket protected by PostgreSQL Row Level Security (RLS) before neural claim extraction.
          </p>
        </div>

        {/* Upload Box & Presets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Upload Dropzone */}
          <div className="md:col-span-2 space-y-4">
            <div className="relative border-2 border-dashed border-cyan-500/30 hover:border-cyan-400/60 rounded-2xl bg-[#090e23] backdrop-blur-md p-8 text-center transition-all">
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
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400 group-hover:scale-105 transition-transform">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {selectedFile ? selectedFile : "Click to select or drag and drop your resume PDF"}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Accepts PDF files up to 5 MB. Encrypted via Supabase Storage.
                  </p>
                </div>
              </label>

              {uploadError && (
                <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {uploadError}
                </div>
              )}

              {/* Instant sample button & Vault Trigger */}
              <div className="mt-6 pt-6 border-t border-slate-800 flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSimulateSample}
                  disabled={isScanning}
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1 text-cyan-400" />
                  Load Staff Systems Architect Sample CV
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setHistoryModalOpen(true)}
                >
                  <FolderOpen className="w-3.5 h-3.5 mr-1 text-cyan-400" />
                  Resume Vault ({resumes.length})
                </Button>
              </div>

              {/* Scanning status banner */}
              {isScanning && (
                <div className="mt-6 p-4 rounded-xl bg-slate-900 border border-cyan-500/40 space-y-2">
                  <div className="flex justify-between text-xs font-mono text-cyan-300">
                    <span className="flex items-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Storing to Supabase & Decomposing Claims...
                    </span>
                    <span>{scanProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Forensic Audit & Security Specs */}
          <div className="space-y-4">
            <Card className="border-cyan-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-1.5 text-cyan-300">
                  <ShieldCheck className="w-4 h-4" /> Secure Storage & RLS
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-300">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span><strong>Private Bucket:</strong> Resumes are isolated under <code>resumes/{user?.id ? user.id.slice(0, 8) : "user_id"}/*</code>.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span><strong>Row Level Security:</strong> No other candidate can query or download your document.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span><strong>Truth Map Link:</strong> Claims extracted here populate your evaluation debrief.</span>
                </div>
              </CardContent>
            </Card>

            <div className="p-4 rounded-xl bg-violet-950 border border-violet-500/30 text-xs text-slate-300 space-y-1.5">
              <div className="font-semibold text-violet-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" /> Active Candidate
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
                {user?.email || "alex.rivera@infra-horizon.io"}
              </p>
            </div>
          </div>
        </div>

        {/* Extracted Profile & Verification Preview */}
        {resume.uploaded && !isScanning && (
          <div className="space-y-6 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-cyan-400" />
                Parsed Candidate Metadata & Claim Index
              </h2>
              <Badge variant="emerald">Resume parsed · evaluation not available</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Candidate Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Candidate Profile</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400">Full Name</span>
                    <div className="text-white font-semibold text-sm">{resume.candidateName}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Current Role</span>
                    <div className="text-slate-200">{resume.currentRole}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Experience Span</span>
                    <div className="text-cyan-300 font-mono font-medium">{resume.yearsExperience} Years Industry Practice</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Contact / Email</span>
                    <div className="text-slate-300 font-mono">{user?.email || resume.email}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Verified Claims Preview */}
              <Card className="md:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Indexed Technical Claims</CardTitle>
                    <CardDescription>Prepared as targeted question probes for the interview panel.</CardDescription>
                  </div>
                  <Badge variant="cyan">{resume.topSkills.length} Core Skills</Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-2">
                    <div className="text-slate-400 font-mono text-[11px] uppercase tracking-wider">Executive CV Summary</div>
                    <p className="text-slate-200 leading-relaxed italic">
                      &quot;{resume.summary}&quot;
                    </p>
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-slate-300 block mb-2">Verified Skill Entities</span>
                    <div className="flex flex-wrap gap-2">
                      {resume.topSkills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Navigation Controls */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-300">
          <Link href="/dashboard">
            <Button variant="ghostOnLight" size="md">
              &larr; Back to Dashboard
            </Button>
          </Link>
          <Link href="/setup/role">
            <Button variant="gradient" size="lg" className="px-8">
              Proceed to Job Role Selection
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
