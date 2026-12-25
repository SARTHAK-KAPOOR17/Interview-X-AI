export const TARGET_PACKAGE_BANDS = [
  { id: "pkg-0-5", label: "0–5 LPA", competencyBand: "0-10" },
  { id: "pkg-5-10", label: "5–10 LPA", competencyBand: "0-10" },
  { id: "pkg-10-15", label: "10–15 LPA", competencyBand: "10-20" },
  { id: "pkg-15-20", label: "15–20 LPA", competencyBand: "10-20" },
  { id: "pkg-20-25", label: "20–25 LPA", competencyBand: "20-30" },
  { id: "pkg-25-30", label: "25–30 LPA", competencyBand: "20-30" },
  { id: "pkg-30-40", label: "30–40 LPA", competencyBand: "30-40" },
  { id: "pkg-40-50", label: "40–50 LPA", competencyBand: "40-50" },
] as const;

export type TargetPackageId = (typeof TARGET_PACKAGE_BANDS)[number]["id"];
export type CompetencyPackageBand = (typeof TARGET_PACKAGE_BANDS)[number]["competencyBand"];

export function normalizeTargetPackage(value: string): CompetencyPackageBand {
  const normalized = value.toLowerCase().replace(/\s/g, "").replace(/[–—]/g, "-");
  const known = TARGET_PACKAGE_BANDS.find((band) => band.id === normalized || band.label.toLowerCase().replace(/\s/g, "") === normalized);
  if (known) return known.competencyBand;

  const legacyId = normalized.match(/pkg-(\d+)(?:-(\d+))?/);
  const range = normalized.match(/(\d+)(?:-to-|-)(\d+)/);
  const lower = range ? Number(range[1]) : legacyId ? Number(legacyId[1]) : null;
  if (lower === null) return "0-10";
  if (lower < 10) return "0-10";
  if (lower < 20) return "10-20";
  if (lower < 30) return "20-30";
  if (lower < 40) return "30-40";
  return "40-50";
}
