// Measures how much one copy of the web app can handle. It skips Nginx, whose limits would stop it.
//   docker compose run --rm load-test                  one minute with 50 users
//   MODE=limit docker compose run --rm load-test       raises the load until it is too much
import http from "k6/http";
import { check } from "k6";

const base = __ENV.TARGET || "http://web:3000";
const users = Number(__ENV.USERS || 50);

// The limit: ten seconds at each speed, one request at a time, like many visitors who do not wait for each other.
const steps = (__ENV.STEPS || "100,200,300,400,500,600,800").split(",").map(Number);
const scenarios = Object.fromEntries(steps.map((rate, i) => [`at${rate}`, { executor: "constant-arrival-rate", rate, duration: "10s", startTime: `${i * 12}s`, preAllocatedVUs: 100, maxVUs: 1000, gracefulStop: "2s", exec: "one" }]));

export const options = __ENV.MODE === "limit" ? {
  scenarios,
  // Not real limits. k6 only keeps separate numbers for something that has a threshold.
  thresholds: Object.fromEntries(steps.flatMap((rate) => [[`http_req_duration{scenario:at${rate}}`, ["max>=0"]], [`http_req_failed{scenario:at${rate}}`, ["rate>=0"]], [`http_reqs{scenario:at${rate}}`, ["count>=0"]]])),
  summaryTrendStats: ["med", "p(95)"],
} : {
  stages: [
    { duration: "10s", target: users },
    { duration: "40s", target: users },
    { duration: "5s", target: 0 },
  ],
  thresholds: { http_req_failed: ["rate<0.01"], http_req_duration: ["p(95)<1000"], checks: ["rate>0.99"] },
  summaryTrendStats: ["avg", "med", "p(95)", "p(99)", "max"],
};

const pages = ["/", "/aptitude", "/coding-practice", "/coding-practice/two-sum", "/system-design", "/login"];

export default function () {
  const page = http.get(base + pages[Math.floor(Math.random() * pages.length)]);
  check(page, { "page loads": (r) => r.status === 200 });
  const list = http.get(`${base}/api/aptitude/questions?topic=average`);
  check(list, { "questions load": (r) => r.status === 200 && r.json("questions").length > 0 });
  const answer = http.post(`${base}/api/aptitude/check`, JSON.stringify({ questionId: "average.1" }), { headers: { "Content-Type": "application/json" } });
  check(answer, { "answer is checked": (r) => r.status === 200 && r.json("correctOption") === 0 });
}

export function one() {
  if (Math.random() < 0.5) http.get(base + pages[Math.floor(Math.random() * pages.length)]);
  else http.get(`${base}/api/aptitude/questions?topic=average`);
}

function table({ metrics }) {
  const lines = steps.map((rate) => {
    const of = (name) => metrics[`${name}{scenario:at${rate}}`]?.values ?? {};
    const answered = (of("http_reqs").count ?? 0) / 10, p95 = of("http_req_duration")["p(95)"] ?? 0, failed = (of("http_req_failed").rate ?? 0) * 100;
    const good = answered > rate * 0.97 && p95 < 1000 && failed < 1;
    return `${String(rate).padStart(6)} wanted ${answered.toFixed(0).padStart(6)} answered   95% within ${p95.toFixed(0).padStart(5)} ms   ${failed.toFixed(1)}% failed   ${good ? "ok" : "too much"}`;
  });
  return { stdout: `\nRequests a second\n${lines.join("\n")}\n` };
}
export const handleSummary = __ENV.MODE === "limit" ? table : undefined;
