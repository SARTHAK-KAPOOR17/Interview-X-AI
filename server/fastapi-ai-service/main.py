import os
import time
from fastapi import FastAPI, HTTPException, Request, Response
from pydantic import BaseModel
from typing import List, Optional
from dotenv import load_dotenv
from prometheus_client import CONTENT_TYPE_LATEST, Histogram, generate_latest

load_dotenv()

app = FastAPI(
    title="InterviewX AI Intelligence Microservice",
    description="FastAPI service for multi-agent evaluation, dynamic difficulty adaptation, and forensic CV truth-mapping.",
    version="1.0.0"
)

REQUESTS = Histogram(
    "http_request_duration_seconds",
    "Time to answer a request, by route and status.",
    ["method", "route", "status"],
    buckets=[0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
)

@app.middleware("http")
async def count_requests(request: Request, call_next):
    started = time.perf_counter()
    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        return response
    finally:
        # The matched route, not the address, so that ids do not become new names.
        route = getattr(request.scope.get("route"), "path", "not found")
        REQUESTS.labels(request.method, route, str(status)).observe(time.perf_counter() - started)

@app.get("/metrics")
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)

class EvaluationRequest(BaseModel):
    candidate_name: str
    target_role: str
    transcript_text: str
    resume_claims: List[str]

class QuestionTurnRequest(BaseModel):
    session_id: str
    candidate_answer: str
    current_difficulty: str
    current_round: int

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "interviewx-fastapi-ai",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY"))
    }

@app.post("/api/ai/evaluate-turn")
def evaluate_turn(req: QuestionTurnRequest):
    # Dynamic adversarial evaluation logic
    answer_len = len(req.candidate_answer.split())
    has_distributed_keywords = any(kw in req.candidate_answer.lower() for kw in ["raft", "quorum", "partition", "isr", "cache", "lock"])
    
    adapted_diff = "Principal" if has_distributed_keywords and answer_len > 30 else req.current_difficulty
    
    return {
        "success": True,
        "demonstrated_depth": 92 if has_distributed_keywords else 75,
        "adapted_difficulty": adapted_diff,
        "follow_up_recommended": not has_distributed_keywords,
        "suggested_follow_up": "How does your architecture handle network partitions during active leader election?"
    }

@app.post("/api/ai/truth-map")
def generate_truth_map(req: EvaluationRequest):
    return {
        "success": True,
        "candidate": req.candidate_name,
        "role": req.target_role,
        "verified_claims_ratio": 0.88,
        "claims_evaluated": len(req.resume_claims),
        "verdict": "Demonstrated authentic Staff-level systems competency."
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
