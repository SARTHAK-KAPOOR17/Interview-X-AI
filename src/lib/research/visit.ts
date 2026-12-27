import { lookup } from "node:dns/promises";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

/**
 * Opens an address that a stranger wrote into a resume. It must never lead to this server, its database or
 * the cloud's own services, so every connection is checked after the name lookup, also after a redirect.
 */
const closed = new BlockList();
for (const [address, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]] as const) closed.addSubnet(address, bits, "ipv4");
const open6 = new BlockList(); open6.addSubnet("2000::", 3, "ipv6");
// Inside the public range, but they carry an IPv4 address or are not for use.
for (const [address, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16]] as const) closed.addSubnet(address, bits, "ipv6");

export function isPublicAddress(address: string): boolean {
  const kind = isIP(address);
  if (kind === 4) return !closed.check(address, "ipv4");
  return kind === 6 && open6.check(address, "ipv6") && !closed.check(address, "ipv6");
}

async function publicAddresses(host: string) {
  const found = await lookup(host, { all: true });
  if (!found.length || !found.every(({ address }) => isPublicAddress(address))) throw Object.assign(new Error("This address is not public."), { code: "EPRIVATE" });
  return found;
}
const checkedLookup: LookupFunction = (host, options, done) => {
  publicAddresses(host).then((found) => {
    if (options.all) done(null, found); else done(null, found[0].address, found[0].family);
  }).catch((error: NodeJS.ErrnoException) => done(error, "", 4));
};

// Cloudflare opens connections itself and takes no lookup of ours. Its servers cannot reach a private network, and
// "global_fetch_strictly_public" in wrangler.jsonc keeps it that way, so a check before the connection is enough there.
const onCloudflare = globalThis.navigator?.userAgent === "Cloudflare-Workers";

export interface Visit { status: number; type: string; text: string; url: string }
interface VisitOptions { signal: AbortSignal; headers?: Record<string, string>; maxBytes?: number }

function once(url: URL, { signal, headers, maxBytes = 600_000 }: VisitOptions): Promise<Visit & { next?: string }> {
  return new Promise((resolve, reject) => {
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || (url.port && url.port !== "80" && url.port !== "443")) { reject(new Error("This kind of address is not opened.")); return; }
    // An address written as a number skips the lookup, so it is checked here.
    if (isIP(host) ? !isPublicAddress(host) : !host.includes(".")) { reject(new Error("This address is not public.")); return; }
    const send = url.protocol === "https:" ? httpsRequest : httpRequest;
    const request = send(url, { signal, ...(onCloudflare ? {} : { lookup: checkedLookup }), headers: { "User-Agent": "Mozilla/5.0 (compatible; LinkReader/1.0)", Accept: "text/html,application/json,text/plain;q=0.9", "Accept-Encoding": "identity", ...headers } }, (response) => {
      const status = response.statusCode || 0, type = String(response.headers["content-type"] || "").toLowerCase();
      const finish = (text: string) => resolve({ status, type, text, url: url.href });
      if (status >= 300 && status < 400 && response.headers.location) { response.destroy(); resolve({ status, type, text: "", url: url.href, next: response.headers.location }); return; }
      if (!/^(text\/|application\/(json|vnd\.github|xhtml|xml))/.test(type) || (response.headers["content-encoding"] || "identity") !== "identity") { response.destroy(); finish(""); return; }
      const parts: Buffer[] = []; let size = 0, done = false;
      const end = () => { if (!done) { done = true; finish(Buffer.concat(parts).toString("utf8")); } };
      response.on("data", (part: Buffer) => { parts.push(part); size += part.length; if (size >= maxBytes) { end(); response.destroy(); } });
      response.on("end", end); response.on("error", (error) => { if (!done) reject(error); });
    });
    request.on("error", reject); request.end();
  });
}

export async function visit(address: string, options: VisitOptions): Promise<Visit> {
  let url = new URL(address);
  for (let hop = 0; hop < 5; hop++) {
    if (onCloudflare && !isIP(url.hostname) && url.hostname.includes(".")) await publicAddresses(url.hostname);
    const { next, ...page } = await once(url, options);
    if (!next) return page;
    const target = new URL(next, url);
    // A key for GitHub must not travel to another site.
    if (target.host !== url.host) options = { ...options, headers: undefined };
    url = target;
  }
  throw new Error("This address keeps sending visitors elsewhere.");
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", copy: "©" };
const plain = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&(#x[\da-f]{1,6}|#\d{1,7}|\w+);/gi, (whole, name: string) => {
  if (name[0] !== "#") return entities[name.toLowerCase()] ?? whole;
  const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
}).replace(/\s+/g, " ").trim();

/** The readable text of a web page: its title, its description and what stands in it. */
export function readPage(html: string): { title: string; description: string; text: string } {
  const head = html.slice(0, 200_000);
  const meta = (name: string) => { const tag = head.match(new RegExp(`<meta[^>]+(?:name|property)=["'](?:og:)?${name}["'][^>]*>`, "i"))?.[0] || ""; return plain(tag.match(/content=(?:"([^"]*)"|'([^']*)')/i)?.slice(1).find(Boolean) || ""); };
  const body = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|svg|noscript|template|head)\b[\s\S]*?<\/\1\s*>/gi, " ");
  const text = body.replace(/<\/(p|div|li|h[1-6]|section|article|header|footer|tr|button|a)>|<br\s*\/?>/gi, "\n").split("\n").map(plain).filter((line, index, all) => line && line !== all[index - 1]).join("\n");
  return { title: plain(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").slice(0, 200), description: meta("description").slice(0, 500), text: text.slice(0, 12_000) };
}
