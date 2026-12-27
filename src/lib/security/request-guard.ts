const MB = 1024 * 1024;
const UPLOADS = new Set(["/api/resumes/upload", "/api/interview/resume/start", "/api/job-match"]);
const READS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Looks at an API request that changes something before any route sees it. Returns why it is refused, or null.
 * Browsers say which site a request comes from, and a page cannot change that. Programs such as a health check
 * say nothing, but they also have no visitor's cookies to misuse.
 */
export function refusal(method: string, path: string, headers: Headers): { status: number; error: string } | null {
  if (READS.has(method)) return null;
  const site = headers.get("sec-fetch-site"), origin = headers.get("origin");
  const hosts = [headers.get("host"), headers.get("x-forwarded-host")];
  const foreign = site ? site !== "same-origin" && site !== "none" : origin !== null && !(URL.canParse(origin) && hosts.includes(new URL(origin).host));
  if (foreign) return { status: 403, error: "This request came from another website, so it was refused." };

  const length = headers.get("content-length");
  if (length === null) return headers.has("transfer-encoding") ? { status: 411, error: "Send the length of the request." } : null;
  const size = Number(length), upload = UPLOADS.has(path);
  if (!Number.isSafeInteger(size) || size < 0) return { status: 400, error: "The length of the request is not valid." };
  if (size > (upload ? 6 * MB : 256 * 1024)) return { status: 413, error: upload ? "The file is too large. The limit is 5 MB." : "The request is too large." };
  if (size === 0) return null;
  const type = headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  // A form on another website can send every type except JSON.
  return type === (upload ? "multipart/form-data" : "application/json") ? null : { status: 415, error: upload ? "Send the resume as a file." : "Send the request as JSON." };
}
