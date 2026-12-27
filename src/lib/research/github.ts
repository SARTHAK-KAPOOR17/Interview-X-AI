import { cached, keep } from "../cache/redis.ts";
import { visit } from "./visit.ts";

/**
 * Reads a public repository the way a careful interviewer does: what it says about itself, how it is built,
 * who wrote it, and the few files that hold the real logic.
 */
export interface RepositoryNotes { name: string; url: string; note: string; documents: Array<{ source: string; text: string }> }
type Listed = { path?: string; type?: string; size?: number };

const remembered = new Map<string, { until: number; value: unknown }>();
/** The same repository is often opened again within the hour, and GitHub allows few requests without a key. */
async function api<T>(path: string, signal: AbortSignal): Promise<T | null> {
  const known = remembered.get(path);
  if (known && known.until > Date.now()) return known.value as T;
  const shared = await cached<T>(`github:${path}`);
  if (shared) return shared;
  const key = process.env.GITHUB_TOKEN?.trim();
  const page = await visit(`https://api.github.com${path}`, { signal, maxBytes: 3_000_000, headers: { Accept: "application/vnd.github+json", ...(key ? { Authorization: `Bearer ${key}` } : {}) } });
  if (page.status !== 200) return null;
  let value: T; try { value = JSON.parse(page.text) as T; } catch { return null; }
  if (remembered.size > 200) remembered.delete(remembered.keys().next().value as string);
  remembered.set(path, { until: Date.now() + 3_600_000, value });
  void keep(`github:${path}`, value, 3600);
  return value;
}
const file = async (repo: string, path: string, signal: AbortSignal) => {
  const page = await visit(`https://raw.githubusercontent.com/${repo}/HEAD/${path.split("/").map(encodeURIComponent).join("/")}`, { signal, maxBytes: 60_000 }).catch(() => null);
  return page?.status === 200 ? page.text : "";
};

const CODE = /\.(ts|tsx|js|jsx|mjs|py|java|kt|go|rs|rb|php|cs|cpp|c|swift|dart|vue|sql|ipynb)$/i;
const DULL = /(^|\/)(node_modules|dist|build|vendor|public|static|assets|migrations|\.next|coverage|__pycache__|venv|docs?|examples?)\/|\.(min|test|spec|config|d)\.|(^|\/)(tests?|__tests__)\/|(^|\/)test[-_]|lock/i;
const MANIFEST = /^(?:[\w-]+\/)?(package\.json|requirements\.txt|pyproject\.toml|pom\.xml|build\.gradle(?:\.kts)?|go\.mod|Cargo\.toml|composer\.json|pubspec\.yaml|Dockerfile)$/;

/** The files that say most about how somebody works: logic before looks, and neither tiny nor endless. */
export function keyFiles(tree: readonly Listed[], most = 4): string[] {
  const value = ({ path = "", size = 0 }: Listed) =>
    (/(auth|payment|service|controller|route|api|model|schema|engine|worker|queue|socket|search|train|pipeline|algorithm|solver)/i.test(path) ? 4 : 0) + (/(main|server|app|index)\.\w+$/i.test(path) ? 2 : 0)
    + (size > 1_500 && size < 25_000 ? 2 : 0) - path.split("/").length * 0.2 - (/component|page|style|icon|button/i.test(path) ? 1.5 : 0);
  const files = tree.filter(({ path = "", type, size = 0 }) => type === "blob" && CODE.test(path) && !DULL.test(path) && size > 300 && size < 120_000).sort((a, b) => value(b) - value(a));
  const chosen: string[] = [];
  const folderOf = (path: string) => path.split("/").slice(0, -1).join("/");
  // Not four files from one folder.
  for (const { path = "" } of files) if (chosen.length < most && chosen.filter((item) => folderOf(item) === folderOf(path)).length < 2) chosen.push(path);
  return chosen;
}

function shorten(path: string, text: string): string {
  if (!path.endsWith("package.json")) return text.slice(0, 1_500);
  try {
    const data = JSON.parse(text) as Record<string, Record<string, string>>;
    return `Packages: ${Object.keys({ ...data.dependencies, ...data.devDependencies }).slice(0, 60).join(", ")}. Scripts: ${Object.keys(data.scripts || {}).join(", ")}.`;
  } catch { return ""; }
}

export async function readRepository(owner: string, repo: string, signal: AbortSignal): Promise<RepositoryNotes | null> {
  const name = `${owner}/${repo}`, source = `github.com/${name}`;
  const [about, people, listing, readme] = await Promise.all([
    api<{ description?: string | null; language?: string | null; fork?: boolean; created_at?: string; pushed_at?: string; parent?: { full_name?: string } }>(`/repos/${name}`, signal).catch(() => null),
    api<Array<{ login?: string; contributions?: number }>>(`/repos/${name}/contributors?per_page=6`, signal).catch(() => null),
    api<{ tree?: Listed[] }>(`/repos/${name}/git/trees/HEAD?recursive=1`, signal).catch(() => null),
    file(name, "README.md", signal),
  ]);
  if (!about && !readme) return null;
  const tree = listing?.tree || [], paths = tree.filter((item) => item.type === "blob").map((item) => item.path || "");
  const has = (pattern: RegExp) => paths.some((path) => pattern.test(path)) ? "yes" : "none found";
  const wanted = [...paths.filter((path) => MANIFEST.test(path)).slice(0, 3), ...keyFiles(tree)];
  const files = await Promise.all(wanted.map(async (path) => ({ path, text: await file(name, path, signal) })));
  const total = (people || []).reduce((sum, person) => sum + (person.contributions || 0), 0);
  const facts = [
    about?.description && `About: ${about.description}`,
    about?.fork && `This repository is a copy (fork) of ${about.parent?.full_name || "another repository"}.`,
    about?.language && `Main language: ${about.language}.`,
    about?.created_at && about.pushed_at && `Started ${about.created_at.slice(0, 10)}, last change ${about.pushed_at.slice(0, 10)}.`,
    people?.length && total && `Commits by contributor: ${people.map((person) => `${person.login} ${Math.round((person.contributions || 0) / total * 100)}%`).join(", ")}.`,
    paths.length > 0 && `${paths.length} files. Tests: ${has(/(^|\/)(tests?|__tests__|spec)\/|\.(test|spec)\./i)}. Automatic checks (CI): ${has(/^\.github\/workflows\//)}. Docker: ${has(/(^|\/)(Dockerfile|(docker-)?compose\.ya?ml)$/i)}.`,
    paths.length > 0 && `Folders: ${[...new Set(paths.map((path) => path.split("/").slice(0, 2).join("/")).filter((path) => path.includes("/")))].slice(0, 30).join(", ")}.`,
  ].filter(Boolean).join("\n");
  const read = files.filter((item) => item.text.trim());
  return {
    name, url: `https://github.com/${name}`,
    note: `${readme ? "Readme" : "No readme"}${read.length ? ` and ${read.length} ${read.length === 1 ? "file" : "files"}` : ""} read`,
    documents: [
      ...(facts ? [{ source: `${source}, overview`, text: facts }] : []),
      ...(readme ? [{ source: `${source}, readme`, text: readme.replace(/!\[[^\]]*\]\([^)]*\)|<[^>]+>/g, " ").replace(/\]\([^)]*\)/g, "]").slice(0, 9_000) }] : []),
      ...read.map(({ path, text }) => ({ source: `${source}, ${path}`, text: MANIFEST.test(path) ? shorten(path, text) : text.slice(0, 3_500) })).filter((item) => item.text),
    ],
  };
}

/** The repositories of a profile that the resume talks about, then the ones changed last. */
export async function chooseRepositories(owner: string, resume: string, signal: AbortSignal, most: number): Promise<string[]> {
  const list = await api<Array<{ name?: string; fork?: boolean; size?: number; stargazers_count?: number }>>(`/users/${owner}/repos?sort=pushed&per_page=50&type=owner`, signal).catch(() => null);
  const text = resume.toLowerCase().replace(/[^a-z0-9]+/g, " "), dense = text.replaceAll(" ", "");
  const mentions = (name: string) => {
    const parts = name.toLowerCase().split(/[^a-z0-9]+/).filter((part) => part.length > 2), whole = parts.join("");
    if (whole.length > 4 && dense.includes(whole)) return 3;
    return parts.length ? parts.filter((part) => text.includes(part)).length / parts.length : 0;
  };
  return (list || []).filter((item) => item.name && (item.size || 0) > 0 && item.name.toLowerCase() !== owner.toLowerCase())
    .map((item, index) => ({ name: item.name as string, value: mentions(item.name as string) * 3 + Math.min(2, (item.stargazers_count || 0) / 5) - (item.fork ? 3 : 0) - index * 0.05 }))
    .sort((a, b) => b.value - a.value).slice(0, most).map((item) => item.name);
}
