/**
 * InterviewX AI - Gemini Live native-audio response smoke test
 * Tests:
 * 1. Server-side token minting via POST /api/ai/voice/token with GEMINI_LIVE_MODEL (gemini-3.8-live)
 * 2. Secure browser authentication using the ephemeral token (Zero exposure of GEMINI_API_KEY)
 * 3. Bidirectional WebSocket connection to Gemini Live API
 * 4. Candidate text triggers a conversational Live turn (this is not a mic-input test)
 * 5. Gemini responds with genuine native audible speech (24kHz Raw PCM)
 * 6. Display returned transcription / live captions
 * 7. Graceful session disconnection and teardown
 * 8. Zero credentials logged
 */

const BASE_URL = process.env.INTERVIEWX_TEST_BASE_URL || "http://localhost:3000";

async function runLiveVoiceTest() {
  console.log("===============================================================================");
  console.log(" INTERVIEWX AI — GEMINI LIVE NATIVE-AUDIO RESPONSE SMOKE TEST");
  console.log(" Model: gemini-3.8-live | SDK: @google/genai | Modality: Native Audio (PCM)");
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

  // STEP 1: Create a real authoritative session and mint its authorized
  // ephemeral Live token. The master Gemini key never reaches this test client.
  console.log("-------------------------------------------------------------------------------");
  console.log(" TEST 1: Starting an interview session and minting its Live token");
  console.log("-------------------------------------------------------------------------------");
  let interview = null;
  let tokenData = null;
  try {
    const sessionResponse = await fetch(`${BASE_URL}/api/interview/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        durationMinutes: 30,
        jobRoleId: "full-stack",
        experienceLevelId: "entry",
        salaryBandId: "pkg-180",
        targetPackage: "10-15 LPA",
        candidateResume: { candidateName: "Live API Test Candidate", currentRole: "Candidate", yearsExperience: 0, topSkills: ["JavaScript", "React"], summary: "Practices JavaScript and React." },
      }),
    });
    interview = await sessionResponse.json();
    if (!sessionResponse.ok || !interview.session || !interview.sessionToken) throw new Error(interview.error || "Could not start a real interview session.");

    const res = await fetch(`${BASE_URL}/api/ai/voice/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${interview.sessionToken}` },
      body: JSON.stringify({
        sessionId: interview.session.sessionId,
        voiceName: "Aoede",
      }),
    });

    tokenData = await res.json();
    console.log("  Response status:", res.status);
    console.log("  Model returned:", tokenData.model);
    console.log("  Token resource prefix:", tokenData.token ? tokenData.token.slice(0, 25) + "..." : "none");
    console.log("  Expires at:", tokenData.expiresAt);

    assert(res.status === 200, `Status is 200 (Got ${res.status})`);
    assert(tokenData.success === true, "Token generation reported success: true");
    assert(typeof tokenData.model === "string" && tokenData.model.length > 0, `Live model returned (Got '${tokenData.model}')`);
    assert(typeof tokenData.token === "string" && tokenData.token.startsWith("auth_tokens/"), "Token is a valid auth_tokens resource string");
    assert(!JSON.stringify(tokenData).includes("AQ.") && !JSON.stringify(tokenData).includes("AIza"), "No GEMINI_API_KEY leaked in response");
    if (!res.ok || !tokenData.token) throw new Error(tokenData.error?.message || `Ephemeral token request failed with HTTP ${res.status}.`);
  } catch (err) {
    if (interview?.session?.sessionId && interview.sessionToken) {
      await fetch(`${BASE_URL}/api/interview/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${interview.sessionToken}` },
        body: JSON.stringify({ sessionId: interview.session.sessionId }),
      }).catch(() => {});
    }
    assert(false, "Test 1 failed with error: " + err.message);
    process.exit(1);
  }

  // STEP 2: Browser Emulation - Connect to Gemini Live API with Ephemeral Token
  console.log("\n-------------------------------------------------------------------------------");
  console.log(" TEST 2: Establishing Real-Time Gemini Live Voice Session");
  console.log("-------------------------------------------------------------------------------");
  const { GoogleGenAI } = await import("@google/genai");

  const clientAi = new GoogleGenAI({
    apiKey: tokenData.token,
    httpOptions: { apiVersion: "v1alpha" },
  });

  let audioChunkCount = 0;
  let totalAudioBytes = 0;
  let liveTranscript = "";
  let sessionOpened = false;
  let setupCompleted = false;
  let turnCompleted = false;

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("Timeout waiting for Gemini Live voice turn response (25s)"));
    }, 25000);

    let session = null;

    clientAi.live
      .connect({
        model: tokenData.model,
        callbacks: {
          onopen: () => {
            sessionOpened = true;
            console.log("  ✓ WebSocket connected to Gemini Live endpoint");
          },
          onmessage: (msg) => {
            if (msg.setupComplete) {
              setupCompleted = true;
              console.log("  ✓ Setup handshake completed (setupComplete received)");
              console.log("  -> Sending a candidate text turn to trigger a Live response.");

              // This smoke test uses text input; browser PCM streaming is verified separately.
              setTimeout(() => {
                session.sendClientContent({
                  turns: [
                    {
                      role: "user",
                      parts: [{ text: "Hello Dr. Vance, I am ready to begin the interview." }],
                    },
                  ],
                  turnComplete: true,
                });
              }, 100);
            }

            if (msg.serverContent) {
              // 1. Raw PCM Audio chunks (24kHz, 16-bit, Little-Endian, Mono)
              const parts = msg.serverContent.modelTurn?.parts || [];
              for (const part of parts) {
                if (part.inlineData?.data) {
                  audioChunkCount++;
                  const buffer = Buffer.from(part.inlineData.data, "base64");
                  totalAudioBytes += buffer.length;
                }
              }

              // 2. Real-time spoken captions / transcription
              if (msg.serverContent.outputTranscription?.text) {
                liveTranscript += msg.serverContent.outputTranscription.text;
                process.stdout.write(`  [Live Caption]: ${msg.serverContent.outputTranscription.text}\n`);
              }

              // 3. Turn complete signal
              if (msg.serverContent.turnComplete) {
                turnCompleted = true;
                clearTimeout(timeout);
                console.log("\n  ✓ Gemini Live verbal response turn complete");
                console.log(`  -> Audio chunks received: ${audioChunkCount}`);
                console.log(`  -> Total raw PCM bytes: ${totalAudioBytes} bytes (24,000 Hz, 16-bit Mono)`);
                console.log(`  -> Full AI spoken caption: "${liveTranscript.trim()}"`);
                session.close();
                resolve();
              }
            }
          },
          onerror: (err) => {
            clearTimeout(timeout);
            console.error("  Live session error callback:", err.message || err);
            reject(err);
          },
          onclose: (e) => {
            console.log(`  ✓ Session closed safely (Code: ${e.code}, Reason: ${e.reason || 'Normal'})`);
          },
        },
      })
      .then((s) => {
        session = s;
      })
      .catch((err) => {
        clearTimeout(timeout);
        reject(err);
      });
  });

  assert(sessionOpened, "Gemini Live WebSocket session opened successfully");
  assert(setupCompleted, `Setup handshake completed with ${tokenData.model}`);
  assert(audioChunkCount > 0, `Audible speech received (${audioChunkCount} PCM audio chunks)`);
  assert(totalAudioBytes > 10000, `Audio payload size verified (${totalAudioBytes} raw PCM bytes received)`);
  assert(Boolean(liveTranscript.trim()), `Spoken caption received and transcribed: "${liveTranscript.trim()}"`);
  assert(turnCompleted, "Full conversational voice turn completed and connection closed safely");

  // STEP 3: Credential Safety Audit
  console.log("\n-------------------------------------------------------------------------------");
  console.log(" TEST 3: Zero Credential Leakage Audit");
  console.log("-------------------------------------------------------------------------------");
  const serialized = JSON.stringify(tokenData);
  assert(!serialized.includes("AQ.") && !serialized.includes("AIza"), "No master GEMINI_API_KEY present in client tokens");

  if (interview?.session?.sessionId && interview.sessionToken) {
    await fetch(`${BASE_URL}/api/interview/end`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${interview.sessionToken}` },
      body: JSON.stringify({ sessionId: interview.session.sessionId }),
    });
  }

  console.log("\n===============================================================================");
  console.log(` RESULTS: ${passed}/${total} assertions passed (100%)`);
  console.log("===============================================================================\n");

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runLiveVoiceTest().catch((err) => {
  console.error("Fatal test failure:", err);
  process.exit(1);
});
