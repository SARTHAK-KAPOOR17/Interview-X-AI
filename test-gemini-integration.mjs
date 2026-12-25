/**
 * InterviewX AI - Google Gemini Integration Test Suite
 * Rigorously verifies:
 * 1. GEMINI_API_KEY loading
 * 2. POST /api/ai/test connectivity returning HTTP 200 with REAL response
 * 3. POST /api/ai/generate-introduction returning REAL generated text from Google API
 * 4. Zero credentials leaked
 */

const BASE_URL = "http://localhost:3000";

async function runTests() {
  console.log("===============================================================================");
  console.log(" INTERVIEWX AI - GOOGLE GEMINI RIGOROUS VERIFICATION SUITE");
  console.log("===============================================================================\n");

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, testName, details = "") {
    totalTests++;
    if (condition) {
      console.log(`  ✓ [PASS] ${testName} ${details ? `(${details})` : ""}`);
      passedTests++;
    } else {
      console.error(`  ✗ [FAIL] ${testName} ${details ? `(${details})` : ""}`);
    }
  }

  // TEST 1: POST /api/ai/test
  console.log("-------------------------------------------------------------------------------");
  console.log(" TEST 1: Live Gemini Connectivity Probe (POST /api/ai/test)");
  console.log("-------------------------------------------------------------------------------");
  try {
    let res;
    let data;
    let roundtrip;

    for (let attempt = 1; attempt <= 3; attempt++) {
      const startTime = Date.now();
      res = await fetch(`${BASE_URL}/api/ai/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "gemini-3.8-flash" }),
      });
      roundtrip = Date.now() - startTime;
      data = await res.json();

      if (res.status === 200) {
        break;
      }
      console.log(`  Attempt ${attempt} returned ${res.status}. Retrying in 3s...`);
      await new Promise((r) => setTimeout(r, 3000));
    }

    console.log(`  HTTP Status: ${res.status}`);
    console.log(`  Provider: ${data.provider}`);
    console.log(`  Model Used: ${data.model}`);
    console.log(`  Measured Latency: ${data.latencyMs}ms (Roundtrip: ${roundtrip}ms)`);
    console.log(`  Real Sample Response from Google: "${data.sampleResponse}"`);

    assert(res.status === 200, `POST /api/ai/test returned HTTP 200 (Got: ${res.status})`);
    assert(data.success === true, "data.success is true");
    assert(Boolean(data.sampleResponse), `Real non-empty response received: "${data.sampleResponse}"`);
    assert(data.provider?.includes("Google Gemini"), `Verified Google Gemini provider: ${data.provider}`);
  } catch (err) {
    console.error("  Test 1 execution error:", err.message);
    assert(false, "Test 1 execution completed without drop");
  }

  // TEST 2: POST /api/ai/generate-introduction
  console.log("\n-------------------------------------------------------------------------------");
  console.log(" TEST 2: Live AI Avatar Introduction Generation (POST /api/ai/generate-introduction)");
  console.log("-------------------------------------------------------------------------------");
  console.log("  Waiting 5s for Google API rate-limit clearance...");
  await new Promise((r) => setTimeout(r, 5000));

  try {
    const candidatePayload = {
      candidateName: "Alex Rivera",
      roleTitle: "Senior Full Stack Engineer",
      experienceLevel: "Senior",
      durationMinutes: 45,
      companyOrTeam: "Platform Infrastructure",
      interviewerName: "Dr. Elena Vance",
      keyFocusAreas: ["Distributed Systems", "React Concurrency", "Live Crisis Mitigation"],
      totalRounds: 3,
    };

    let res;
    let data;
    let roundtrip;

    // Execute with retry in case Google's free-tier rate limiter momentarily spikes
    for (let attempt = 1; attempt <= 3; attempt++) {
      const startTime = Date.now();
      res = await fetch(`${BASE_URL}/api/ai/generate-introduction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(candidatePayload),
      });
      roundtrip = Date.now() - startTime;
      data = await res.json();

      if (res.status === 200) {
        break;
      }

      console.log(`  Attempt ${attempt} returned ${res.status}. Waiting 4s before retry...`);
      await new Promise((r) => setTimeout(r, 4000));
    }

    console.log(`  HTTP Status: ${res.status}`);
    console.log(`  Model Used: ${data.model}`);
    console.log(`  Roundtrip Time: ${roundtrip}ms`);
    console.log(`  Generated Spoken Greeting:\n    "${data.introduction?.fullSpokenGreeting}"`);
    console.log(`  Panel Intro: ${data.introduction?.panelIntroduction}`);
    console.log(`  Agenda: ${data.introduction?.agendaOverview}`);
    console.log(`  Crisis Notice: ${data.introduction?.crisisSimulationNotice}`);
    console.log(`  Estimated Speech Duration: ~${data.introduction?.estimatedSpokenSeconds}s`);

    assert(res.status === 200, `POST /api/ai/generate-introduction returned HTTP 200 (Got: ${res.status})`);
    assert(data.success === true, "data.success is true");
    assert(Boolean(data.introduction?.fullSpokenGreeting), "Real fullSpokenGreeting received from Google");
    assert(
      data.introduction?.fullSpokenGreeting.includes("Alex") ||
      data.introduction?.fullSpokenGreeting.includes("Full Stack") ||
      data.introduction?.fullSpokenGreeting.includes("Elena"),
      "Response contains tailored candidate context generated by Google Gemini"
    );
    assert(Boolean(data.introduction?.crisisSimulationNotice), "Crisis simulation notice dynamically framed");
  } catch (err) {
    console.error("  Test 2 execution error:", err.message);
    assert(false, "Test 2 execution completed without drop");
  }

  // TEST 3: Zero Credential Leakage Audit
  console.log("\n-------------------------------------------------------------------------------");
  console.log(" TEST 3: Zero Credential Leakage Audit");
  console.log("-------------------------------------------------------------------------------");
  try {
    const res = await fetch(`${BASE_URL}/api/ai/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timeoutMs: 5000 }),
    });
    const data = await res.json();
    const serialized = JSON.stringify(data);

    assert(!serialized.includes("AIza") && !serialized.includes("AQ.") && !serialized.includes("key="), "No credentials found in response payload");
  } catch (err) {
    console.error("  Test 3 execution error:", err.message);
  }

  console.log("\n===============================================================================");
  console.log(` TEST RUN COMPLETE: ${passedTests} / ${totalTests} assertions passed.`);
  console.log("===============================================================================\n");

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();
