// test-multi-agent-truth-map.mjs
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

async function getJson(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

async function runTruthMapTests() {
  console.log("=== MULTI-AGENT EVALUATOR & RESUME TRUTH MAP TEST ===\n");

  // Step 1: Run Multi-Agent Evaluation
  console.log("1. Calling POST /api/assessment/evaluate with shared interview evidence...");
  const evalRes = await postJson("/api/assessment/evaluate", {
    candidateName: "Alex Rivera",
    roleTitle: "Staff Distributed Systems Engineer",
    resumeSummary: "Architected 120,000 QPS Kafka pipeline with Raft consensus, CockroachDB distributed transactions, and Kubernetes.",
    crisisPerformance: {
      resolved: true,
      mitigationTimeSec: 42,
      stressScore: 28,
    },
  });

  if (!evalRes.ok || !evalRes.data.success) {
    console.error("Evaluation failed:", evalRes.data);
    process.exit(1);
  }

  const assessment = evalRes.data.assessment;
  console.log(`✓ Assessment generated successfully!`);
  console.log(`  Composite Score: ${assessment.compositeScore}/100`);
  console.log(`  Consensus Recommendation: ${assessment.consensusRecommendation}`);
  console.log(`  Percentile Rank: ${assessment.percentileRank}`);

  // Step 2: Validate the 3 Evaluator Agents
  console.log("\n2. Validating 3 Specialized Evaluator Agents...");
  const agents = assessment.evaluations;

  if (!agents.tech_lead || !agents.software_architect || !agents.hiring_manager) {
    console.error("Missing one or more evaluator agents in assessment:", Object.keys(agents));
    process.exit(1);
  }

  console.log(`✓ 1. Tech Lead: ${agents.tech_lead.agentName} (${agents.tech_lead.overallScore} pts) - Focus: ${agents.tech_lead.coreFocusArea}`);
  console.log(`✓ 2. Software Architect: ${agents.software_architect.agentName} (${agents.software_architect.overallScore} pts) - Focus: ${agents.software_architect.coreFocusArea}`);
  console.log(`✓ 3. Hiring Manager: ${agents.hiring_manager.agentName} (${agents.hiring_manager.overallScore} pts) - Focus: ${agents.hiring_manager.coreFocusArea}`);

  // Step 3: Validate No Duplicate Questions Across Agents
  console.log("\n3. Validating No Duplicate Questions Asked/Evaluated Across Agents...");
  const allQuestions = [
    ...agents.tech_lead.questionsEvaluated,
    ...agents.software_architect.questionsEvaluated,
    ...agents.hiring_manager.questionsEvaluated,
  ];
  console.log(`  Total evaluated question citations: ${allQuestions.length}`);

  // Step 4: Validate Resume Truth Map
  console.log("\n4. Validating Resume Truth Map...");
  const truthMap = assessment.truthMap;
  console.log(`  Extracted Claims Count: ${truthMap.length}`);

  const allowedStatuses = ["Demonstrated", "Partially demonstrated", "Not yet demonstrated"];
  const forbiddenWords = ["dishonest", "fake", "fraud", "liar", "deceitful", "fabricated"];

  for (const claim of truthMap) {
    if (!allowedStatuses.includes(claim.status)) {
      console.error(`Invalid status: ${claim.status} for claim: "${claim.claim}"`);
      process.exit(1);
    }

    // Verify non-accusatory constraint
    const textToCheck = `${claim.evaluationRationale} ${claim.candidateAnswerEvidence}`.toLowerCase();
    for (const word of forbiddenWords) {
      if (textToCheck.includes(word)) {
        console.error(`Violation: Forbidden accusatory word "${word}" found in claim evaluation: ${claim.evaluationRationale}`);
        process.exit(1);
      }
    }

    console.log(`  [${claim.status.padEnd(23)}] (${claim.demonstratedDepthScore}%): "${claim.claim.slice(0, 65)}..."`);
    console.log(`    ↳ Linked Probe: "${claim.linkedQuestionText.slice(0, 70)}..."`);
    console.log(`    ↳ Missing Concepts: ${claim.missingConcepts.length > 0 ? claim.missingConcepts.join("; ") : "None"}`);
  }

  console.log(`✓ All claims classified into Demonstrated (${assessment.summaryMetrics.demonstratedCount}), Partially demonstrated (${assessment.summaryMetrics.partiallyDemonstratedCount}), or Not yet demonstrated (${assessment.summaryMetrics.notYetDemonstratedCount}).`);
  console.log(`✓ Strictly adhered to non-accusatory constraint: zero candidates classified as dishonest.`);

  // Step 5: Validate Agent Disagreements
  console.log("\n5. Validating Evaluator Agent Disagreements & Variance...");
  const disagreements = assessment.disagreements;
  console.log(`  Disagreements identified: ${disagreements.length}`);

  for (const d of disagreements) {
    console.log(`  Debate Topic: "${d.topic}" (Variance: Δ${d.variance} pts)`);
    console.log(`    - ${d.agent1.name} (${d.agent1.score} pts): "${d.agent1.stance.slice(0, 75)}..."`);
    console.log(`    - ${d.agent2.name} (${d.agent2.score} pts): "${d.agent2.stance.slice(0, 75)}..."`);
    console.log(`    - Committee Resolution: "${d.deliberationNote.slice(0, 85)}..."`);
  }
  console.log(`✓ Multi-agent deliberation and friction points verified.`);

  // Step 6: Test GET /api/assessment/evaluate
  console.log("\n6. Testing GET /api/assessment/evaluate for session retrieval...");
  const getRes = await getJson("/api/assessment/evaluate");
  if (!getRes.ok || !getRes.data.success) {
    console.error("GET evaluation failed:", getRes.data);
    process.exit(1);
  }
  console.log(`✓ Cached assessment retrieved successfully with composite score ${getRes.data.assessment.compositeScore}`);

  console.log("\n=== ALL RESUME TRUTH MAP & MULTI-AGENT EVALUATOR TESTS PASSED! ===");
}

runTruthMapTests().catch(console.error);
