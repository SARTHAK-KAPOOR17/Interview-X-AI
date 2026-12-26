// Measures how much one copy of the web app can handle. It skips Nginx, whose limits would stop it.
//   docker compose run --rm load-test
import http from "k6/http";
import { check } from "k6";

const base = __ENV.TARGET || "http://web:3000";
const users = Number(__ENV.USERS || 50);

export const options = {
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
