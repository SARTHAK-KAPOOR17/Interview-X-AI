import "server-only";
import { GeminiService } from "@/lib/gemini";
import { chooseRepositories, readRepository } from "./github";
import { firstLook } from "./links";
import { cut, packVector } from "./retrieve";
import { checkReview, reviewPrompt } from "./review";
import type { Passage, ResearchEvent, ResearchSource, ResumeLink, ResumeResearch } from "./types";
import { readPage, visit } from "./visit";

const VISIT_MS = 9_000, MOST_REPOSITORIES = 3, MOST_PASSAGES = 80;
const labelOf = (link: ResumeLink) => link.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").slice(0, 80);

/** Reads the resume and everything it links to, and prepares the questions. Reports each step as it happens. */
export async function researchResume(resume: string, links: readonly ResumeLink[], tell: (event: ResearchEvent) => void, stop: AbortSignal): Promise<ResumeResearch> {
  tell({ type: "resume", ...firstLook(resume) });
  const signal = AbortSignal.any([stop, AbortSignal.timeout(VISIT_MS)]);
  const sources: ResearchSource[] = [], documents: Array<{ source: string; text: string }> = [];
  const done = (link: { url: string }, label: string, read: boolean, note: string) => { sources.push({ label, url: link.url, read, note }); tell({ type: "source", url: link.url, label, state: read ? "read" : "failed", note }); };

  const readRepo = async (owner: string, repo: string) => {
    const url = `https://github.com/${owner}/${repo}`, label = `github.com/${owner}/${repo}`;
    tell({ type: "source", url, label, state: "opening" });
    const notes = await readRepository(owner, repo, signal).catch(() => null);
    if (notes) documents.push(...notes.documents);
    done({ url }, label, Boolean(notes), notes?.note || "Private, renamed or not reachable");
  };
  const readSite = async (link: ResumeLink) => {
    const label = labelOf(link);
    tell({ type: "source", url: link.url, label, state: "opening" });
    const page = await visit(link.url, { signal }).catch(() => null);
    if (!page || page.status >= 400 || !page.text) { done(link, label, false, page && page.status >= 400 ? `The page answered with error ${page.status}` : "Could not be opened"); return; }
    const { title, description, text } = readPage(page.text), full = [title && `Title: ${title}`, description && `Description: ${description}`, text].filter(Boolean).join("\n");
    if (full.length < 40) { done(link, label, false, "The page is online, but shows nothing without a browser"); return; }
    documents.push({ source: label, text: text.length > 200 ? full : `${full}\n(This page builds itself in the browser. Only its title and description could be read.)` });
    done(link, label, true, text.length > 200 ? "Page read" : "Online, title and description read");
  };

  const repositories = links.filter((link) => link.kind === "repo"), profile = links.find((link) => link.kind === "profile");
  await Promise.all([
    ...repositories.map((link) => readRepo(link.owner as string, link.repo as string)),
    ...links.filter((link) => link.kind === "site").map(readSite),
    ...(profile && repositories.length < MOST_REPOSITORIES ? [(async () => {
      const label = labelOf(profile);
      tell({ type: "source", url: profile.url, label, state: "opening" });
      const known = new Set(repositories.map((link) => link.repo?.toLowerCase()));
      const names = (await chooseRepositories(profile.owner as string, resume, signal, MOST_REPOSITORIES)).filter((name) => !known.has(name.toLowerCase())).slice(0, MOST_REPOSITORIES - repositories.length);
      done(profile, label, names.length > 0, names.length ? `${names.length} ${names.length === 1 ? "repository" : "repositories"} chosen` : "No public repositories could be read");
      await Promise.all(names.map((name) => readRepo(profile.owner as string, name)));
    })()] : []),
  ]);
  stop.throwIfAborted();

  tell({ type: "thinking" });
  // Every source gets its share, so that one long readme does not push the others out.
  const groups = documents.map(({ source, text }) => cut(source, text)), passages: Passage[] = [];
  for (let turn = 0; passages.length < MOST_PASSAGES && groups.some((group) => turn < group.length); turn++) for (const group of groups) if (group[turn] && passages.length < MOST_PASSAGES) passages.push(group[turn]);
  const unread = sources.filter((source) => !source.read).map((source) => `${source.label}: ${source.note}`);
  const own = cut("Resume", resume);
  const [review, vectors] = await Promise.all([
    GeminiService.generateStructured<unknown>(reviewPrompt(resume, passages.slice(0, 45), unread), { timeoutMs: 30_000, hedgeAfterMs: 10_000, temperature: 0.4 }).then(({ value }) => checkReview(value, resume, passages))
      .catch((error: unknown) => { console.warn("[research] The review was not written", error instanceof Error ? error.message.slice(0, 160) : "unknown"); return { firstLook: [], probes: [] }; }),
    GeminiService.embed([...passages, ...own].map((passage) => `${passage.source}\n${passage.text}`), "RETRIEVAL_DOCUMENT", 12_000)
      .catch((error: unknown) => { console.warn("[research] Searching by words only", error instanceof Error ? error.message.slice(0, 160) : "unknown"); return null; }),
  ]);
  const all = [...passages, ...own].map((passage, index) => vectors?.[index] ? { ...passage, vector: packVector(vectors[index]) } : passage);
  return { status: "ready", links: [...links], sources, passages: all, ...review };
}
