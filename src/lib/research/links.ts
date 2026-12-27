import type { ResumeLink } from "./types.ts";

/** Pages that need an account, or that say nothing about the candidate's work. */
const SKIP = /(^|\.)(linkedin|facebook|instagram|twitter|x|youtube|google|gmail|whatsapp|leetcode|hackerrank|geeksforgeeks|codechef|codeforces|medium|udemy|coursera|credly)\.(com|org|in|net)$|^(t\.me|wa\.me|bit\.ly|goo\.gl)$/i;
const NOT_AN_OWNER = new Set(["about", "features", "topics", "sponsors", "orgs", "login", "settings", "marketplace", "explore", "search", "apps"]);

/** Reads GitHub and project links from the text of a resume and from the links behind its words. */
export function readLinks(text: string, hidden: readonly string[] = []): ResumeLink[] {
  // A long address is often broken at the end of a line, right after a slash or a hyphen.
  const joined = text.replace(/((?:https?:\/\/|github\.com\/)\S*[/-])\n(?=[\w-]+)/gi, "$1");
  const written = joined.match(/(?:https?:\/\/|www\.)[^\s<>"')\]|,;]+|(?<![\w@./-])(?:github\.com\/[\w.-]+(?:\/[\w.-]+)?|(?:[a-z0-9-]+\.)+(?:vercel\.app|netlify\.app|onrender\.com|github\.io|web\.app|firebaseapp\.com|pages\.dev|herokuapp\.com|railway\.app|fly\.dev|streamlit\.app|hf\.space)(?:\/[\w./-]*)?)/gi) || [];
  const found = new Map<string, ResumeLink>();
  for (const raw of [...hidden, ...written]) {
    let url: URL;
    try { url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { continue; }
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".") || url.username || url.password) continue;
    url.hash = ""; url.pathname = url.pathname.replace(/[.,;:]+$/, "");
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (SKIP.test(host)) continue;
    if (host === "github.com") {
      const [owner, repo] = url.pathname.split("/").filter(Boolean);
      if (!owner || NOT_AN_OWNER.has(owner.toLowerCase()) || !/^[\w-]{1,39}$/.test(owner)) continue;
      const name = repo?.replace(/\.git$/, "");
      if (name && /^[\w.-]{1,100}$/.test(name)) found.set(`${owner}/${name}`.toLowerCase(), { kind: "repo", url: `https://github.com/${owner}/${name}`, owner, repo: name });
      else found.set(owner.toLowerCase(), { kind: "profile", url: `https://github.com/${owner}`, owner });
    } else found.set(`${host}${url.pathname.replace(/\/$/, "")}`, { kind: "site", url: url.href });
  }
  const all = [...found.values()], of = (kind: ResumeLink["kind"], most: number) => all.filter((link) => link.kind === kind).slice(0, most);
  return [...of("repo", 3), ...of("profile", 1), ...of("site", 3)];
}

const SECTION = /^(?:work |professional |relevant )?(experience|employment|internships?|education|skills?|technical skills?|projects?|achievements?|certifications?|summary|profile|objective)\b.{0,20}$/i;
const DATES = /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? ?)?(?:19|20)\d\d\b/i;
const TITLE = /\b(engineer|developer|intern|analyst|designer|manager|lead|architect|consultant|scientist|student|administrator|tester)\b/i;

/**
 * The order in which a recruiter looks at a resume for the first time: name, current job, its dates,
 * the job before, education, and then a quick pass over skills and projects.
 */
export function firstLook(text: string): { lines: string[]; stops: Array<{ line: number; what: string }> } {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 60).map((line) => line.slice(0, 160));
  const stops: Array<{ line: number; what: string }> = [];
  const add = (line: number, what: string) => { if (line >= 0 && !stops.some((stop) => stop.line === line)) stops.push({ line, what }); };
  const section = (name: RegExp) => lines.findIndex((line) => SECTION.test(line) && name.test(line));
  const after = (start: number, test: RegExp) => { if (start < 0) return -1; for (let at = start + 1; at < lines.length && !SECTION.test(lines[at]); at++) if (test.test(lines[at])) return at; return -1; };
  add(lines.length ? 0 : -1, "Name");
  const work = section(/experience|employment|intern/i);
  const job = after(work, TITLE);
  add(job >= 0 ? job : lines.findIndex((line, at) => at > 0 && at < 6 && TITLE.test(line)), "Current job");
  add(after(work, DATES), "How long");
  if (job >= 0) add(lines.findIndex((line, at) => at > job + 1 && TITLE.test(line) && DATES.test(`${lines[at]} ${lines[at + 1] || ""}`) && !lines.slice(job, at).some((item) => SECTION.test(item))), "The job before");
  const next = (name: RegExp) => { const at = section(name); return at < 0 ? -1 : Math.min(at + 1, lines.length - 1); };
  add(next(/education/i), "Education"); add(next(/skill/i), "Skills"); add(next(/project/i), "Projects");
  return { lines, stops };
}
