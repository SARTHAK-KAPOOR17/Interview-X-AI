type LanguageRef = { key: string; label: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nonEmptyString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

function validTestCase(value: unknown) {
  if (!isRecord(value) || typeof value.input !== "string" || typeof value.expectedOutput !== "string" || !nonEmptyString(value.expectedOutput)) return false;
  try {
    return Array.isArray(JSON.parse(value.input)) && JSON.parse(value.expectedOutput) !== undefined;
  } catch {
    return false;
  }
}

/** Reports the exact missing/malformed Gemini fields before any code reaches Judge0. */
export function codingProblemValidationErrors(value: unknown, languages: LanguageRef[]): string[] {
  if (!isRecord(value)) return ["response must be a JSON object"];
  const failures: string[] = [];
  for (const field of ["title", "description", "inputFormat", "outputFormat", "complexityDiscussion"]) {
    if (!nonEmptyString(value[field])) failures.push(field);
  }
  if (!["Easy", "Medium", "Hard"].includes(String(value.difficulty))) failures.push("difficulty");
  if (!Array.isArray(value.constraints) || !value.constraints.some(nonEmptyString)) failures.push("constraints (at least one non-empty item)");
  if (!Array.isArray(value.examples) || value.examples.length < 2 || value.examples.slice(0, 5).some((example) => !isRecord(example) || !nonEmptyString(example.input) || !nonEmptyString(example.output) || !nonEmptyString(example.explanation))) {
    failures.push("examples (at least two complete examples)");
  }
  if (!Array.isArray(value.publicTests) || value.publicTests.length < 4 || value.publicTests.slice(0, 10).some((item) => !validTestCase(item))) {
    failures.push("publicTests (at least four valid JSON argument cases)");
  }
  if (!Array.isArray(value.hiddenTests) || value.hiddenTests.length < 4 || value.hiddenTests.slice(0, 10).some((item) => !validTestCase(item))) {
    failures.push("hiddenTests (at least four valid private JSON argument cases)");
  }
  for (const [field, languageMap] of [
    ["starterCode", value.starterCode],
    ["executionHarnesses", value.executionHarnesses],
    ["validationSolutions", value.validationSolutions],
  ] as const) {
    if (!isRecord(languageMap)) {
      failures.push(field);
      continue;
    }
    for (const language of languages) {
      const code = languageMap[language.key];
      if (typeof code !== "string" || !nonEmptyString(code) || (field === "executionHarnesses" && code.split("{{CANDIDATE_CODE}}").length !== 2)) {
        failures.push(`${field}.${language.key} (${language.label})`);
      }
    }
  }
  return failures;
}
