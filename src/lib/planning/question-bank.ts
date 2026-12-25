import { normalizeTargetPackage } from "./package-bands.ts";

/** Curated interview prompts. Gemini chooses among these using the actual
 * candidate context; this catalogue is not an ordered script. */
export type BankQuestion = {
  id: string;
  category: string;
  technology: string;
  difficulty: "Easy" | "Medium" | "Hard" | "Advanced";
  packageBands: string[];
  questionType: "conceptual" | "practical" | "scenario-based" | "behavioural" | "project-based";
  expectedAnswerPoints: string[];
  followUps: string[];
  timeEstimateMinutes: number;
  roles: string[];
  prompt: string;
};

const webRoles = ["full-stack", "frontend", "backend"];
const bands = ["0-10", "10-20", "20-30", "30-40", "40-50"];

export const INTERVIEW_QUESTION_BANK: readonly BankQuestion[] = [
  { id: "intro-journey", category: "Introduction", technology: "General", difficulty: "Easy", packageBands: bands, questionType: "behavioural", expectedAnswerPoints: ["Relevant experience", "Learning journey", "Role motivation"], followUps: ["Which part of that journey best prepared you for this role?"], timeEstimateMinutes: 3, roles: ["*"], prompt: "Tell me about your technical journey and the kind of engineering problems you most enjoy solving." },
  { id: "behaviour-deadline", category: "Behavioural", technology: "Delivery", difficulty: "Medium", packageBands: bands, questionType: "scenario-based", expectedAnswerPoints: ["Scope assessment", "Early communication", "Risk-based prioritization", "Honest status"], followUps: ["What would you communicate to your lead today?"], timeEstimateMinutes: 4, roles: ["*"], prompt: "A feature is incomplete and the deadline is tomorrow. How would you decide what to finish, what to defer, and what to tell the team?" },
  { id: "behaviour-disagreement", category: "Behavioural", technology: "Teamwork", difficulty: "Medium", packageBands: bands, questionType: "behavioural", expectedAnswerPoints: ["Specific disagreement", "Evidence-based discussion", "Outcome", "Reflection"], followUps: ["What would you do if the team chose the other option?"], timeEstimateMinutes: 4, roles: ["*"], prompt: "Tell me about a technical disagreement with a teammate. How did you work toward a decision?" },
  { id: "behaviour-mistake", category: "Behavioural", technology: "Ownership", difficulty: "Medium", packageBands: bands, questionType: "behavioural", expectedAnswerPoints: ["Accountability", "Impact mitigation", "Learning"], followUps: ["What changed in your process afterward?"], timeEstimateMinutes: 4, roles: ["*"], prompt: "Describe a mistake you made in a project and how you handled its impact." },
  { id: "behaviour-motivation", category: "Behavioural", technology: "Role motivation", difficulty: "Easy", packageBands: bands, questionType: "behavioural", expectedAnswerPoints: ["Role fit", "Relevant strengths", "Specific motivation"], followUps: ["Which experience best demonstrates that strength?"], timeEstimateMinutes: 3, roles: ["*"], prompt: "What makes this role a good next step for you, and which strength would you bring to the team?" },
  { id: "behaviour-hard-problem", category: "Behavioural", technology: "Problem solving", difficulty: "Medium", packageBands: bands, questionType: "behavioural", expectedAnswerPoints: ["Problem framing", "Personal actions", "Result", "Learning"], followUps: ["What did you try first, and what made you change direction?"], timeEstimateMinutes: 5, roles: ["*"], prompt: "Tell me about a difficult technical problem you personally worked through. How did you narrow down the cause?" },
  { id: "project-architecture", category: "Projects", technology: "Architecture", difficulty: "Medium", packageBands: bands, questionType: "project-based", expectedAnswerPoints: ["Problem and users", "Component boundaries", "Data flow", "Candidate ownership"], followUps: ["Where was the most important boundary, and why?"], timeEstimateMinutes: 6, roles: ["*"], prompt: "Walk me through the architecture of a project you worked on, from the user action to the data being stored." },
  { id: "project-tradeoff", category: "Projects", technology: "Engineering decisions", difficulty: "Hard", packageBands: ["20-30", "30-40", "40-50"], questionType: "project-based", expectedAnswerPoints: ["Alternatives", "Constraints", "Trade-offs", "Measured outcome"], followUps: ["What evidence would make you revisit that decision?"], timeEstimateMinutes: 6, roles: ["*"], prompt: "Choose a technical decision in one of your projects. What alternatives did you consider, and what trade-off did you accept?" },
  { id: "project-scale", category: "Projects", technology: "Scalability", difficulty: "Advanced", packageBands: ["30-40", "40-50"], questionType: "scenario-based", expectedAnswerPoints: ["Bottleneck identification", "Measurement", "Incremental design", "Failure modes"], followUps: ["Which measurement would you collect before changing the design?"], timeEstimateMinutes: 7, roles: ["*"], prompt: "If usage of your project grew by two orders of magnitude, what would you measure first and which part would you redesign first?" },
  { id: "project-failure", category: "Projects", technology: "Reliability", difficulty: "Medium", packageBands: bands, questionType: "scenario-based", expectedAnswerPoints: ["Impact assessment", "Fallback behavior", "Recovery", "Data integrity"], followUps: ["How would you prevent a retry from applying the operation twice?"], timeEstimateMinutes: 5, roles: ["*"], prompt: "What would users experience if a major dependency in your project became unavailable? How should the system recover?" },
  { id: "stack-choice", category: "Projects", technology: "Technology selection", difficulty: "Medium", packageBands: bands, questionType: "project-based", expectedAnswerPoints: ["Requirements", "Alternatives", "Team constraints", "Trade-offs"], followUps: ["What new constraint would make you choose a different stack?"], timeEstimateMinutes: 5, roles: ["*"], prompt: "How did you choose the main technologies for a project, and what alternatives did you consider?" },
  { id: "javascript-event-loop", category: "JavaScript", technology: "JavaScript", difficulty: "Medium", packageBands: bands, questionType: "conceptual", expectedAnswerPoints: ["Call stack", "Task queues", "Microtasks", "Event loop ordering"], followUps: ["Where would a resolved Promise callback run relative to a timer callback?"], timeEstimateMinutes: 5, roles: webRoles, prompt: "Explain how the JavaScript event loop schedules synchronous code, Promise callbacks, and timers." },
  { id: "javascript-async-failure", category: "JavaScript", technology: "JavaScript", difficulty: "Hard", packageBands: ["20-30", "30-40", "40-50"], questionType: "scenario-based", expectedAnswerPoints: ["Concurrent work", "Cancellation or timeout", "Error propagation", "Resource cleanup"], followUps: ["How would you cancel work that is no longer needed?"], timeEstimateMinutes: 6, roles: webRoles, prompt: "A page starts several concurrent API requests, but the user changes filters before they finish. How would you prevent stale results and handle failures?" },
  { id: "react-rerender", category: "React", technology: "React", difficulty: "Medium", packageBands: bands, questionType: "scenario-based", expectedAnswerPoints: ["Reproduction", "Profiler", "State ownership", "Measured optimization"], followUps: ["How would you confirm your optimization improved the user experience?"], timeEstimateMinutes: 5, roles: ["full-stack", "frontend"], prompt: "A React component is rendering repeatedly and the page feels slow. How would you find the cause before changing the code?" },
  { id: "react-state", category: "React", technology: "React", difficulty: "Easy", packageBands: bands, questionType: "practical", expectedAnswerPoints: ["State ownership", "Controlled input", "Validation", "Accessible feedback"], followUps: ["When would you move some of this state into a child or shared store?"], timeEstimateMinutes: 4, roles: ["full-stack", "frontend"], prompt: "How would you implement a multi-field form with validation while keeping state and rendering manageable?" },
  { id: "react-data-fetch", category: "React", technology: "React", difficulty: "Hard", packageBands: ["20-30", "30-40", "40-50"], questionType: "practical", expectedAnswerPoints: ["Loading and error states", "Caching", "Race handling", "Invalidation"], followUps: ["How would you keep two views consistent after a mutation?"], timeEstimateMinutes: 6, roles: ["full-stack", "frontend"], prompt: "Design the data-fetching approach for a dashboard that supports filtering, retries, and edits without showing stale results." },
  { id: "react-reconciliation", category: "React", technology: "React", difficulty: "Medium", packageBands: bands, questionType: "conceptual", expectedAnswerPoints: ["Render output comparison", "Keys and identity", "Preserving state", "DOM update minimization"], followUps: ["Why can an unstable list key cause state to appear on the wrong row?"], timeEstimateMinutes: 4, roles: ["full-stack", "frontend"], prompt: "What happens during React reconciliation, and how do keys affect component identity in a list?" },
  { id: "javascript-equality", category: "JavaScript", technology: "JavaScript", difficulty: "Easy", packageBands: bands, questionType: "conceptual", expectedAnswerPoints: ["Strict equality", "Coercion", "Type awareness", "Example"], followUps: ["Can you give an example where loose equality gives a surprising result?"], timeEstimateMinutes: 3, roles: webRoles, prompt: "What is the difference between == and === in JavaScript, and when can coercion create a bug?" },
  { id: "html-css-layout", category: "HTML and CSS", technology: "Web platform", difficulty: "Easy", packageBands: bands, questionType: "practical", expectedAnswerPoints: ["Semantic HTML", "Responsive layout", "Keyboard access", "CSS layout model"], followUps: ["How would you verify the layout remains usable with keyboard and zoom?"], timeEstimateMinutes: 4, roles: ["full-stack", "frontend"], prompt: "How would you build a responsive two-column page that becomes a single column on a phone and remains keyboard accessible?" },
  { id: "node-api-retry", category: "Node.js and APIs", technology: "Node.js", difficulty: "Medium", packageBands: bands, questionType: "practical", expectedAnswerPoints: ["Validation", "Status codes", "Idempotency", "Error boundaries"], followUps: ["What should happen if the client retries after the server committed but before the response arrived?"], timeEstimateMinutes: 5, roles: ["full-stack", "backend"], prompt: "Design an API endpoint that creates an order. What would you validate, return, and do to make client retries safe?" },
  { id: "express-middleware", category: "Express.js", technology: "Express.js", difficulty: "Easy", packageBands: bands, questionType: "conceptual", expectedAnswerPoints: ["Request pipeline", "next semantics", "Error middleware", "Ordering"], followUps: ["How would an asynchronous error reach the error handler?"], timeEstimateMinutes: 4, roles: ["full-stack", "backend"], prompt: "What does Express middleware do, and how can middleware ordering affect authentication and error handling?" },
  { id: "express-structure", category: "Express.js", technology: "Express.js", difficulty: "Medium", packageBands: bands, questionType: "practical", expectedAnswerPoints: ["Route boundaries", "Business logic separation", "Validation", "Consistent errors"], followUps: ["Where would you put a transaction that spans multiple data operations?"], timeEstimateMinutes: 5, roles: ["full-stack", "backend"], prompt: "How would you organize a growing Express application so route handling, validation, business logic, and data access remain testable?" },
  { id: "api-pagination", category: "REST APIs", technology: "HTTP", difficulty: "Hard", packageBands: ["10-20", "20-30", "30-40", "40-50"], questionType: "practical", expectedAnswerPoints: ["Stable ordering", "Cursor vs offset", "Validation", "Consistency"], followUps: ["What happens when new records are inserted while a user is paging?"], timeEstimateMinutes: 6, roles: ["full-stack", "backend"], prompt: "Design pagination for an API whose records change frequently. How would you keep pages stable and queries efficient?" },
  { id: "auth-idor", category: "Authentication and authorization", technology: "Security", difficulty: "Medium", packageBands: bands, questionType: "scenario-based", expectedAnswerPoints: ["Server-side ownership check", "Authentication vs authorization", "Deny by default", "Testing"], followUps: ["Where should the ownership check happen, and how would you test it?"], timeEstimateMinutes: 5, roles: ["full-stack", "backend"], prompt: "A user can read another user's record by changing an ID in the URL. How would you fix the authorization flaw?" },
  { id: "mongodb-slow", category: "MongoDB", technology: "MongoDB", difficulty: "Medium", packageBands: bands, questionType: "scenario-based", expectedAnswerPoints: ["Query shape", "Explain plan", "Index choice", "Write/read trade-off"], followUps: ["How would you check that the index is helping rather than adding write cost?"], timeEstimateMinutes: 5, roles: ["full-stack", "backend"], prompt: "A MongoDB query becomes slower as a collection grows. What would you inspect and how would you choose an index?" },
  { id: "sql-concurrency", category: "SQL and databases", technology: "SQL", difficulty: "Hard", packageBands: ["20-30", "30-40", "40-50"], questionType: "scenario-based", expectedAnswerPoints: ["Transaction boundary", "Isolation or optimistic locking", "Conflict handling", "Consistency"], followUps: ["How should the client recognize and recover from a conflict?"], timeEstimateMinutes: 6, roles: ["full-stack", "backend"], prompt: "Two requests update the same account balance at nearly the same time. How would you prevent lost updates?" },
  { id: "production-debug", category: "Deployment and debugging", technology: "Operations", difficulty: "Medium", packageBands: bands, questionType: "scenario-based", expectedAnswerPoints: ["Reproduce and scope", "Logs and metrics", "Environment/config differences", "Rollback or mitigation"], followUps: ["What signal would tell you the issue is resolved?"], timeEstimateMinutes: 5, roles: ["*"], prompt: "An API works locally but fails after deployment. What would you check first, and how would you reduce user impact while investigating?" },
  { id: "system-load", category: "System design", technology: "Distributed systems", difficulty: "Advanced", packageBands: ["30-40", "40-50"], questionType: "scenario-based", expectedAnswerPoints: ["Load measurement", "Backpressure", "Caching or queueing trade-offs", "Degradation strategy"], followUps: ["How would you protect the database when the queue is full?"], timeEstimateMinutes: 7, roles: ["full-stack", "backend"], prompt: "A service receives a sudden tenfold increase in traffic. How would you keep it responsive without overwhelming its database?" },
  { id: "database-outage", category: "Database", technology: "Reliability", difficulty: "Hard", packageBands: ["20-30", "30-40", "40-50"], questionType: "scenario-based", expectedAnswerPoints: ["Fail-safe behavior", "Bounded retries", "Degraded operation", "Recovery and reconciliation"], followUps: ["How would you prevent retries from amplifying the outage?"], timeEstimateMinutes: 5, roles: ["full-stack", "backend"], prompt: "Your primary database is unavailable for several minutes. How should the API behave, and how would you restore consistency afterward?" },
  { id: "slow-request", category: "Node.js and APIs", technology: "API performance", difficulty: "Medium", packageBands: bands, questionType: "scenario-based", expectedAnswerPoints: ["Trace the critical path", "Timeouts", "Dependency timing", "User-facing fallback"], followUps: ["Which span or metric would help identify the slow dependency?"], timeEstimateMinutes: 5, roles: ["full-stack", "backend"], prompt: "One API request sometimes takes twenty seconds. How would you find the delay and keep clients from waiting indefinitely?" },
  { id: "dsa-hashmap", category: "DSA", technology: "Data structures", difficulty: "Easy", packageBands: bands, questionType: "practical", expectedAnswerPoints: ["Hash set or map", "Single-pass reasoning", "Complexity", "Edge case"], followUps: ["What changes if the input cannot fit in memory?"], timeEstimateMinutes: 4, roles: ["*"], prompt: "How would you detect whether an array contains a duplicate value? Explain the time and space trade-off of your approach." },
  { id: "dsa-intervals", category: "DSA", technology: "Algorithms", difficulty: "Medium", packageBands: ["10-20", "20-30", "30-40", "40-50"], questionType: "practical", expectedAnswerPoints: ["Sort by start", "Merge overlapping ranges", "Boundary cases", "Complexity"], followUps: ["How do touching endpoints affect your definition of overlap?"], timeEstimateMinutes: 5, roles: ["*"], prompt: "Given a list of time intervals, describe how you would merge all overlapping intervals and analyze the complexity." },
  { id: "dsa-lru", category: "DSA", technology: "Data structures and system design", difficulty: "Hard", packageBands: ["20-30", "30-40", "40-50"], questionType: "practical", expectedAnswerPoints: ["Hash map", "Doubly linked list", "O(1) operations", "Eviction policy"], followUps: ["How would you make the cache safe for concurrent access?"], timeEstimateMinutes: 6, roles: ["*"], prompt: "How would you design an LRU cache with constant-time lookup and eviction? Explain the structures and their invariants." },
  { id: "git-deploy", category: "Git and deployment", technology: "Delivery", difficulty: "Easy", packageBands: bands, questionType: "practical", expectedAnswerPoints: ["Small reviewable changes", "CI checks", "Safe rollout", "Rollback"], followUps: ["How would you handle a migration that is not backward compatible?"], timeEstimateMinutes: 4, roles: ["*"], prompt: "Describe how you would safely release a database-backed feature and roll it back if production errors increase." },
];

export const SYSTEM_DESIGN_SCENARIOS = [
  { id: "design-youtube", title: "YouTube", prompt: "Design a video-sharing platform like YouTube.", focus: ["Video upload and transcoding", "Metadata and search", "CDN delivery", "Hot content and cost trade-offs"] },
  { id: "design-whatsapp", title: "WhatsApp", prompt: "Design a messaging service like WhatsApp.", focus: ["Conversation delivery", "Online presence", "Ordering and retries", "Message retention and encryption boundaries"] },
  { id: "design-instagram", title: "Instagram", prompt: "Design a photo-sharing social feed like Instagram.", focus: ["Media storage", "Feed generation", "Follows and fan-out", "Ranking and caching"] },
  { id: "design-uber", title: "Uber", prompt: "Design a ride dispatch platform like Uber.", focus: ["Location updates", "Nearby-driver lookup", "Dispatch consistency", "Peak load and failure recovery"] },
  { id: "design-url-shortener", title: "URL shortener", prompt: "Design a URL-shortening service that redirects short links to long URLs.", focus: ["Key generation", "Redirect latency", "Read/write scaling", "Abuse controls and analytics"] },
  { id: "design-payments", title: "Payment system", prompt: "Design a payment processing service that integrates with external payment providers.", focus: ["Idempotency", "Ledger correctness", "Provider timeouts", "Reconciliation and auditability"] },
  { id: "design-notifications", title: "Notification service", prompt: "Design a notification service that sends email, push, and SMS messages.", focus: ["Queues and prioritization", "Retries and deduplication", "Provider limits", "Delivery observability"] },
  { id: "design-ecommerce", title: "E-commerce platform", prompt: "Design an e-commerce platform for browsing products and placing orders.", focus: ["Inventory correctness", "Search and catalog", "Checkout consistency", "Traffic spikes"] },
  { id: "design-chat", title: "Chat application", prompt: "Design a real-time chat application for teams.", focus: ["Connection management", "Message ordering", "Offline sync", "Presence and retention"] },
  { id: "design-file-storage", title: "Distributed file storage", prompt: "Design a distributed file storage service for large user files.", focus: ["Chunking and metadata", "Durability", "Replication", "Consistency and repair"] },
] as const;

export function normalizePackageBand(value: string): string {
  const normalized = value.toLowerCase().replace(/\s/g, "").replace(/[–—]/g, "-");
  if (normalized.includes("pkg-550") || normalized.includes("pkg-420")) return "40-50";
  if (normalized.includes("pkg-280")) return "30-40";
  if (normalized.includes("pkg-180")) return "20-30";
  if (normalized.includes("$")) return "40-50";
  const range = normalized.match(/(\d+)(?:-to-|-)(\d+)/);
  if (range) {
    const lower = Number(range[1]);
    if (lower < 10) return "0-10";
    if (lower < 20) return "10-20";
    if (lower < 30) return "20-30";
    if (lower < 40) return "30-40";
    return "40-50";
  }
  if (/40|50|pkg-420|pkg-550/.test(normalized)) return "40-50";
  if (/30|pkg-280/.test(normalized)) return "30-40";
  if (/20|pkg-180/.test(normalized)) return "20-30";
  if (/10/.test(normalized)) return "10-20";
  return "0-10";
}

export function selectBankQuestions(input: {
  category: string;
  roleId: string;
  experienceLevel: string;
  salaryBand: string;
  skills?: string[];
  count: number;
  seed?: number;
}): BankQuestion[] {
  const category = input.category.toLowerCase();
  const band = normalizeTargetPackage(input.salaryBand);
  const entry = /fresh|entry|associate|junior|l1/i.test(input.experienceLevel);
  const senior = /senior|staff|principal|lead|director/i.test(input.experienceLevel);
  const allowed = INTERVIEW_QUESTION_BANK.filter((question) => {
    const categoryMatch = category.includes("project") || category.includes("resume")
      ? question.questionType === "project-based" || question.category === "Behavioural"
      : /behaviou?r/.test(category)
        ? question.category === "Behavioural"
      : category.includes("intro") || category.includes("communication")
        ? question.category === "Introduction"
        : category.includes("javascript") || category.includes("react")
          ? ["JavaScript", "React", "HTML and CSS"].includes(question.category)
          : category.includes("backend") || category.includes("api")
            ? ["Node.js and APIs", "Express.js", "REST APIs", "Authentication and authorization"].includes(question.category)
            : category.includes("database")
              ? ["MongoDB", "SQL and databases"].includes(question.category)
              : category.includes("system") || category.includes("architecture")
                ? ["System design", "Projects", "SQL and databases"].includes(question.category)
                : category.includes("crisis") || category.includes("incident") || category.includes("failure")
                  ? ["Deployment and debugging", "System design", "Projects"].includes(question.category)
                  : category.includes("dsa")
                    ? question.category === "DSA"
                    : true;
    return categoryMatch && (question.roles.includes("*") || question.roles.includes(input.roleId));
  });
  const seed = input.seed ?? Date.now();
  const skillSet = (input.skills || []).map((skill) => skill.toLowerCase());
  return [...allowed].sort((a, b) => {
    const score = (question: BankQuestion) => {
      const difficultyFit = entry
        ? ({ Easy: 4, Medium: 2, Hard: -2, Advanced: -5 } as const)[question.difficulty]
        : senior ? ({ Easy: -2, Medium: 1, Hard: 3, Advanced: 4 } as const)[question.difficulty]
          : ({ Easy: 1, Medium: 4, Hard: 2, Advanced: -1 } as const)[question.difficulty];
      const packageFit = question.packageBands.includes(band) ? 2 : 0;
      const skillFit = skillSet.some((skill) => question.technology.toLowerCase().includes(skill) || question.category.toLowerCase().includes(skill)) ? 3 : 0;
      // Stable within a plan, varied between separate sessions.
      const variation = Math.abs(Math.sin(seed + question.id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0))) * 1.25;
      return difficultyFit + packageFit + skillFit + variation;
    };
    return score(b) - score(a);
  }).slice(0, input.count);
}
