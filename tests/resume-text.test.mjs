import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { extractResumeText, readResumeFacts, removeContactDetails } from "../src/lib/resume/resume-text.ts";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function docx(xml) {
  const name = Buffer.from("word/document.xml");
  const data = deflateRawSync(Buffer.from(xml));
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(name.length, 26);
  const entry = Buffer.alloc(46); entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(8, 10); entry.writeUInt32LE(data.length, 20); entry.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + name.length + data.length, 16);
  return Buffer.concat([local, name, data, entry, name, end]);
}

test("DOCX text keeps its lines and does not split words that Word split", async () => {
  const text = await extractResumeText(DOCX, docx("<w:p><w:r><w:t>PRIYA NAIR</w:t></w:r></w:p><w:p><w:r><w:t>Built Campus</w:t></w:r><w:r><w:t>Cart with React &amp; Node.js</w:t></w:r></w:p>"));
  assert.equal(text, "PRIYA NAIR\nBuilt CampusCart with React & Node.js");
});

test("an unreadable PDF is reported as having no text", async () => {
  assert.equal(await extractResumeText("application/pdf", Buffer.from("not a pdf")), null);
});

test("name, experience and skills are read without inventing them", () => {
  assert.deepEqual(readResumeFacts("PRIYA NAIR\n3+ years of experience with React and C++"), { candidateName: "Priya Nair", yearsExperience: 3, topSkills: ["React", "C++"] });
  assert.deepEqual(readResumeFacts("Curriculum Vitae\nStudent, class of 2027"), { candidateName: "", yearsExperience: 0, topSkills: [] });
});

test("contact details are removed but project dates and numbers stay", () => {
  const cleaned = removeContactDetails("a.b@mail.com | +91 98765 43210 | https://x.dev/me | linkedin.com/in/me\nShop 2023-2024, 12000 users");
  assert.doesNotMatch(cleaned, /mail|98765|x\.dev|linkedin/);
  assert.match(cleaned, /Shop 2023-2024, 12000 users/);
});
