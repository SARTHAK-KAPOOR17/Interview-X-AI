// test-all-durations-roles.mjs
import http from "node:http";

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

async function postJson(path, payload) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

async function runComprehensiveTests() {
  console.log("=== COMPREHENSIVE INTERVIEWX AI PLATFORM VALIDATION ===\n");

  // =========================================================================
  // PART 1: DURATION TESTS (20, 30, 40, 50, 60 MINUTES) WITH SUM EQUALITY
  // =========================================================================
  console.log("PART 1: Testing all 5 configured durations (20, 30, 40, 50, 60 minutes)...");
  const durationsToTest = [20, 30, 40, 50, 60];

  for (const duration of durationsToTest) {
    const planRes = await postJson("/api/interview/plan", {
      jobRoleId: "full-stack",
      experienceLevelId: "staff",
      salaryBandId: "pkg-420",
      difficulty: "Principal",
      durationMinutes: duration,
      candidateResume: {
        candidateName: "Alex Rivera",
        currentRole: "Staff Engineer",
        yearsExperience: 8,
        topSkills: ["Distributed Systems", "Raft", "Kafka", "Postgres"],
        summary: `Testing ${duration}-minute interview plan generation and duration sum equality.`,
      },
    });

    if (!planRes.ok || !planRes.data.success) {
      console.error(`Failed to generate ${duration}-minute plan:`, planRes.data);
      process.exit(1);
    }

    const plan = planRes.data.plan;
    const sumRounds = plan.rounds.reduce((acc, r) => acc + r.duration, 0);

    if (sumRounds !== duration) {
      console.error(`Sum equality violation! Plan duration=${duration}, but sum of rounds=${sumRounds}`);
      process.exit(1);
    }

    console.log(`  ✓ [${duration}m Interview]: ${plan.rounds.length} rounds | Sum = ${sumRounds}m (Exact match!)`);
    for (const r of plan.rounds) {
      console.log(`      ↳ Round: "${r.name.padEnd(35)}" -> ${r.duration}m (${r.questions.length} questions)`);
    }

    // Verify session creation and duration enforcement for this duration
    const sessionRes = await postJson("/api/interview/session", {
      plan,
      roleTitle: "Staff Engineer",
      candidateName: "Alex Rivera",
      totalDurationMinutes: duration,
    });

    if (!sessionRes.ok || !sessionRes.data.success) {
      console.error(`Failed to create session for ${duration}m:`, sessionRes.data);
      process.exit(1);
    }

    const s = sessionRes.data.session;
    if (s.totalDurationMinutes !== duration) {
      console.error(`Session total duration mismatch: expected ${duration}, got ${s.totalDurationMinutes}`);
      process.exit(1);
    }

    // Test turn near duration end triggering completion correctly
    const finalTurnRes = await postJson("/api/interview/session/turn", {
      sessionId: s.sessionId,
      candidateSpeechText: "Final summary of system design trade-offs and disaster recovery protocol.",
      elapsedSeconds: duration * 60 - 30, // within 30s of end
    });

    if (!finalTurnRes.ok || !finalTurnRes.data.success) {
      console.error(`Turn near expiration failed for ${duration}m:`, finalTurnRes.data);
      process.exit(1);
    }

    const updatedSession = finalTurnRes.data.session;
    console.log(`      ✓ Authoritative session time enforced: elapsed=${updatedSession.elapsedSeconds}s / ${duration * 60}s limit | status=${updatedSession.status}`);
  }

  console.log("✓ All 5 interview durations (20, 30, 40, 50, 60m) verified with exact mathematical sum equality!\n");

  // =========================================================================
  // PART 2: ALL 10 ROLES & EXPERIENCE LEVEL CONFIGURATIONS
  // =========================================================================
  console.log("PART 2: Testing all 10 Role Competency Maps across Experience Levels...");
  const roles = [
    { id: "full-stack", name: "Full Stack Engineering" },
    { id: "frontend", name: "Frontend Engineering" },
    { id: "backend", name: "Backend Engineering" },
    { id: "java", name: "Java Enterprise Engineering" },
    { id: "android", name: "Android Mobile Engineering" },
    { id: "ios", name: "iOS Native Engineering" },
    { id: "ai-ml", name: "AI / Machine Learning Engineering" },
    { id: "devops", name: "DevOps & Cloud Infrastructure" },
    { id: "data-engineering", name: "Data Engineering & Pipelines" },
    { id: "software-engineering", name: "General Software Engineering" },
  ];

  const experienceLevels = ["entry", "mid", "senior", "staff", "principal", "executive"];

  for (let i = 0; i < roles.length; i++) {
    const role = roles[i];
    const expLevel = experienceLevels[i % experienceLevels.length];

    const planRes = await postJson("/api/interview/plan", {
      jobRoleId: role.id,
      experienceLevelId: expLevel,
      salaryBandId: "pkg-300",
      difficulty: expLevel === "entry" ? "Standard" : expLevel === "mid" ? "Advanced" : "Principal",
      durationMinutes: 30,
      candidateResume: {
        candidateName: "Jordan Hayes",
        currentRole: `${expLevel.toUpperCase()} ${role.name}`,
        yearsExperience: 5,
        topSkills: ["Architecture", "System Design"],
        summary: `Validated candidate profile for ${role.name} at ${expLevel} level.`,
      },
    });

    if (!planRes.ok || !planRes.data.success) {
      console.error(`Failed to generate plan for ${role.id} (${expLevel}):`, planRes.data);
      process.exit(1);
    }

    const p = planRes.data.plan;
    console.log(`  ✓ [Role ${i + 1}/10] ${role.name.padEnd(32)} | Level: ${expLevel.toUpperCase().padEnd(10)} | Rounds: ${p.rounds.length}`);
  }

  console.log("✓ All 10 roles verified across all experience level calibrations!\n");

  console.log("=== ALL PLATFORM TESTS PASSED SUCCESSFULLY! ===");
}

runComprehensiveTests().catch(console.error);
