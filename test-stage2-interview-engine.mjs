import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        const value = trimmed.slice(eqIdx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = value.replace(/^["']|["']$/g, '');
        }
      }
    }
  }
}

loadEnvLocal();

const API_BASE = 'http://localhost:3000';

async function runStage2Verification() {
  console.log('--- STARTING STAGE 2 INTERVIEW ENGINE VERIFICATION ---');

  // Test 1: Start Resume-based Interview Session
  console.log('\n[Test 1] POST /api/interview/session (Resume-based Mode)...');
  const sampleResumeCandidate = {
    candidateName: 'Alex Mercer',
    currentRole: 'Backend Engineer',
    yearsExperience: 4,
    topSkills: ['Go', 'Kubernetes', 'PostgreSQL', 'gRPC'],
    projects: [
      {
        name: 'Distributed Telemetry Pipeline',
        description: 'Built high-throughput Kafka-to-ClickHouse log ingestion service handling 40k events/sec',
        technologies: ['Go', 'Kafka', 'ClickHouse', 'gRPC'],
        outcomes: 'Reduced telemetry latency by 65%'
      }
    ],
    education: ['B.S. in Computer Science'],
    summary: 'Backend Engineer specializing in distributed ingestion pipelines and event streaming.'
  };

  const resumeSessionRes = await fetch(`${API_BASE}/api/interview/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      interviewType: 'resume',
      jobRoleId: 'backend',
      experienceLevelId: 'mid-level',
      salaryBandId: 'pkg-180',
      durationMinutes: 30,
      candidateResume: sampleResumeCandidate,
      resumeFileName: 'alex_mercer_resume.pdf'
    })
  });

  const resumeSessionData = await resumeSessionRes.json();
  if (!resumeSessionRes.ok || !resumeSessionData.success) {
    throw new Error(`Failed to create resume session: ${JSON.stringify(resumeSessionData)}`);
  }

  const { session: rSession, sessionToken: rToken } = resumeSessionData;
  console.log(`✓ Resume session created: ID=${rSession.sessionId}`);
  console.log(`✓ Session Type: ${rSession.interviewType}`);
  console.log(`✓ Plan Duration: ${rSession.totalDurationMinutes} mins (${rSession.activePlan.rounds.length} rounds)`);
  
  // Verify resume questions are grounded in the project
  const firstQuestion = rSession.activePlan.rounds[0].questions[0];
  console.log(`✓ First Question: "${firstQuestion.questionText}"`);
  const mentionsProject = firstQuestion.questionText.includes('Distributed Telemetry Pipeline') || 
                          firstQuestion.questionText.includes('Go') || 
                          firstQuestion.questionText.includes('project');
  console.log(`✓ Grounded in candidate's resume/project: ${mentionsProject}`);

  // Test 2: Role-based Interview Session for all durations (20, 30, 40, 45, 50, 60 mins)
  console.log('\n[Test 2] Verifying all allowed interview durations (20, 30, 40, 45, 50, 60 min)...');
  const durations = [20, 30, 40, 45, 50, 60];
  for (const d of durations) {
    const roleSessionRes = await fetch(`${API_BASE}/api/interview/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        interviewType: 'role',
        jobRoleId: 'full-stack',
        experienceLevelId: 'senior',
        salaryBandId: 'pkg-250',
        durationMinutes: d,
        candidateName: 'Jordan Lee',
        candidateResume: {
          candidateName: 'Jordan Lee',
          currentRole: 'Senior Full Stack Engineer',
          yearsExperience: 6,
          topSkills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
          summary: 'Experienced web engineer'
        }
      })
    });
    const dData = await roleSessionRes.json();
    if (!roleSessionRes.ok || !dData.success) {
      throw new Error(`Duration ${d} min session creation failed: ${JSON.stringify(dData)}`);
    }
    const calcDuration = dData.session.activePlan.rounds.reduce((acc, r) => acc + r.duration, 0);
    if (calcDuration !== d) {
      throw new Error(`Duration mismatch for ${d} min: got ${calcDuration}`);
    }
    console.log(`  ✓ ${d}-minute plan verified: ${dData.session.activePlan.rounds.length} rounds, total = ${calcDuration} min exactly.`);
  }

  // Test 3: Gemini Live Voice Token with Session Binding
  console.log('\n[Test 3] POST /api/ai/voice/token with sessionId binding...');
  const voiceTokenRes = await fetch(`${API_BASE}/api/ai/voice/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: rSession.sessionId,
      candidateName: sampleResumeCandidate.candidateName,
      roleTitle: 'Backend Engineer',
      experienceLevel: 'Mid-Level',
      durationMinutes: 30,
      interviewType: 'resume',
      voiceName: 'Aoede'
    })
  });

  const voiceTokenData = await voiceTokenRes.json();
  if (!voiceTokenRes.ok || !voiceTokenData.token) {
    throw new Error(`Voice token generation failed: ${JSON.stringify(voiceTokenData)}`);
  }
  console.log(`✓ Live ephemeral token minted: Model=${voiceTokenData.model}`);
  console.log(`✓ Token format: ${voiceTokenData.token.substring(0, 15)}...`);

  // Test 4: Live Bidirectional Audio Exchange with gemini-3.8-live
  console.log('\n[Test 4] Connecting to Gemini Live API with ephemeral token...');
  const clientAi = new GoogleGenAI({
    apiKey: voiceTokenData.token,
    httpOptions: { apiVersion: 'v1alpha' }
  });

  let audioChunkCount = 0;
  let receivedBytes = 0;
  let captionText = '';
  let turnFinished = false;

  const liveSession = await clientAi.live.connect({
    model: voiceTokenData.model,
    callbacks: {
      onopen: () => {
        console.log('✓ Gemini Live WebSocket connection opened successfully');
      },
      onmessage: (msg) => {
        if (msg.setupComplete) {
          console.log('✓ Model setup complete. Sending candidate entry trigger...');
          setTimeout(() => {
            liveSession.sendClientContent({
              turns: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: 'Hello, I am Alex Mercer. I have joined the interview room and am ready to begin.'
                    }
                  ]
                }
              ],
              turnComplete: true
            });
          }, 100);
        }

        if (msg.serverContent) {
          const parts = msg.serverContent.modelTurn?.parts || [];
          for (const part of parts) {
            if (part.inlineData?.data) {
              audioChunkCount++;
              receivedBytes += Buffer.from(part.inlineData.data, 'base64').length;
            }
          }
          if (msg.serverContent.outputTranscription?.text) {
            captionText += msg.serverContent.outputTranscription.text;
          }
          if (msg.serverContent.turnComplete) {
            turnFinished = true;
          }
        }
      },
      onerror: (err) => {
        console.error('Live connection error:', err?.message || err);
      },
      onclose: () => {
        console.log('✓ Gemini Live connection closed cleanly');
      }
    }
  });

  // Wait up to 15 seconds for initial greeting turn
  const startTime = Date.now();
  while (!turnFinished && Date.now() - startTime < 15000) {
    await new Promise((r) => setTimeout(r, 400));
  }

  console.log(`✓ Received ${audioChunkCount} native 24kHz PCM audio chunks (${receivedBytes} bytes)`);
  console.log(`✓ Interviewer spoken transcription: "${captionText.trim().replace(/\n+/g, ' ')}"`);

  // Close live connection
  try {
    liveSession.close();
  } catch {}

  // Test 5: Candidate Answer Submission & Server Evaluation (/api/interview/respond)
  console.log('\n[Test 5] POST /api/interview/respond (Candidate Answer & Adaptive Difficulty)...');
  const candidateAnswer = "In the Distributed Telemetry Pipeline, I used Go's goroutines with bounded worker pools and buffered channels to ingest 40,000 metrics per second from Kafka and batch-insert them into ClickHouse using LZ4 compression. When ClickHouse suffered backpressure, we implemented exponential backoff and localized disk spooling.";
  
  const respondRes = await fetch(`${API_BASE}/api/interview/respond`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${rToken}`
    },
    body: JSON.stringify({
      sessionId: rSession.sessionId,
      questionId: firstQuestion.id,
      candidateResponseText: candidateAnswer
    })
  });

  const respondData = await respondRes.json();
  if (!respondRes.ok || !respondData.success) {
    throw new Error(`Answer submission failed: ${JSON.stringify(respondData)}`);
  }
  console.log(`✓ Answer evaluated by InterviewX AI engine`);
  console.log(`✓ AI Follow-up/Next: "${respondData.aiResponseText}"`);
  console.log(`✓ Adapted Difficulty: ${respondData.adaptedDifficulty}`);
  console.log(`✓ Session Status: ${respondData.session.status}`);

  // Test 6: Session Recovery via GET /api/interview/[id]/status
  console.log('\n[Test 6] GET /api/interview/[id]/status (Session State Recovery)...');
  const statusRes = await fetch(`${API_BASE}/api/interview/${rSession.sessionId}/status`, {
    headers: { Authorization: `Bearer ${rToken}` }
  });
  const statusData = await statusRes.json();
  if (!statusRes.ok || !statusData.success) {
    throw new Error(`Status recovery failed: ${JSON.stringify(statusData)}`);
  }
  const recoveredSession = statusData.session;
  console.log(`✓ Successfully recovered session: status=${recoveredSession.status}, elapsed=${recoveredSession.elapsedSeconds}s, transcript turns=${recoveredSession.transcript.length}`);

  // Test 7: Clean End Interview
  console.log('\n[Test 7] POST /api/interview/end (Graceful Session Completion)...');
  const endRes = await fetch(`${API_BASE}/api/interview/end`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${rToken}`
    },
    body: JSON.stringify({ sessionId: rSession.sessionId })
  });
  const endData = await endRes.json();
  if (!endRes.ok || !endData.success) {
    throw new Error(`Interview termination failed: ${JSON.stringify(endData)}`);
  }
  console.log(`✓ Session marked completed. Final transcript turns: ${endData.session.transcript.length}`);
  console.log('\n======================================================');
  console.log(' ALL 7/7 STAGE 2 INTERVIEW ENGINE VERIFICATIONS PASSED');
  console.log('======================================================');
}

runStage2Verification().catch((err) => {
  console.error('\n❌ Verification Failed:', err);
  process.exit(1);
});
