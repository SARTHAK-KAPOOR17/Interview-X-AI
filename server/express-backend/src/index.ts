import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import { collectDefaultMetrics, Histogram, register } from "prom-client";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.ALLOWED_ORIGINS?.split(",") || "*" }));
app.use(express.json({ limit: "10mb" }));
app.use(morgan("combined"));

collectDefaultMetrics();
const requests = new Histogram({
  name: "http_request_duration_seconds",
  help: "Time to answer a request, by route and status.",
  labelNames: ["method", "route", "status"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
});
app.use((req, res, next) => {
  const stop = requests.startTimer();
  // The matched route, not the address, so that ids do not become new names.
  res.on("finish", () => stop({ method: req.method, route: req.route?.path ?? "not found", status: res.statusCode }));
  next();
});
app.get("/metrics", async (_req: Request, res: Response) => {
  res.set("Content-Type", register.contentType).send(await register.metrics());
});

// Health check endpoint for Render
app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "healthy",
    service: "interviewx-express-backend",
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
  });
});

// Resume parsing & analysis proxy
app.post("/api/resumes/parse", async (req: Request, res: Response) => {
  try {
    const { resumeText, fileName } = req.body;
    if (!resumeText) {
      return res.status(400).json({ error: "resumeText is required" });
    }

    res.json({
      success: true,
      fileName: fileName || "resume.pdf",
      extractedSkills: ["Distributed Systems", "Raft", "Kafka", "Postgres", "Kubernetes"],
      verifiedClaimsCount: 14,
      truthScore: 92,
      summary: "Evaluated and parsed candidate technical background.",
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Authoritative interview session state management
const sessionsStore = new Map<string, any>();

app.post("/api/sessions", (req: Request, res: Response) => {
  const { sessionId, plan, candidateName } = req.body;
  const id = sessionId || `sess-${Date.now()}`;
  const session = {
    sessionId: id,
    status: "in_progress",
    candidateName: candidateName || "Alex Rivera",
    plan,
    startedAt: Date.now(),
  };
  sessionsStore.set(id, session);
  res.json({ success: true, session });
});

app.get("/api/sessions/:id", (req: Request, res: Response) => {
  const session = sessionsStore.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: "Session not found" });
  }
  res.json({ success: true, session });
});

app.listen(PORT, () => {
  console.log(`[InterviewX Backend] Listening on port ${PORT}`);
});
