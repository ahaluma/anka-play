// The building site of the open Tal (#/baustelle, the plan "Orte nach Fragenkatalog", 29.11.): the child and the
// owl build the animals a house, step by step. A simulated world like the garden and the hut: the state, the events
// that change it, the question catalogue and the plan of a round, all in one file. Pure, no screen: baustelle.js
// draws it, tools/check-offen.mjs plays it in Node.
//
// A round is one house, built in this order (the positions of the run); every step changes the scene the next
// question asks about:
//   1. graben    a board over the ditch: "Welches Brett ist länger?" (the longer one reaches), or "Reicht das
//                Brett über den Graben?" (then it is laid, and a short one falls in).
//   2. rampe     the barrow tips things onto the ramp: "Was rollt?" / "Was bleibt oben liegen?", then they slide.
//                Rand: a heap of gravel, too quick to count: "Sind das eher fünf oder fünfzig Steine?"
//   3. treppe    three boards make the stairs up to the roof: "Leg die Bretter vom kurzen zum langen!"
//                Rand: "Wie viele Steine lang ist das Brett?"
//   4. mauer     the wall of shaped stones: "Tipp auf das Dreieck!", "Die Eule sagt: Das ist ein Kreis. Stimmt das?"
//   5. mauer2    a stone falls out: "Welcher Stein passt in die Lücke?" (turned, big or small). Rand: "Wie viele
//                Ecken hat der Stein?"
//   6. dach      "Bau das Dach wie auf dem Plan!"
//   7. fenster   "Welches Fenster ist genau wie auf dem Plan?" Rand: half a window, "Welche Hälfte passt?"
//   8. kran      the crane: "Was ist schwerer?" (it lifts both, the heavier side goes down), "Welcher Stapel ist
//                höher?" (it becomes the chimney). Rand: "Der Kran sieht die Kugel von oben. Wie sieht sie aus?"
//   9. einzug    the animals come; the owl seats all but one: "Setz die Maus auf das Dach!", "Wer sitzt unter dem
//                Dach?" (lage1: auf, unter, neben; Rand lage2: vor, hinter, zwischen).
//  10. staub     "Schau gut hin!" A dust cloud, an animal runs off behind it: "Wer ist weg?"
//  11. pfuetze   the house is mirrored in a puddle, one animal in the water is another: "Tipp auf das Tier im
//                Wasser, das nicht stimmt!"
// What the child did not build in a round (the question did not come, or its skill is gemeistert), the owl builds
// herself, shortly and without a question (rule 1 of docs/ORTE.md): so the house is always finished.
//
// State:
//   graben   the width of the ditch (in board steps)
//   bruecke  the length of the board across it, or null
//   lager    the things brought for the question asked now: [{ id, art: "brett", len } | { id, art: "stein", form,
//            dreh, gross } | { id, art: "ding", ding } | { id, art: "stapel", h } | { id, art: "fenster", cols,
//            felder } | { id, art: "haelfte", felder }]
//   rampe    the solids on top of the ramp; unten: the ones that rolled down
//   kies     the number of pebbles in the heap, or null; mass: the length of the board laid on the stones, or null
//   treppe   the lengths of the stairs' boards, top to bottom (short to long)
//   mauer    the shapes in the wall (four at most); luecke: the index of the stone that fell out, or null
//   dach     null, or { bild, teile: [{ form, drin }] }: the plan of the roof and its parts
//   vorlage  null, or { cols, felder, halb }: the window on the plan; fenster: the window in the house, the same kind
//   kran     null, or { links, rechts }: the things on the crane's beam; haken: the solid on its hook, or null
//   schornstein  the height of the chimney's stack, or null
//   tiere    [{ art, platz }] the animals of this house; platz null = still waiting
//   wolke, weg, spiegel   the dust cloud; the animal that ran off ({ art, platz }); the puddle ({ art, statt } or
//            true for a calm one)
//   id       the next id
// Events:
//   { type: "start", graben }   a new, empty site
//   { type: "bringen", sachen }   things for a question (without ids; they get the next ones)
//   { type: "bruecke", id }     a board that reaches across the ditch     { type: "versinkt", id }   one that does not
//   { type: "abladen", dinge } / { type: "kippen" }   solids onto the ramp / what rolls rolls down
//   { type: "kies", n } / { type: "kiesWeg" }
//   { type: "treppe", ids }     three boards, top to bottom
//   { type: "anlegen", id } / { type: "messenFertig" }   a board laid on a row of stones / taken away
//   { type: "mauer", id }       a stone into the wall      { type: "loch", at } / { type: "flicken", id }
//   { type: "plan", bild } / { type: "einsetzen", id }   the roof's plan / a stone into its part of that shape
//   { type: "vorlage", cols, felder, halb } / { type: "fenster", id }   the window's plan / a window into the house
//   { type: "kran", links, rechts }   two things onto the beam      { type: "haken", ding } / { type: "absetzen" }
//   { type: "schornstein", id }
//   { type: "ankommen", arten } / { type: "setzen", art, platz }
//   { type: "wolke" } / { type: "weglaufen", art } / { type: "sonne" } / { type: "zurueck" }
//   { type: "kraeuseln", art, statt } / { type: "glatt" }
//   { type: "aufraeumen" }      what is left of the things brought goes back
//   { type: "fertig" }          the house is finished: the site is cleared for the next one

import { asks, stand, isRand, isOpen } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The skills of the building site, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["koerper", "laenger", "ordnen3", "formen", "formen2", "bauen", "genau", "schwerer", "lage1", "bildmerken", "vergleichen", "schaetzzahl", "messen", "ecken", "symmetrie", "vonoben", "lage2"];
export const FORMEN = ["kreis", "dreieck", "quadrat", "rechteck"];
export const ECKEN = { dreieck: 3, quadrat: 4, rechteck: 4 };
/** What rolls down the ramp. */
export const ROLLT = { kugel: true, rolle: true, wuerfel: false, quader: false };
export const KOERPER = Object.keys(ROLLT);
/** What the crane driver sees from above. */
export const VON_OBEN = { wuerfel: "quadrat", rolle: "kreis", kugel: "kreis", quader: "rechteck" };
/** The things for the crane's beam, and how heavy each is (only the order matters). The balloon is big and light. */
export const GEWICHT = { kuerbis: 5, stein: 4, apfel: 2, kiesel: 1, ballon: 0 };
export const DINGE = Object.keys(GEWICHT);
/** Pairs the child can tell apart: at least two steps (the pumpkin and the stone would be a guess). */
export const PAARE = DINGE.flatMap((a, i) => DINGE.slice(i + 1).filter((b) => Math.abs(GEWICHT[a] - GEWICHT[b]) >= 2).map((b) => [a, b]));
/** The roofs the owl draws on the plan: the top part, then the bottom part. */
export const BILDER = { spitz: ["dreieck", "rechteck"], rund: ["kreis", "rechteck"], turm: ["dreieck", "quadrat"] };
export const MAUER = 4;
/** The stones the owl lays into the wall herself, by place. */
export const MAUER_FORMEN = ["quadrat", "rechteck", "dreieck", "kreis"];
export const LAGE1 = ["auf", "unter", "neben"];
export const LAGE2 = ["vor", "hinter", "zwischen"];
export const PLAETZE = [...LAGE1, ...LAGE2];
export const lageSkill = (platz) => (LAGE1.includes(platz) ? "lage1" : "lage2");
export const TIERE = ["hare", "frog", "maus", "igel", "vogel", "katze"];
export const KIES = [5, 50];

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
const flip = (str, i) => str.slice(0, i) + (str[i] === "1" ? "0" : "1") + str.slice(i + 1);
const bits = (rnd, n) => Array.from({ length: n }, () => (rnd() < 0.5 ? "1" : "0")).join("");
const mixed = (str) => str.includes("1") && str.includes("0");

/** The right half of a window of four columns and two rows, read row by row (two cells each). */
export const rechts = (felder) => felder.slice(2, 4) + felder.slice(6, 8);
const links = (felder) => felder.slice(0, 2) + felder.slice(4, 6);
/** A half mirrored left to right. */
export const gespiegelt = (half) => half[1] + half[0] + half[3] + half[2];
/** The window with this left half and this right half. */
const ganz = (l, r) => l.slice(0, 2) + r.slice(0, 2) + l.slice(2, 4) + r.slice(2, 4);

export const empty = (graben = 4) => ({
  graben, bruecke: null, lager: [], rampe: [], unten: [], kies: null, mass: null, treppe: [], mauer: [], luecke: null,
  dach: null, vorlage: null, fenster: null, kran: null, haken: null, schornstein: null, tiere: [], wolke: false, weg: null, spiegel: null, id: 1,
});

const item = (s, id) => s.lager.find((x) => x.id === id);
const without = (s, ids) => s.lager.filter((x) => !ids.includes(x.id));
const validSache = (x) =>
  (x.art === "brett" && Number.isInteger(x.len) && x.len >= 1 && x.len <= 9) ||
  (x.art === "stein" && FORMEN.includes(x.form)) ||
  (x.art === "ding" && DINGE.includes(x.ding)) ||
  (x.art === "stapel" && Number.isInteger(x.h) && x.h >= 1 && x.h <= 7) ||
  (x.art === "fenster" && [3, 4].includes(x.cols) && /^[01]+$/.test(x.felder) && x.felder.length === x.cols * 2) ||
  (x.art === "haelfte" && /^[01]{4}$/.test(x.felder));
export const auf = (s, platz) => s.tiere.find((t) => t.platz === platz)?.art;
export const sitzen = (s) => s.tiere.filter((t) => t.platz);
export const wartet = (s) => s.tiere.find((t) => !t.platz)?.art;
const tier = (s, art) => s.tiere.find((t) => t.art === art);
const quiet = (s) => !s.wolke && !s.weg && !s.spiegel;
const dachFertig = (s) => !!s.dach && s.dach.teile.every((t) => t.drin);

const RULES = {
  start: (s, e) => (Number.isInteger(e.graben) && e.graben >= 3 && e.graben <= 5 ? empty(e.graben) : null),
  bringen: (s, e) => (e.sachen?.length && e.sachen.every(validSache) && s.lager.length + e.sachen.length <= 6 ? { ...s, lager: [...s.lager, ...e.sachen.map((x, i) => ({ ...x, id: s.id + i }))], id: s.id + e.sachen.length } : null),
  aufraeumen: (s) => ({ ...s, lager: [] }),
  bruecke: (s, e) => (s.bruecke === null && item(s, e.id)?.art === "brett" && item(s, e.id).len > s.graben ? { ...s, lager: without(s, [e.id]), bruecke: item(s, e.id).len } : null),
  versinkt: (s, e) => (s.bruecke === null && item(s, e.id)?.art === "brett" && item(s, e.id).len < s.graben ? { ...s, lager: without(s, [e.id]) } : null),
  abladen: (s, e) => (!s.rampe.length && !s.unten.length && e.dinge?.length >= 2 && new Set(e.dinge).size === e.dinge.length && e.dinge.every((d) => KOERPER.includes(d)) ? { ...s, rampe: [...e.dinge] } : null),
  kippen: (s) => (s.rampe.some((d) => ROLLT[d]) ? { ...s, rampe: s.rampe.filter((d) => !ROLLT[d]), unten: s.rampe.filter((d) => ROLLT[d]) } : null),
  kies: (s, e) => (s.kies === null && Number.isInteger(e.n) && e.n >= 3 && e.n <= 60 ? { ...s, kies: e.n } : null),
  kiesWeg: (s) => (s.kies !== null ? { ...s, kies: null } : null),
  treppe: (s, e) => {
    if (s.treppe.length || e.ids?.length !== 3 || new Set(e.ids).size !== 3 || !e.ids.every((id) => item(s, id)?.art === "brett")) return null;
    return { ...s, lager: without(s, e.ids), treppe: e.ids.map((id) => item(s, id).len) };
  },
  anlegen: (s, e) => (s.mass === null && item(s, e.id)?.art === "brett" ? { ...s, lager: without(s, [e.id]), mass: item(s, e.id).len } : null),
  messenFertig: (s) => (s.mass !== null ? { ...s, mass: null } : null),
  mauer: (s, e) => (s.mauer.length < MAUER && s.luecke === null && item(s, e.id)?.art === "stein" ? { ...s, lager: without(s, [e.id]), mauer: [...s.mauer, item(s, e.id).form] } : null),
  loch: (s, e) => (s.mauer.length === MAUER && s.luecke === null && e.at >= 0 && e.at < MAUER ? { ...s, luecke: e.at } : null),
  flicken: (s, e) => (s.luecke !== null && item(s, e.id)?.art === "stein" && item(s, e.id).form === s.mauer[s.luecke] ? { ...s, lager: without(s, [e.id]), luecke: null } : null),
  plan: (s, e) => (!s.dach && BILDER[e.bild] ? { ...s, dach: { bild: e.bild, teile: BILDER[e.bild].map((form) => ({ form, drin: false })) } } : null),
  einsetzen: (s, e) => {
    const x = item(s, e.id);
    const at = s.dach?.teile.findIndex((t) => !t.drin && t.form === x?.form) ?? -1;
    return x?.art === "stein" && at >= 0 ? { ...s, lager: without(s, [e.id]), dach: { ...s.dach, teile: s.dach.teile.map((t, i) => (i === at ? { ...t, drin: true } : t)) } } : null;
  },
  vorlage: (s, e) => (!s.vorlage && !s.fenster && [3, 4].includes(e.cols) && /^[01]+$/.test(e.felder) && e.felder.length === e.cols * 2 && (!e.halb || e.cols === 4) ? { ...s, vorlage: { cols: e.cols, felder: e.felder, halb: !!e.halb } } : null),
  fenster: (s, e) => {
    const x = item(s, e.id);
    if (s.fenster || !x) return null;
    if (x.art === "fenster") return { ...s, lager: without(s, [e.id]), vorlage: null, fenster: { cols: x.cols, felder: x.felder } };
    if (x.art === "haelfte" && s.vorlage?.halb) return { ...s, lager: without(s, [e.id]), vorlage: null, fenster: { cols: 4, felder: ganz(links(s.vorlage.felder), x.felder) } };
    return null;
  },
  kran: (s, e) => (!s.kran && e.links !== e.rechts && item(s, e.links)?.art === "ding" && item(s, e.rechts)?.art === "ding" ? { ...s, lager: without(s, [e.links, e.rechts]), kran: { links: item(s, e.links).ding, rechts: item(s, e.rechts).ding } } : null),
  haken: (s, e) => (!s.haken && KOERPER.includes(e.ding) ? { ...s, haken: e.ding } : null),
  absetzen: (s) => (s.haken ? { ...s, haken: null } : null),
  schornstein: (s, e) => (s.schornstein === null && item(s, e.id)?.art === "stapel" ? { ...s, lager: without(s, [e.id]), schornstein: item(s, e.id).h } : null),
  ankommen: (s, e) => (!s.tiere.length && e.arten?.length >= 2 && e.arten.length <= 4 && new Set(e.arten).size === e.arten.length && e.arten.every((a) => TIERE.includes(a)) ? { ...s, tiere: e.arten.map((art) => ({ art, platz: null })) } : null),
  setzen: (s, e) => (quiet(s) && tier(s, e.art) && !tier(s, e.art).platz && PLAETZE.includes(e.platz) && !auf(s, e.platz) ? { ...s, tiere: s.tiere.map((t) => (t.art === e.art ? { ...t, platz: e.platz } : t)) } : null),
  wolke: (s) => (quiet(s) && sitzen(s).length >= 3 ? { ...s, wolke: true } : null),
  weglaufen: (s, e) => (s.wolke && !s.weg && tier(s, e.art)?.platz ? { ...s, weg: { art: e.art, platz: tier(s, e.art).platz }, tiere: s.tiere.map((t) => (t.art === e.art ? { ...t, platz: null } : t)) } : null),
  sonne: (s) => (s.wolke ? { ...s, wolke: false } : null),
  zurueck: (s) => (s.weg && !s.wolke && !auf(s, s.weg.platz) ? { ...s, weg: null, tiere: s.tiere.map((t) => (t.art === s.weg.art ? { ...t, platz: s.weg.platz } : t)) } : null),
  kraeuseln: (s, e) => (quiet(s) && tier(s, e.art)?.platz && TIERE.includes(e.statt) && !tier(s, e.statt) ? { ...s, spiegel: { art: e.art, statt: e.statt } } : null),
  glatt: (s) => (s.spiegel ? { ...s, spiegel: null } : null),
  fertig: (s) => ({ ...empty(s.graben) }),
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

/** The new site of a round: a ditch three to five boards wide. */
export const start = (rnd = Math.random) => ({ type: "start", graben: between(rnd, 3, 5) });

const lager = (s, art) => s.lager.filter((x) => x.art === art);
/** Which way the crane's beam tips: "links" or "rechts". */
export const tips = (kran) => (GEWICHT[kran.links] > GEWICHT[kran.rechts] ? "links" : "rechts");
const stones = (rnd, forms, turned = false) => forms.map((form) => ({ art: "stein", form, dreh: turned ? pick(rnd, [20, 45, 90, 135, 200]) : 0, gross: turned ? rnd() < 0.5 : false }));
/** Square and rectangle side by side only once the shapes are sicher (rule 3 of docs/ORTE.md: no trap). */
const trap = (forms) => forms.includes("quadrat") && forms.includes("rechteck");

// ---- The question catalogue -------------------------------------------------------------------------------
//   id       unique name; skill: the skill it counts for (or skillOf(p), for "wo" and "setz")
//   params   (s, rnd, ctx) => p, or null when it does not fit the world now
//   events   (s, p) => what happens right before it is asked (things brought, the cloud, the ripple)
//   answer   (s, p) => the right answer, read from the world after the events
//   after    (s, p, answer) => what is built with it
//   form     how it is asked (baustelle.js): tap (a card below, or a thing in the scene), janein, reihe (three in
//            order), bauen (every part of the plan)
export const QUESTIONS = [
  // "Welches Brett ist länger?" Two boards at least two steps apart; the longer one reaches across the ditch.
  {
    id: "brett",
    skill: "laenger",
    params: (s, rnd) => {
      if (s.bruecke !== null) return null;
      const short = between(rnd, 1, s.graben - 1);
      const long = between(rnd, Math.max(s.graben + 1, short + 2), Math.max(s.graben + 1, short + 2) + 2);
      return { sachen: shuffled(rnd, [short, long]).map((len) => ({ art: "brett", len })) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => lager(s, "brett").reduce((a, b) => (b.len > a.len ? b : a)).id,
    after: (s, p, answer) => [{ type: "bruecke", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // "Reicht das Brett über den Graben?" One board, clearly longer or clearly shorter (two steps). Then it is laid:
  // a short one falls in, and the owl brings a long one.
  {
    id: "reicht",
    skill: "laenger",
    params: (s, rnd, ctx) => {
      if (s.bruecke !== null || ctx.answers("laenger") < 6) return null;
      const ja = s.graben < 4 || rnd() < 0.5;
      return { len: ja ? s.graben + 2 : s.graben - 2 };
    },
    events: (s, p) => [{ type: "bringen", sachen: [{ art: "brett", len: p.len }] }],
    answer: (s) => (lager(s, "brett")[0].len > s.graben ? "ja" : "nein"),
    after: (s, p, answer) => {
      const id = lager(s, "brett")[0].id;
      return answer === "ja" ? [{ type: "bruecke", id }] : [{ type: "versinkt", id }, { type: "bringen", sachen: [{ art: "brett", len: s.graben + 2 }] }, { type: "bruecke", id: s.id }];
    },
    form: "janein",
  },
  // "Was rollt?" / "Was bleibt oben liegen?" Exactly one thing of the kind asked is on the ramp; then it tips.
  {
    id: "rollt",
    skill: "koerper",
    params: (s, rnd) => {
      if (s.rampe.length || s.unten.length) return null;
      const frage = rnd() < 0.5 ? "rollt" : "bleibt";
      const one = pick(rnd, KOERPER.filter((d) => ROLLT[d] === (frage === "rollt")));
      const others = shuffled(rnd, KOERPER.filter((d) => ROLLT[d] !== (frage === "rollt"))).slice(0, between(rnd, 1, 2));
      return { frage, dinge: shuffled(rnd, [one, ...others]) };
    },
    events: (s, p) => [{ type: "abladen", dinge: p.dinge }],
    answer: (s, p) => s.rampe.find((d) => ROLLT[d] === (p.frage === "rollt")),
    after: () => [{ type: "kippen" }],
    form: "tap",
  },
  // Rand: a heap of gravel, shown too shortly to count: about five or about fifty?
  {
    id: "kies",
    skill: "schaetzzahl",
    params: (s, rnd) => (s.kies !== null ? null : { n: rnd() < 0.5 ? between(rnd, 4, 6) : between(rnd, 40, 55) }),
    events: (s, p) => [{ type: "kies", n: p.n }],
    answer: (s) => (s.kies < 20 ? 5 : 50),
    after: () => [{ type: "kiesWeg" }],
    form: "tap",
  },
  // "Leg die Bretter vom kurzen zum langen!" Three boards two steps apart; they become the stairs.
  {
    id: "ordnen",
    skill: "ordnen3",
    params: (s, rnd) => {
      if (s.treppe.length) return null;
      const b = between(rnd, 2, 3);
      return { sachen: shuffled(rnd, [b, b + 2, b + 4]).map((len) => ({ art: "brett", len })) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => [...lager(s, "brett")].sort((a, b) => a.len - b.len).map((x) => x.id),
    after: (s, p, answer) => [{ type: "treppe", ids: answer }, { type: "aufraeumen" }],
    form: "reihe",
  },
  // Rand: "Wie viele Steine lang ist das Brett?" A board on a row of stones, two to six long.
  {
    id: "messen",
    skill: "messen",
    params: (s, rnd) => {
      if (s.mass !== null) return null;
      const len = between(rnd, 2, 6);
      const near = shuffled(rnd, [len - 1, len + 1].filter((n) => n >= 1 && n <= 7));
      return { len, zahlen: [len, ...near].slice(0, 3).sort((a, b) => a - b) };
    },
    events: (s, p) => {
      const id = s.id;
      return [{ type: "bringen", sachen: [{ art: "brett", len: p.len }] }, { type: "anlegen", id }];
    },
    answer: (s) => s.mass,
    after: () => [{ type: "messenFertig" }],
    form: "tap",
  },
  // "Tipp auf das Dreieck!" Two or three stones of different shapes; the one tapped (or the right one) goes into
  // the wall.
  {
    id: "form",
    skill: "formen",
    params: (s, rnd, ctx) => {
      if (s.mauer.length >= MAUER || s.luecke !== null) return null;
      const n = ctx.answers("formen") >= 4 ? 3 : 2;
      let forms;
      do forms = shuffled(rnd, FORMEN).slice(0, n);
      while (!ctx.sure("formen") && trap(forms));
      return { form: pick(rnd, forms), sachen: stones(rnd, forms) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s, p) => lager(s, "stein").find((x) => x.form === p.form).id,
    after: (s, p, answer) => [{ type: "mauer", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // ✅ "Die Eule sagt: Das ist ein Kreis. Stimmt das?" Once the shapes are mostly known (six answers).
  {
    id: "name",
    skill: "formen",
    params: (s, rnd, ctx) => {
      if (s.mauer.length >= MAUER || s.luecke !== null || ctx.answers("formen") < 6) return null;
      const form = pick(rnd, FORMEN);
      const others = FORMEN.filter((f) => f !== form && (ctx.sure("formen") || !trap([f, form])));
      return { form, sagt: rnd() < 0.5 ? form : pick(rnd, others), sachen: stones(rnd, [form]) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s, p) => (lager(s, "stein")[0].form === p.sagt ? "ja" : "nein"),
    after: (s) => [{ type: "mauer", id: lager(s, "stein")[0].id }],
    form: "janein",
  },
  // "Welcher Stein passt in die Lücke?" A stone falls out of the full wall; three stones, turned, big or small, one
  // of its shape.
  {
    id: "luecke",
    skill: "formen2",
    params: (s, rnd) => {
      if (s.mauer.length !== MAUER || s.luecke !== null) return null;
      const at = between(rnd, 0, MAUER - 1);
      const form = s.mauer[at];
      const others = shuffled(rnd, FORMEN.filter((f) => f !== form)).slice(0, 2);
      return { at, form, sachen: stones(rnd, shuffled(rnd, [form, ...others]), true) };
    },
    events: (s, p) => [{ type: "loch", at: p.at }, { type: "bringen", sachen: p.sachen }],
    answer: (s) => lager(s, "stein").find((x) => x.form === s.mauer[s.luecke]).id,
    after: (s, p, answer) => [{ type: "flicken", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // Rand: "Wie viele Ecken hat der Stein?" A stone of the full wall lights up (not the round one).
  {
    id: "ecken",
    skill: "ecken",
    params: (s, rnd) => {
      if (s.mauer.length !== MAUER || s.luecke !== null) return null;
      const at = pick(rnd, s.mauer.map((f, i) => (ECKEN[f] ? i : -1)).filter((i) => i >= 0));
      return at === undefined ? null : { at, zahlen: [3, 4, 5] };
    },
    events: () => [],
    answer: (s, p) => ECKEN[s.mauer[p.at]],
    after: () => [],
    form: "tap",
  },
  // "Bau das Dach wie auf dem Plan!" The plan shows two shapes; three stones lie there, each shape once.
  {
    id: "bauen",
    skill: "bauen",
    params: (s, rnd) => {
      if (s.dach) return null;
      const bild = pick(rnd, Object.keys(BILDER));
      const extra = pick(rnd, FORMEN.filter((f) => !BILDER[bild].includes(f)));
      return { bild, sachen: stones(rnd, shuffled(rnd, [...BILDER[bild], extra])) };
    },
    events: (s, p) => [{ type: "plan", bild: p.bild }, { type: "bringen", sachen: p.sachen }],
    answer: (s) => s.dach.teile.map((t) => lager(s, "stein").find((x) => x.form === t.form).id),
    after: (s, p, answer) => [...answer.map((id) => ({ type: "einsetzen", id })), { type: "aufraeumen" }],
    form: "bauen",
  },
  // "Welches Fenster ist genau wie auf dem Plan?" Three windows; two differ from the plan in one pane each.
  {
    id: "genau",
    skill: "genau",
    params: (s, rnd) => {
      if (s.fenster || s.vorlage) return null;
      let felder;
      do felder = bits(rnd, 6);
      while (!mixed(felder));
      const [a, b] = shuffled(rnd, [0, 1, 2, 3, 4, 5]);
      const sachen = shuffled(rnd, [felder, flip(felder, a), flip(felder, b)]).map((f) => ({ art: "fenster", cols: 3, felder: f }));
      return { felder, sachen };
    },
    events: (s, p) => [{ type: "vorlage", cols: 3, felder: p.felder }, { type: "bringen", sachen: p.sachen }],
    answer: (s) => lager(s, "fenster").find((x) => x.felder === s.vorlage.felder).id,
    after: (s, p, answer) => [{ type: "fenster", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // Rand: half a window on the plan, "Welche Hälfte passt?" The mirrored half, the same half again (not mirrored),
  // and another.
  {
    id: "haelfte",
    skill: "symmetrie",
    params: (s, rnd) => {
      if (s.fenster || s.vorlage) return null;
      let l;
      do l = bits(rnd, 4);
      while (!mixed(l) || gespiegelt(l) === l);
      const m = gespiegelt(l);
      let other;
      do other = bits(rnd, 4);
      while (other === m || other === l);
      return { felder: ganz(l, m), sachen: shuffled(rnd, [m, l, other]).map((f) => ({ art: "haelfte", felder: f })) };
    },
    events: (s, p) => [{ type: "vorlage", cols: 4, felder: p.felder, halb: true }, { type: "bringen", sachen: p.sachen }],
    answer: (s) => lager(s, "haelfte").find((x) => x.felder === gespiegelt(links(s.vorlage.felder))).id,
    after: (s, p, answer) => [{ type: "fenster", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // "Was ist schwerer?" Two things; then the crane lifts both on its beam, and the heavier side goes down. With the
  // big light balloon the child cannot go by size.
  {
    id: "schwerer",
    skill: "schwerer",
    params: (s, rnd) => (s.kran ? null : { sachen: shuffled(rnd, pick(rnd, PAARE)).map((ding) => ({ art: "ding", ding })) }),
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => lager(s, "ding").reduce((a, b) => (GEWICHT[b.ding] > GEWICHT[a.ding] ? b : a)).id,
    after: (s) => {
      const [a, b] = lager(s, "ding");
      return [{ type: "kran", links: a.id, rechts: b.id }, { type: "aufraeumen" }];
    },
    form: "tap",
  },
  // "Welcher Stapel ist höher?" Two stacks of bricks, two apart; the crane puts the higher one on the roof.
  {
    id: "stapel",
    skill: "laenger",
    params: (s, rnd) => {
      if (s.schornstein !== null) return null;
      const a = between(rnd, 1, 4);
      return { sachen: shuffled(rnd, [a, a + between(rnd, 2, 3)]).map((h) => ({ art: "stapel", h })) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => lager(s, "stapel").reduce((a, b) => (b.h > a.h ? b : a)).id,
    after: (s, p, answer) => [{ type: "schornstein", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // Rand: "Der Kran sieht den Würfel von oben. Wie sieht er aus?" Three shapes to choose from.
  {
    id: "vonoben",
    skill: "vonoben",
    params: (s, rnd) => {
      if (s.haken) return null;
      const ding = pick(rnd, KOERPER);
      const others = shuffled(rnd, FORMEN.filter((f) => f !== VON_OBEN[ding])).slice(0, 2);
      return { ding, formen: shuffled(rnd, [VON_OBEN[ding], ...others]) };
    },
    events: (s, p) => [{ type: "haken", ding: p.ding }],
    answer: (s) => VON_OBEN[s.haken],
    after: () => [{ type: "absetzen" }],
    form: "tap",
  },
  // "Setz die Maus auf das Dach!" The animal still waiting; the free places light up.
  {
    id: "setz",
    params: (s, rnd, ctx) => {
      const art = wartet(s);
      const frei = ctx.erlaubt.filter((p) => !auf(s, p));
      if (!art || !quiet(s) || !frei.length) return null;
      return { art, platz: pick(rnd, frei), frei: ctx.spots.filter((p) => !auf(s, p)) };
    },
    skillOf: (p) => lageSkill(p.platz),
    events: () => [],
    answer: (s, p) => p.platz,
    after: (s, p) => [{ type: "setzen", art: p.art, platz: p.platz }],
    form: "platz",
  },
  // "Wer sitzt unter dem Dach?" One of the animals sitting (each place has at most one).
  {
    id: "wo",
    params: (s, rnd) => {
      const da = sitzen(s);
      if (da.length < 2 || !quiet(s)) return null;
      return { platz: pick(rnd, da).platz };
    },
    skillOf: (p) => lageSkill(p.platz),
    events: () => [],
    answer: (s, p) => auf(s, p.platz),
    after: () => [],
    form: "tier",
  },
  // "Schau gut hin!" The dust cloud; behind it an animal runs off: "Wer ist weg?" Then it comes back.
  {
    id: "weg",
    skill: "bildmerken",
    params: (s, rnd) => (sitzen(s).length >= 3 && !wartet(s) && quiet(s) ? { art: pick(rnd, sitzen(s)).art } : null),
    events: (s, p) => [{ type: "wolke" }, { type: "weglaufen", art: p.art }, { type: "sonne" }],
    answer: (s) => s.weg.art,
    after: () => [{ type: "zurueck" }],
    form: "tap",
  },
  // The house in the puddle; one animal in the water is another: tap it in the water.
  {
    id: "spiegel",
    skill: "vergleichen",
    params: (s, rnd) => {
      if (sitzen(s).length < 3 || wartet(s) || !quiet(s)) return null;
      const fremd = TIERE.filter((a) => !tier(s, a));
      return fremd.length ? { art: pick(rnd, sitzen(s)).art, statt: pick(rnd, fremd) } : null;
    },
    events: (s, p) => [{ type: "kraeuseln", art: p.art, statt: p.statt }],
    answer: (s) => tier(s, s.spiegel.art).platz,
    after: () => [{ type: "glatt" }],
    form: "spiegel",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
export const skillOf = (q, p) => q.skill ?? q.skillOf(p);

/** The run of one house: the positions in building order. A practised skill comes whenever its question fits;
 *  a sicher one about every fourth house (gamerun.js). */
export const RUN = {
  positions: [
    { id: "graben", questions: ["brett", "reicht"], most: 1, shuffle: true },
    { id: "rampe", questions: ["rollt", "kies"], most: 1, shuffle: true },
    { id: "treppe", questions: ["ordnen", "messen"], most: 1, shuffle: true },
    { id: "mauer", questions: ["form", "name"], most: 1, shuffle: true },
    { id: "mauer2", questions: ["luecke", "ecken"], most: 1, shuffle: true },
    { id: "dach", questions: ["bauen"], most: 1 },
    { id: "fenster", questions: ["genau", "haelfte"], most: 1, shuffle: true },
    { id: "kran", questions: ["schwerer", "stapel", "vonoben"], most: 1, shuffle: true },
    { id: "einzug", questions: ["setz", "wo"], most: 1, shuffle: true },
    { id: "staub", questions: ["weg"], most: 1 },
    { id: "pfuetze", questions: ["spiegel"], most: 1 },
  ],
  min: 2,
  max: 4,
};
/** The questions a child new at the site starts with (one look, one tap); the others come after EASY answers. */
const FIRST = new Set(["brett", "rollt", "form", "schwerer", "stapel", "wo", "setz", "weg"]);
const EASY = 10;

function context(rec, now) {
  const answers = (k) => (rec.skills[k] ? rec.skills[k].right + rec.skills[k].wrong : 0);
  return { answers, sure: (k) => !!rec.skills[k]?.wasSure || ["sicher", "lange", "gemeistert"].includes(stand(rec, k, now)) };
}

/** What the owl builds herself at the end of a position, when the child did not (rule 1). */
function build(id, s, round) {
  const ev = [];
  const bring = (sachen) => {
    const id0 = s.id + s.lager.length * 0;
    ev.push({ type: "bringen", sachen });
    return id0;
  };
  if (id === "graben" && s.bruecke === null) {
    const at = bring([{ art: "brett", len: s.graben + 2 }]);
    ev.push({ type: "bruecke", id: at });
  }
  if (id === "treppe" && !s.treppe.length) {
    const at = bring([2, 4, 6].map((len) => ({ art: "brett", len })));
    ev.push({ type: "treppe", ids: [at, at + 1, at + 2] });
  }
  if (id === "mauer" && s.mauer.length < MAUER) {
    const forms = MAUER_FORMEN.slice(s.mauer.length);
    const at = bring(forms.map((form) => ({ art: "stein", form, dreh: 0, gross: false })));
    forms.forEach((_, i) => ev.push({ type: "mauer", id: at + i }));
  }
  if (id === "dach" && !dachFertig(s)) {
    const teile = s.dach ? s.dach.teile.filter((t) => !t.drin).map((t) => t.form) : BILDER.spitz;
    if (!s.dach) ev.push({ type: "plan", bild: "spitz" });
    const at = bring(teile.map((form) => ({ art: "stein", form, dreh: 0, gross: false })));
    teile.forEach((_, i) => ev.push({ type: "einsetzen", id: at + i }));
  }
  if (id === "fenster" && !s.fenster) {
    const at = bring([{ art: "fenster", cols: 3, felder: "101010" }]);
    ev.push({ type: "fenster", id: at });
  }
  if (id === "kran" && s.schornstein === null) {
    const at = bring([{ art: "stapel", h: 3 }]);
    ev.push({ type: "schornstein", id: at });
  }
  // The animals come once the house stands; the owl seats all but the last one.
  if (id === "kran" && !s.tiere.length) {
    ev.push({ type: "ankommen", arten: round.arten });
    round.arten.slice(0, -1).forEach((art, i) => ev.push({ type: "setzen", art, platz: round.plaetze[i] }));
  }
  if (id === "einzug" && wartet(s)) {
    const frei = round.plaetze.find((p) => !auf(s, p));
    ev.push({ type: "setzen", art: wartet(s), platz: frei });
  }
  return ev;
}

/**
 * One house: the questions chosen by the GameRun of the site, each right after the events that make its state, and
 * between them what the owl builds herself. Returns { steps: [{ id, skill, form, p, events, answer, after } |
 * { id: "selbst", plain: true, events }], end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const played = SKILLS.reduce((a, k) => a + ctx.answers(k), 0);
  const easy = played < EASY;
  // The animals of this house and where the owl seats them. "neben" and "zwischen" never both (both are beside the
  // house: the words would not be clear, rule 3).
  const lage2 = !easy && isOpen(rec, "lage2", now) && asks(rec, "lage2", now);
  const ohne = lage2 ? pick(rnd, ["neben", "zwischen"]) : "zwischen";
  const erlaubt = lage2 ? PLAETZE.filter((p) => p !== ohne) : LAGE1;
  const arten = shuffled(rnd, TIERE).slice(0, lage2 ? 4 : 3);
  const round = { arten, plaetze: shuffled(rnd, erlaubt) };
  ctx.erlaubt = erlaubt;
  ctx.spots = PLAETZE.filter((p) => p !== ohne);
  const run = { ...RUN, max: easy ? 2 : RUN.max, min: easy ? 1 : RUN.min };
  const memo = new Map();
  const params = (q, s, at) => {
    const k = `${q.id}@${at}:${JSON.stringify(s)}`;
    if (!memo.has(k)) memo.set(k, q.params(s, rnd, ctx));
    return memo.get(k);
  };
  const offer = (q, s, chosen, at) => {
    if (easy && !FIRST.has(q.id)) return [];
    const p = params(q, s, at);
    if (!p) return [];
    const skill = skillOf(q, p);
    if (easy && isRand(skill)) return [];
    return [{ skill, p }];
  };
  const events = (q, s, p) => {
    const f = create(s);
    const ev = q.events(s, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state, p, q.answer(f.state, p))];
  };
  const chosen = GameRun.plan(run, { rec, rnd, now, world: create(state), byId, offer, events, pass: (at, s) => build(run.positions[at].id, s, round) });
  const w = create(state);
  const steps = [];
  for (let at = 0; at < run.positions.length; at++) {
    for (const c of chosen.filter((x) => x.at === at)) {
      const f = w.fork();
      const ev = c.q.events(f.state, c.p);
      if (!ev.every((e) => f.send(e))) continue;
      // A question filled up later (gamerun.js) was planned on the site of its own position as the owl would have
      // built it; when the child built it otherwise (another stone in the wall), it may no longer fit: skipped.
      let answer;
      try {
        answer = c.q.answer(f.state, c.p);
      } catch {
        continue;
      }
      if (answer === undefined || answer === null) continue;
      const after = c.q.after(f.state, c.p, answer);
      if (!after.every((e) => f.send(e))) continue;
      w.state = f.state;
      steps.push({ id: c.q.id, skill: c.skill, form: c.q.form, p: c.p, events: ev, answer, after });
    }
    const plain = build(run.positions[at].id, w.state, round);
    if (plain.length && plain.every((e) => w.send(e))) steps.push({ id: "selbst", at: run.positions[at].id, plain: true, events: plain });
  }
  return { steps, end: [{ type: "fertig" }] };
}
