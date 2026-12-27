import { inflateRawSync } from "node:zlib";

const MAX_RESUME_CHARS = 24_000;
const MIN_READABLE_CHARS = 200;

// Used only to pick matching backup questions; the interviewer reads the full resume.
const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Angular", "Vue", "HTML", "CSS", "Tailwind", "Node.js", "Express", "NestJS", "Python", "Django",
  "Flask", "FastAPI", "Java", "Spring Boot", "Kotlin", "Swift", "Flutter", "React Native", "Android", "C++", "C#", ".NET", "Golang", "Rust", "PHP", "Laravel",
  "MongoDB", "MySQL", "PostgreSQL", "SQL", "Redis", "Firebase", "Supabase", "GraphQL", "REST", "Kafka", "RabbitMQ", "AWS", "Azure", "GCP", "Docker",
  "Kubernetes", "Terraform", "Jenkins", "CI/CD", "Linux", "Git", "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "OpenCV", "Pandas", "NLP",
  "Power BI", "Tableau", "Selenium", "Data Structures", "Microservices", "System Design",
];

export interface ResumeFacts {
  candidateName: string;
  yearsExperience: number;
  topSkills: string[];
}

/** A small file can unpack to gigabytes. The text of a long resume is far below this. */
const MAX_UNPACKED_BYTES = 8 * 1024 * 1024;

function extractZipEntry(archive: Buffer, entryName: string) {
  const eocdSignature = 0x06054b50;
  let eocd = -1;
  for (let offset = archive.length - 22; offset >= Math.max(0, archive.length - 65_557); offset--) {
    if (archive.readUInt32LE(offset) === eocdSignature) { eocd = offset; break; }
  }
  if (eocd < 0) throw new Error("This DOCX file is not a valid ZIP document.");
  const entries = archive.readUInt16LE(eocd + 10);
  let cursor = archive.readUInt32LE(eocd + 16);
  for (let index = 0; index < entries; index++) {
    if (archive.readUInt32LE(cursor) !== 0x02014b50) throw new Error("This DOCX file contains an invalid directory.");
    const method = archive.readUInt16LE(cursor + 10);
    const compressedSize = archive.readUInt32LE(cursor + 20);
    const fileNameLength = archive.readUInt16LE(cursor + 28);
    const extraLength = archive.readUInt16LE(cursor + 30);
    const commentLength = archive.readUInt16LE(cursor + 32);
    const localOffset = archive.readUInt32LE(cursor + 42);
    const name = archive.subarray(cursor + 46, cursor + 46 + fileNameLength).toString("utf8");
    if (name === entryName) {
      if (archive.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("This DOCX file contains an invalid document body.");
      const localNameLength = archive.readUInt16LE(localOffset + 26);
      const localExtraLength = archive.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = archive.subarray(start, start + compressedSize);
      if (method === 0) return compressed;
      if (method === 8) return inflateRawSync(compressed, { maxOutputLength: MAX_UNPACKED_BYTES });
      throw new Error("This DOCX compression method is not supported.");
    }
    cursor += 46 + fileNameLength + extraLength + commentLength;
  }
  throw new Error("No document text was found in this DOCX file.");
}

function tidy(text: string) {
  return text.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function extractDocxText(buffer: Buffer) {
  const xml = extractZipEntry(buffer, "word/document.xml").toString("utf8");
  const text = tidy(xml
    .replace(/<w:(?:tab|br|cr)\b[^>]*\/>/g, " ")
    .replace(/<\/w:p>/g, "\n")
    // Word splits single words across tags, so tags must not become spaces.
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&"));
  if (text.length < 30) throw new Error("No readable resume text was found in this DOCX file.");
  return text.slice(0, MAX_RESUME_CHARS);
}

/** Read resume text on this server, without an AI call. Returns null for scanned PDFs. */
export async function extractResumeText(mimeType: string, bytes: Buffer): Promise<string | null> {
  if (mimeType !== "application/pdf") return extractDocxText(bytes);
  try {
    const { extractText } = await import("unpdf");
    const { text } = await extractText(new Uint8Array(bytes), { mergePages: false });
    const cleaned = tidy(text.join("\n")).slice(0, MAX_RESUME_CHARS);
    return cleaned.length >= MIN_READABLE_CHARS ? cleaned : null;
  } catch {
    return null;
  }
}

/** The addresses behind the clickable words of a resume, such as a "Live demo" link. */
export async function extractResumeLinks(mimeType: string, bytes: Buffer): Promise<string[]> {
  try {
    if (mimeType === "application/pdf") {
      const { extractLinks } = await import("unpdf");
      return (await extractLinks(new Uint8Array(bytes))).links.flat().slice(0, 60);
    }
    const relations = extractZipEntry(bytes, "word/_rels/document.xml.rels").toString("utf8");
    return [...relations.matchAll(/<Relationship\b[^>]*>/g)].flatMap(([tag]) => /TargetMode="External"/.test(tag) ? [tag.match(/Target="([^"]+)"/)?.[1].replace(/&amp;/g, "&") || ""] : []).filter(Boolean).slice(0, 60);
  } catch { return []; }
}

/** Contact details are not needed to run an interview, so they are not stored with it. */
export function removeContactDetails(text: string) {
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "")
    .replace(/(?:https?:\/\/|www\.)\S+/gi, "")
    .replace(/\b(?:linkedin|github)\.com\/\S+/gi, "")
    .replace(/(?<![\w.])\+?\(?\d(?:[ ()-]?\d){9,13}(?!\w)/g, "");
}

export function readResumeFacts(text: string): ResumeFacts {
  const firstLine = text.split("\n").map((line) => line.trim()).find(Boolean) || "";
  const looksLikeName = /^\p{L}[\p{L}.'-]*(?: \p{L}[\p{L}.'-]*){1,3}$/u.test(firstLine) && firstLine.length <= 50 && !/resume|curriculum|vitae|profile|developer|engineer|summary|objective/i.test(firstLine);
  const candidateName = !looksLikeName ? "" : firstLine === firstLine.toUpperCase()
    ? firstLine.toLowerCase().replace(/(^|[ '-])\p{L}/gu, (letter) => letter.toUpperCase())
    : firstLine;
  const years = [...text.matchAll(/(\d{1,2})(?:\.\d)?\s*\+?\s*(?:years?|yrs?)\b[^.\n]{0,30}\bexperience/gi)].map((match) => Number(match[1])).filter((value) => value <= 45);
  const topSkills = KNOWN_SKILLS.filter((skill) => new RegExp(`(?<![\\w])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w+#])`, "i").test(text)).slice(0, 25);
  return { candidateName, yearsExperience: Math.max(0, ...years), topSkills };
}
