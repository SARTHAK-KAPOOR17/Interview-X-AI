import type { AptitudeDifficulty, AptitudeSection } from "./types.ts";
import importedQuestions from "./imported-questions.json" with { type: "json" };
export { APTITUDE_SECTIONS } from "./sections.ts";
export type { AptitudeDifficulty, AptitudeSection } from "./types.ts";

export interface AptitudeQuestion {
  id: string;
  section: AptitudeSection;
  topic: string;
  difficulty: AptitudeDifficulty;
  prompt: string;
  options: [string, string, string, string];
  answerIndex: number;
  explanation: string;
  solution: string;
  timeTargetSeconds: number;
  packageBands: string[];
  importance?: "must-do" | "important" | "advanced";
  conceptTags?: string[];
}

const q = (id: string, section: AptitudeSection, topic: string, difficulty: AptitudeDifficulty, prompt: string, options: AptitudeQuestion["options"], answerIndex: number, explanation: string, solution: string, timeTargetSeconds = 90): AptitudeQuestion => ({
  id, section, topic, difficulty, prompt, options, answerIndex, explanation, solution, timeTargetSeconds,
  packageBands: difficulty === "easy" ? ["0-10", "10-20"] : difficulty === "medium" ? ["0-10", "10-20", "20-30"] : ["10-20", "20-30", "30-40", "40-50"],
});

/** Hand-written and imported questions. scripts/build-aptitude-bank.mjs adds them to the generated bank. */
export const APTITUDE_QUESTIONS: readonly AptitudeQuestion[] = [
  q("qa-percent-01", "quantitative", "Percentage", "easy", "What is 15% of 240?", ["36", "32", "40", "48"], 0, "Ten percent of 240 is 24 and five percent is 12.", "24 + 12 = 36."),
  q("qa-percent-02", "quantitative", "Percentage", "medium", "A jacket priced at ₹2,000 receives successive discounts of 20% and 10%. What is its final price?", ["₹1,400", "₹1,440", "₹1,500", "₹1,600"], 1, "The second discount is applied to the reduced price, not the original price.", "₹2,000 × 0.80 × 0.90 = ₹1,440."),
  q("qa-percent-03", "quantitative", "Percentage", "hard", "A value rises from 80 to 100. What is the percentage increase relative to the original value?", ["20%", "25%", "80%", "125%"], 1, "The increase is 20, and the original base is 80.", "(20 ÷ 80) × 100 = 25%."),
  q("qa-percent-04", "quantitative", "Percentage", "medium", "A salary is increased by 10% and then reduced by 10%. What is the net change from the original salary?", ["No change", "1% increase", "1% decrease", "2% decrease"], 2, "Equal percentage increase and decrease do not cancel because the bases differ.", "1.10 × 0.90 = 0.99, so the result is 1% lower."),
  q("qa-ratio-01", "quantitative", "Ratio and proportion", "easy", "A group has boys and girls in the ratio 3:5. If there are 64 people, how many are boys?", ["24", "32", "40", "48"], 0, "There are eight equal parts in total; boys account for three.", "64 × 3/8 = 24."),
  q("qa-ratio-02", "quantitative", "Ratio and proportion", "medium", "A:B = 2:3 and B:C = 4:5. If B is 60, what is C?", ["64", "72", "75", "80"], 2, "Scale B:C so its B value is 60: four parts equal 60.", "One part is 15, so C = 5 × 15 = 75."),
  q("qa-ratio-03", "quantitative", "Ratio and proportion", "hard", "A mixture contains milk and water in the ratio 7:3. How much water must be added to 20 litres of this mixture to make the ratio 7:5?", ["2 L", "4 L", "5 L", "6 L"], 1, "The mixture has 14 L milk and 6 L water. Keep milk fixed and solve for water.", "14/(6+x)=7/5, so 70=42+7x and x=4 L."),
  q("qa-ratio-04", "quantitative", "Ratio and proportion", "medium", "If 5 machines produce 300 units in 6 hours at a constant rate, how many units do 8 machines produce in 4 hours?", ["280", "300", "320", "360"], 2, "Production is proportional to machine-hours.", "Rate is 300/(5×6)=10 units per machine-hour; 8×4×10=320."),
  q("qa-speed-01", "quantitative", "Time, speed and distance", "easy", "A car travels at 60 km/h for 2.5 hours. How far does it travel?", ["120 km", "135 km", "150 km", "180 km"], 2, "Distance equals speed multiplied by time.", "60 × 2.5 = 150 km."),
  q("qa-speed-02", "quantitative", "Time, speed and distance", "medium", "A 180 m train crosses a pole in 12 seconds. What is its speed in km/h?", ["45", "54", "60", "72"], 1, "Crossing a pole means the train travels its own length.", "180/12=15 m/s; 15×3.6=54 km/h."),
  q("qa-speed-03", "quantitative", "Time, speed and distance", "hard", "A person travels equal distances at 40 km/h and 60 km/h. What is the average speed for the whole trip?", ["48 km/h", "50 km/h", "52 km/h", "54 km/h"], 0, "For equal distances, average speed is the harmonic mean, not the arithmetic mean.", "2ab/(a+b)=2×40×60/100=48 km/h."),
  q("qa-speed-04", "quantitative", "Time, speed and distance", "medium", "Two cyclists start 90 km apart and ride toward one another at 20 km/h and 25 km/h. How long until they meet?", ["1 h 30 min", "2 h", "2 h 15 min", "3 h"], 1, "Their closing speed is the sum of their speeds.", "90/(20+25)=2 hours.", 120),

  q("lr-series-01", "logical", "Number series", "easy", "What number comes next: 2, 5, 10, 17, 26, …?", ["35", "36", "37", "38"], 2, "The differences are consecutive odd numbers: 3, 5, 7, 9.", "The next difference is 11, so 26 + 11 = 37."),
  q("lr-series-02", "logical", "Number series", "medium", "What number comes next: 1, 4, 9, 16, 25, …?", ["30", "32", "36", "49"], 2, "The terms are squares of consecutive positive integers.", "The next term is 6² = 36."),
  q("lr-series-03", "logical", "Number series", "hard", "What number comes next: 3, 8, 18, 38, 78, …?", ["118", "148", "156", "158"], 3, "Each term is twice the previous term plus two.", "78 × 2 + 2 = 158."),
  q("lr-blood-01", "logical", "Blood relations", "easy", "Mira is the sister of Ravi. Ravi is the father of Leena. How is Mira related to Leena?", ["Mother", "Aunt", "Sister", "Grandmother"], 1, "Mira is the sister of Leena's father.", "The sister of a parent is an aunt."),
  q("lr-blood-02", "logical", "Blood relations", "medium", "Arun is the brother of Beena. Beena is the mother of Charu. How is Arun related to Charu?", ["Paternal uncle", "Maternal uncle", "Brother", "Cousin"], 1, "Beena is Charu's mother, and Arun is her brother.", "A mother's brother is a maternal uncle."),
  q("lr-blood-03", "logical", "Blood relations", "hard", "P is the parent of Q. Q is the parent of R. What is P's relationship to R?", ["Parent", "Sibling", "Grandparent", "Cannot be determined beyond that"], 2, "The gender of P is unknown, but the generational relationship is known.", "A parent of a parent is a grandparent."),
  q("lr-syllogism-01", "logical", "Syllogism", "easy", "Statements: All roses are flowers. All flowers are plants. Which conclusion must be true?", ["All plants are roses", "All roses are plants", "Some plants are not flowers", "No rose is a plant"], 1, "The first set is contained in flowers, which are contained in plants.", "By transitivity, every rose is a plant."),
  q("lr-syllogism-02", "logical", "Syllogism", "medium", "Statements: Some cats are pets. All pets are living things. Which conclusion follows?", ["All cats are living things", "Some cats are living things", "No cats are living things", "Some living things are not pets"], 1, "The cats that are pets belong to the set of living things.", "At least some cats are pets, and every pet is living; therefore some cats are living."),
  q("lr-syllogism-03", "logical", "Syllogism", "hard", "Statements: No chair is a table. All desks are tables. Which conclusion follows?", ["Some desks are chairs", "No desk is a chair", "All tables are desks", "No chair is a desk"], 1, "Desks are tables, and the chair set does not overlap the table set.", "Since every desk is a table and no table is a chair, no desk is a chair."),
  q("lr-series-04", "logical", "Number series", "medium", "What number comes next: 5, 11, 23, 47, …?", ["89", "93", "95", "97"], 2, "Each term is doubled and then one is added.", "47 × 2 + 1 = 95."),

  q("va-sentence-01", "verbal", "Sentence correction", "easy", "Choose the grammatically correct sentence.", ["Neither of the students have submitted the form.", "Neither of the students has submitted the form.", "Neither students has submitted the form.", "Neither of students have submitted the form."], 1, "Neither is treated as singular in this construction.", "Use the singular verb has with neither."),
  q("va-sentence-02", "verbal", "Sentence correction", "medium", "Choose the grammatically correct sentence.", ["The team are reviewing its plan.", "The team is reviewing their plan.", "The team is reviewing its plan.", "The team were reviewing its plan."], 2, "In standard American and Indian business English, a team acting as one unit takes a singular verb and pronoun.", "Use is and its for the collective unit."),
  q("va-sentence-03", "verbal", "Sentence correction", "hard", "Choose the sentence with the correct conditional form.", ["Had I known about the delay, I would have left earlier.", "If I would know about the delay, I left earlier.", "Had I knew about the delay, I would leave earlier.", "If I had knew about the delay, I would have left earlier."], 0, "A past unreal condition uses inversion with had + past participle and would have + past participle.", "Had I known is equivalent to If I had known."),
  q("va-fill-01", "verbal", "Fill in the blanks", "easy", "She is interested ___ learning how the system works.", ["at", "in", "on", "for"], 1, "Interested takes the preposition in before a gerund.", "The correct phrase is interested in learning."),
  q("va-fill-02", "verbal", "Fill in the blanks", "medium", "The release was postponed ___ the team had completed testing.", ["although", "because", "until", "unless"], 2, "The sentence means the postponement lasted up to the point when testing was complete.", "Until introduces the time condition."),
  q("va-fill-03", "verbal", "Fill in the blanks", "hard", "The reviewer asked that the report ___ submitted before noon.", ["is", "was", "be", "will be"], 2, "After asked that, formal English uses the subjunctive base form.", "The correct construction is asked that the report be submitted."),
  q("va-reading-01", "verbal", "Reading comprehension", "easy", "Passage: A library extended its evening hours after surveys showed that many residents worked during the day. What was the stated reason for the change?", ["To reduce staffing costs", "To serve residents unavailable during daytime", "To replace weekend hours", "To increase book prices"], 1, "The passage directly links the extension to residents working during the day.", "The extended hours make the library available after work."),
  q("va-reading-02", "verbal", "Reading comprehension", "medium", "Passage: A city planted shade trees along three streets. In the following summer, surface temperatures were lower on those streets than on nearby streets without new trees. What conclusion is best supported?", ["Trees can reduce local surface heat", "All city streets will cool equally", "The city used less electricity", "The trees caused more traffic"], 0, "The comparison supports a local association between new shade trees and lower surface temperature; it does not prove unrelated outcomes.", "Choose the conclusion limited to the observed streets and measured temperatures."),
  q("va-reading-03", "verbal", "Reading comprehension", "hard", "Passage: A company piloted a four-day work week in one department. Output stayed stable, but the report notes that the department volunteered and had unusually low seasonal demand. Which is the strongest limitation?", ["Output was measured", "The pilot was limited to one unusually selected department and period", "The department had a schedule", "The report included a comparison"], 1, "The sample and timing limit how confidently the result generalizes to other departments or busy periods.", "The voluntary sample and low-demand period are potential confounders."),
  q("va-sentence-04", "verbal", "Sentence correction", "medium", "Choose the sentence with correct subject-verb agreement.", ["The list of required documents are on the desk.", "The list of required documents is on the desk.", "The documents list are on the desk.", "The list of required documents were on the desk."], 1, "The subject is list; the prepositional phrase does not change its number.", "Use the singular verb is."),
  ...(importedQuestions as AptitudeQuestion[]),
];
