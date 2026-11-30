// The question catalogue of the open Tal. Every question is data: which position of a run it fits, which skill it
// counts for, when it fits the scene, and its answer: a fixed value or a method that gives the answer from the
// scene as it is when the question is asked. The screen (teich.js) draws a question by its `form`; the texts are
// in lang/de.js under `say`.
//
// The scene is the state of the simulated world (world.js): { rot, gruen, shore }. `p` is what the owl chose for
// this question when it planned the run: the pad, or the pad that stays visible. A question that changes the
// world names the events it sends (`events`); its answer is read from the world after them.
//
//   id        unique name
//   position  where in a run it fits (runs.js)
//   skill     the skill it counts for, or a method (scene, p) => skill
//   fits      (scene, ctx) => may it be asked now? ctx: { open(id), dran(id), easy }
//   params    (scene, rnd) => p, chosen once when the run is planned
//   answer    the right answer, or a method (scene, p) => answer
//   form      how the screen asks: number | yesno | pad | action
//   say       the sentence in lang/de.js
//   still     (scene, p) => does what the owl chose when planning still fit? If not, params are drawn again
//   events    (scene, p) => the events it sends to the world before it is asked (a frog hops on, …). For an
//             `action` the child sends the events; these are what the owl assumes when it plans ahead.

const countSkill = (k) => (k <= 5 ? "zaehlen5" : "zaehlen10");
const partnerSkill = (n) => (n === 5 ? "fuenfer" : n === 10 ? "zehner" : null);
const both = (s) => s.rot + s.gruen;
/** A difference a child sees without counting: at least 2 (1 against 4, not 4 against 5). */
const clear = (s) => Math.abs(s.rot - s.gruen) >= 2;
const top = (k) => (k <= 5 ? 5 : 10);
const pads = ["rot", "gruen"];
const OTHER = { rot: "gruen", gruen: "rot" };

const splitSkill = (k) => (k <= 5 ? "zerlegen5" : "zerlegen10");
/** Who can hop into the burrow: all frogs of one pad while both pads make 5 or 10 (the friends of 5 and 10), or
 *  some of one pad with 2 or more (zerlegen). `n` is how many hop in; left out, the owl draws it. */
const intoBau = (s, c) => {
  const out = [];
  const friend = partnerSkill(both(s));
  if (friend && c.open(friend)) for (const pad of pads) if (s[pad] > 0 && s[OTHER[pad]] > 0) out.push({ pad, k: both(s), n: s[pad], both: true, skill: friend });
  for (const pad of pads) if (s[pad] >= 2 && c.open(splitSkill(s[pad]))) out.push({ pad, k: s[pad], both: false, skill: splitSkill(s[pad]) });
  return out;
};
const fewOn = (s) => pads.filter((p) => s[p] >= 1 && s[p] <= 5);

export const QUESTIONS = [
  // ---- merken: the frogs on one pad put on their funny masks and are invisible. "Wie viele waren es?"
  // Only now and then (chance), and first in a run, while the child has just seen them.
  {
    id: "maske",
    position: "merken",
    skill: "merken",
    chance: 0.5,
    fits: (s) => fewOn(s).length > 0,
    params: (s, rnd) => {
      const can = fewOn(s);
      return can[Math.floor(rnd() * can.length)];
    },
    answer: (s, p) => s[p],
    choices: () => 5,
    form: "number",
    say: "masked",
  },
  // ---- zählen: how many on one pad
  {
    id: "wie-viele",
    position: "zaehlen",
    params: () => null, // the owl asks one pad or both (owl.js)
    skill: (s, p) => countSkill(s[p]),
    fits: () => true,
    answer: (s, p) => s[p],
    choices: (s, p) => top(s[p]),
    form: "number",
    say: "count",
  },
  // ---- zusammen: both pads together
  {
    id: "zusammen",
    position: "zusammen",
    skill: (s) => countSkill(both(s)),
    fits: () => true,
    answer: (s) => both(s),
    choices: (s) => top(both(s)),
    form: "number",
    say: "total",
  },
  // ---- vergleichen
  {
    id: "gleich-viele",
    position: "vergleichen",
    skill: "gleich",
    fits: () => true,
    answer: (s) => s.rot === s.gruen,
    form: "yesno",
    say: "same",
  },
  {
    id: "zeig-mehr",
    position: "vergleichen",
    skill: "mehr",
    fits: (s, c) => s.rot !== s.gruen && (clear(s) || !c.dran("mehr")),
    answer: (s) => (s.rot > s.gruen ? "rot" : "gruen"),
    form: "pad",
    say: "point",
  },
  {
    id: "zeig-weniger",
    position: "vergleichen",
    skill: "weniger",
    fits: (s, c) => s.rot !== s.gruen && (clear(s) || !c.dran("weniger")),
    answer: (s) => (s.rot < s.gruen ? "rot" : "gruen"),
    form: "pad",
    say: "point",
  },
  // ✅ "Hat die Eule richtig gezählt?" (30.11.) The owl counts one plate aloud; half the time she counts one biscuit
  // twice. Once counting that plate is known a little (6 answers).
  {
    id: "eule-zaehlt",
    position: "zaehlen",
    skill: (s, p) => countSkill(s[p.pad]),
    fits: (s, c) => !c.easy && pads.some((p) => s[p] >= 2 && c.answers(countSkill(s[p])) >= 6),
    params: (s, rnd, c) => {
      const can = pads.filter((p) => s[p] >= 2 && c.answers(countSkill(s[p])) >= 6);
      return { pad: can[Math.floor(rnd() * can.length)], falsch: rnd() < 0.5 };
    },
    still: (s, p) => s[p.pad] >= 2,
    answer: (s, p) => !p.falsch,
    form: "yesno",
    say: "euleZaehlt",
  },
  // ✅ "Die Eule sagt: Auf dem roten Teller sind mehr. Stimmt das?" (30.11.) A clear difference; half the time she
  // names the wrong plate. Once "mehr" is known a little (6 answers).
  {
    id: "mehr-sagt",
    position: "vergleichen",
    skill: "mehr",
    fits: (s, c) => !c.easy && clear(s) && c.answers("mehr") >= 6,
    params: (s, rnd) => (rnd() < 0.5 ? "rot" : "gruen"),
    still: (s) => clear(s),
    answer: (s, p) => (s.rot > s.gruen ? "rot" : "gruen") === p,
    form: "yesno",
    say: "mehrSagt",
  },
  // ---- verändern: one more, one fewer
  {
    id: "einer-dazu",
    position: "veraendern",
    skill: "dazu",
    // The owl puts one more biscuit on this plate: the total changes, as at a real picnic (29.11.; the frogs
    // hopped over from the other pad until then). The plan ahead must know it, or it plans questions that no
    // longer fit (found in the review, 29.11.).
    fits: (s, c) => !c.easy && pads.some((p) => s[p] < (c.open("zaehlen10") ? 10 : 5)),
    params: (s, rnd, c) => {
      const can = pads.filter((p) => s[p] < (c.open("zaehlen10") ? 10 : 5));
      return can[Math.floor(rnd() * can.length)];
    },
    events: (s, p) => [{ type: "dazu", pad: p }],
    answer: (s, p) => s[p], // read after the frog hopped over: the new number
    choices: (s, p) => top(s[p]),
    form: "number",
    say: "now",
  },
  // 🔍 "Gleich legt die Eule einen dazu. Wie viele sind es dann?" (30.11.) Asked before the biscuit comes; the
  // number on the plate is shown first. Once "dazu" is known a little (4 answers).
  {
    id: "vorher-dazu",
    position: "veraendern",
    skill: "dazu",
    fits: (s, c) => !c.easy && c.answers("dazu") >= 4 && pads.some((p) => s[p] < (c.open("zaehlen10") ? 10 : 5)),
    params: (s, rnd, c) => {
      const can = pads.filter((p) => s[p] < (c.open("zaehlen10") ? 10 : 5));
      return can[Math.floor(rnd() * can.length)];
    },
    events: (s, p) => [{ type: "dazu", pad: p }],
    answer: (s, p) => s[p], // read after the biscuit came: what the child said before
    choices: (s, p) => top(s[p]),
    form: "number",
    say: "dannDazu",
  },
  {
    id: "einer-weg",
    position: "veraendern",
    skill: "weg",
    fits: (s, c) => !c.easy && pads.some((p) => s[p] > 0),
    params: (s, rnd) => {
      const can = pads.filter((p) => s[p] > 0);
      return can[Math.floor(rnd() * can.length)];
    },
    // The owl eats a biscuit of this plate: one fewer, and the total changes too (29.11.).
    events: (s, p) => [{ type: "weg", pad: p }],
    answer: (s, p) => s[p], // read after the frog hopped away
    choices: (s, p) => top(s[p] + 1),
    form: "number",
    say: "now",
  },
  // ---- gerecht: move frogs between the pads until it is fair (an action, checked when the child taps Fertig)
  {
    id: "mach-gerecht",
    position: "gerecht",
    skill: "umverteilen",
    fits: (s, c) => !c.easy && s.rot !== s.gruen && both(s) % 2 === 0,
    // The child moves the frogs; whatever it does, afterwards the world is fair (the owl helps), so a plan
    // ahead assumes the fair world.
    events: (s) => {
      const from = s.rot > s.gruen ? "rot" : "gruen";
      const to = from === "rot" ? "gruen" : "rot";
      return Array.from({ length: Math.abs(s.rot - s.gruen) / 2 }, () => ({ type: "huepf", from, to }));
    },
    answer: (s) => s.rot === s.gruen, // after it: fair
    each: (s) => both(s) / 2,
    form: "action",
    say: "share",
  },
  // ---- verstecken: frogs hop into the burrow on the shore (the place Bau became part of the pond, 28.11.). How
  // many were there is known first: the sign on the pad, or the friends of 5 and 10 on both pads together. Then
  // they hop in all at once, so they are not counted on the way: the ones left over are seen, the ones inside not.
  {
    id: "im-bau",
    position: "verstecken",
    skill: (s, p) => p.skill,
    fits: (s, c) => !c.easy && intoBau(s, c).length > 0,
    params: (s, rnd, c) => {
      const all = intoBau(s, c);
      const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
      const friends = all.filter((o) => o.both);
      const k = (n) => ({ ...n, n: n.n ?? 1 + Math.floor(rnd() * (n.k - 1)) });
      return k(friends.length && (c.dran(friends[0].skill) || rnd() < 0.5) ? pick(friends) : pick(all));
    },
    // Planned ahead on a copy of the world; when the pond turned out different (a question skipped), it is drawn again.
    still: (s, p) => (p.both ? both(s) === p.k && s[p.pad] === p.n && s[OTHER[p.pad]] > 0 : s[p.pad] === p.k),
    events: (s, p) => Array.from({ length: p.n }, () => ({ type: "huepf", from: p.pad, to: "bau" })),
    answer: (s) => s.bau, // read after they hopped in
    choices: (s, p) => p.k,
    form: "number",
    say: "imBau",
  },
];

export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The skill a question counts for in this scene. */
export const skillOf = (q, scene, p) => (typeof q.skill === "function" ? q.skill(scene, p) : q.skill);

/** The right answer in this scene. */
export const answerOf = (q, scene, p) => (typeof q.answer === "function" ? q.answer(scene, p) : q.answer);
