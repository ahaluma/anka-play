// The texts of the newer places (offen/lang), of the memory world (memory/lang) and of the parents' page
// (eltern/lang) in every language:
//   - each language has every text German has, of the same kind (sentence, list, group);
//   - every sentence, called the way the screens call it (number words, colours, pads, days, hours), gives
//     text with no German word in it, no "undefined", and in Nepali no Latin digits;
//   - clear language for the child (offen, 29.11., the plan "Orte nach Fragenkatalog und GameRun"): at most one
//     question per text, at most 14 words per sentence, no word that needs a picture to be understood ("eher",
//     "der wievielte"), no "Zeig!" after a question, and "Wie viele" / "How many" always names what is counted;
//   - in Nepali every question has a question word, so the read-aloud voice says it as a question: a yes/no
//     question starts with "के" ("के दुवै थालमा उत्तिकै बिस्कुट छन्?"), the others have कति, कुन, कहाँ, को … (29.11.).
// Run: node tools/check-texts.mjs
import { LANGS } from "../public/engine/i18n.js";

let failed = 0;
const fail = (t) => {
  failed++;
  console.error("FAIL " + t);
};

// Shared number words per language, as the screens pass them in (h.w).
const words = {};
for (const l of Object.keys(LANGS)) words[l] = (await import(`../public/lang/${l}.js`)).default.numbers;

// How the screens call each sentence: a list of argument lists, built from the language's own number words
// (W) and the ids the screens pass. Paths not listed are called with no arguments.
const calls = (W, T) => ({
  make: [["rot", 1, W[1]], ["gruen", 3, W[3]]],
  rest: [["rot"], ["gruen"]],
  now: [["rot"]], count: [["gruen"]], comes: [["rot"], ["gruen"]], goes: [["rot"], ["gruen"]],
  euleZaehltAn: [["rot"]], mehrSagt: [["gruen"]], dannDazu: [["rot", 0, W[0]], ["gruen", 1, W[1]], ["rot", 3, W[3]]],
  "picknick.euleZaehltAn": [["rot"]], "picknick.mehrSagt": [["gruen"]], "picknick.dannDazu": [["rot", 0, W[0]], ["gruen", 1, W[1]], ["rot", 3, W[3]]],
  intoBau: [["rot", 3, W[3]], ["gruen", 2, W[2]]],
  intoBauAll: [[5, W[5], "rot"]],
  imBau: [[true, W[5], "rot"], [false, W[3], "gruen"], [false, W[1], "rot"]],
  eule: [[T.picknick.leftIs]],
  point: [["mehr"], ["weniger"]],
  look: [["rot"]], won: [["rot"], ["gruen"]], masked: [["gruen"]],
  // The picnic (offen/teich.js) speaks the pond's sentences with plates and biscuits.
  "picknick.make": [["rot", 1, W[1]], ["gruen", 3, W[3]]],
  "picknick.rest": [["rot"], ["gruen"]],
  "picknick.now": [["rot"]], "picknick.count": [["gruen"]], "picknick.comes": [["rot"], ["gruen"]], "picknick.goes": [["rot"], ["gruen"]],
  "picknick.intoBau": [["rot", 3, W[3]], ["gruen", 2, W[2]]],
  "picknick.intoBauAll": [[5, W[5], "rot"]],
  "picknick.imBau": [[true, W[5], "rot"], [false, W[3], "gruen"], [false, W[1], "rot"]],
  "picknick.point": [["mehr"], ["weniger"]],
  "picknick.look": [["rot"]], "picknick.masked": [["gruen"]],
  sum: [[W[3], W[2], W[5], false], [W[5], W[1], W[4], true]],
  "huette.ball": [["rot"], ["blau"], ["gelb"]], "huette.basket": [["rot"], ["blau"], ["gelb"]],
  "huette.kann": [["rot"], ["blau"], ["gelb"]], "huette.sicher": [["rot"], ["blau"], ["gelb"]],
  "huette.leiter": [["rot"], ["blau"]], "huette.farben": [["rot", "blau"], ["blau", "rot"]], "huette.regelDu": [["rot"], ["blau"]], "huette.regelEule": [["rot"], ["blau"]],
  "spielplatz.sagt": [["1"], ["5"]],
  "spielplatz.brauchst": [["8"]], "spielplatz.eulesagt": [["6"]],
  "spielplatz.zeigFeld": [["7"]], "spielplatz.wievielte": Object.values(T.spielplatz.dinge).map((d) => [d]),
  wrongIs: [[W[4]]],
  // The garden (offen/garten.js, 29.11.): the order of the carrot's pictures, as the owl says it.
  "garten.erstDann": [["samen", "keim"], ["karotte", "keim"], ["samen", "karotte"]],
  // The animal house (offen/tierhaus.js, 30.11.).
  "tierhaus.setz": [["hare", "auf"], ["frog", "unter"], ["maus", "neben"], ["igel", "vor"], ["vogel", "hinter"], ["katze", "zwischen"]], "tierhaus.ist": [["hare", "auf"], ["frog", "unter"], ["maus", "neben"], ["igel", "vor"], ["vogel", "hinter"], ["katze", "zwischen"]],
  "tierhaus.trocken": [["hare"], ["frog"], ["maus"], ["igel"], ["vogel"], ["katze"]], "tierhaus.versteck": [["hare"], ["maus"], ["katze"]],
  "tierhaus.tausch": [["hare", "maus", "unter"], ["katze", "igel", "zwischen"], ["frog", "vogel", "auf"]],
  "perlen.uebertragen": [["rot", "blau"], ["gelb", "gruen"]], "perlen.wachsend": [["rot"], ["blau"], ["gelb"], ["gruen"]],
  "zimmer.erstDann": [["fruehstueck", "schlafen"], ["baden", "spielen"]], "zimmer.dauer": [["klatschen", "baden"], ["keks", "schlafen"]],
  "zimmer.laenger": [["baden", "schlafen"], ["klatschen", "keks"]], "zimmer.woche": [[1], [3], [5]],
  "malbrett.feld": [[0], [4], [8]], "malbrett.karte": [[0], [2]],
  "wippe.sagt.schwerer": [["kuerbis"], ["ballon"]], "wippe.sagt.leichter": [["apple"], ["kiesel"]],
  "tierhaus.wo": [["auf"], ["unter"], ["neben"], ["vor"], ["hinter"], ["zwischen"]],
  // The building blocks (offen/bauklotz.js, 30.11.).
  "bauklotz.form": [["kreis"], ["dreieck"], ["quadrat"], ["rechteck"]], "bauklotz.ist": [["kreis"], ["dreieck"], ["quadrat"], ["rechteck"]],
  "bauklotz.dreh": [["kreis"], ["dreieck"], ["quadrat"], ["rechteck"]], "bauklotz.noch": [["kreis"], ["dreieck"], ["quadrat"], ["rechteck"]], "bauklotz.bauen": [["haus"], ["baum"], ["boot"], ["auto"]],
  "weg.start": Object.values(T.weg.at).map((a) => [a]), "weg.neu": Object.values(T.weg.at).map((a) => [a]),
  "weg.besuch": Object.values(T.weg.at).map((a) => [a]), "weg.ueben": Object.values(T.weg.at).map((a) => [a]),
  "weg.placeDone": Object.values(T.weg.at).map((a) => [a]),
});

// Words that give German away in another language.
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|den|dem|ein|eine|einen|und|ist|sind|auf|wie|viele|Frosch|Frösche|Hase|Hasen|Seerose|Tipp|Jetzt|Eule|Uhr|rote|roten|grüne|gelbe|blaue|Igel|Schmetterling|Stein|Kugel|Korb|Montag|Sonntag|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|zwölf)\b/;

// Clear language: words that are vague without a picture, and "how many" without what is counted.
const VAGUE = { de: /\beher\b|wievielte|Zeig!|Was ist .* anders/i, en: /more likely|Show me|What is different/i, ne: /देखाऊ|प्रायः/ };
// "Wie viele rote Perlen" names what is counted: an adjective before a noun is fine (30.11.).
const BARE = { de: /Wie viele (?![a-zäöü]+e [A-ZÄÖÜ])[a-zäöü]/, en: /How many (are|were|is|does|do|did|have|has)\b/ };
const WORDS = 14;
// Nepali question words; a question without one is read like a statement.
const NE_ASK = /(^|[\s:,;])(के|को|किन|कहाँ|कता|कसरी|कसको|कसले|कसलाई|कहिले|कति\S*|कुन\S*|कस्तो\S*)(?=$|[\s?,])/;
function neAsks(s, p) {
  for (const q of s.match(/[^.!?।]*\?/g) ?? []) if (!NE_ASK.test(q.trim())) fail(`ne: ${p} asks without a question word (start with "के"): "${q.trim()}"`);
}
function clear(s, l, p) {
  if ((s.match(/\?/g) ?? []).length > 1) fail(`${l}: ${p} asks more than one question: "${s}"`);
  if (VAGUE[l]?.test(s)) fail(`${l}: ${p} has a vague word: "${s}"`);
  if (BARE[l]?.test(s)) fail(`${l}: ${p} asks how many without naming what: "${s}"`);
  for (const sentence of s.split(/[.!?।]/)) if (sentence.trim().split(/\s+/).length > WORDS) fail(`${l}: ${p} has a sentence of more than ${WORDS} words: "${sentence.trim()}"`);
}

function walk(de, other, path, l, T, sample, dir) {
  for (const [k, v] of Object.entries(de)) {
    const p = path ? `${path}.${k}` : k;
    const o = other?.[k];
    if (o === undefined) {
      fail(`${l}: ${p} is missing (German would show)`);
      continue;
    }
    if (typeof v !== typeof o || Array.isArray(v) !== Array.isArray(o)) fail(`${l}: ${p} is not of the same kind as in German`);
    else if (Array.isArray(v) && v.length !== o.length) fail(`${l}: ${p} has ${o.length} entries, German ${v.length}`);
    const outs = typeof o === "function" ? (sample[p] ?? [[]]).map((args) => o(...args)) : typeof o === "string" ? [o] : Array.isArray(o) ? o.filter((x) => typeof x === "string") : [];
    for (const s of outs) {
      if (typeof s !== "string" || !s) fail(`${l}: ${p} gives no text`);
      else if (/undefined|NaN|\[object/.test(s)) fail(`${l}: ${p} gives "${s}"`);
      else if (l !== "de" && GERMAN.test(s)) fail(`${l}: ${p} has German in it: "${s}"`);
      else if (l === "ne" && /[0-9A-Za-z]/.test(s.replace(/AnkaPlay/g, ""))) fail(`${l}: ${p} has Latin letters or digits: "${s}"`);
      if (dir === "offen" && typeof s === "string") clear(s, l, p);
      if (l === "ne" && typeof s === "string") neAsks(s, `${dir}: ${p}`);
    }
    if (v && typeof v === "object" && !Array.isArray(v) && o && typeof o === "object") walk(v, o, p, l, T, sample, dir);
  }
}

// The parents' page passes numbers already in the language's digits (num), and a child's name.
const digits = (l, n) => (LANGS[l].digits ? String(n).replace(/[0-9]/g, (d) => LANGS[l].digits[d]) : String(n));
const parentCalls = (l) => {
  const d = (n) => digits(l, n);
  const name = l === "ne" ? "सीता" : "Mia";
  return {
    removeConfirm: [[name]], resetConfirm: [[name]], progressOf: [[name]], settingsTitle: [[name]], readAloudLabel: [[name]],
    years: [[d(5)]], summary: [[d(134), d(12), d(58)]], placeSure: [[d(3), d(15)]], lastOf: [[d(18), d(20)]],
    total: [[d(40), d(5)]], memoryLevel: [[d(3), d(9)]],
    playLabel: [[name]], playByAge: [[d(20)]], playMin: [[d(15)]], playToday: [[d(12), d(20)]], playTodayFree: [[d(12)]],
    playExtra: [[d(15)]], playExtraDone: [[d(30)]], doneTitle: [[name]], certText: [[name, d(59)]],
  };
};

const SAMPLES = { offen: (l, T) => calls(words[l], T), memory: () => ({}), eltern: (l) => parentCalls(l) };
for (const dir of Object.keys(SAMPLES)) {
  const de = (await import(`../public/${dir}/lang/de.js`)).default;
  for (const l of Object.keys(LANGS)) {
    const T = (await import(`../public/${dir}/lang/${l}.js`)).default;
    walk(de, T, "", l, T, SAMPLES[dir](l, T), dir);
  }
}

// The first world's texts (public/lang) are spoken too.
(function older(o, p) {
  if (typeof o === "string") neAsks(o, `lang: ${p}`);
  else if (typeof o === "function") { try { const s = o("…", "…", "…"); if (typeof s === "string") neAsks(s, `lang: ${p}`); } catch {} }
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) older(v, p ? `${p}.${k}` : k);
})((await import("../public/lang/ne.js")).default, "");

if (failed) {
  console.error(`${failed} text check(s) failed`);
  process.exit(1);
}
console.log(`ok: offen, memory and eltern texts complete in ${Object.keys(LANGS).join(", ")}`);
