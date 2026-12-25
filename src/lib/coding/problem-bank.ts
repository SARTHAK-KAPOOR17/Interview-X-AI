import { randomUUID } from "node:crypto";
import type { AuthoritativeInterviewSession } from "@/lib/interview-engine/session-manager";
import type { CodingAssessment, CodingLanguage, CodingLanguageKey, CodingProblem } from "./types";

const reverseStringRunners: Partial<Record<CodingLanguageKey, { starter: string; solution: string; harness: string }>> = {
  javascript: {
    starter: "function reverseString(value) {\n  // Your solution\n}",
    solution: "function reverseString(value) { return [...value].reverse().join(''); }",
    harness: `const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));\n{{CANDIDATE_CODE}}\nprocess.stdout.write(JSON.stringify(reverseString(input[0])));`,
  },
  typescript: {
    starter: "function reverseString(value: string): string {\n  // Your solution\n}",
    solution: 'function reverseString(value: string): string { return value.split("").reverse().join(""); }',
    harness: `declare const require: (id: string) => { readFileSync: (fd: number, encoding: string) => string };\ndeclare const process: { stdout: { write: (value: string) => void } };\nconst input: unknown[] = JSON.parse(require("fs").readFileSync(0, "utf8"));\n{{CANDIDATE_CODE}}\nprocess.stdout.write(JSON.stringify(reverseString(String(input[0]))));`,
  },
  python: {
    starter: "def reverse_string(value: str) -> str:\n    # Your solution\n    pass",
    solution: "def reverse_string(value: str) -> str:\n    return value[::-1]",
    harness: `import json, sys\ninput_value = json.load(sys.stdin)\n{{CANDIDATE_CODE}}\nprint(json.dumps(reverse_string(input_value[0]), separators=(',', ':')))`,
  },
  java: {
    starter: "class Solution {\n    public String reverseString(String value) {\n        // Your solution\n    }\n}",
    solution: "class Solution { public String reverseString(String value) { return new StringBuilder(value).reverse().toString(); } }",
    harness: `import java.nio.charset.StandardCharsets;\nclass Main { public static void main(String[] args) throws Exception { String json = new String(System.in.readAllBytes(), StandardCharsets.UTF_8); String value = json.substring(json.indexOf('"') + 1, json.lastIndexOf('"')); System.out.print("\\\"" + new Solution().reverseString(value) + "\\\""); } }\n{{CANDIDATE_CODE}}`,
  },
  cpp: {
    starter: "std::string reverseString(const std::string& value) {\n  // Your solution\n}",
    solution: "std::string reverseString(const std::string& value) { return std::string(value.rbegin(), value.rend()); }",
    harness: `#include <iostream>\n#include <string>\n{{CANDIDATE_CODE}}\nint main() { std::string json; std::getline(std::cin, json); auto first = json.find('"') + 1; auto last = json.rfind('"'); std::string value = json.substr(first, last - first); std::cout << "\\\"" << reverseString(value) << "\\\""; }`,
  },
  c: {
    starter: "char* reverseString(const char* value) {\n  // Return a malloc-allocated string.\n}",
    solution: "char* reverseString(const char* value) { size_t n = strlen(value); char* out = malloc(n + 1); if (!out) return NULL; for (size_t i = 0; i < n; ++i) out[i] = value[n - i - 1]; out[n] = '\\0'; return out; }",
    harness: `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n{{CANDIDATE_CODE}}\nint main(void) { char json[8192]; if (!fgets(json, sizeof(json), stdin)) return 2; char* first = strchr(json, '"'); char* last = strrchr(json, '"'); if (!first || !last || last <= first) return 2; *last = '\\0'; char* result = reverseString(first + 1); if (!result) return 3; printf("\\\"%s\\\"", result); free(result); return 0; }`,
  },
};

const balancedBracketRunners: Partial<Record<CodingLanguageKey, { starter: string; solution: string; harness: string }>> = {
  javascript: {
    starter: "function isBalanced(value) {\n  // Your solution\n}",
    solution: 'function isBalanced(value) { const pairs = { ")": "(", "]": "[", "}": "{" }; const stack = []; for (const char of value) { if ("([{\".includes(char)) stack.push(char); else if (pairs[char] && stack.pop() !== pairs[char]) return false; } return stack.length === 0; }',
    harness: `const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));\n{{CANDIDATE_CODE}}\nprocess.stdout.write(JSON.stringify(isBalanced(input[0])));`,
  },
  typescript: {
    starter: "function isBalanced(value: string): boolean {\n  // Your solution\n}",
    solution: 'function isBalanced(value: string): boolean { const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" }; const stack: string[] = []; for (let index = 0; index < value.length; index++) { const char = value[index]; if ("([{\".indexOf(char) >= 0) stack.push(char); else if (pairs[char] && stack.pop() !== pairs[char]) return false; } return stack.length === 0; }',
    harness: `declare const require: (id: string) => { readFileSync: (fd: number, encoding: string) => string };\ndeclare const process: { stdout: { write: (value: string) => void } };\nconst input: unknown[] = JSON.parse(require("fs").readFileSync(0, "utf8"));\n{{CANDIDATE_CODE}}\nprocess.stdout.write(JSON.stringify(isBalanced(String(input[0]))));`,
  },
  python: {
    starter: "def is_balanced(value: str) -> bool:\n    # Your solution\n    pass",
    solution: 'def is_balanced(value: str) -> bool:\n    pairs = { ")": "(", "]": "[", "}": "{" }\n    stack = []\n    for char in value:\n        if char in "([{": stack.append(char)\n        elif char in pairs:\n            if not stack or stack.pop() != pairs[char]: return False\n    return not stack',
    harness: `import json, sys\ninput_value = json.load(sys.stdin)\n{{CANDIDATE_CODE}}\nprint(json.dumps(is_balanced(input_value[0]), separators=(',', ':')))`,
  },
  java: {
    starter: "class Solution {\n    public boolean isBalanced(String value) {\n        // Your solution\n    }\n}",
    solution: 'class Solution { public boolean isBalanced(String value) { java.util.ArrayDeque<Character> stack = new java.util.ArrayDeque<>(); for (char c : value.toCharArray()) { if (c == \'(\' || c == \'[\' || c == \'{\') stack.push(c); else { char expected = c == \')\' ? \'(\' : c == \']\' ? \'[\' : \'{\'; if (stack.isEmpty() || stack.pop() != expected) return false; } } return stack.isEmpty(); } }',
    harness: `import java.nio.charset.StandardCharsets;\nclass Main { public static void main(String[] args) throws Exception { String json = new String(System.in.readAllBytes(), StandardCharsets.UTF_8); int first = json.indexOf('"') + 1; int last = json.lastIndexOf('"'); String value = json.substring(first, last); System.out.print(new Solution().isBalanced(value)); } }\n{{CANDIDATE_CODE}}`,
  },
  cpp: {
    starter: "bool isBalanced(const std::string& value) {\n  // Your solution\n}",
    solution: 'bool isBalanced(const std::string& value) { std::vector<char> stack; for (char c : value) { if (c == \'(\' || c == \'[\' || c == \'{\') stack.push_back(c); else { char expected = c == \')\' ? \'(\' : c == \']\' ? \'[\' : \'{\'; if (stack.empty() || stack.back() != expected) return false; stack.pop_back(); } } return stack.empty(); }',
    harness: `#include <iostream>\n#include <string>\n#include <vector>\n{{CANDIDATE_CODE}}\nint main() { std::string json; std::getline(std::cin, json); auto first = json.find('"') + 1; auto last = json.rfind('"'); std::cout << std::boolalpha << isBalanced(json.substr(first, last - first)); }`,
  },
  c: {
    starter: "int isBalanced(const char* value) {\n  // Return 1 for balanced, 0 otherwise.\n}",
    solution: 'int isBalanced(const char* value) { char stack[10001]; int top = 0; for (int i = 0; value[i]; ++i) { char c = value[i]; if (c == \'(\' || c == \'[\' || c == \'{\') stack[top++] = c; else { char expected = c == \')\' ? \'(\' : c == \']\' ? \'[\' : \'{\'; if (top == 0 || stack[--top] != expected) return 0; } } return top == 0; }',
    harness: `#include <stdio.h>\n#include <string.h>\n{{CANDIDATE_CODE}}\nint main(void) { char json[20016]; if (!fgets(json, sizeof(json), stdin)) return 2; char* first = strchr(json, '"'); char* last = strrchr(json, '"'); if (!first || !last || last < first) return 2; *last = '\\0'; printf("%s", isBalanced(first + 1) ? "true" : "false"); return 0; }`,
  },
};

export function createFallbackCodingProblem(session: AuthoritativeInterviewSession, languages: CodingLanguage[]): { problem: CodingProblem; validationSolutions: Partial<Record<CodingLanguage["key"], string>> } {
  const supported = languages.filter((language) => reverseStringRunners[language.key]);
  if (!supported.length) throw new Error("The deterministic coding problem has no runner for the discovered Judge0 languages.");
  const roundIndex = session.codingRoundActivation?.roundIndex ?? session.currentRoundIndex;
  const round = session.activePlan.rounds[roundIndex];
  const publicTests = [
    { input: '["hello"]', expectedOutput: '"olleh"' },
    { input: '["InterviewX"]', expectedOutput: '"XweivretnI"' },
    { input: '[""]', expectedOutput: '""' },
    { input: '["a b"]', expectedOutput: '"b a"' },
  ];
  const hiddenTests = [
    { input: '["ab"]', expectedOutput: '"ba"' },
    { input: '["12345"]', expectedOutput: '"54321"' },
    { input: '["racecar"]', expectedOutput: '"racecar"' },
    { input: '["a"]', expectedOutput: '"a"' },
  ];
  const starterCode: CodingProblem["starterCode"] = {};
  const executionHarnesses: CodingProblem["executionHarnesses"] = {};
  const validationSolutions: Partial<Record<CodingLanguage["key"], string>> = {};
  for (const language of supported) {
    const runner = reverseStringRunners[language.key]!;
    starterCode[language.key] = runner.starter;
    executionHarnesses[language.key] = runner.harness;
    validationSolutions[language.key] = runner.solution;
  }
  return {
    problem: {
      problemId: randomUUID(),
      title: "Reverse a String",
      difficulty: "Easy",
      description: "Implement a function that returns the input string with its characters in reverse order. The test inputs contain ASCII letters, digits, and spaces.",
      inputFormat: "The runner passes one string argument to your function.",
      outputFormat: "Return the reversed string.",
      constraints: ["0 ≤ string length ≤ 1,000", "Input contains ASCII letters, digits, and spaces."],
      examples: [
        { input: '["hello"]', output: '"olleh"', explanation: "The characters appear in reverse order." },
        { input: '["a b"]', output: '"b a"', explanation: "Spaces are characters and keep their relative positions reversed." },
      ],
      complexityDiscussion: "Discuss time and auxiliary space complexity.",
      suggestedTimeLimitMinutes: Math.max(1, Math.min(round?.codingChallengeAllocation.durationMinutes || 5, round?.duration || 5)),
      starterCode,
      executionHarnesses,
      publicTests,
      hiddenTests,
    },
    validationSolutions,
  };
}

function buildProblem(
  session: AuthoritativeInterviewSession,
  languages: CodingLanguage[],
  template: typeof reverseStringRunners,
  metadata: Pick<CodingProblem, "title" | "difficulty" | "description" | "inputFormat" | "outputFormat" | "constraints" | "examples" | "complexityDiscussion" | "publicTests" | "hiddenTests">,
): { problem: CodingProblem; validationSolutions: Partial<Record<CodingLanguage["key"], string>> } {
  const supported = languages.filter((language) => template[language.key]);
  const starterCode: CodingProblem["starterCode"] = {};
  const executionHarnesses: CodingProblem["executionHarnesses"] = {};
  const validationSolutions: Partial<Record<CodingLanguage["key"], string>> = {};
  for (const language of supported) {
    const runner = template[language.key]!;
    starterCode[language.key] = runner.starter;
    executionHarnesses[language.key] = runner.harness;
    validationSolutions[language.key] = runner.solution;
  }
  const role = session.activePlan.planMetadata.roleName || "the selected role";
  const level = session.activePlan.planMetadata.experienceLevel || "the selected level";
  return {
    problem: {
      problemId: randomUUID(),
      ...metadata,
      description: `${metadata.description}\n\nInterview context: calibrated for ${role} at ${level}.`,
      suggestedTimeLimitMinutes: 15,
      starterCode,
      executionHarnesses,
    },
    validationSolutions,
  };
}

export function createCodingAssessment(session: AuthoritativeInterviewSession, languages: CodingLanguage[]): { assessment: CodingAssessment; validationSolutions: [Partial<Record<CodingLanguageKey, string>>, Partial<Record<CodingLanguageKey, string>>] } {
  const first = createFallbackCodingProblem(session, languages);
  const second = buildProblem(session, languages, balancedBracketRunners, {
    title: "Balanced Brackets",
    difficulty: "Medium",
    description: "Given a string containing only parentheses, square brackets, and curly braces, determine whether every opening bracket is closed by the same type in the correct order.",
    inputFormat: "The runner passes one string argument to your function.",
    outputFormat: "Return true if the brackets are balanced; otherwise return false.",
    constraints: ["0 <= string length <= 10,000", "The string contains only ()[]{} characters."],
    examples: [
      { input: '["()[]{}"]', output: "true", explanation: "Each opening bracket is closed by the matching type." },
      { input: '["([)]"]', output: "false", explanation: "The closing parenthesis arrives before the inner square bracket closes." },
    ],
    complexityDiscussion: "Discuss the time and auxiliary space complexity of your bracket-matching strategy.",
    publicTests: [
      { input: '["()"]', expectedOutput: "true" },
      { input: '["()[]{}"]', expectedOutput: "true" },
      { input: '["(]"]', expectedOutput: "false" },
      { input: '["{[]}"]', expectedOutput: "true" },
    ],
    hiddenTests: [
      { input: '[""]', expectedOutput: "true" },
      { input: '["((("]', expectedOutput: "false" },
      { input: '["([)]"]', expectedOutput: "false" },
      { input: '["{[()]}"]', expectedOutput: "true" },
    ],
  });
  if (!Object.keys(first.problem.starterCode).length || !Object.keys(second.problem.starterCode).length) {
    throw new Error("The configured Judge0 instance has no discovered language runners for both coding questions.");
  }
  const questions: [CodingProblem, CodingProblem] = [first.problem, second.problem];
  return {
    assessment: { assessmentId: randomUUID(), version: 1, totalDurationMinutes: 30, questions },
    validationSolutions: [first.validationSolutions, second.validationSolutions],
  };
}
