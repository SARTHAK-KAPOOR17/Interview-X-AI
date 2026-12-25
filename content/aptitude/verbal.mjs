import { t, C, NAMES, cap } from "../lib.mjs";
import * as D from "./verbal-data.mjs";
import { PASSAGES } from "./passages.mjs";

/** Walks a fixed list one entry at a time, so every entry is used exactly once. */
const each = (rows, d, e, make) => ({ list: rows, d, e, make });
const lvl = (x) => x;
const CLOSE = { of: ["from", "about", "in"], from: ["of", "to", "with"], to: ["with", "for", "at"], with: ["at", "to", "from", "by"], at: ["by", "in", "with", "on"], by: ["with", "in", "at"], in: ["at", "on", "into", "with", "after"], on: ["for", "in", "at", "to", "about"], for: ["of", "to", "since"], into: ["in", "to"], since: ["from", "for", "in", "on", "by"], about: ["of", "to", "at"], above: ["on", "in", "at", "by"], behind: ["in", "on", "by", "at"], along: ["on", "by", "at", "to"], against: ["on", "at", "with", "to"], over: ["on", "to", "at"], through: ["at", "in", "from", "into"], across: ["on", "to", "in"], under: ["by", "at", "in", "on"], among: ["for", "to", "with", "in"], between: ["with", "for", "by", "in", "at"], after: ["from", "with"] };
const PREP = ["of", "for", "at", "from", "with", "to", "on", "in", "by", "since", "about", "into", "among", "after"];

const MIS = Object.fromEntries(`acquaintance:aquaintance,acquaintence,acquantance
acquire:aquire,acquier,accquire
amateur:amature,ametuer,amatuer
audience:audiance,audeince,odience
changeable:changable,changeble,changeible
colleague:collegue,coleague,colleage
conscious:concious,consious,conscous
deceive:decieve,deceve,desieve
entrepreneur:enterpreneur,entreprenuer,entrepeneur
existence:existance,existense,exsistence
foreign:foriegn,foregin,forien
friend:freind,frend,friand
fulfil:fullfil,fulfeel,fullfill
government:goverment,govenment,governmant
grammar:grammer,gramar,gramer
guarantee:garantee,gaurantee,guarentee
height:hieght,heigth,hight
library:libary,liberary,librery
manoeuvre:manouver,manuevre,maneouvre
marriage:marrage,mariage,marraige
neighbour:nieghbour,neighbur,naighbour
psychology:psycology,phsychology,pyschology
questionnaire:questionaire,questionnare,questionnair
receipt:reciept,receit,recipt
receive:recieve,receve,receeve
recommend:recomend,reccomend,reccommend
rhythm:rythm,rhythem,rythym
threshold:threshhold,treshold,threshould
tomorrow:tommorow,tommorrow,tomorow
truly:truely,trully,trualy
vacuum:vaccum,vaccuum,vacum
vengeance:vengence,vengance,vengeanse
weird:wierd,weerd,wiered`.split("\n").map((l) => { const [a, b] = l.split(":"); return [a, b.split(",")]; }));
const misspell = (w) => {
  const o = new Set(), add = (x) => { if (x !== w && x.length > 3) o.add(x); };
  add(w.replace(/([b-df-hj-np-tv-z])\1/, "$1")); add(w.replace(/([b-df-hj-np-tv-z])\1(?!.*([b-df-hj-np-tv-z])\2)/, "$1"));
  add(w.replace(/ie/, "ei")); add(w.replace(/ei/, "ie")); add(w.replace(/ance$/, "ence")); add(w.replace(/ence$/, "ance")); add(w.replace(/ant$/, "ent")); add(w.replace(/ent$/, "ant")); add(w.replace(/able$/, "ible")); add(w.replace(/ible$/, "able")); add(w.replace(/ary$/, "ery")); add(w.replace(/ery$/, "ary")); add(w.replace(/ory$/, "ary")); add(w.replace(/tion$/, "sion")); add(w.replace(/sion$/, "tion")); add(w.replace(/ful$/, "full")); add(w.replace(/ous$/, "us")); add(w.replace(/our/, "or") + (w.includes("our") ? "r" : ""));
  add(w.replace(/([aeiou])([lmnprst])([aeiou])/, "$1$2$2$3")); add(w.replace(/([aeiou])([lmnprst])([aeiou])(?!.*[aeiou][lmnprst][aeiou])/, "$1$2$2$3")); add(w.replace(/sc/, "s")); add(w.replace(/cc/, "c")); add(w.replace(/ph/, "f")); add(w.replace(/rh/, "r")); add(w.replace(/dg/, "g")); add(w.replace(/kn/, "n")); add(w.replace(/([^aeiou])e([^aeiou])/, "$1a$2")); add(w.replace(/([^aeiou])a([^aeiou])/, "$1e$2")); add(w.replace(/([^aeiou])i([^aeiou])/, "$1e$2")); add(w.replace(/([^aeiou])u([^aeiou])/, "$1o$2"));
  if (MIS[w]) return MIS[w];
  return [...o].filter((x) => !["analyses", "dependant"].includes(x) && ![...o].some((y) => y !== x && y === x + "x"));
};

/* verb: base | past | participle | -ing | -s form | object */
const V = `write|wrote|written|writing|writes|a letter
paint|painted|painted|painting|paints|the wall
clean|cleaned|cleaned|cleaning|cleans|the room
sing|sang|sung|singing|sings|a song
build|built|built|building|builds|a house
drive|drove|driven|driving|drives|the car
cook|cooked|cooked|cooking|cooks|dinner
read|read|read|reading|reads|the report
repair|repaired|repaired|repairing|repairs|the bicycle
teach|taught|taught|teaching|teaches|the lesson
draw|drew|drawn|drawing|draws|a map
choose|chose|chosen|choosing|chooses|the winner
deliver|delivered|delivered|delivering|delivers|the parcel
grow|grew|grown|growing|grows|vegetables
wash|washed|washed|washing|washes|the clothes
sell|sold|sold|selling|sells|the old computer
prepare|prepared|prepared|preparing|prepares|the budget
break|broke|broken|breaking|breaks|the record
open|opened|opened|opening|opens|the gate
plan|planned|planned|planning|plans|the trip`.split("\n").map((l) => l.split("|"));
const plural = (o) => /vegetables|clothes/.test(o);
const HABIT = V.filter((v) => !/^(build|sell|break|choose|draw|paint)$/.test(v[0]));
const TENSE = [
  ["e", "Present simple passive: am/is/are + past participle.", (s, v) => `${s} ${v[4]} ${v[5]}.`, (p) => (p ? "are" : "is")],
  ["e", "Past simple passive: was/were + past participle.", (s, v) => `${s} ${v[1]} ${v[5]}.`, (p) => (p ? "were" : "was")],
  ["m", "Future passive: will be + past participle.", (s, v) => `${s} will ${v[0]} ${v[5]}.`, () => "will be"],
  ["m", "Present continuous passive: is/are being + past participle.", (s, v) => `${s} is ${v[3]} ${v[5]}.`, (p) => (p ? "are being" : "is being")],
  ["m", "Past continuous passive: was/were being + past participle.", (s, v) => `${s} was ${v[3]} ${v[5]}.`, (p) => (p ? "were being" : "was being")],
  ["h", "Present perfect passive: has/have been + past participle.", (s, v) => `${s} has ${v[2]} ${v[5]}.`, (p) => (p ? "have been" : "has been")],
  ["h", "Past perfect passive: had been + past participle.", (s, v) => `${s} had ${v[2]} ${v[5]}.`, () => "had been"],
  ["h", "Modal passive: modal + be + past participle.", (s, v, r) => `${s} can ${v[0]} ${v[5]}.`, () => "can be"],
];

const cloze = (s, a) => s.replace("___", a);
const JOBS = [["The manager", "The managers"], ["The student", "The students"], ["The doctor", "The doctors"], ["The player", "The players"], ["The engineer", "The engineers"], ["The teacher", "The teachers"], ["The driver", "The drivers"]];
/** Error patterns: three parts, index of the wrong part, the correction, and the rule. */
const ERR = [
  ["e", (r, n, j) => [[`${n[0]} and ${n[1]}`, "is going to", `the ${r.pick(["market", "library", "station", "museum"])} today`], 1, "are going to", "Two subjects joined by 'and' take a plural verb."]],
  ["e", (r, n) => [[`${n[0]} do not`, `likes to ${r.pick(["swim", "read", "travel", "cook"])}`, "in the morning"], 0, `${n[0]} does not like`, "A singular subject takes 'does not' + base verb."]],
  ["m", (r, n) => [["One of the", r.pick(["student", "player", "worker", "teacher"]), `was absent on ${r.pick(["Monday", "Tuesday", "Friday"])}`], 1, "the plural noun", "'One of the' is followed by a plural noun."]],
  ["m", (r) => [[`Each of the ${r.pick(["boys", "girls", "teams", "members"])}`, "have been given", `a ${r.pick(["medal", "certificate", "badge", "prize"])}`], 1, "has been given", "'Each' takes a singular verb."]],
  ["m", (r, n) => [[`${n[0]} has been living`, `in ${r.pick(["Pune", "Delhi", "Jaipur", "Chennai"])}`, `since ${r.pick(["five", "six", "ten", "eight"])} years`], 2, "for … years", "Use 'for' with a length of time and 'since' with a starting point."]],
  ["m", (r, n) => [[`${n[0]} is more taller`, `than ${n[1]}`, `in the ${r.pick(["class", "team", "group", "family"])}`], 0, "is taller", "Do not use 'more' with an -er form."]],
  ["m", (r, n) => [["If I would have", `known about the ${r.pick(["meeting", "party", "accident", "exam"])}`, "I would have come"], 0, "If I had", "An unreal past condition uses 'if + had + past participle'."]],
  ["m", (r, n) => [[`${n[0]} went to ${r.pick(["Agra", "Mumbai", "Shimla", "Goa"])}`, "last week", `and meet ${n[1]}`], 2, `and met ${n[1]}`, "Verbs joined by 'and' in the past must both be in the past tense."]],
  ["h", (r, n) => [[`Neither ${n[0]} nor`, "the other players", `was ready for the ${r.pick(["match", "final", "interview", "race"])}`], 2, "were ready", "With 'neither … nor' the verb agrees with the nearer subject."]],
  ["h", (r, n) => [[`The number of ${r.pick(["students", "visitors", "patients", "tourists"])}`, "have increased", `since ${r.pick(["January", "March", "last year", "2020"])}`], 1, "has increased", "'The number of' takes a singular verb."]],
  ["m", (r, n) => [[`${n[0]} is good in`, r.pick(["chess", "drawing", "mathematics", "cricket"]), "and singing"], 0, "is good at", "The correct phrase is 'good at'."]],
  ["m", (r, n) => [["No sooner had", `${n[0]} reached the ${r.pick(["station", "office", "airport", "hall"])}`, "when it began to rain"], 2, "than it began", "'No sooner' is followed by 'than'."]],
  ["h", (r, n) => [[`${n[0]} enjoys`, `to play ${r.pick(["tennis", "football", "the piano", "chess"])}`, "on Sundays"], 1, "playing", "'Enjoy' is followed by an -ing form."]],
  ["m", (r, n) => [["The news", "are very", r.pick(["good", "bad", "surprising", "shocking"]) + " today"], 1, "is very", "'News' is singular."]],
  ["e", (r, n) => [[`${n[0]} did not`, `${r.pick(["went", "came", "returned", "drove"])} home`, "after the show"], 1, "the base form of the verb", "'Did not' is followed by the base form."]],
  ["h", (r, n) => [["Hardly had the", `${r.pick(["train", "bus", "plane", "ship"])} left`, "than the storm started"], 2, "when the storm started", "'Hardly' is followed by 'when'."]],
  ["h", (r, n) => [[`${n[0]} as well as the others`, "are responsible", `for the ${r.pick(["mistake", "delay", "damage", "success"])}`], 1, "is responsible", "With 'as well as', the verb agrees with the first subject."]],
  ["m", (r, n) => [["The furnitures", `in the ${r.pick(["hall", "office", "room", "hotel"])}`, "need repair"], 0, "The furniture", "'Furniture' has no plural form."]],
];
/** Correct sentence + three wrong versions. */
const FIX = [
  ["e", "The verb must agree with the real subject.", (r, n) => { const o = r.pick(["The quality of the apples", "The colour of the walls", "The price of these shoes", "The sound of the bells", "The list of the names"]), w = r.pick(["good", "poor", "pleasant", "surprising"]); return [`${o} is ${w}.`, `${o} are ${w}.`, `${o} were being ${w}.`, `${o} have ${w}.`]; }],
  ["m", "Items in a list should have the same form.", (r, n) => { const [a, b, c] = r.sample([["swim", "swimming", "swam"], ["run", "running", "ran"], ["read", "reading", "read"], ["cook", "cooking", "cooked"], ["dance", "dancing", "danced"], ["paint", "painting", "painted"], ["ride horses", "riding horses", "rode horses"]], 3); return [`${n[0]} likes ${a[1]}, ${b[1]} and ${c[1]}.`, `${n[0]} likes ${a[1]}, ${b[1]} and to ${c[0]}.`, `${n[0]} likes to ${a[0]}, ${b[1]} and ${c[1]}.`, `${n[0]} likes ${a[1]}, to ${b[0]} and ${c[1]}.`]; }],
  ["m", "'If I were' expresses an unreal present condition.", (r, n) => { const w = r.pick(["the captain", "the principal", "a bird", "you", "the minister"]), z = r.pick(["change the rules", "travel the world", "accept the offer", "speak first", "start early"]); return [`If I were ${w}, I would ${z}.`, `If I am ${w}, I would ${z}.`, `If I were ${w}, I will ${z}.`, `If I be ${w}, I would ${z}.`]; }],
  ["m", "The modifier must sit next to the word it describes.", (r, n) => { const a = r.pick(["Walking down the street", "Running for the bus", "Sitting in the garden", "Climbing the stairs"]), b = r.pick(["a snake", "an old friend", "a strange light", "a wallet"]); return [`${a}, ${n[0]} saw ${b}.`, `${a}, ${b} was seen by ${n[0]}.`, `${b[0].toUpperCase() + b.slice(1)} was seen ${a.toLowerCase()} by ${n[0]}.`, `${n[0]} saw ${b}, ${a.toLowerCase()} it.`]; }],
  ["m", "Use the present perfect for an action that continues up to now.", (r, n) => { const p = r.pick(["in this company", "at this school", "in this city", "for this newspaper"]), y = r.pick(["2015", "2018", "2020", "last June"]); return [`${n[0]} has been working ${p} since ${y}.`, `${n[0]} is working ${p} since ${y}.`, `${n[0]} works ${p} since ${y}.`, `${n[0]} was working ${p} since ${y}.`]; }],
  ["h", "A question inside a sentence uses normal word order.", (r, n) => { const q = r.pick([["where the station", "is", "where is the station"], ["what the time", "is", "what is the time"], ["who the new manager", "is", "who is the new manager"], ["how old the building", "is", "how old is the building"]]), v = r.pick(["asked me", "wants to know", "could not say"]); const tns = v === "wants to know" ? "is" : "was"; const f = q[2].replace(" is ", ` ${tns} `); return [`${n[0]} ${v} ${q[0]} ${tns}.`, `${n[0]} ${v} ${f}.`, `${n[0]} ${v} that ${f}.`, `${n[0]} ${v} ${q[0]}.`]; }],
  ["h", "'Not only' and 'but also' must join the same kind of words.", (r, n) => { const [a, b] = r.sample(["intelligent", "honest", "hardworking", "kind", "brave", "cheerful"], 2); return [`${n[0]} is not only ${a} but also ${b}.`, `${n[0]} not only is ${a} but also ${b}.`, `${n[0]} is not only ${a} but ${b} also is.`, `Not only ${n[0]} is ${a} but also ${b}.`]; }],
  ["e", "Use the comparative for two and the superlative for three or more.", (r, n) => { const a = r.pick([["tall", "taller", "tallest"], ["strong", "stronger", "strongest"], ["young", "younger", "youngest"], ["old", "older", "oldest"], ["fast", "faster", "fastest"]]); return [`${n[0]} is the ${a[1]} of the two.`, `${n[0]} is the ${a[2]} of the two.`, `${n[0]} is the more ${a[1]} of the two.`, `${n[0]} is ${a[0]} of the two.`]; }],
  ["m", "'Prefer' is followed by 'to', not 'than'.", (r, n) => { const [a, b] = r.sample(r.pick([["tea", "coffee", "milk", "juice"], ["rice", "bread", "noodles"], ["cricket", "hockey", "tennis"], ["novels", "poems", "plays"]]), 2); return [`${n[0]} prefers ${a} to ${b}.`, `${n[0]} prefers ${a} than ${b}.`, `${n[0]} prefers more ${a} than ${b}.`, `${n[0]} is preferring ${a} over than ${b}.`]; }],
];
FIX.push(
  ["m", "A verb such as 'suggest' is followed by '-ing' or 'that', not by 'to'.", (r, n) => { const [a, b, o] = r.pick([["take", "taking", "the later train"], ["use", "using", "the other room"], ["cancel", "cancelling", "the picnic"], ["change", "changing", "the plan"], ["fill in", "filling in", "the online form"], ["ask", "asking", "the manager"]]); return [`${n[0]} suggested ${b} ${o}.`, `${n[0]} suggested to ${a} ${o}.`, `${n[0]} suggested us to ${a} ${o}.`, `${n[0]} suggested for ${b} ${o}.`]; }],
  ["e", "Uncountable nouns such as 'advice' and 'information' have no plural.", (r, n) => { const [a, v] = r.pick([["advice", "gave"], ["information", "sent"], ["luggage", "carried"], ["equipment", "bought"], ["furniture", "ordered"], ["homework", "finished"]]), q = a + "s"; return [`${n[0]} ${v} some ${a}.`, `${n[0]} ${v} some ${q}.`, `${n[0]} ${v} many ${a}.`, `${n[0]} ${v} an ${q}.`]; }],
  ["m", "'Who' stands for the subject; 'whose' shows possession; 'which' is for things.", (r, n) => { const j = r.pick(["doctor", "teacher", "lawyer", "neighbour"]), x = r.pick(["car", "house", "phone", "bag"]), v = r.pick(["stolen", "damaged", "sold"]); return [`This is the ${j} whose ${x} was ${v}.`, `This is the ${j} who's ${x} was ${v}.`, `This is the ${j} which ${x} was ${v}.`, `This is the ${j} whom ${x} was ${v}.`]; }],
  ["h", "'Too … to' does not take 'not' or 'that' after it.", (r, n) => { const [a, v] = r.pick([["tired", "walk"], ["young", "vote"], ["weak", "stand"], ["busy", "help"], ["shy", "sing"], ["nervous", "speak"]]); return [`${n[0]} is too ${a} to ${v}.`, `${n[0]} is too ${a} that to ${v}.`, `${n[0]} is so ${a} to ${v}.`, `${n[0]} is too ${a} for ${v}.`]; }],
  ["m", "Use 'fewer' with things you can count and 'less' with things you cannot.", (r, n) => { const a = r.pick(["mistakes", "books", "cars", "visitors", "meetings", "errors"]), t2 = r.pick(["this year", "this month", "this time"]); return [`There were fewer ${a} ${t2}.`, `There were less ${a} ${t2}.`, `There was fewer ${a} ${t2}.`, `There were lesser ${a} ${t2}.`]; }],
  ["h", "After 'I wish', use the past perfect for a regret about the past.", (r, n) => { const [a, b, o] = r.pick([["take", "taken", "your advice"], ["buy", "bought", "that house"], ["learn", "learnt", "the piano as a child"], ["save", "saved", "more money last year"], ["bring", "brought", "an umbrella yesterday"], ["tell", "told", "you earlier"]]); return [`I wish I had ${b} ${o}.`, `I wish I have ${b} ${o}.`, `I wish I would have ${a} ${o}.`, `I wish I had ${a} ${o}.`]; }],
  ["e", "'Since' marks a starting point; 'for' marks a length of time.", (r, n) => { const y = r.pick(["three years", "six months", "two weeks", "ten days"]), p = r.pick(["Delhi", "Nagpur", "Kochi", "Surat"]); return [`${n[0]} has lived in ${p} for ${y}.`, `${n[0]} has lived in ${p} since ${y}.`, `${n[0]} is living in ${p} since ${y}.`, `${n[0]} has live in ${p} for ${y}.`]; }],
  ["m", "After 'let', 'make' and modal verbs, use the base form without 'to'.", (r, n) => { const [a, b] = r.pick([["laugh", "laughed"], ["wait", "waited"], ["work", "worked"], ["smile", "smiled"], ["rest", "rested"], ["leave", "left"]]); const k = r.pick(["made", "let"]); return [`${n[0]} ${k} us ${a}.`, `${n[0]} ${k} us to ${a}.`, `${n[0]} ${k} us ${b}.`, `${n[0]} ${k} that we ${a}ing.`]; }],
);
const parts3 = (s) => { const w = s.replace(/[.]$/, "").split(" "), a = Math.ceil(w.length / 3), b = Math.ceil((w.length - a) / 2) + a; return [w.slice(0, a).join(" "), w.slice(a, b).join(" "), w.slice(b).join(" ")]; };
const PREP6 = D.PREPS.filter((x) => x[0].split(" ").length >= 6 && !/^[_]/.test(x[0]));
const spot = (p, k, why) => { const o = ["Part A", "Part B", "Part C", "No error"]; return C(`Find the part with an error.\n(A) ${p[0]} / (B) ${p[1]} / (C) ${p[2]}`, o[k], o.filter((_, i) => i !== k), why, { order: o }); };
const PRO = { m: ["he", "his", "him"], f: ["she", "her", "her"] };
const SEX = { Aarav: "m", Diya: "f", Kabir: "m", Meera: "f", Rohan: "m", Vikram: "m", Nisha: "f", Arjun: "m", Priya: "f", Dev: "m", Tara: "f", Karan: "m", Pooja: "f" };
const who = (r) => { const n = r.pick(Object.keys(SEX)); return [n, ...PRO[SEX[n]]]; };

export default {
  synonyms: [each(D.WORDS, 0, "Think of the word in a sentence, then try each option in its place.", (r, x) => ({ d: lvl(x[4]), ...C(`Choose the word closest in meaning to ${x[0].toUpperCase()}.`, cap(x[1]), [cap(x[2]), ...r.sample(D.WORDS.filter((y) => y[3] !== x[3]), 6).map((y) => cap(y[r.pick([1, 2])]))].slice(0, 6), `'${cap(x[0])}' means ${x[1]}. Its opposite is ${x[2]}.`) }))],
  antonyms: [each(D.WORDS, 0, "First recall the meaning, then look for its opposite. Beware of synonyms placed as traps.", (r, x) => ({ d: lvl(x[4]), ...C(`Choose the word opposite in meaning to ${x[0].toUpperCase()}.`, cap(x[2]), [cap(x[1]), ...r.sample(D.WORDS.filter((y) => y[3] !== x[3]), 2).map((y) => cap(y[r.pick([1, 2])]))], `'${cap(x[0])}' means ${x[1]}, so its opposite is ${x[2]}.`, { keep: true }) }))],
  "idioms-phrases": [each(D.IDIOMS, 0, "An idiom's meaning is not the sum of its words. Learn it as one unit.", (r, x, i) => ({ d: "emh"[i % 3], ...C(`What does the idiom "${x[0]}" mean?`, cap(x[1]), r.sample(D.IDIOMS.filter((y) => y !== x), 3).map((y) => cap(y[1])), `"${cap(x[0])}" means to ${x[1]}.`.replace(/means to (a |an |the |very|slightly|extremely|with|from|in |once|only|just|at |made|free|I |your|it |clear|great|without|taking|too|something|not |someone|looking)/, "means: $1")) }))],
  "one-word-substitution": [each(D.ONEWORD, 0, "Look for word parts: -phobia is fear, -cide is killing, -cracy is rule, -logy is study.", (r, x, i) => { const g = D.ONEWORD.filter((y) => y !== x && y[2] === x[2] && y[1] !== x[1]), o = D.ONEWORD.filter((y) => y[2] !== x[2]); return { d: "emh"[i % 3], ...C(`Choose one word for: ${x[0]}.`, cap(x[1]), [...r.sample(g, 3), ...r.sample(o, 3)].slice(0, 3).map((y) => cap(y[1])), `${cap(x[0])} = ${x[1]}.`) }; })],
  spelling: [each(D.SPELL, 0, "Watch double letters, ie/ei, and endings such as -ance/-ence and -able/-ible.", (r, x, i) => { const w = r.sample(misspell(x), 3); return { d: "emh"[i % 3], ...C(`Which spelling is correct?`, x, w, `The correct spelling is "${x}".`) }; })],
  prepositions: [each(D.PREPS, 0, "Many verbs and adjectives take a fixed preposition. Learn them as pairs.", (r, x) => ({ d: x[2], ...C(`Fill in the blank: ${x[0]}`, x[1], r.sample(PREP.filter((p) => p !== x[1] && !(CLOSE[x[1]] || []).includes(p)), 3), cloze(x[0], x[1])) }))],
  articles: [each(D.ARTICLES, 0, "Choose 'a' or 'an' by sound, not spelling. Use 'the' for something specific or unique.", (r, x) => { const u = x[1][0] === "T", f = (s) => (u ? cap(s) : s); const a = /^an?$/i.test(x[1]); return { d: x[2], ...C(`Choose the most suitable article: ${x[0]}`, x[1], ["a", "an", a ? "some" : "the", "no article"].map(f), cloze(x[0], x[1]) + (x[1].toLowerCase() === "an" ? " (The next word begins with a vowel sound.)" : x[1].toLowerCase() === "a" ? " (The next word begins with a consonant sound.)" : " (It refers to something specific or unique.)")) }; })],
  "commonly-confused-words": [each(D.CONFUSED, 0, "These words look or sound alike but have different meanings.", (r, x, i) => { const p = x[0].split("/"), others = D.CONFUSED.filter((y) => y[0] !== x[0]).map((y) => y[2].toLowerCase()), up = x[2][0] === x[2][0].toUpperCase() && x[1].startsWith("___"), o = p.find((q) => !x[2].toLowerCase().startsWith(q.slice(0, Math.max(3, q.length - 1))) || q.length !== p.find((z) => z !== q).length) || p[0]; const trap = p.filter((q) => q.toLowerCase() !== x[2].toLowerCase()); void o; const w = (trap.length === 2 ? [trap.find((q) => !x[2].toLowerCase().startsWith(q))] : trap).concat(r.sample(others.filter((y) => !p.includes(y) && y !== x[2].toLowerCase()), 2)); return { d: "emh"[i % 3], ...C(`Choose the correct word: ${x[1]}`, x[2], w.map((y) => (up ? cap(y) : y)), cloze(x[1], x[2])) }; })],
  "phrasal-verbs": [
    each(D.PHRASAL, 0, "A phrasal verb often means something different from its separate words.", (r, x, i) => ({ d: "emh"[i % 3], ...C(`What does the phrasal verb "${x[0]}" mean?`, cap(x[1]), r.sample(D.PHRASAL.filter((y) => y !== x), 3).map((y) => cap(y[1])), `"${cap(x[0])}" means ${x[1]}. Example: ${x[3].includes("…") ? x[2].replace(/___/, x[3].split(" … ")[0]).replace(/___/, x[3].split(" … ")[1] || "") : cloze(x[2], x[3])}`) })),
    each(D.PHRASAL, 0, "Check the meaning needed by the sentence, then the tense.", (r, x, i) => { const form = x[3], same = D.PHRASAL.filter((y) => y !== x && y[3].includes("…") === form.includes("…")); if (same.length < 3) return { d: "m", ...C(`Fill in the blanks: ${x[2]}`, form, ["given … in", "taken … after", "run … out"].map((z) => z), `"${x[0]}" means ${x[1]}.`) }; return { d: "mhe"[i % 3], ...C(`Fill in the blank: ${x[2]}`, form, r.sample(same, 3).map((y) => y[3]), `"${cap(x[0])}" means ${x[1]}, which fits the sentence.`) }; }),
  ],
  "sentence-completion": [each(D.COMPLETION, 0, "Find the clue in the sentence: a contrast, a cause or an example.", (r, x) => ({ d: x[3], ...C(`Choose the word that best completes the sentence: ${x[0]}`, x[1], x[2].split(","), cloze(x[0], x[1])) }))],
  "connectors-conjunctions": [
    ...[0, 1, 2].map((form) => each(D.CLAUSES, 0, "Decide the link first: contrast, reason, condition or time.", (r, x, i) => {
      const pick = { C: [["Although", "Even though"], ["but", "yet"]], R: [["Because", "Since"], ["so", "therefore"]], I: [["If"], ["and then"]], T: [["After", "As soon as"], ["and then"]] }, [k, a, b] = x;
      const all = { C: "Although", R: "Because", I: "Unless", T: "Before" }, mid = { C: "but", R: "so", I: "unless", T: "before" };
      if (form === 2) { const jn = { C: ["although", ["because", "unless", "so that"]], R: ["because", ["although", "unless", "before"]], I: ["if", ["although", "unless", "than"]], T: ["after", ["unless", "although", "so that"]] }[k]; return { d: "h", ...C(`Choose the best connector: ${cap(b)} ___ ${a}.`, jn[0], jn[1], `The link is one of ${{ C: "contrast", R: "reason", I: "condition", T: "time" }[k]}: ${b} ${jn[0]} ${a}.`) }; }
      if (form === 1) { if (k === "I") return { d: "m", ...C(`Choose the best connector: ___ ${a}, ${b}.`, "When", ["Although", "Unless", "Whereas"], `The second part follows from the first, so use a word showing condition or time.`) }; if (k === "T") return { d: "m", ...C(`Choose the best connector: ___ ${a}, ${b}.`, "Once", ["Unless", "Although", "Whereas"], "One event follows the other in time."), }; return { d: "m", ...C(`Choose the best connector: ${cap(a)}, ___ ${b}.`, mid[k], k === "C" ? ["so", "because", "unless"] : ["but", "although", "unless"], `The link is one of ${k === "C" ? "contrast" : "result"}: ${a}, ${mid[k]} ${b}.`) }; }
      const good = pick[k][0][i % pick[k][0].length], bad = { C: ["Because", "Unless", "So that"], R: ["Although", "Unless", "So that"], I: ["Although", "Unless", "Whereas"], T: ["Although", "Unless", "So that"] }[k]; void all;
      return { d: "e", ...C(`Choose the best way to begin the sentence: ___ ${a}, ${b}.`, good, bad, `The link is one of ${{ C: "contrast", R: "reason", I: "condition", T: "time" }[k]}: ${good} ${a}, ${b}.`) };
    })),
  ],
  tenses: [
    t("e", "Match the tense to the time words in the sentence.", (r) => { const v = r.pick(HABIT), n = r.pick(NAMES), [w, a] = r.pick([["every week", v[4]], ["yesterday", v[1]], ["last month", v[1]], ["tomorrow", `will ${v[0]}`], ["every year", v[4]], ["two days ago", v[1]], ["next week", `will ${v[0]}`]]); if (v[0] === "read" && a === "read") return null; return C(`Choose the correct form: ${n} ___ ${v[5]} ${w}.`, a, [v[4], v[1], `will ${v[0]}`, v[0], v[3]], `'${cap(w)}' needs this tense: ${n} ${a} ${v[5]} ${w}.`); }),
    t("m", "'Now' and 'at the moment' need the present continuous.", (r) => { const v = r.pick(V), n = r.pick(NAMES), [w, a] = r.pick([["Look! ", `is ${v[3]}`], ["Please wait; ", `is ${v[3]}`], ["At this moment ", `is ${v[3]}`], ["When I arrived, ", `was ${v[3]}`], ["At 8 pm yesterday ", `was ${v[3]}`]]); return C(`Choose the correct form: ${w}${n} ___ ${v[5]}.`, a, [`is ${v[3]}`, `was ${v[3]}`, `has ${v[3]}`, v[0], `had ${v[3]}`], `The action is in progress: ${w}${n} ${a} ${v[5]}.`); }),
    t("m", "'Already', 'just' and 'yet' go with the present perfect.", (r) => { const v = r.pick(V), n = r.pick(NAMES), w = r.pick(["already", "just"]); return C(`Choose the correct form: ${n} ___ ${v[5]}, so we can leave now.`, `has ${w} ${v[2]}`, [`is ${w} ${v[2]}`, `had ${w} ${v[0]}`, `have ${w} ${v[2]}`, `has ${w} ${v[3]}`], `A finished action with a present result: has ${w} ${v[2]}.`); }),
    t("h", "For two past actions, the earlier one takes the past perfect.", (r) => { const v = r.pick(V), n = r.pick(NAMES), e = r.pick(["the guests arrived", "the bell rang", "it started to rain", "the manager called", "the lights went out"]); return C(`Choose the correct form: ${n} ___ ${v[5]} before ${e}.`, `had ${v[2]}`, [`has ${v[2]}`, `have ${v[2]}`, `had ${v[3]}`, `is ${v[3]}`], `The earlier past action uses the past perfect: had ${v[2]}.`); }),
    t("h", "Use the future perfect for an action completed before a future time.", (r) => { const v = r.pick(V), n = r.pick(NAMES), e = r.pick(["By next Monday", "By the end of the month", "By 2030", "By this time tomorrow", "By the time you return"]); return C(`Choose the correct form: ${e}, ${n} ___ ${v[5]}.`, `will have ${v[2]}`, [`has ${v[2]}`, `will had ${v[2]}`, `had ${v[2]}`, `will have ${v[3]}`], `'${e}' needs the future perfect: will have ${v[2]}.`); }),
    t("m", "In conditional sentences the two halves must match.", (r) => { const v = r.pick(V), n = r.pick(NAMES), k = r.pick([0, 1, 2]), x = [["has time", `will ${v[0]}`], ["had time", `would ${v[0]}`], ["had had time", `would have ${v[2]}`]][k]; return C(`Choose the correct form: If ${n} ${x[0]}, ${n} ___ ${v[5]}.`, x[1], [`will ${v[0]}`, `would ${v[0]}`, `would have ${v[2]}`, `had ${v[2]}`], `'If … ${x[0]}' is matched by '${x[1]}'.`); }),
  ],
  "subject-verb-agreement": [
    t("e", "Ignore the phrase between the subject and the verb.", (r) => { const [a, b, s] = r.pick([["The box", "of chocolates", 1], ["The keys", "to the cupboard", 0], ["The bunch", "of flowers", 1], ["The leaves", "of the tree", 0], ["The price", "of these books", 1], ["The students", "in the back row", 0], ["The basket", "of apples", 1], ["The windows", "of the house", 0], ["The pair", "of scissors", 1], ["The reports", "on the desk", 0], ["The team", "of doctors", 1], ["The roads", "in this area", 0]]), [x, y, e] = r.pick([["is", "are", "ready"], ["was", "were", "missing"], ["has", "have", "disappeared"], ["looks", "look", "old"]]); return C(`Choose the correct verb: ${a} ${b} ___ ${e}.`, s ? x : y, [s ? y : x, "be", "being", "am"], `The subject is '${a}', which is ${s ? "singular" : "plural"}.`); }),
    t("m", "'Each', 'every', 'either', 'neither' and 'everyone' are singular.", (r) => { const a = r.pick(["Each of the players", "Every student and teacher", "Neither of the answers", "Everyone in the room", "Either of the two plans", "Nobody in the office", "Each of these machines", "Somebody in the crowd", "Everybody on the list", "Neither of the brothers"]), [x, y, e] = r.pick([["is", "are", "correct"], ["was", "were", "considered"], ["has", "have", "been checked"], ["seems", "seem", "fine"]]); return C(`Choose the correct verb: ${a} ___ ${e}.`, x, [y, "be", "being", "am"], `'${a.split(" ")[0]}' is treated as singular.`); }),
    t("m", "With 'or' and 'nor', the verb agrees with the nearer subject.", (r) => { const [s, p] = r.pick(JOBS), [s2, p2] = r.pick(JOBS), one = r.bool(), [x, y, e] = r.pick([["is", "are", "responsible"], ["was", "were", "informed"], ["has", "have", "agreed"]]), k = r.pick([["Either", "or"], ["Neither", "nor"]]); if (s === s2) return null; const l = (z) => z[0].toLowerCase() + z.slice(1); return C(`Choose the correct verb: ${k[0]} ${l(one ? p : s)} ${k[1]} ${l(one ? s2 : p2)} ___ ${e}.`, one ? x : y, [one ? y : x, "be", "being", "am"], `The nearer subject is '${l(one ? s2 : p2)}', which is ${one ? "singular" : "plural"}.`); }),
    t("h", "'As well as', 'along with' and 'together with' do not change the number of the subject.", (r) => { const [s, p] = r.pick(JOBS), [, p2] = r.pick(JOBS), j = r.pick(["as well as", "along with", "together with", "in addition to"]), one = r.bool(), [x, y, e] = r.pick([["is", "are", "attending the meeting"], ["was", "were", "present"], ["has", "have", "signed the letter"]]); if (p === p2) return null; return C(`Choose the correct verb: ${one ? s : p}, ${j} ${p2[0].toLowerCase() + p2.slice(1)}, ___ ${e}.`, one ? x : y, [one ? y : x, "be", "being", "am"], `The subject is '${one ? s : p}'. The phrase with '${j}' does not count.`); }),
    t("h", "Amounts, subjects of study and titles take singular verbs.", (r) => { const [a, e] = r.pick([["Ten kilometres", "a long distance to walk"], ["Five hundred rupees", "enough for lunch"], ["Mathematics", "my favourite subject"], ["The news", "not true"], ["Economics", "taught here"], ["Two weeks", "too short for this trip"], ["Measles", "a serious illness"], ["Physics", "easier than I expected"], ["Bread and butter", "all he wants for breakfast"], ["Fifty litres", "the tank's capacity"], ["Politics", "a common topic at dinner"], ["The United States", "a large country"]]), l = r.pick(["Choose the correct verb", "Fill in the blank with the correct verb"]); return C(`${l}: ${a} ___ ${e}.`, "is", ["are", "were", "have"], `'${a}' is treated as a single unit.`); }),
    t("h", "'A number of' is plural; 'the number of' is singular.", (r) => { const the = r.bool(), o = r.pick(["students", "accidents", "visitors", "cars", "complaints", "books", "tourists"]), [x, y, e] = r.pick([["has", "have", "increased"], ["is", "are", "growing"], ["was", "were", "reported"]]); return C(`Choose the correct verb: ${the ? "The" : "A"} number of ${o} ___ ${e} this year.`, the ? x : y, [the ? y : x, "be", "being", "having"], the ? "'The number of' refers to one figure, so it is singular." : "'A number of' means 'many', so it is plural."); }),
  ],
  "sentence-correction": FIX.map(([d, e, g]) => t(d, e, (r) => { const s = [...new Set(g(r, r.sample(NAMES, 2)))]; if (s.length < 4) return null; return C(`Which sentence is correct?`, s[0], s.slice(1), `Correct: ${s[0]}`); })),
  "error-spotting": [
    each(PREP6.filter((_, i) => i % 5 < 2), 0, "Check every preposition. If each part passes the rules, choose 'No error'.", (r, x) => ({ d: x[2], ...spot(parts3(cloze(x[0], x[1])), 3, `The sentence is correct: ${cloze(x[0], x[1])}`) })),
    each(PREP6.filter((_, i) => i % 5 >= 2), 0, "Check every preposition against the word before it.", (r, x) => { const w = r.pick(PREP.filter((p) => p !== x[1] && !(CLOSE[x[1]] || []).includes(p) && !["since", "among", "after"].includes(p))), p = parts3(cloze(x[0], "@@")), k = p.findIndex((y) => y.includes("@@")); return { d: x[2], ...spot(p.map((y) => y.replace("@@", w)), k, `Use '${x[1]}', not '${w}': ${cloze(x[0], x[1])}`) }; }),
    ...ERR.map(([d, g]) => t(d, "Test each part against the grammar rules: agreement, tense, preposition, word form.", (r) => { const n = r.sample(NAMES, 2), [p, k, fix, why] = g(r, n), o = ["Part A", "Part B", "Part C", "No error"]; return C(`Find the part with an error.\n(A) ${p[0]} / (B) ${p[1]} / (C) ${p[2]}`, o[k], o.filter((_, i) => i !== k), `${why} Part ${"ABC"[k]} should use: ${fix}.`, { order: o }); }))],
  "active-passive-voice": [
    ...TENSE.map(([d, e, act, aux], i) => t(d, e, (r) => { const v = r.pick(V), s = r.pick(["The boy", "The girl", "My sister", "The artist", "The teacher", "Our neighbour", "The worker"]), p = plural(v[5]), S = cap(v[5]), by = s[0].toLowerCase() + s.slice(1), f = (a, x = v[2]) => `${S} ${a} ${x} by ${by}.`; const w = TENSE.filter((_, j) => j !== i).map((x) => f(x[3](p))); return C(`Change to the passive voice: ${act(s, v)}`, f(aux(p)), [...r.sample(w, 2), f(aux(p), v[2] === v[0] ? v[3] : v[0])], `${e} So: ${f(aux(p))}`); })),
    t("m", "Orders become: Let + object + be + past participle.", (r) => { const v = r.pick(V), S = v[5]; return C(`Change to the passive voice: ${cap(v[0])} ${S}.`, `Let ${S} be ${v[2]}.`, [`${cap(S)} is ${v[2]}.`, `Let ${S} ${v[2]}.`, `Let ${S} been ${v[2]}.`], `For an order: Let ${S} be ${v[2]}.`); }),
  ],
  "direct-indirect-speech": [
    t("e", "Present simple shifts to past simple, and pronouns change to fit the speaker.", (r) => { const v = r.pick(HABIT), [n, he] = who(r); return C(`Change to indirect speech: ${n} said, "I ${v[0]} ${v[5]} every day."`, `${n} said that ${he} ${v[1]} ${v[5]} every day.`, [`${n} said that I ${v[1]} ${v[5]} every day.`, `${n} said that ${he} had ${v[3]} ${v[5]} every day.`, `${n} told that ${he} ${v[4]} ${v[5]} every day.`, `${n} says that ${he} will ${v[0]} ${v[5]} every day.`], `'I ${v[0]}' becomes '${he} ${v[1]}'.`); }),
    t("m", "'Will' becomes 'would' and 'tomorrow' becomes 'the next day'.", (r) => { const v = r.pick(V), [n, he] = who(r); return C(`Change to indirect speech: ${n} said, "I will ${v[0]} ${v[5]} tomorrow."`, `${n} said that ${he} would ${v[0]} ${v[5]} the next day.`, [`${n} said that ${he} will ${v[0]} ${v[5]} tomorrow.`, `${n} said that ${he} would ${v[0]} ${v[5]} tomorrow.`, `${n} said that I would ${v[0]} ${v[5]} the next day.`], "will → would; tomorrow → the next day."); }),
    t("m", "Present continuous becomes past continuous; 'now' becomes 'then'.", (r) => { const v = r.pick(V), [n, he] = who(r); return C(`Change to indirect speech: ${n} said, "I am ${v[3]} ${v[5]} now."`, `${n} said that ${he} was ${v[3]} ${v[5]} then.`, [`${n} said that ${he} is ${v[3]} ${v[5]} now.`, `${n} said that ${he} had ${v[3]} ${v[5]} then.`, `${n} said that I was ${v[3]} ${v[5]} then.`], "am → was; now → then."); }),
    t("h", "Past simple becomes past perfect; 'yesterday' becomes 'the day before'.", (r) => { const v = r.pick(V), [n, he] = who(r); return C(`Change to indirect speech: ${n} said, "I ${v[1]} ${v[5]} yesterday."`, `${n} said that ${he} had ${v[2]} ${v[5]} the day before.`, [`${n} said that ${he} has ${v[2]} ${v[5]} yesterday.`, `${n} said that ${he} had ${v[2]} ${v[5]} yesterday.`, `${n} said that I had ${v[2]} ${v[5]} the day before.`], `${v[1]} → had ${v[2]}; yesterday → the day before.`); }),
    t("m", "Yes/no questions use 'if' or 'whether' and normal word order.", (r) => { const v = r.pick(V), [n, , his] = who(r), m = r.pick(["me", "us"]); void his; return C(`Change to indirect speech: ${n} said to ${m}, "Do you ${v[0]} ${v[5]}?"`, `${n} asked ${m} if ${m === "me" ? "I" : "we"} ${v[1]} ${v[5]}.`, [`${n} asked ${m} did ${m === "me" ? "I" : "we"} ${v[0]} ${v[5]}.`, `${n} asked ${m} that ${m === "me" ? "I" : "we"} ${v[1]} ${v[5]}.`, `${n} told ${m} if you ${v[0]} ${v[5]}.`], "Use 'asked … if' with normal word order and a past tense verb."); }),
    t("m", "Orders and requests become 'to' + verb.", (r) => { const v = r.pick(V), [n] = who(r), [o] = who(r), not = r.bool(); if (n === o) return null; const k = r.pick([["Please ", "requested"], ["", "told"]]); return C(`Change to indirect speech: ${n} said to ${o}, "${not ? `${k[0] ? "Please do" : "Do"} not ${v[0]}` : k[0] ? `Please ${v[0]}` : cap(v[0])} ${v[5]}."`, `${n} ${k[1]} ${o} ${not ? "not " : ""}to ${v[0]} ${v[5]}.`, [`${n} ${k[1]} ${o} that ${v[0]} ${v[5]}.`, `${n} ${k[1]} ${o} ${not ? "do not " : ""}${v[0]} ${v[5]}.`, `${n} said ${o} ${not ? "to " : "not to "}${v[0]} ${v[5]}.`], `Use '${k[1]}' + person + ${not ? "'not to'" : "'to'"} + verb.`); }),
  ],
  "para-jumbles": [
    ...["order", "first", "last", "after"].map((q, k) => each(D.PARAS, 0, "Look for the opening idea, then follow pronouns, time words and cause-effect links.", (r, x) => {
      const L = ["P", "Q", "R", "S"];
      if (q === "order") { const m = r.shuffle([1, 2, 3, 4]), a = [1, 2, 3, 4].map((i) => L[m.indexOf(i)]).join(""), w = new Set(); while (w.size < 3) { const z = r.shuffle(L).join(""); if (z !== a) w.add(z); } return { d: "m", ...C(`The first sentence is fixed. Arrange the rest in order.\n1. ${x[0]}\n${L.map((l, i) => `${l}. ${x[m[i]]}`).join("\n")}`, a, [...w], `The correct order is 1${a}: ${x.join(" ")}`) }; }
      const m = r.shuffle([0, 1, 2, 3, 4]), T = ["A", "B", "C", "D", "E"], at = (i) => T[m.indexOf(i)], j = q === "first" ? 0 : q === "last" ? 4 : r.int(1, 4), a = at(j);
      return { d: ["m", "e", "m", "h"][k], ...C(`These sentences form a paragraph when put in order.\n${T.map((l, i) => `${l}. ${x[m[i]]}`).join("\n")}\n${q === "first" ? "Which sentence comes first?" : q === "last" ? "Which sentence comes last?" : `Which sentence comes immediately after ${at(j - 1)}?`}`, a, T.filter((l) => l !== a && (q !== "after" || l !== at(j - 1))), `The correct order is ${[0, 1, 2, 3, 4].map(at).join("")}.`) };
    })),
  ],
  "reading-comprehension": [each(PASSAGES.flatMap((p) => p.qs.map((q) => [p, q])), 0, "Find the sentence in the passage that supports the answer. Do not add outside facts.", (r, [p, q]) => ({ d: q[5], ...C(q[0], q[1], q.slice(2, 5), `The passage supports this answer: ${q[1]}.`, { passage: p.text }) }))],
};
