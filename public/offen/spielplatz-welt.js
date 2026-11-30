// The playground of the open Tal (#/spielplatz): a race to the slide, the child against the owl (asked 29.11.:
// one action, several questions; "Tipp auf den Würfel" alone each round was too short). A simulated world like the
// other places: the state, the events that change it, the question catalogue and the plan of a round, in one file.
// Pure, no screen: spielplatz.js draws it, tools/check-offen.mjs plays it in Node.
//
// A round is one race on a path of numbered fields (10, later 20) up to the slide. The child and the owl take
// turns:
//   1. "Tipp auf den Würfel!" The child rolls. "Wie viele Punkte hat der Würfel?" (later under the cup: "Schau
//      schnell hin!", or the owl's claim "Der Würfel hat 4 Punkte. Stimmt das?").
//   2. Before the child's figure hops: "Auf welchem Feld kommst du an?" (the child taps the field). Then it hops.
//   3. Standing near the slide on the path of 10: "Wie viele Punkte brauchst du bis zur Rutsche?" (Zehnerfreunde).
//   4. The owl's turn: she shows her roll with her fingers and closes her hands ("Wie viele Finger waren es?"), or
//      rolls the die ("Wie viele Punkte hat der Würfel?"). She hops; "Die Eule sagt: Ich bin auf Feld 6. Stimmt
//      das?" (her figure covers the field's number).
//   5. Both rolls side by side: "Wer hat mehr Punkte gewürfelt?" (or fewer, or the same).
//   4b. Before the owl hops (since 29.11., from the hopscotch): "Ich hüpfe auf Feld 7. Tipp auf Feld 7!" The
//      child finds the number on the path (stein).
//   6. "Wie viele Felder ist die Eule vor dir?" (Estimating how far the slide still is went, 29.11.: while the child
//      can see and count the fields, estimating makes no sense; it gets its own game later.)
//   7. After the race (since 29.11., from the hopscotch): the other children come and line up at the slide, the
//      first one at the ladder. "Tipp auf das dritte Kind!", "Welches Kind ist das Letzte?", "Welchen Platz hat das
//      Kind mit dem Apfel?" (erster).
// The slide needs the exact number: a roll that goes past it leaves the figure where it is. Whoever reaches the
// slide first slides down; the race is over. The game decides every roll in advance (wuerfe()): the race stays
// close and the child wins most races, the owl about one in five once the dice are known.
// Every question comes right after the event that makes its state; the answer is read from the world. The
// questions also count for skills of other places (counting, more and fewer, the number path, the friends of
// ten): a skill is the same skill everywhere (skills.js), and the owl asks only what is in the child's catalogue.
//
// State:
//   ziel     the number of fields (10 or 20); the slide comes after the last
//   kind     the child's field (0: at the start, before field 1)
//   eule     the owl's field
//   dran     whose turn it is: "kind" | "eule"
//   wurf     null, or { wer, augen, zu }: the die of this turn and whether the cup covers it
//   finger   null, or { n, zu }: the owl shows her roll with n fingers, and whether her hands are closed
//   letzte   { kind, eule }: the last roll of each (for comparing), or null
//   stehen   null, or who rolled too much and stays where they are
//   sieger   null, or who reached the slide first
//   gerutscht  the winner has slid down: the race is over
//   reihe    the children lined up at the slide after the race, the first at the ladder: [ding, ...] (each holds
//            a thing, so the owl can name it)
// Events:
//   { type: "start", ziel }      a new race: both at the start, the child begins
//   { type: "wuerfeln", augen }  the one whose turn it is rolls the die
//   { type: "becher" }           a cup covers the die
//   { type: "auf" }              the cup comes off
//   { type: "zeigen", n }        the owl shows her roll with n fingers (instead of the die)
//   { type: "zu" }               the owl closes her hands
//   { type: "ziehen" }           the figure hops as many fields as rolled (or stays, if that goes past the slide);
//                                the die is put away, the hands go down, it is the other's turn
//   { type: "rutschen" }         the winner slides down
//   { type: "anstellen", dinge }  after the slide: children line up at it, the first at the ladder

import { asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The skills of the playground, in the order the parents' page shows them. (The ball pit and the buckets went
 *  with the race, 29.11.: "gruppen", the same number in each bucket, is what the picnic's sharing practises.)
 *  Walking on and back on the number path is the playground's since the hopscotch left the map, 29.11. */
export const SKILLS = ["wuerfelbild", "fingerbild", "weiter", "stein", "erster", "reihe10", "rueckwaerts"];
/** What the children in the line hold (the hopscotch's, 29.11.). */
export const DINGE = ["apfel", "pilz", "blatt", "beere", "zapfen"];
export const OTHER = { kind: "eule", eule: "kind" };

const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
export function shuffled(rnd, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);
const countSkill = (k) => (k <= 5 ? "zaehlen5" : "zaehlen10");

export const empty = (ziel = 10) => ({ ziel, kind: 0, eule: 0, dran: "kind", wurf: null, finger: null, letzte: { kind: null, eule: null }, stehen: null, sieger: null, gerutscht: false, reihe: [] });

const RULES = {
  start: (s, e) => (!s.wurf && !s.finger && (e.ziel === 10 || e.ziel === 20) ? empty(e.ziel) : null),
  wuerfeln: (s, e) => (!s.sieger && !s.wurf && !s.finger && Number.isInteger(e.augen) && e.augen >= 1 && e.augen <= 6 ? { ...s, wurf: { wer: s.dran, augen: e.augen, zu: false }, stehen: null } : null),
  becher: (s) => (s.wurf && !s.wurf.zu ? { ...s, wurf: { ...s.wurf, zu: true } } : null),
  auf: (s) => (s.wurf?.zu ? { ...s, wurf: { ...s.wurf, zu: false } } : null),
  zeigen: (s, e) => (!s.sieger && s.dran === "eule" && !s.wurf && !s.finger && Number.isInteger(e.n) && e.n >= 1 && e.n <= 10 ? { ...s, finger: { n: e.n, zu: false }, stehen: null } : null),
  zu: (s) => (s.finger && !s.finger.zu ? { ...s, finger: { ...s.finger, zu: true } } : null),
  ziehen: (s) => {
    const n = s.wurf?.augen ?? s.finger?.n;
    if (!n) return null;
    const wer = s.dran;
    const to = s[wer] + n;
    const stays = to > s.ziel;
    return {
      ...s,
      [wer]: stays ? s[wer] : to,
      letzte: { ...s.letzte, [wer]: n },
      wurf: null,
      finger: null,
      stehen: stays ? wer : null,
      sieger: !stays && to === s.ziel ? wer : null,
      dran: OTHER[wer],
    };
  },
  rutschen: (s) => (s.sieger && !s.gerutscht ? { ...s, gerutscht: true } : null),
  anstellen: (s, e) =>
    s.gerutscht && !s.reihe.length && Array.isArray(e.dinge) && e.dinge.length >= 2 && e.dinge.every((d) => DINGE.includes(d)) && new Set(e.dinge).size === e.dinge.length
      ? { ...s, reihe: [...e.dinge] }
      : null,
};

/** The state after an event, or null when it cannot happen. Pure. */
export function next(state, event) {
  const rule = RULES[event.type];
  return rule ? rule(state, event) : null;
}

/** A world with a state and listeners that hear each change. */
export function create(state = empty()) {
  const listeners = [];
  const w = {
    state: structuredClone(state),
    send(event) {
      const s = next(w.state, event);
      if (!s) return false;
      w.state = s;
      for (const f of listeners) f(event, w.state);
      return true;
    },
    on(f) {
      listeners.push(f);
    },
    fork: () => create(w.state),
  };
  return w;
}

/** The child's dice: 1 to 3 at first, then 1 to 6. */
export const top = (rec) => (answers(rec, "wuerfelbild") >= 4 ? 6 : 3);
/** The path: 10 fields, 20 once counting to 10 (or the number path to 10) is sicher. */
export const zielFor = (rec) => (rec.skills.zaehlen10?.wasSure || rec.skills.reihe10?.wasSure ? 20 : 10);

/**
 * Every roll of one race, decided before it starts: { kind: [..], eule: [..] }, the child first. The child never
 * rolls past the slide (unless the owl is to win, then the child's last steps are too short or too long); the owl
 * keeps close to the child, and rolls too much near the end, so she stays, unless this is her race.
 */
export function wuerfe(rec, ziel, rnd = Math.random) {
  const hi = top(rec);
  const euleGewinnt = answers(rec, "wuerfelbild") >= 4 && rnd() < 0.2;
  let k = 0;
  let e = 0;
  const kind = [];
  const eule = [];
  for (let t = 0; t < 60; t++) {
    let a;
    if (!euleGewinnt) a = between(rnd, 1, Math.min(hi, ziel - k));
    else if (ziel - 1 - k >= 1) a = between(rnd, 1, Math.min(hi, ziel - 1 - k));
    else a = between(rnd, 2, hi); // one before the slide: too much, the child stays
    kind.push(a);
    if (k + a <= ziel) k += a;
    if (k === ziel) break;
    let b;
    if (euleGewinnt && ziel - e <= hi) b = ziel - e;
    else {
      const all = Array.from({ length: hi }, (_, i) => i + 1).filter((x) => e + x !== ziel);
      const at = (x) => (e + x < ziel ? e + x : e);
      const close = all.filter((x) => at(x) >= k - 2 && at(x) <= k + 1);
      b = pick(rnd, close.length ? close : all.filter((x) => at(x) <= k + 1).length ? all.filter((x) => at(x) <= k + 1) : all);
    }
    eule.push(b);
    if (e + b <= ziel) e += b;
    if (e === ziel) break;
  }
  return { kind, eule };
}

// ---- The question catalogue --------------------------------------------------------------------------------
//   id, skill (or a method (s, p) => skill); params (s, rnd, rec, ctx) => p or null (ctx: { b } the owl's roll of
//   this turn); events (s, p) => before; answer (s, p) => read from the world; after (s, p) => what follows;
//   form: zahl (number keys) | feld (a field of the path) | wer (the two rolls as cards) | stimmt (ja or nein)
export const QUESTIONS = [
  // The die, the child's or the owl's: open at first, then under the cup.
  {
    id: "wuerfel",
    skill: "wuerfelbild",
    params: (s, rnd, rec) => (s.wurf && !s.wurf.zu ? { zu: answers(rec, "wuerfelbild") >= 6 && s.wurf.wer === "kind" } : null),
    events: (s, p) => (p.zu ? [{ type: "becher" }] : []),
    answer: (s) => s.wurf.augen,
    after: (s, p) => (p.zu ? [{ type: "auf" }] : []),
    form: "zahl",
  },
  // "Die Eule sagt: Der Würfel hat 4 Punkte. Stimmt das?" Half the time the owl is right.
  {
    id: "wuerfelSagt",
    skill: "wuerfelbild",
    params: (s, rnd, rec) => {
      if (!s.wurf || s.wurf.zu || answers(rec, "wuerfelbild") < 6) return null;
      const a = s.wurf.augen;
      const off = [a - 1, a + 1].filter((x) => x >= 1 && x <= 6);
      return { sagt: rnd() < 0.5 ? a : pick(rnd, off) };
    },
    events: () => [],
    answer: (s, p) => (p.sagt === s.wurf.augen ? "ja" : "nein"),
    after: () => [],
    form: "stimmt",
  },
  // "Auf welchem Feld kommst du an?" Before the child's figure hops; not when the roll goes past the slide.
  {
    id: "wohin",
    skill: "weiter",
    params: (s) => (s.wurf?.wer === "kind" && !s.wurf.zu && s.kind + s.wurf.augen <= s.ziel ? {} : null),
    events: () => [],
    answer: (s) => s.kind + s.wurf.augen,
    after: () => [],
    form: "feld",
  },
  // "Du stehst auf 8. Wie viele Punkte brauchst du bis zur Rutsche?" On the path of ten: the friends of ten.
  {
    id: "brauchst",
    skill: "zehner",
    params: (s) => (s.ziel === 10 && !s.sieger && s.dran === "eule" && s.kind >= 4 && s.ziel - s.kind <= 6 ? {} : null),
    events: () => [],
    answer: (s) => s.ziel - s.kind,
    after: () => [],
    form: "zahl",
  },
  // The owl's roll with her fingers: "Wie viele Finger waren es?" Up to 5 at first, then up to 6.
  {
    id: "finger",
    skill: "fingerbild",
    params: (s, rnd, rec, ctx) => (s.dran === "eule" && !s.sieger && !s.wurf && !s.finger && ctx?.b && (ctx.b <= 5 || answers(rec, "fingerbild") >= 8) ? { n: ctx.b } : null),
    events: (s, p) => [{ type: "zeigen", n: p.n }, { type: "zu" }],
    answer: (s) => s.finger.n,
    after: () => [],
    form: "zahl",
  },
  // "Ich hüpfe auf Feld 7. Tipp auf Feld 7!" After the owl's roll (or her fingers), before she hops: the child
  // finds the number she says on the path. Not when she rolled past the slide.
  {
    id: "zeigFeld",
    skill: "stein",
    params: (s) => {
      const n = s.wurf?.augen ?? s.finger?.n;
      return s.dran === "eule" && !s.sieger && n && s.eule + n <= s.ziel && s.eule + n !== s.kind ? {} : null;
    },
    events: () => [],
    answer: (s) => s.eule + (s.wurf?.augen ?? s.finger.n),
    after: () => [],
    form: "feld",
  },
  // "Die Eule sagt: Ich bin auf Feld 6. Stimmt das?" Her figure covers the number.
  {
    id: "eulesagt",
    skill: "weiter",
    params: (s, rnd) => {
      if (s.dran !== "kind" || s.eule < 2 || s.stehen === "eule" || s.sieger) return null;
      const off = [s.eule - 1, s.eule + 1].filter((x) => x >= 1 && x <= s.ziel && x !== s.kind);
      return { sagt: rnd() < 0.5 || !off.length ? s.eule : pick(rnd, off) };
    },
    events: () => [],
    answer: (s, p) => (p.sagt === s.eule ? "ja" : "nein"),
    after: () => [],
    form: "stimmt",
  },
  // Both rolls side by side: "Wer hat mehr Punkte gewürfelt?" A clear difference only (2 or more).
  {
    id: "mehr",
    skill: "mehr",
    params: (s) => (s.dran === "kind" && s.letzte.kind && s.letzte.eule && Math.abs(s.letzte.kind - s.letzte.eule) >= 2 ? {} : null),
    events: () => [],
    answer: (s) => (s.letzte.kind > s.letzte.eule ? "kind" : "eule"),
    after: () => [],
    form: "wer",
  },
  {
    id: "weniger",
    skill: "weniger",
    params: (s) => (s.dran === "kind" && s.letzte.kind && s.letzte.eule && Math.abs(s.letzte.kind - s.letzte.eule) >= 2 ? {} : null),
    events: () => [],
    answer: (s) => (s.letzte.kind < s.letzte.eule ? "kind" : "eule"),
    after: () => [],
    form: "wer",
  },
  // "Habt ihr gleich viele Punkte gewürfelt?" When the rolls are the same or differ by one.
  {
    id: "gleich",
    skill: "gleich",
    params: (s) => (s.dran === "kind" && s.letzte.kind && s.letzte.eule && Math.abs(s.letzte.kind - s.letzte.eule) <= 1 ? {} : null),
    events: () => [],
    answer: (s) => (s.letzte.kind === s.letzte.eule ? "ja" : "nein"),
    after: () => [],
    form: "stimmt",
  },
  // "Wie viele Felder ist die Eule vor dir?" (or you before the owl): counting the fields between.
  {
    id: "abstand",
    skill: (s) => countSkill(Math.abs(s.kind - s.eule)),
    params: (s) => (s.dran === "kind" && !s.sieger && s.kind !== s.eule && Math.abs(s.kind - s.eule) <= 10 ? { vorn: s.kind > s.eule ? "kind" : "eule" } : null),
    events: () => [],
    answer: (s) => Math.abs(s.kind - s.eule),
    after: () => [],
    form: "zahl",
  },
  // ---- The number path (30.11., the plan "Orte nach Fragenkatalog": only what the race carries as it is).
  // 👁️ "Auf welchem Feld steht die Eule?" Her figure covers her number; the numbers around it show.
  {
    id: "steht",
    skill: "reihe10",
    params: (s) => (s.dran === "kind" && !s.sieger && s.eule >= 2 && s.eule < s.ziel && s.eule !== s.kind && s.stehen !== "eule" ? {} : null),
    events: () => [],
    answer: (s) => s.eule,
    after: () => [],
    form: "zahl",
  },
  // ✋ "Tipp auf das Feld nach der Eule!" The field right after hers.
  {
    id: "nach",
    skill: "reihe10",
    params: (s, rnd, rec) => (answers(rec, "reihe10") >= 2 && s.dran === "kind" && !s.sieger && s.eule >= 1 && s.eule < s.ziel && s.stehen !== "eule" ? {} : null),
    events: () => [],
    answer: (s) => s.eule + 1,
    after: () => [],
    form: "feld",
  },
  // 🔑 Thinking back after the child's hop: "Du bist 3 Felder gehüpft. Auf welchem Feld warst du vorher?"
  {
    id: "vorher",
    skill: "weiter",
    params: (s, rnd, rec) => (answers(rec, "weiter") >= 4 && s.dran === "eule" && !s.sieger && s.stehen !== "kind" && s.letzte.kind && s.kind - s.letzte.kind >= 1 ? { n: s.letzte.kind } : null),
    events: () => [],
    answer: (s) => s.kind - s.letzte.kind,
    after: () => [],
    form: "feld",
  },
  // ---- Counting down at the start, before the first roll (30.11.): the owl counts "5, 4, 3, …".
  // 🔍 "Die Eule zählt rückwärts: 6, 5, 4. Welche Zahl kommt jetzt?"
  {
    id: "runter",
    skill: "rueckwaerts",
    params: (s, rnd) => {
      if (s.kind || s.eule || s.wurf) return null;
      const von = between(rnd, 4, 10);
      return { zahlen: Array.from({ length: between(rnd, 2, 3) }, (_, i) => von - i) };
    },
    events: () => [],
    answer: (s, p) => p.zahlen.at(-1) - 1,
    after: () => [],
    form: "zahl",
  },
  // ✅ "Die Eule sagt: Ich zähle rückwärts: 7, 6, 4. Stimmt das?" Half the time a number is left out.
  {
    id: "runterSagt",
    skill: "rueckwaerts",
    params: (s, rnd, rec) => {
      if (s.kind || s.eule || s.wurf || answers(rec, "rueckwaerts") < 3) return null;
      const von = between(rnd, 5, 10);
      const ok = rnd() < 0.5;
      return { zahlen: [von, von - 1, ok ? von - 2 : von - 3], ok };
    },
    events: () => [],
    answer: (s, p) => (p.ok ? "ja" : "nein"),
    after: () => [],
    form: "stimmt",
  },
  // ✋ "Zähl rückwärts! Tipp von 5 runter bis 1!" The child taps the fields of the path one after the other.
  {
    id: "runterTipp",
    skill: "rueckwaerts",
    params: (s, rnd, rec) => (s.kind || s.eule || s.wurf || answers(rec, "rueckwaerts") < 2 ? null : { von: between(rnd, 3, 6) }),
    events: () => [],
    answer: (s, p) => Array.from({ length: p.von }, (_, i) => p.von - i),
    after: () => [],
    form: "felder",
  },
  // ---- The line at the slide, after the race: the first stands at the ladder. "Tipp auf das dritte Kind!"
  {
    id: "reihe-tipp",
    skill: "erster",
    params: (s, rnd, rec) => line(s, rnd, rec, (d) => ({ rank: easyLine(rec) ? 0 : between(rnd, 0, d.length - 1) })),
    events: lineUp,
    answer: (s, p) => s.reihe[p.rank],
    after: () => [],
    form: "kind",
  },
  // "Welches Kind ist das Erste?" or "… das Letzte?"
  {
    id: "reihe-erster",
    skill: "erster",
    params: (s, rnd, rec) => line(s, rnd, rec, (d) => ({ rank: easyLine(rec) || rnd() < 0.5 ? 0 : d.length - 1 })),
    events: lineUp,
    answer: (s, p) => s.reihe[p.rank],
    after: () => [],
    form: "kind",
  },
  // "Welchen Platz hat das Kind mit dem Apfel?" The places as words (Erster, Zweiter, …), after 10 answers.
  {
    id: "reihe-wievielte",
    skill: "erster",
    params: (s, rnd, rec) => (answers(rec, "erster") >= 10 ? line(s, rnd, rec, (d) => ({ ding: pick(rnd, d) })) : null),
    events: lineUp,
    answer: (s, p) => s.reihe.indexOf(p.ding) + 1,
    after: () => [],
    form: "platz",
  },
];

/** A new child at the line: only the first child is asked for. */
const easyLine = (rec) => answers(rec, "erster") < 4;
/** The line at the slide: the one standing, or 3 new children (4 after 10 answers, 5 once erster is sicher). Only
 *  once the race is over. `more` adds the question's own parameters. */
function line(s, rnd, rec, more) {
  if (!s.gerutscht) return null;
  const n = rec.skills.erster?.wasSure ? 5 : answers(rec, "erster") >= 10 ? 4 : 3;
  const dinge = s.reihe.length ? s.reihe : shuffled(rnd, DINGE).slice(0, n);
  return { dinge, ...more(dinge) };
}
function lineUp(s, p) {
  return s.reihe.length ? [] : [{ type: "anstellen", dinge: p.dinge }];
}
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
export const skillOf = (q, s) => (typeof q.skill === "function" ? q.skill(s) : q.skill);

// The positions of one turn: the child's roll, its die, where it lands, then the owl's roll (fingers or die), her
// claim, the two rolls compared, the distance between and to the slide. `roll` and `move` are the plain events.
/** Before the first roll: the owl counts down to the start (30.11.). */
const START = { id: "start", questions: ["runter", "runterSagt", "runterTipp"], most: 2, shuffle: true };
const TURN = [
  { id: "k-wurf", questions: ["wuerfel", "wuerfelSagt"], most: 1, before: "rollKind" },
  { id: "k-wohin", questions: ["wohin"], most: 1, after: "move" },
  { id: "k-vorher", questions: ["vorher"], most: 1 },
  { id: "k-brauchst", questions: ["brauchst"], most: 1 },
  { id: "e-hand", questions: ["finger"], most: 1, after: "rollEule" },
  { id: "e-zeig", questions: ["zeigFeld"], most: 1 },
  { id: "e-wurf", questions: ["wuerfel"], most: 1, after: "move" },
  { id: "e-sagt", questions: ["eulesagt", "steht", "nach"], most: 1, shuffle: true },
  { id: "vergleich", questions: ["mehr", "weniger", "gleich"], most: 1, shuffle: true },
  { id: "abstand", questions: ["abstand"], most: 1 },
];
/** After the race: the line at the slide (the slide comes before it, a plain event). */
const LINE = { id: "reihe", questions: ["reihe-tipp", "reihe-erster", "reihe-wievielte"], most: 2, shuffle: true };
export const MIN = 3;
export const MAX = 8;

/**
 * One race, from a state where it has just started (the screen sends "start" first). Returns { steps, end }: each
 * step { id, skill, form, p, events, answer, after }, or a plain step { id, plain: true, events } (id "rollen" with
 * `tap: true`: the child taps the die; "eule": the owl rolls; "ziehen": a figure hops). Very easy at first: only
 * the die.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const n = answers(rec, "wuerfelbild");
  const rolls = wuerfe(rec, state.ziel, rnd);
  const turns = rolls.kind.length;
  const positions = [{ id: START.id, questions: START.questions, most: START.most, shuffle: START.shuffle }];
  const meta = [{ ...START }];
  for (let t = 0; t < turns; t++)
    for (const pos of TURN) {
      positions.push({ id: `${pos.id}@${t}`, questions: pos.questions, most: pos.most, shuffle: pos.shuffle });
      meta.push({ ...pos, t, a: rolls.kind[t], b: rolls.eule[t] });
    }
  const lineAt = positions.length;
  positions.push({ id: LINE.id, questions: LINE.questions, most: LINE.most, shuffle: LINE.shuffle });
  meta.push({ ...LINE, before: "slide" });
  const run = { positions, min: MIN, max: MAX };
  const memo = new Map();
  const once = (key, f) => (memo.has(key) ? memo.get(key) : (memo.set(key, f()), memo.get(key)));
  /** The plain events before a position (the child's roll) and after it (the owl's roll, a hop). */
  const plainBefore = (at, s) => {
    if (meta[at].before === "slide") return s.sieger && !s.gerutscht ? [{ type: "rutschen" }] : [];
    return meta[at].before === "rollKind" && !s.sieger && s.dran === "kind" ? [{ type: "wuerfeln", augen: meta[at].a }] : [];
  };
  const plainAfter = (at, s) => {
    const m = meta[at];
    if (s.sieger) return [];
    if (m.after === "rollEule") return s.dran === "eule" && !s.finger && !s.wurf && m.b ? [{ type: "wuerfeln", augen: m.b }] : [];
    if (m.after === "move") return s.wurf || s.finger ? [{ type: "ziehen" }] : [];
    return [];
  };
  const offer = (q, s, chosen, at) => {
    const m = meta[at];
    // Once someone reached the slide, only the line comes.
    if (s.sieger && m.id !== "reihe") return [];
    // The child's die: either the owl's claim (a quarter of the time, once the dice are known a little) or the die.
    if (m.id === "k-wurf") {
      if (q.id !== once(`way@${m.t}`, () => (n >= 6 && rnd() < 0.25 ? "wuerfelSagt" : "wuerfel"))) return [];
    } else if (n < 3) return []; // a new child: only the die
    const p = once(`${q.id}@${at}:${JSON.stringify(s)}`, () => q.params(s, rnd, rec, { b: m.b }));
    return p ? [{ skill: skillOf(q, s), p, always: m.id === "k-wurf" && n < 3 }] : [];
  };
  const events = (q, s, p) => {
    const f = create(s);
    const ev = q.events(f.state, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state, p)];
  };
  // The plain events between two positions: a hop or the owl's roll after one, the child's roll before the next.
  const pass = (at, s) => {
    const f = create(s);
    const out = [...plainAfter(at, s)];
    out.forEach((e) => f.send(e));
    if (at + 1 < meta.length) out.push(...plainBefore(at + 1, f.state));
    return out;
  };
  // The child's first roll comes before the first position.
  const first = plainBefore(0, state);
  const world = create(state);
  first.forEach((e) => world.send(e));
  const chosen = GameRun.plan(run, { rec, rnd, now, world, byId, offer, events, pass });

  // The race on the real playground, in the order of the positions.
  const w = create(state);
  const steps = [];
  const plain = (e) => {
    if (!w.send(e)) return;
    const id = e.type === "wuerfeln" ? (w.state.wurf.wer === "kind" ? "rollen" : "eule") : e.type;
    steps.push({ id, plain: true, tap: id === "rollen", events: [e], after: [] });
  };
  for (const e of first) plain(e);
  for (let at = 0; at < positions.length; at++) {
    if (at > 0) for (const e of plainBefore(at, w.state)) plain(e);
    for (const c of chosen.filter((x) => x.at === at)) {
      const q = c.q;
      const f = w.fork();
      const ev = q.events(w.state, c.p);
      if (!ev.every((e) => f.send(e))) continue;
      const answer = q.answer(f.state, c.p);
      const after = q.after(f.state, c.p);
      if (!after.every((e) => f.send(e))) continue;
      const skill = skillOf(q, w.state);
      for (const e of [...ev, ...after]) w.send(e);
      steps.push({ id: q.id, skill, form: q.form, p: c.p, events: ev, answer, after });
    }
    for (const e of plainAfter(at, w.state)) plain(e);
    // Someone reached the slide: on to the line.
    if (w.state.sieger && at < lineAt) at = lineAt - 1;
  }
  return { steps, end: w.state.sieger && !w.state.gerutscht ? [{ type: "rutschen" }] : [] };
}
