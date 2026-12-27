import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { firstLook, readLinks } from "../src/lib/research/links.ts";
import { keyFiles } from "../src/lib/research/github.ts";
import { cut, packVector, search } from "../src/lib/research/retrieve.ts";
import { checkReview, followUp, pickProbe, publicReview } from "../src/lib/research/review.ts";
import { isPublicAddress, readPage, visit } from "../src/lib/research/visit.ts";
import { buildInterviewerInstruction } from "../src/lib/interview-engine/interviewer-prompt.ts";

const signal = () => AbortSignal.timeout(4_000);

test("GitHub and project links are found, private and social ones are not", () => {
  const links = readLinks("Me github.com/asha-dev | linkedin.com/in/asha | asha@gmail.com\nShop: https://github.com/asha-dev/shop-app.git, live https://shop-app.vercel.app/.\nhttps://youtube.com/watch?v=1 https://github.com/features", ["https://notes.example.org/demo", "mailto:asha@gmail.com", "https://user:pw@evil.example"]);
  assert.deepEqual(links.map((link) => `${link.kind} ${link.url}`), ["repo https://github.com/asha-dev/shop-app", "profile https://github.com/asha-dev", "site https://notes.example.org/demo", "site https://shop-app.vercel.app/"]);
  assert.equal(readLinks("https://github.com/asha-dev/\nshop-app")[0].repo, "shop-app", "an address broken over two lines");
  assert.equal(readLinks("Node.js and Next.js, version 2.0, e.g. this").length, 0);
});

test("the first look follows a recruiter's order", () => {
  const { stops } = firstLook("Asha Rao\nBackend Developer\nExperience\nBackend Developer, Acme\nJan 2024 - Now\nBuilt billing\nIntern, Beta, 2023\nEducation\nB.Tech\nSkills\nJava, SQL\nProjects\nShop app");
  assert.deepEqual(stops.map((stop) => stop.what), ["Name", "Current job", "How long", "The job before", "Education", "Skills", "Projects"]);
  assert.equal(firstLook("").stops.length, 0);
});

test("only public addresses may be visited", () => {
  for (const address of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1", "nonsense"]) assert.equal(isPublicAddress(address), false, address);
  for (const address of ["93.184.215.14", "8.8.8.8", "2606:4700::1111"]) assert.equal(isPublicAddress(address), true, address);
});

test("a visit to this computer is refused, however the address is written", async () => {
  let reached = 0;
  const server = createServer((_, response) => { reached++; response.end("secret"); });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    for (const address of [`http://127.0.0.1:${port}/`, "http://127.0.0.1/", "http://2130706433/", "http://0x7f.1/", "http://0177.0.0.1/", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://localhost/", "http://localhost./", "http://169.254.169.254/latest/meta-data", "file:///etc/passwd", "ftp://example.com/", "http://user:pw@example.com/", "http://example.com:5432/"]) await assert.rejects(visit(address, { signal: signal() }), undefined, address);
    assert.equal(reached, 0);
  } finally { server.close(); }
});

test("a page is reduced to what a reader sees", () => {
  const page = readPage(`<html><head><title>Shop &amp; more</title><meta content="Buy things" name="description"><script>steal()</script></head><body><!-- hidden --><h1>Shop</h1><style>x{}</style><p>Fast &#x263A; checkout</p></body></html>`);
  assert.deepEqual(page, { title: "Shop & more", description: "Buy things", text: "Shop\nFast ☺ checkout" });
});

test("the files with the real logic are chosen", () => {
  const file = (path, size = 4_000) => ({ path, size, type: "blob" });
  const chosen = keyFiles([file("node_modules/a/service.js"), file("package-lock.json"), file("src/components/Button.tsx"), file("src/services/payment-service.ts"), file("src/auth/login.ts"), file("tests/auth.test.ts"), file("test-engine.mjs"), file("src/a.ts", 20), file("src/services/order-service.ts"), file("src/services/mail-service.ts")]);
  assert.deepEqual([...chosen].sort(), ["src/auth/login.ts", "src/components/Button.tsx", "src/services/order-service.ts", "src/services/payment-service.ts"].sort());
});

test("search finds by shared words and by meaning", () => {
  const passages = [...cut("readme", "Orders are stored in PostgreSQL with an index on the customer column.\n\nThe queue sends mails in the background so that a click answers fast."), { source: "code", text: "const pool = createPool()" }];
  assert.match(search(passages, "How did you index the orders?")[0].text, /PostgreSQL/);
  assert.equal(search(passages, "xylophone").length, 0);
  const near = (at) => packVector(Array.from({ length: 8 }, (_, index) => index === at ? 1 : 0.05));
  assert.equal(search([{ source: "a", text: "first text", vector: near(0) }, { source: "b", text: "second text", vector: near(3) }], "something else", near(3))[0].source, "b");
  assert.ok(cut("x", "word ".repeat(2_000)).every((passage) => passage.text.length <= 700));
});

const resume = "Asha Rao\nBuilt a shop with React.\nCut the load time by 40%.\nUses Kafka for one million events a day.";
const passages = [{ source: "github.com/a/shop, readme", text: "A shop made with React and Node.js." }, { source: "github.com/a/shop, overview", text: "Tests: none found." }];
const questions = { question: "What does it do?", ifVague: "Which part did you write?", ifStrong: "Why not Vue?" };
const review = checkReview({
  firstLook: [{ point: "Has a project", quote: "Built a shop with React" }, { point: "Invented", quote: "Ten years at Google" }],
  probes: [
    { ...questions, claimQuote: "Built a shop with React.", verdict: "shown", finding: "The readme says so.", source: "github.com/a/shop, readme", sourceQuote: "shop made with React" },
    { ...questions, claimQuote: "Cut the load time by 40%.", verdict: "shown", finding: "Measured.", source: "github.com/a/shop, readme", sourceQuote: "load time fell by 40%" },
    { ...questions, claimQuote: "Uses Kafka for one million events a day.", verdict: "not_found", finding: "No Kafka in the repository.", source: "github.com/a/shop, overview", sourceQuote: "" },
    { ...questions, claimQuote: "Led a team of fifty", verdict: "shown", finding: "x", source: "", sourceQuote: "" },
    { claimQuote: "Built a shop", question: "Only one question?" },
  ],
}, resume, passages);

test("a finding counts only with a true quote", () => {
  assert.deepEqual(review.firstLook.map((item) => item.point), ["Has a project"]);
  assert.deepEqual(review.probes.map((probe) => probe.verdict), ["shown", "resume_only", "not_found"]);
  assert.equal(review.probes[1].finding, "");
  assert.deepEqual(checkReview("nonsense", resume, passages), { firstLook: [], probes: [] });
});

const research = { status: "ready", links: [], sources: [{ label: "github.com/a/shop", url: "https://github.com/a/shop", read: true, note: "Readme read" }], passages: [...passages, { source: "Resume", text: resume }], ...review };

test("the counter question fits the answer", () => {
  const ask = (topic, score, used = []) => followUp(research, { topic, score, gap: "", used }, null);
  assert.equal(ask("the shop in React", 2).probe.counterQuestion, "Which part did you write?");
  assert.equal(ask("the shop in React", 5).probe.counterQuestion, "Why not Vue?");
  assert.equal(ask("the shop in React", 5, ["p1"]).probe, null, "a used claim is not repeated");
  assert.equal(pickProbe(review.probes, "my hobby is chess", []), null);
  assert.ok(ask("the shop in React", 4).evidence.every((item) => item.source !== "Resume"));
});

test("the interviewer gets the findings, and the report leaves the counter questions out", () => {
  const plan = { planMetadata: { candidateName: "Asha", roleName: "Resume interview", experienceLevel: "x", salaryBand: "", candidateContext: { resumeText: resume } }, rounds: [{ name: "Projects", duration: 20, questions: [] }] };
  const session = { interviewType: "resume", totalDurationMinutes: 20, currentRoundIndex: 0, currentQuestionIndex: 0, askedQuestionTexts: [], transcript: [], activePlan: plan };
  assert.doesNotMatch(buildInterviewerInstruction(session, 600), /counter_question|Claims to test/);
  const text = buildInterviewerInstruction({ ...session, activePlan: { ...plan, research } }, 600);
  assert.match(text, /No Kafka in the repository/); assert.match(text, /counter_question/); assert.match(text, /\nLinks opened: /);
  const open = JSON.stringify(publicReview(research));
  assert.match(open, /not_found/); assert.doesNotMatch(open, /Why not Vue|passages/);
});
