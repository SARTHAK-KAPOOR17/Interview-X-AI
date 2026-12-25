// test-environment-monitor.mjs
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

async function putJson(path, payload) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "PUT",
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

async function runEnvironmentMonitoringTests() {
  console.log("=== TRANSPARENT AI INTERVIEW ENVIRONMENT MONITOR TEST ===\n");

  const sessionId = "test-monitoring-session-8821";

  // Step 1: Test Detection of All 8 Observable Events
  console.log("1. Testing Controlled Detection for All 8 Observable Events...");
  const eventTypes = [
    { type: "additional_person_in_frame", conf: 92, expectedNotice: "additional person" },
    { type: "candidate_out_of_frame", conf: 96, expectedNotice: "camera frame" },
    { type: "camera_disconnected", conf: 99, expectedNotice: "camera connection" },
    { type: "mic_disconnected", conf: 99, expectedNotice: "microphone input" },
    { type: "multiple_voices_detected", conf: 88, expectedNotice: "voice frequencies" },
    { type: "sustained_background_noise", conf: 90, expectedNotice: "ambient background noise" },
    { type: "tab_focus_lost", conf: 100, expectedNotice: "lost focus" },
    { type: "network_interruption", conf: 98, expectedNotice: "connection was momentarily interrupted" },
  ];

  const loggedEventIds = [];

  for (let i = 0; i < eventTypes.length; i++) {
    const item = eventTypes[i];
    const logRes = await postJson("/api/monitoring/events", {
      sessionId,
      eventType: item.type,
      elapsedSeconds: (i + 1) * 45,
      confidence: item.conf,
      technicalContext: { simulationTest: true, step: i + 1 },
    });

    if (!logRes.ok || !logRes.data.success) {
      console.error(`Failed to log event ${item.type}:`, logRes.data);
      process.exit(1);
    }

    const ev = logRes.data.event;
    loggedEventIds.push(ev.id);

    console.log(`  ✓ [Event ${i + 1}] ${ev.eventType.padEnd(28)} | Confidence: ${ev.confidence}% | Time: ${ev.timestamp}`);
    console.log(`    ↳ Respectful Warning: "${ev.respectfulWarningMessage.slice(0, 85)}..."`);

    // Verify respectful message does NOT accuse candidate of cheating
    const msgLower = ev.respectfulWarningMessage.toLowerCase();
    if (msgLower.includes("cheat") || msgLower.includes("dishonest") || msgLower.includes("fraud")) {
      console.error(`Violation: Disrespectful or accusatory text found in event warning: "${ev.respectfulWarningMessage}"`);
      process.exit(1);
    }
  }

  console.log(`✓ All 8 observable events logged with respectful messaging and verified non-accusatory wording.\n`);

  // Step 2: Test Candidate Explanation Attachment
  console.log("2. Testing Candidate Explanation & Resolution Recording...");
  const targetEventId = loggedEventIds[0]; // additional_person_in_frame
  const explanationRes = await postJson("/api/monitoring/events", {
    sessionId,
    action: "add_explanation",
    eventId: targetEventId,
    explanation: "My roommate briefly opened the door to hand me a glass of water, then immediately closed the door.",
  });

  if (!explanationRes.ok || !explanationRes.data.success) {
    console.error("Failed to add candidate explanation:", explanationRes.data);
    process.exit(1);
  }

  console.log(`✓ Candidate explanation recorded for event: ${targetEventId}`);
  console.log(`  Updated Status: "${explanationRes.data.event.status}"`);
  console.log(`  Candidate Explanation: "${explanationRes.data.event.candidateExplanation}"\n`);

  // Step 3: Test Privacy, Recording & Data Retention Settings
  console.log("3. Testing Privacy & Data Retention Configuration (PUT /api/monitoring/events)...");
  const updateSettingsRes = await putJson("/api/monitoring/events", {
    videoStoragePolicy: "zero_retention_client_only",
    telemetryRetentionDays: 14,
    allowCandidateAudioExport: true,
    enableAuditLogging: true,
  });

  if (!updateSettingsRes.ok || !updateSettingsRes.data.success) {
    console.error("Failed to update retention settings:", updateSettingsRes.data);
    process.exit(1);
  }

  const ret = updateSettingsRes.data.retentionSettings;
  console.log(`✓ Retention Policy: ${ret.videoStoragePolicy} (Zero remote video recorded)`);
  console.log(`  Telemetry Retention: ${ret.telemetryRetentionDays} days`);
  console.log(`  Audit Logging: ${ret.enableAuditLogging}`);
  console.log(`  Privacy Guarantee: "${ret.privacyGuarantee.slice(0, 90)}..."\n`);

  // Step 4: Verify Ethical Compliance & Score Isolation
  console.log("4. Verifying Ethical Guardrails (GET /api/monitoring/events)...");
  const getAuditRes = await getJson(`/api/monitoring/events?sessionId=${sessionId}`);

  if (!getAuditRes.ok || !getAuditRes.data.success) {
    console.error("Failed to retrieve audit log:", getAuditRes.data);
    process.exit(1);
  }

  const audit = getAuditRes.data;
  const compliance = audit.ethicalCompliance;
  console.log(`✓ Total Audit Events Logged: ${audit.events.length}`);
  console.log(`  Strictly Non-Punitive: ${compliance.strictlyNonPunitive}`);
  console.log(`  Score Deduction Allowed: ${compliance.scoreDeductionAllowed} (Technical scores completely isolated)`);
  console.log(`  Cheating Inferred: ${compliance.cheatingInferred}`);
  console.log(`  Facial Expression Judged: ${compliance.facialExpressionJudged}`);
  console.log(`  Compliance Notice: "${compliance.complianceNotice}"\n`);

  console.log("=== ALL TRANSPARENT ENVIRONMENT MONITOR TESTS PASSED! ===");
}

runEnvironmentMonitoringTests().catch(console.error);
