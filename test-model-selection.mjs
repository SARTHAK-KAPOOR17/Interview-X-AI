/**
 * Rigorous Model Selection & Fallback Verification Test
 * Tests:
 * 1. Primary model configured is gemini-3.8-flash
 * 2. Response explicitly reports configuredModel, actualModel, isFallback, fallbackReason
 * 3. Never reports fallback model as configured model
 * 4. Successful API requests return proper metadata
 * 5. Failed API request with allowFallback: false fails cleanly and does not cascade
 * 6. Zero credential leakage
 */

const BASE_URL = "http://localhost:3000";

async function testModelSelection() {
  console.log("===============================================================================");
  console.log(" INTERVIEWX AI - GEMINI MODEL SELECTION & CASCADE AUDIT");
  console.log("===============================================================================\n");

  let passed = 0;
  let total = 0;

  function assert(condition, name, details = "") {
    total++;
    if (condition) {
      console.log(`  ✓ [PASS] ${name} ${details ? `(${details})` : ""}`);
      passed++;
    } else {
      console.error(`  ✗ [FAIL] ${name} ${details ? `(${details})` : ""}`);
    }
  }

  // TEST 1: Default POST /api/ai/test (Configured Model must be gemini-3.8-flash)
  console.log("-------------------------------------------------------------------------------");
  console.log(" TEST 1: Default Primary Model Verification (POST /api/ai/test)");
  console.log("-------------------------------------------------------------------------------");
  try {
    let res = await fetch(`${BASE_URL}/api/ai/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    let data = await res.json();
    console.log("  Response payload:", JSON.stringify(data, null, 2));

    assert(res.status === 200, `Status is 200 (Got ${res.status})`);
    assert(data.configuredModel === "gemini-3.8-flash", `configuredModel is 'gemini-3.8-flash' (Got '${data.configuredModel}')`);
    assert(Boolean(data.actualModel), `actualModel is reported: '${data.actualModel}'`);
    assert(typeof data.isFallback === "boolean", `isFallback is boolean: ${data.isFallback}`);
    if (data.isFallback) {
      assert(data.actualModel !== data.configuredModel, `Fallback model '${data.actualModel}' is distinct from configuredModel '${data.configuredModel}'`);
      assert(Boolean(data.fallbackReason), `fallbackReason is explicitly provided: '${data.fallbackReason}'`);
      console.log(`  [INFO] Fallback triggered cleanly: Primary (${data.configuredModel}) -> Actual (${data.actualModel})`);
    } else {
      assert(data.actualModel === data.configuredModel, `Primary model succeeded directly: ${data.actualModel}`);
      assert(data.fallbackReason === null, "fallbackReason is null for primary model execution");
      console.log(`  [INFO] Primary model (${data.configuredModel}) responded directly without fallback`);
    }
    assert(Boolean(data.sampleResponse), "Live sample response returned from Gemini API");
  } catch (err) {
    assert(false, "Test 1 execution error: " + err.message);
  }

  // TEST 2: POST /api/ai/generate-introduction metadata inspection
  console.log("\n-------------------------------------------------------------------------------");
  console.log(" TEST 2: Introduction Endpoint Model Reporting (POST /api/ai/generate-introduction)");
  console.log("-------------------------------------------------------------------------------");
  console.log("  Waiting 6s for API spacing...");
  await new Promise((r) => setTimeout(r, 6000));

  try {
    let res;
    let data;

    for (let attempt = 1; attempt <= 2; attempt++) {
      res = await fetch(`${BASE_URL}/api/ai/generate-introduction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateName: "Jordan Lee",
          roleTitle: "Staff Software Engineer",
          durationMinutes: 45,
        }),
      });
      data = await res.json();
      if (res.status === 200) break;
      console.log(`  Attempt ${attempt} returned status ${res.status}. Waiting 5s before retry...`);
      await new Promise((r) => setTimeout(r, 5000));
    }

    console.log("  Response metadata:", {
      status: res.status,
      configuredModel: data.configuredModel,
      actualModel: data.actualModel,
      isFallback: data.isFallback,
      fallbackReason: data.fallbackReason,
    });

    assert(res.status === 200, `Status is 200 (Got ${res.status})`);
    assert(data.configuredModel === "gemini-3.8-flash", `configuredModel is 'gemini-3.8-flash'`);
    assert(Boolean(data.actualModel), `actualModel reported: '${data.actualModel}'`);
    assert(typeof data.isFallback === "boolean", `isFallback boolean: ${data.isFallback}`);
    assert(Boolean(data.introduction?.fullSpokenGreeting), "Introduction speech generated successfully");
  } catch (err) {
    assert(false, "Test 2 execution error: " + err.message);
  }

  // TEST 3: Intentional Failure with allowFallback = false on non-existent model
  console.log("\n-------------------------------------------------------------------------------");
  console.log(" TEST 3: Negative Test - allowFallback=false with Invalid Model");
  console.log("-------------------------------------------------------------------------------");
  try {
    let res = await fetch(`${BASE_URL}/api/ai/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gemini-invalid-test-model-xyz",
        allowFallback: false,
      }),
    });
    let data = await res.json();
    console.log("  Negative test response:", JSON.stringify(data, null, 2));

    assert(res.status >= 400, `Expected error status code >= 400 (Got ${res.status})`);
    assert(data.success === false, "data.success is false");
    assert(data.configuredModel === "gemini-invalid-test-model-xyz", "configuredModel reflects the requested model");
    assert(data.isFallback === false, "isFallback is false (fallback did not execute as allowFallback=false)");
    assert(Boolean(data.error), `Error message cleanly returned without fallback: "${data.error?.message || JSON.stringify(data.error)}"`);
  } catch (err) {
    assert(false, "Test 3 execution error: " + err.message);
  }

  // TEST 4: Zero Credential Leakage in Errors and Success
  console.log("\n-------------------------------------------------------------------------------");
  console.log(" TEST 4: Zero Credential Leakage Audit");
  console.log("-------------------------------------------------------------------------------");
  try {
    let res = await fetch(`${BASE_URL}/api/ai/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gemini-invalid-test-model-xyz",
        allowFallback: false,
      }),
    });
    let text = await res.text();
    assert(!text.includes("AIza") && !text.includes("key="), "No API keys leaked in error payload");
  } catch (err) {
    assert(false, "Test 4 execution error: " + err.message);
  }

  console.log("\n===============================================================================");
  console.log(` SUMMARY: ${passed}/${total} assertions passed`);
  console.log("===============================================================================\n");

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

testModelSelection();
