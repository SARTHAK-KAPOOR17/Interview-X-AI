"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { InterviewPlan } from "@/lib/planning/planner-engine";

export interface CandidateResume {
  uploaded: boolean;
  fileName: string;
  candidateName: string;
  currentRole: string;
  yearsExperience: number;
  email: string;
  topSkills: string[];
  verifiedClaims: number;
  questionableClaims: number;
  truthScore: number;
  summary: string;
}

export interface JobRole {
  id: string;
  title: string;
  track: string;
  difficulty: "Hard" | "Extreme" | "Principal";
  demand: string;
  description: string;
  competencies: string[];
  techStack: string[];
}

export interface ExperienceLevel {
  id: string;
  title: string;
  years: string;
  scrutinyLevel: string;
  scope: string;
  challengeFocus: string;
}

export interface SalaryPackage {
  id: string;
  bracket: string;
  tierName: string;
  pressureLevel: string;
  expectations: string;
}

export interface InterviewDuration {
  id: string;
  title: string;
  minutes: 20 | 30 | 40 | 45 | 50 | 60;
  format: string;
  description: string;
  breakdown: { stage: string; duration: string }[];
}

export type InterviewMode = "technical" | "system-design";
export type InterviewDifficulty = "Standard" | "Advanced" | "Extreme" | "Principal";

export interface CrisisStatus {
  incidentTitle: string;
  resolved: boolean;
  actionsTaken: string[];
  stressScore: number;
  mitigationTimeSec: number;
}

export interface PanelMember {
  id: string;
  name: string;
  role: string;
  persona: string;
  focus: string;
  style: string;
  avatarBg: string;
  accentColor: string;
}

interface InterviewContextType {
  resume: CandidateResume;
  setResume: (resume: CandidateResume) => void;
  loadSampleResume: () => void;
  selectedRole: JobRole;
  setSelectedRole: (role: JobRole) => void;
  selectedExperience: ExperienceLevel;
  setSelectedExperience: (exp: ExperienceLevel) => void;
  selectedSalary: SalaryPackage;
  setSelectedSalary: (pkg: SalaryPackage) => void;
  selectedDuration: InterviewDuration;
  setSelectedDuration: (dur: InterviewDuration) => void;
  selectedInterviewMode: InterviewMode;
  setSelectedInterviewMode: (mode: InterviewMode) => void;
  selectedDifficulty: InterviewDifficulty;
  setSelectedDifficulty: (difficulty: InterviewDifficulty) => void;
  panel: PanelMember[];
  crisisStatus: {
    incidentTitle: string;
    resolved: boolean;
    actionsTaken: string[];
    stressScore: number;
    mitigationTimeSec: number;
  };
  setCrisisStatus: React.Dispatch<React.SetStateAction<CrisisStatus>>;
  activePlan: InterviewPlan | null;
  setActivePlan: (plan: InterviewPlan | null) => void;
  generatePlan: () => Promise<InterviewPlan | null>;
  isGeneratingPlan: boolean;
  resetToDefaults: () => void;
}

const defaultResume: CandidateResume = {
  uploaded: false,
  fileName: "",
  candidateName: "",
  currentRole: "",
  yearsExperience: 0,
  email: "",
  topSkills: [],
  verifiedClaims: 0,
  questionableClaims: 0,
  truthScore: 0,
  summary: "",
};

// All 10 Required Role Competency Maps
export const AVAILABLE_ROLES: JobRole[] = [
  {
    id: "backend",
    title: "Backend Engineer / Architect",
    track: "Backend & Distributed Systems",
    difficulty: "Principal",
    demand: "Top 1% Tier",
    description: "Design fault-tolerant high-throughput event loops, consensus engines, and multi-region data replication meshes.",
    competencies: ["Consensus Algorithms (Raft/Paxos)", "Kafka / Redpanda Streaming", "Partitioning & Sharding", "Observability & Latency Optimization"],
    techStack: ["Go", "Rust", "Kafka", "PostgreSQL", "etcd", "eBPF"],
  },
  {
    id: "full-stack",
    title: "Full Stack Architect",
    track: "Full Stack & Web",
    difficulty: "Extreme",
    demand: "High Demand",
    description: "Architect high-performance client-server applications, realtime websockets, edge rendering, and secure APIs.",
    competencies: ["Next.js App Router / RSC", "State Sync & WebSockets", "GraphQL / REST API Federation", "Web Security & Performance"],
    techStack: ["TypeScript", "Next.js", "Node.js", "Redis", "Tailwind", "Docker"],
  },
  {
    id: "frontend",
    title: "Frontend Architect",
    track: "UI & Browser Architecture",
    difficulty: "Hard",
    demand: "High Demand",
    description: "Advanced browser internals, render tree pipeline, state machines, design systems, and extreme Core Web Vitals optimization.",
    competencies: ["Core Web Vitals (INP/LCP/CLS)", "State Machines & Signals", "Browser Compositor Internals", "Accessible Design Systems"],
    techStack: ["TypeScript", "React", "Next.js", "Web Workers", "WebSockets", "Tailwind"],
  },
  {
    id: "java",
    title: "Java Systems Architect",
    track: "Enterprise JVM & High-Performance Java",
    difficulty: "Principal",
    demand: "High Demand",
    description: "JVM internal memory model, garbage collection mechanics (ZGC/Shenandoah), Project Loom virtual threads, and Spring Boot at scale.",
    competencies: ["JVM JMM & Bytecode", "Low-Latency GC (ZGC/Shenandoah)", "Project Loom Virtual Threads", "Spring Boot & WebFlux"],
    techStack: ["Java 21+", "Spring Boot", "Netty", "PostgreSQL", "Kafka", "Docker"],
  },
  {
    id: "android",
    title: "Android Systems Engineer",
    track: "Mobile Systems & Android OS",
    difficulty: "Extreme",
    demand: "Selective",
    description: "Jetpack Compose compiler internals, Kotlin Coroutines & Flow, memory leak mitigation, Android Binder IPC, and offline-first persistence.",
    competencies: ["Compose Recomposition Optimization", "Coroutines & Reactive StateFlow", "Binder IPC & AIDL", "ANR & Memory Profiling"],
    techStack: ["Kotlin", "Jetpack Compose", "Coroutines", "Room", "Hilt", "NDK"],
  },
  {
    id: "ios",
    title: "iOS Platform Architect",
    track: "Mobile Systems & Apple Platforms",
    difficulty: "Extreme",
    demand: "Selective",
    description: "Swift concurrency actors, ARC memory management, SwiftUI view tree diffing, CoreData/SwiftData concurrency, and Metal/CoreAnimation.",
    competencies: ["Swift 6 Actors & Sendable", "ARC & Memory Retain Cycles", "SwiftUI PreferenceKeys & Layout", "Instruments Profiling"],
    techStack: ["Swift", "SwiftUI", "Combine", "CoreData", "Metal", "XCTest"],
  },
  {
    id: "ai-ml",
    title: "AI / ML Systems Engineer",
    track: "AI & High-Performance Infrastructure",
    difficulty: "Principal",
    demand: "Critical Urgent",
    description: "Build low-latency LLM inference pipelines, GPU cluster scheduling, vector retrieval systems, and RAG architectures.",
    competencies: ["GPU Memory Optimization", "vLLM & TensorRT-LLM", "Vector DB Indexing (HNSW)", "Fine-Tuning & Quantization"],
    techStack: ["Python", "PyTorch", "CUDA", "vLLM", "Qdrant", "Kubeflow"],
  },
  {
    id: "devops",
    title: "DevOps & SRE Platform Architect",
    track: "Platform Engineering & SRE",
    difficulty: "Extreme",
    demand: "High Demand",
    description: "Kubernetes custom operators, GitOps controllers, eBPF networking, multi-cloud disaster recovery, and automated incident triage.",
    competencies: ["Kubernetes Operator Pattern", "Terraform & Pulumi IaC", "eBPF & Cilium CNI Networking", "Chaos Engineering & SRE"],
    techStack: ["Kubernetes", "Terraform", "Prometheus", "Envoy", "GCP", "AWS"],
  },
  {
    id: "data-engineering",
    title: "Data Engineering Architect",
    track: "Streaming & Lakehouse Platforms",
    difficulty: "Extreme",
    demand: "High Demand",
    description: "Real-time stream processing (Apache Flink/Spark), modern table formats (Apache Iceberg/Delta Lake), data mesh modeling, and idempotent pipelines.",
    competencies: ["Apache Flink Exactly-Once", "Apache Iceberg Lakehouse", "Kafka CDC with Debezium", "Data Contract Enforcement"],
    techStack: ["Apache Flink", "Spark", "Iceberg", "Kafka", "Airflow", "dbt"],
  },
  {
    id: "software-engineering",
    title: "Principal Software Engineer",
    track: "Core Computer Science & Clean Architecture",
    difficulty: "Principal",
    demand: "High Demand",
    description: "Algorithmic efficiency, clean code design patterns, modular domain modeling, comprehensive test pyramids, and system reliability.",
    competencies: ["Data Structures & Big-O", "SOLID & Clean Architecture", "Domain-Driven Design (DDD)", "High-Concurrency Reliability"],
    techStack: ["Go", "TypeScript", "Python", "PostgreSQL", "Redis", "Docker"],
  },
];

export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  {
    id: "entry-mid",
    title: "Early Career / Associate",
    years: "1 - 3 Years",
    scrutinyLevel: "Gentle Diagnostic",
    scope: "Feature development, foundational algorithms, idiomatic code, unit testing.",
    challengeFocus: "Solid fundamentals, clarity of explanation, test edge cases.",
  },
  {
    id: "senior",
    title: "Senior Engineer",
    years: "4 - 7 Years",
    scrutinyLevel: "Comprehensive FAANG",
    scope: "End-to-end component ownership, architecture trade-offs, performance debugging, mentoring.",
    challengeFocus: "High concurrency, database indexes, failure recovery, caching strategies.",
  },
  {
    id: "staff",
    title: "Staff / Principal Engineer",
    years: "8 - 12+ Years",
    scrutinyLevel: "High-Frequency Scrutiny",
    scope: "Org-wide system architecture, multi-quarter technical vision, consensus protocols, ambiguous trade-offs.",
    challengeFocus: "Distributed failures, data partition boundaries, asynchronous event storms.",
  },
  {
    id: "executive",
    title: "Engineering Director / VP",
    years: "12+ Years",
    scrutinyLevel: "Executive Stress Probe",
    scope: "Strategic tech roadmap, technical org structuring, budget allocation, crisis communication with C-suite.",
    challengeFocus: "P0 operational crises, organizational deadlocks, multi-million dollar vendor negotiations.",
  },
];

export const SALARY_PACKAGES: SalaryPackage[] = [
  { id: "pkg-0-5", bracket: "0–5 LPA", tierName: "Foundational", pressureLevel: "Core concepts", expectations: "Fundamentals, clear reasoning, and basic edge cases." },
  { id: "pkg-5-10", bracket: "5–10 LPA", tierName: "Early career", pressureLevel: "Practical depth", expectations: "Sound implementation choices, testing, and common trade-offs." },
  { id: "pkg-10-15", bracket: "10–15 LPA", tierName: "Intermediate", pressureLevel: "Applied engineering", expectations: "Reliable design decisions, complexity, and production awareness." },
  { id: "pkg-15-20", bracket: "15–20 LPA", tierName: "Intermediate plus", pressureLevel: "Broader ownership", expectations: "Performance, maintainability, and evidence-based trade-offs." },
  { id: "pkg-20-25", bracket: "20–25 LPA", tierName: "Advanced", pressureLevel: "System depth", expectations: "Architecture boundaries, failure modes, and operational concerns." },
  { id: "pkg-25-30", bracket: "25–30 LPA", tierName: "Advanced plus", pressureLevel: "Scale and reliability", expectations: "Scalability, consistency choices, and measured trade-offs." },
  { id: "pkg-30-40", bracket: "30–40 LPA", tierName: "Senior", pressureLevel: "Architecture rigor", expectations: "Distributed systems, reliability, and long-term design costs." },
  { id: "pkg-40-50", bracket: "40–50 LPA", tierName: "Staff level", pressureLevel: "Expert depth", expectations: "Ambiguous architecture decisions, organizational impact, and failure recovery." },
];

// All 5 Supported Durations (20, 30, 40, 50, 60 minutes)
export const INTERVIEW_DURATIONS: InterviewDuration[] = [
  {
    id: "dur-20",
    title: "Blitz Diagnostic",
    minutes: 20,
    format: "2-Stage Rapid Screen",
    description: "Rapid-fire CV truth verification and core architectural fundamentals probe.",
    breakdown: [
      { stage: "Forensic Resume Verification", duration: "8 mins" },
      { stage: "Core Architectural Stress Probe", duration: "12 mins" },
    ],
  },
  {
    id: "dur-30",
    title: "Core Technical Diagnostic",
    minutes: 30,
    format: "3-Stage Technical & Micro-Crisis",
    description: "Focused single-session technical drill with integrated micro-crisis drill.",
    breakdown: [
      { stage: "Resume Claim Cross-Examination", duration: "7 mins" },
      { stage: "Domain Architecture & System Design", duration: "15 mins" },
      { stage: "Micro-Crisis Incident Triage", duration: "8 mins" },
    ],
  },
  {
    id: "dur-40",
    title: "Adversarial Deep-Dive",
    minutes: 40,
    format: "3-Stage Live Coding & P0 Drill",
    description: "Comprehensive technical interrogation with live coding and production outage mitigation.",
    breakdown: [
      { stage: "CV Forensic & Technical Background", duration: "8 mins" },
      { stage: "Deep Distributed Architecture & Systems Design", duration: "18 mins" },
      { stage: "Live Production P0 Incident Mitigation", duration: "14 mins" },
    ],
  },
  {
    id: "dur-45",
    title: "Focused Technical Interview",
    minutes: 45,
    format: "6-Stage Full Stack Interview",
    description: "A balanced interview covering projects, full-stack fundamentals, coding, and incident response.",
    breakdown: [
      { stage: "Introduction", duration: "5 mins" },
      { stage: "Resume & Project Deep Dive", duration: "8 mins" },
      { stage: "Full-Stack Technical", duration: "12 mins" },
      { stage: "DSA Coding", duration: "10 mins" },
      { stage: "Engineering Crisis", duration: "7 mins" },
      { stage: "Final Discussion", duration: "3 mins" },
    ],
  },
  {
    id: "dur-50",
    title: "FAANG Onsite Simulation",
    minutes: 50,
    format: "4-Stage Multi-Panel Loop",
    description: "Multi-agent panel loop spanning CV forensics, high-scale architecture, live P0 crisis, and executive composure.",
    breakdown: [
      { stage: "Resume Truth Map Audit", duration: "9 mins" },
      { stage: "High-Scale Architecture & Concurrency", duration: "17 mins" },
      { stage: "Cascading P0 Incident Command Drill", duration: "15 mins" },
      { stage: "Cross-Functional Leadership & Blameless RCA", duration: "9 mins" },
    ],
  },
  {
    id: "dur-60",
    title: "Executive Crucible",
    minutes: 60,
    format: "4-Stage Staff+ / VP Comprehensive",
    description: "Rigorous end-to-end evaluation for Staff+, Principal, and VP candidates with multi-stage crisis recovery.",
    breakdown: [
      { stage: "Deep Forensic CV & Authorship Audit", duration: "10 mins" },
      { stage: "Global Multi-Region Architecture & Consensus", duration: "22 mins" },
      { stage: "Cascading Multi-Availability-Zone Outage Mitigation", duration: "18 mins" },
      { stage: "Strategic Tech Roadmap & C-Suite Trade-offs", duration: "10 mins" },
    ],
  },
];

export const DEFAULT_PANEL: PanelMember[] = [
  {
    id: "elena",
    name: "Dr. Elena Vance",
    role: "System Architecture Lead (AI Agent)",
    persona: "Former Principal Architect @ Cloudflare & AWS",
    focus: "Consensus, CAP theorem edge cases, storage bottlenecks, packet-level reliability",
    style: "Deeply technical, analytical, probes every assumption with edge cases",
    avatarBg: "from-cyan-500/20 to-blue-600/20 border-cyan-500/40 text-cyan-400",
    accentColor: "#06b6d4",
  },
  {
    id: "marcus",
    name: "Marcus Chen",
    role: "VP of Engineering (AI Agent)",
    persona: "Engineering Executive & Startup Advisor",
    focus: "Delivery speed vs tech debt, hiring standards, incident blast radius, cost economics",
    style: "Strategic, pragmatic, demands quantifiable metrics and clear ROI",
    avatarBg: "from-blue-500/20 to-indigo-600/20 border-blue-500/40 text-blue-400",
    accentColor: "#3b82f6",
  },
  {
    id: "sarah",
    name: "Sarah Jenkins",
    role: "Behavioral & Leadership Assessor (AI Agent)",
    persona: "Organizational Psychologist & Talent Partner",
    focus: "Conflict resolution under extreme stress, team psychological safety, communication",
    style: "Empathetic yet razor-sharp at detecting rehearsed or fabricated answers",
    avatarBg: "from-purple-500/20 to-violet-600/20 border-purple-500/40 text-purple-400",
    accentColor: "#8b5cf6",
  },
];

const InterviewContext = createContext<InterviewContextType | undefined>(undefined);

export function InterviewProvider({ children }: { children: React.ReactNode }) {
  const [resume, setResume] = useState<CandidateResume>(defaultResume);
  const [selectedRole, setSelectedRole] = useState<JobRole>(AVAILABLE_ROLES.find((role) => role.id === "full-stack") || AVAILABLE_ROLES[0]);
  const [selectedExperience, setSelectedExperience] = useState<ExperienceLevel>(EXPERIENCE_LEVELS[0]);
  const [selectedSalary, setSelectedSalary] = useState<SalaryPackage>(SALARY_PACKAGES[2]);
  const [selectedDuration, setSelectedDuration] = useState<InterviewDuration>(INTERVIEW_DURATIONS[1]); // First interview template: 30m
  const [selectedInterviewMode, setSelectedInterviewMode] = useState<InterviewMode>("technical");
  const [selectedDifficulty, setSelectedDifficulty] = useState<InterviewDifficulty>("Standard");
  const [panel] = useState<PanelMember[]>(DEFAULT_PANEL);
  const [activePlan, setActivePlan] = useState<InterviewPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState<boolean>(false);

  const [crisisStatus, setCrisisStatus] = useState<CrisisStatus>({
    incidentTitle: "P0 OUTAGE: Payment Settlement Pipeline Thread Pool Exhaustion",
    resolved: true,
    actionsTaken: ["Traffic rerouted to secondary EU region", "Circuit breaker tripped on payment-db-primary", "Connection pool scaled 3x with jitter"],
    stressScore: 91,
    mitigationTimeSec: 84,
  });

  // Load state from localStorage
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem("interviewx_state");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.resume) setResume(parsed.resume);
          if (parsed.selectedRole) setSelectedRole(parsed.selectedRole);
          if (parsed.selectedExperience) setSelectedExperience(parsed.selectedExperience);
          const savedSalaryId = typeof parsed.selectedSalary?.id === "string" ? parsed.selectedSalary.id : "";
          const compatibleSalary = SALARY_PACKAGES.find((packageOption) => packageOption.id === savedSalaryId);
          if (compatibleSalary) setSelectedSalary(compatibleSalary);
          if (parsed.selectedDuration) setSelectedDuration(parsed.selectedDuration);
          if (parsed.selectedInterviewMode === "technical" || parsed.selectedInterviewMode === "system-design") setSelectedInterviewMode(parsed.selectedInterviewMode);
          if (["Standard", "Advanced", "Extreme", "Principal"].includes(parsed.selectedDifficulty)) setSelectedDifficulty(parsed.selectedDifficulty);
          if (parsed.activePlan) setActivePlan(parsed.activePlan);
        }
      } catch {
        // Ignore
      }
    });
    return () => { active = false; };
  }, []);

  // Save state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        "interviewx_state",
        JSON.stringify({
          resume,
          selectedRole,
          selectedExperience,
          selectedSalary,
          selectedDuration,
          selectedInterviewMode,
          selectedDifficulty,
          activePlan,
        })
      );
    } catch {
      // Ignore
    }
  }, [resume, selectedRole, selectedExperience, selectedSalary, selectedDuration, selectedInterviewMode, selectedDifficulty, activePlan]);

  const loadSampleResume = () => {
    setResume(defaultResume);
  };

  const generatePlan = useCallback(async (): Promise<InterviewPlan | null> => {
    setIsGeneratingPlan(true);
    try {
      const response = await fetch("/api/interview/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateResume: resume,
          jobRoleId: selectedRole.id,
          experienceLevelId: selectedExperience.id,
          salaryBandId: selectedSalary.bracket,
          difficulty: selectedDifficulty,
          interviewMode: selectedInterviewMode,
          durationMinutes: selectedDuration.minutes,
        }),
      });

      const data = await response.json();
      if (data.success && data.plan) {
        setActivePlan(data.plan);
        setIsGeneratingPlan(false);
        return data.plan;
      }
      setIsGeneratingPlan(false);
      return null;
    } catch (err) {
      console.error("Failed to generate interview plan via API:", err);
      setIsGeneratingPlan(false);
      return null;
    }
  }, [resume, selectedRole, selectedExperience, selectedSalary, selectedDuration, selectedDifficulty, selectedInterviewMode]);

  const resetToDefaults = () => {
    setResume(defaultResume);
    setSelectedRole(AVAILABLE_ROLES.find((role) => role.id === "full-stack") || AVAILABLE_ROLES[0]);
    setSelectedExperience(EXPERIENCE_LEVELS[0]);
    setSelectedSalary(SALARY_PACKAGES[2]);
    setSelectedDuration(INTERVIEW_DURATIONS[1]);
    setSelectedInterviewMode("technical");
    setSelectedDifficulty("Standard");
    setActivePlan(null);
  };

  return (
    <InterviewContext.Provider
      value={{
        resume,
        setResume,
        loadSampleResume,
        selectedRole,
        setSelectedRole,
        selectedExperience,
        setSelectedExperience,
        selectedSalary,
        setSelectedSalary,
        selectedDuration,
        setSelectedDuration,
        selectedInterviewMode,
        setSelectedInterviewMode,
        selectedDifficulty,
        setSelectedDifficulty,
        panel,
        crisisStatus,
        setCrisisStatus,
        activePlan,
        setActivePlan,
        generatePlan,
        isGeneratingPlan,
        resetToDefaults,
      }}
    >
      {children}
    </InterviewContext.Provider>
  );
}

export function useInterview() {
  const context = useContext(InterviewContext);
  if (!context) {
    throw new Error("useInterview must be used within an InterviewProvider");
  }
  return context;
}
