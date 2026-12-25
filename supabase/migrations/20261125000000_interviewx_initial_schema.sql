-- ==============================================================================
-- InterviewX AI - Complete Database Schema Migration
-- Includes all 17 tables with Row Level Security (RLS), triggers, and storage setup
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. USERS & PROFILES
-- ==============================================================================

-- Public users mirror table (synced with auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    avatar_url TEXT,
    role TEXT DEFAULT 'candidate' CHECK (role IN ('candidate', 'interviewer', 'admin')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Candidate Profiles Table
CREATE TABLE IF NOT EXISTS public.candidate_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    headline TEXT,
    summary TEXT,
    years_experience NUMERIC DEFAULT 0,
    target_role_id TEXT,
    target_salary_bracket TEXT,
    readiness_score NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_candidate_profiles_user UNIQUE (user_id)
);

-- ==============================================================================
-- 2. RESUMES & PARSED ATTRIBUTES
-- ==============================================================================

-- Resumes Table
CREATE TABLE IF NOT EXISTS public.resumes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT DEFAULT 0,
    mime_type TEXT DEFAULT 'application/pdf',
    storage_bucket TEXT DEFAULT 'resumes',
    parsed_summary TEXT,
    truth_score NUMERIC DEFAULT 100,
    verified_claims_count INT DEFAULT 0,
    flagged_claims_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Skills Table
CREATE TABLE IF NOT EXISTS public.skills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES public.candidate_profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    proficiency TEXT DEFAULT 'Intermediate',
    verified BOOLEAN DEFAULT FALSE,
    source TEXT DEFAULT 'resume' CHECK (source IN ('resume', 'assessment', 'manual')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects Table
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES public.candidate_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    role_description TEXT,
    tech_stack TEXT[] DEFAULT '{}',
    metric_claims TEXT[] DEFAULT '{}',
    verified BOOLEAN DEFAULT FALSE,
    source TEXT DEFAULT 'resume' CHECK (source IN ('resume', 'assessment', 'manual')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 3. CALIBRATION & CONFIGURATION REFERENCE TABLES
-- ==============================================================================

-- Job Roles Table
CREATE TABLE IF NOT EXISTS public.job_roles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    track TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    demand TEXT NOT NULL,
    description TEXT NOT NULL,
    competencies TEXT[] DEFAULT '{}',
    tech_stack TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Experience Levels Table
CREATE TABLE IF NOT EXISTS public.experience_levels (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    years TEXT NOT NULL,
    scrutiny_level TEXT NOT NULL,
    scope TEXT NOT NULL,
    challenge_focus TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Salary Bands Table
CREATE TABLE IF NOT EXISTS public.salary_bands (
    id TEXT PRIMARY KEY,
    bracket TEXT NOT NULL,
    total_comp NUMERIC NOT NULL,
    base NUMERIC NOT NULL,
    equity NUMERIC NOT NULL,
    bonus NUMERIC NOT NULL,
    tier_name TEXT NOT NULL,
    pressure_level TEXT NOT NULL,
    expectations TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Interview Configs Table
CREATE TABLE IF NOT EXISTS public.interview_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    role_id TEXT NOT NULL REFERENCES public.job_roles(id),
    experience_id TEXT NOT NULL REFERENCES public.experience_levels(id),
    salary_id TEXT NOT NULL REFERENCES public.salary_bands(id),
    duration_minutes INT DEFAULT 45,
    panel_manifest JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 4. INTERVIEW SESSIONS, ROUNDS, QUESTIONS & ANSWERS
-- ==============================================================================

-- Interviews Table
CREATE TABLE IF NOT EXISTS public.interviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    config_id UUID REFERENCES public.interview_configs(id) ON DELETE SET NULL,
    resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
    session_code TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'aborted')),
    overall_score NUMERIC DEFAULT 0,
    percentile_rank TEXT DEFAULT 'Top 5%',
    verdict TEXT DEFAULT 'Pending Deliberation',
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- Interview Rounds Table
CREATE TABLE IF NOT EXISTS public.interview_rounds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
    round_number INT NOT NULL,
    panelist_name TEXT NOT NULL,
    panelist_role TEXT NOT NULL,
    focus_area TEXT NOT NULL,
    score NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Questions Table
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES public.interview_rounds(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    category TEXT NOT NULL,
    difficulty TEXT DEFAULT 'Staff',
    hints TEXT,
    order_index INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Answers Table
CREATE TABLE IF NOT EXISTS public.answers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    candidate_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    transcript_text TEXT NOT NULL,
    audio_timestamp TEXT,
    speech_rate_wpm INT DEFAULT 135,
    confidence_score NUMERIC DEFAULT 90,
    hesitation_detected BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 5. EVALUATIONS, CRISIS, INTEGRITY & REPORTS
-- ==============================================================================

-- Evaluations Table
CREATE TABLE IF NOT EXISTS public.evaluations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
    panelist_id TEXT NOT NULL,
    panelist_name TEXT NOT NULL,
    score NUMERIC NOT NULL,
    recommendation TEXT NOT NULL,
    strengths TEXT[] DEFAULT '{}',
    critiques TEXT[] DEFAULT '{}',
    synthesis_quote TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crisis Scenarios Table
CREATE TABLE IF NOT EXISTS public.crisis_scenarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
    incident_title TEXT NOT NULL,
    severity TEXT DEFAULT 'P0',
    initial_error_rate NUMERIC DEFAULT 38.6,
    initial_latency_ms INT DEFAULT 1420,
    resolved BOOLEAN DEFAULT FALSE,
    mitigation_time_seconds INT DEFAULT 0,
    actions_taken TEXT[] DEFAULT '{}',
    terminal_log_history JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Integrity Events (Resume Truth Map) Table
CREATE TABLE IF NOT EXISTS public.integrity_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
    resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
    cv_claim_text TEXT NOT NULL,
    ai_probe_question TEXT NOT NULL,
    candidate_evidence TEXT NOT NULL,
    status TEXT DEFAULT 'verified' CHECK (status IN ('verified', 'partial', 'flagged')),
    confidence_score NUMERIC DEFAULT 95,
    forensic_verdict TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reports Table
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    share_token TEXT NOT NULL UNIQUE,
    overall_score NUMERIC NOT NULL,
    executive_summary TEXT NOT NULL,
    category_scores JSONB DEFAULT '{}'::jsonb,
    strengths TEXT[] DEFAULT '{}',
    growth_areas TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_bands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crisis_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Reference Tables: Public Read for all authenticated & anon users
CREATE POLICY "Public Read JobRoles" ON public.job_roles FOR SELECT USING (true);
CREATE POLICY "Public Read ExperienceLevels" ON public.experience_levels FOR SELECT USING (true);
CREATE POLICY "Public Read SalaryBands" ON public.salary_bands FOR SELECT USING (true);

-- Users: Users can read and update their own record
CREATE POLICY "Users Read Own" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users Update Own" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users Insert Own" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

-- Candidate Profiles: Users own their profiles
CREATE POLICY "Profiles Read Own" ON public.candidate_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Profiles Insert Own" ON public.candidate_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Profiles Update Own" ON public.candidate_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Profiles Delete Own" ON public.candidate_profiles FOR DELETE USING (auth.uid() = user_id);

-- Resumes: Users own their uploaded resumes
CREATE POLICY "Resumes Read Own" ON public.resumes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Resumes Insert Own" ON public.resumes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Resumes Update Own" ON public.resumes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Resumes Delete Own" ON public.resumes FOR DELETE USING (auth.uid() = user_id);

-- Skills: Through profile ownership
CREATE POLICY "Skills Access Own" ON public.skills FOR ALL USING (
    EXISTS (SELECT 1 FROM public.candidate_profiles WHERE id = profile_id AND user_id = auth.uid())
);

-- Projects: Through profile ownership
CREATE POLICY "Projects Access Own" ON public.projects FOR ALL USING (
    EXISTS (SELECT 1 FROM public.candidate_profiles WHERE id = profile_id AND user_id = auth.uid())
);

-- Interview Configs: Users own their configs
CREATE POLICY "Configs Read Own" ON public.interview_configs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Configs Insert Own" ON public.interview_configs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Configs Update Own" ON public.interview_configs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Configs Delete Own" ON public.interview_configs FOR DELETE USING (auth.uid() = user_id);

-- Interviews: Users own their interview sessions
CREATE POLICY "Interviews Read Own" ON public.interviews FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Interviews Insert Own" ON public.interviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Interviews Update Own" ON public.interviews FOR UPDATE USING (auth.uid() = user_id);

-- Interview Rounds: Through interview ownership
CREATE POLICY "Rounds Access Own" ON public.interview_rounds FOR ALL USING (
    EXISTS (SELECT 1 FROM public.interviews WHERE id = interview_id AND user_id = auth.uid())
);

-- Questions: Through round -> interview ownership
CREATE POLICY "Questions Access Own" ON public.questions FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.interview_rounds ir
        JOIN public.interviews i ON ir.interview_id = i.id
        WHERE ir.id = round_id AND i.user_id = auth.uid()
    )
);

-- Answers: Users own their submitted answers
CREATE POLICY "Answers Access Own" ON public.answers FOR ALL USING (auth.uid() = candidate_id);

-- Evaluations: Candidate reads evaluations for their own interviews
CREATE POLICY "Evaluations Access Own" ON public.evaluations FOR ALL USING (
    EXISTS (SELECT 1 FROM public.interviews WHERE id = interview_id AND user_id = auth.uid())
);

-- Crisis Scenarios: Candidate reads crisis runs for their own interviews
CREATE POLICY "Crisis Access Own" ON public.crisis_scenarios FOR ALL USING (
    EXISTS (SELECT 1 FROM public.interviews WHERE id = interview_id AND user_id = auth.uid())
);

-- Integrity Events: Candidate reads truth events for their own interviews
CREATE POLICY "Integrity Access Own" ON public.integrity_events FOR ALL USING (
    EXISTS (SELECT 1 FROM public.interviews WHERE id = interview_id AND user_id = auth.uid())
);

-- Reports: Candidate reads own reports; anyone with valid share_token can read via explicit function/token match
CREATE POLICY "Reports Read Own" ON public.reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Reports Insert Own" ON public.reports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Reports Update Own" ON public.reports FOR UPDATE USING (auth.uid() = user_id);

-- ==============================================================================
-- 7. STORAGE BUCKET CONFIGURATION & RLS FOR RESUMES
-- ==============================================================================

-- Create resumes storage bucket if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: Users can only upload, read, and delete within their own folder: resumes/<user_id>/*
CREATE POLICY "User Upload Resume" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'resumes' AND
    (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "User Read Own Resume" ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'resumes' AND
    (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "User Delete Own Resume" ON storage.objects
FOR DELETE TO authenticated
USING (
    bucket_id = 'resumes' AND
    (storage.foldername(name))[1] = auth.uid()::text
);

-- ==============================================================================
-- 8. AUTH TRIGGER: AUTOMATIC PROFILE CREATION ON USER SIGNUP
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, users.full_name);

    INSERT INTO public.candidate_profiles (user_id, full_name, headline, readiness_score)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        'Distributed Systems & Architecture Candidate',
        85
    )
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 9. SEED REFERENCE DATA (JobRoles, ExperienceLevels, SalaryBands)
-- ==============================================================================

INSERT INTO public.job_roles (id, title, track, difficulty, demand, description, competencies, tech_stack)
VALUES
('staff-dist-sys', 'Staff Distributed Systems Engineer', 'Backend & Systems', 'Principal', 'Top 1% Tier', 'Design fault-tolerant high-throughput event loops, consensus engines, and multi-region data replication meshes.', ARRAY['Consensus Algorithms (Raft/Paxos)', 'Kafka / Redpanda Streaming', 'Partitioning & Sharding', 'Observability & Latency Optimization'], ARRAY['Go', 'Rust', 'Kafka', 'PostgreSQL', 'etcd', 'eBPF']),
('sr-fullstack-arch', 'Senior Full Stack Architect', 'Full Stack & Web', 'Extreme', 'High Demand', 'Architect high-performance client-server applications, realtime websockets, edge rendering, and secure APIs.', ARRAY['Next.js App Router / RSC', 'State Sync & WebSockets', 'GraphQL / REST API Federation', 'Web Security & Performance'], ARRAY['TypeScript', 'Next.js', 'Node.js', 'Redis', 'Tailwind', 'Docker']),
('principal-ai-ml', 'Principal AI / ML Systems Engineer', 'AI & Infrastructure', 'Principal', 'Critical Urgent', 'Build low-latency LLM inference pipelines, GPU cluster scheduling, vector retrieval systems, and RAG architectures.', ARRAY['GPU Memory Optimization', 'vLLM & TensorRT-LLM', 'Vector DB Indexing (HNSW)', 'Fine-Tuning & Quantization'], ARRAY['Python', 'PyTorch', 'CUDA', 'vLLM', 'Qdrant', 'Kubeflow']),
('eng-lead-vp', 'Engineering Lead / VP of Eng', 'Leadership & Strategy', 'Extreme', 'Selective', 'Lead 25+ engineers, establish architectural roadmaps, manage P0 organizational crises, and mentor staff talent.', ARRAY['High-Stakes Incident Command', 'Org Scalability & Hiring', 'Cross-functional Strategy', 'Tech Debt vs Velocity Tradeoffs'], ARRAY['System Architecture', 'OKRs', 'CI/CD', 'Agile', 'Security Compliance']),
('sre-devops-lead', 'DevOps & SRE Reliability Architect', 'Infrastructure & Cloud', 'Extreme', 'High Demand', 'Own 99.999% SLA targets, multi-cloud disaster recovery, terraform state federation, and automated chaos engineering.', ARRAY['Chaos Engineering & PagerDuty Drills', 'Terraform & Pulumi IaC', 'Kubernetes Operator Patterns', 'Zero Trust Cloud Networking'], ARRAY['Kubernetes', 'Terraform', 'Prometheus', 'Envoy', 'GCP', 'AWS']),
('cloud-security-lead', 'Principal Cloud Security Architect', 'Security & Trust', 'Hard', 'High Demand', 'Threat modeling complex cloud topologies, implementing zero-trust IAM, and safeguarding sensitive financial pipelines.', ARRAY['Cloud Threat Modeling (STRIDE)', 'Zero-Trust Architecture', 'Cryptography & Key Management', 'Red Team Defense'], ARRAY['HashiCorp Vault', 'AWS KMS', 'eBPF Falco', 'OAuth2 / OIDC', 'Open Policy Agent'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.experience_levels (id, title, years, scrutiny_level, scope, challenge_focus)
VALUES
('entry-mid', 'Early Career / Associate', '1 - 3 Years', 'Gentle Diagnostic', 'Feature development, foundational algorithms, idiomatic code, unit testing.', 'Solid fundamentals, clarity of explanation, test edge cases.'),
('senior', 'Senior Engineer', '4 - 7 Years', 'Comprehensive FAANG', 'End-to-end component ownership, architecture trade-offs, performance debugging, mentoring.', 'High concurrency, database indexes, failure recovery, caching strategies.'),
('staff', 'Staff / Principal Engineer', '8 - 12+ Years', 'High-Frequency Scrutiny', 'Org-wide system architecture, multi-quarter technical vision, consensus protocols, ambiguous trade-offs.', 'Distributed failures, data partition boundaries, asynchronous event storms.'),
('executive', 'Engineering Director / VP', '12+ Years', 'Executive Stress Probe', 'Strategic tech roadmap, technical org structuring, budget allocation, crisis communication with C-suite.', 'P0 operational crises, organizational deadlocks, multi-million dollar vendor negotiations.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.salary_bands (id, bracket, total_comp, base, equity, bonus, tier_name, pressure_level, expectations)
VALUES
('pkg-180', '$160,000 - $220,000', 195000, 155000, 25000, 15000, 'Senior Standard Tier', 'Standard Calibration', 'Solid code delivery, good communication, pragmatic design patterns.'),
('pkg-280', '$240,000 - $320,000', 285000, 195000, 60000, 30000, 'Staff High-Output Tier', 'Aggressive Deep-Dive', 'Demonstrated ownership of high-load systems, zero hesitation on distributed edge cases.'),
('pkg-420', '$360,000 - $480,000', 420000, 240000, 130000, 50000, 'Principal FAANG / Unicorn Tier', 'High-Frequency Stress Drill', 'Resilience under adversarial AI probing, lightning root-cause analysis in engineering crises.'),
('pkg-550', '$500,000 - $750,000+', 590000, 290000, 220000, 80000, 'Distinguished / VP Executive Tier', 'Maximum Scrutiny Crucible', 'C-suite strategic acumen, flawless crisis command, verifiable technical truth across entire CV.')
ON CONFLICT (id) DO NOTHING;
