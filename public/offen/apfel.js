// The apple tree of the open Tal: its simulated world and what the owl plans there. Pure, no screen
// (apfelbaum.js draws it, tools/check-offen.mjs plays it).
//
// State: { tree, basket, hares: [a, b, …] } apples on the tree, in the basket, in front of each hare.
// Events:
//   { type: "wachsen", n }        n apples grow on the tree (a new event starts; hares and basket empty)
//   { type: "leer" }              a new event starts with a bare tree (hares and basket empty)
//   { type: "wachs" }             one apple grows on the tree (the child taps the crown)
//   { type: "pflueck" }           one apple from the tree into the basket
//   { type: "zurueck" }           one apple from the basket back onto the tree
//   { type: "hasen", n }          n hares come to share (two, later three)
//   { type: "gib", to }           one apple from the basket to hare `to`
//   { type: "nimm", from }        one apple from hare `from` back into the basket
// An event that cannot happen is refused and changes nothing.

import { isOpen, isSure, often, stand, asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

const RULES = {
  wachsen: (s, e) => (e.n > 0 ? { tree: e.n, basket: 0, hares: [] } : null),
  leer: () => ({ tree: 0, basket: 0, hares: [] }),
  wachs: (s) => (s.tree < 10 ? { ...s, tree: s.tree + 1 } : null),
  pflueck: (s) => (s.tree > 0 ? { ...s, tree: s.tree - 1, basket: s.basket + 1 } : null),
  zurueck: (s) => (s.basket > 0 ? { ...s, tree: s.tree + 1, basket: s.basket - 1 } : null),
  hasen: (s, e) => (e.n >= 2 && e.n <= 3 ? { ...s, hares: Array(e.n).fill(0) } : null),
  gib: (s, e) => (s.basket > 0 && e.to in s.hares ? { ...s, basket: s.basket - 1, hares: s.hares.map((h, i) => (i === e.to ? h + 1 : h)) } : null),
  nimm: (s, e) => (s.hares[e.from] > 0 ? { ...s, basket: s.basket + 1, hares: s.hares.map((h, i) => (i === e.from ? h - 1 : h)) } : null),
};

export function next(state, event) {
  const rule = RULES[event.type];
  return rule ? rule(state, event) : null;
}

export function create(state = { tree: 0, basket: 0, hares: [] }) {
  const w = {
    state: { ...state, hares: [...state.hares] },
    send(event) {
      const s = next(w.state, event);
      if (!s) return false;
      w.state = s;
      return true;
    },
    fork: () => create(w.state),
  };
  return w;
}

/** Is every hare's pile the same, with fewer apples left in the basket than there are hares? */
export const fair = (s) => s.hares.length > 0 && s.hares.every((h) => h === s.hares[0]) && s.basket < s.hares.length;

const DRAN = ["neu", "uebt", "wackelt"];
/** How often the apples fall by themselves instead of being picked. */
export const FALL = 0.2;
const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
export const countSkill = (k) => (k <= 5 ? "zaehlen5" : "zaehlen10");
/** The skill of "Wie viele sind jetzt im Korb?" after one more apple fell: one more, once it is open. */
export const oneMoreSkill = (rec, k, now = Date.now()) => (isOpen(rec, "dazu", now) ? "dazu" : countSkill(k));

/** Questions per round at the tree (scene steps not counted): very few at first, then longer, but not overdone. */
export const MIN_Q = 2;
export const MAX_Q = 6;
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);
/** A child new here: a small tree and one question besides picking (asked for every place 28.11.: very easy at first). */
export const early = (rec) => answers(rec, "zaehlen5") + answers(rec, "legen") < 6;

// ---- The Fragenkatalog of the apple tree (plan "Orte nach Fragenkatalog und GameRun", step 4) ---------------
// Every question is data: its position in the run, how it offers itself in the scene (skill and what the owl
// chose), the events it sends to the world, and its form on the screen. Answers are read from the world when the
// question is asked (apfelbaum.js). `free`: a scene step, no question (the wind shakes the apples down).
//   id      offer(s, c) => [{ skill, p, always?, free? }]   c: { rec, now, rnd, setup, early }
//   events  (s, p) => the events it sends; the owl plays them ahead on a copy of the world
//   form    number | stimmt | pick | share | scene
const times = (k, e) => Array.from({ length: k }, () => ({ ...e }));
export const QUESTIONS = [
  // "Wie viele Äpfel hängen auf dem Baum?" Now and then a check: "Die Eule sagt: Am Baum hängen fünf Äpfel. Stimmt das?"
  {
    id: "am-baum",
    form: "number",
    offer: (s, c) => {
      const skill = countSkill(s.tree);
      if (c.early) return [{ skill, p: { sagt: null }, always: true }];
      // Half the time the owl is right, else one off.
      const check = answers(c.rec, skill) >= 6 && c.rnd() < 0.3;
      const sagt = !check ? null : c.rnd() < 0.5 ? s.tree : s.tree === 1 || c.rnd() < 0.5 ? s.tree + 1 : s.tree - 1;
      return [{ skill, p: { sagt } }];
    },
  },
  // "Pflück vier Äpfel!" (Menge legen), or the wind shakes them down (announced, a scene step).
  { id: "pflueck", form: "pick", offer: (s, c) => (c.setup.fall ? [] : [{ skill: "legen", p: { k: c.setup.pick }, always: true }]), events: (s, p) => times(p.k, { type: "pflueck" }) },
  { id: "wind", form: "scene", offer: (s, c) => (c.setup.fall ? [{ free: true, p: { k: c.setup.pick } }] : []), events: (s, p) => times(p.k, { type: "pflueck" }) },
  // "Wie viele Äpfel sind im Korb?" only when they fell by themselves: after picking the owl's number it would ask
  // what the child just did (28.11.: no pointless steps).
  { id: "im-korb", form: "number", offer: (s, c) => (c.setup.fall && !c.early ? [{ skill: countSkill(s.basket), p: null }] : []) },
  // "Wie viele Äpfel hängen noch am Baum?"
  { id: "noch", form: "number", offer: (s, c) => (c.early || !s.tree ? [] : [{ skill: countSkill(s.tree), p: null }]) },
  // One more falls in the wind: "Wie viele Äpfel sind jetzt im Korb?" (one more). Not while sharing: the basket goes to the hares.
  {
    id: "einer-faellt",
    form: "number",
    offer: (s, c) => (c.early || c.setup.share || !s.tree ? [] : [{ skill: oneMoreSkill(c.rec, s.basket + 1, c.now), p: null }]),
    events: () => [{ type: "pflueck" }],
  },
  // Hares come: "Gib jedem Hasen gleich viele!" The owl planned the apples for it, so it always comes when planned.
  {
    id: "teilen",
    form: "share",
    // Sharing left the Fragenkatalog but the rest is still practised: the owl shares (a scene step), then asks
    // the rest. Otherwise the rest could only come back with a Stichprobe of sharing (found 29.11.).
    offer: (s, c) => (!c.setup.share ? [] : asks(c.rec, "teilen", c.now) ? [{ skill: "teilen", p: c.setup.share, always: true }] : [{ free: true, p: c.setup.share }]),
    // Planned ahead as the fair share it ends in (the owl puts it right after a miss).
    events: (s, p) => [{ type: "hasen", n: p.hares }, ...Array.from({ length: p.hares * p.each }, (_, i) => ({ type: "gib", to: i % p.hares }))],
  },
  // After sharing: "Wie viele Äpfel bleiben übrig?" with a rest, otherwise "Wie viele Äpfel hat jeder Hase?".
  { id: "rest", form: "number", offer: (s, c) => (c.setup.share?.rest ? [{ skill: "rest", p: null, always: true }] : []) },
  { id: "jeder", form: "number", offer: (s, c) => (c.setup.share && !c.setup.share.rest && s.hares.length ? [{ skill: countSkill(s.hares[0]), p: null }] : []) },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The GameRun of the apple tree: positions in order. */
export const RUN = {
  positions: [
    { id: "baum", questions: ["am-baum"], most: 1 },
    { id: "pfluecken", questions: ["pflueck", "wind"], most: 1 },
    { id: "korb", questions: ["im-korb"], most: 1 },
    { id: "noch", questions: ["noch"], most: 1 },
    { id: "wind", questions: ["einer-faellt"], most: 1 },
    { id: "teilen", questions: ["teilen"], most: 1 },
    { id: "danach", questions: ["rest", "jeder"], most: 1 },
  ],
  min: MIN_Q,
  max: MAX_Q,
};

/** How the round is set up before the run: how many apples grow, how many are picked (or fall), hares or not. */
function setup(rec, rnd, now) {
  if (early(rec)) return { n: between(rnd, 2, 3), pick: 1, share: null, fall: false };
  const big = isOpen(rec, "zaehlen10", now);
  const top = big ? 10 : 5;
  // Hares come while sharing is wanted, or while the rest is (it needs the sharing first).
  const wantShare = rec.wrongRow < 3 && ((asks(rec, "teilen", now) && rnd() < often(rec, "teilen", now)) || (asks(rec, "rest", now) && isSure(rec, "teilen", now) && rnd() < often(rec, "rest", now)));
  let share = null;
  let pick;
  if (wantShare) {
    const hares = isSure(rec, "teilen", now) && big && rnd() < 0.5 ? 3 : 2;
    const withRest = asks(rec, "rest", now) && (!asks(rec, "teilen", now) || rnd() < Math.max(often(rec, "rest", now), 0.3));
    const rest = withRest ? between(rnd, 1, hares - 1) : 0;
    const most = Math.floor((top - rest) / hares);
    const each = between(rnd, 1, Math.max(1, Math.min(most, big ? 4 : 2)));
    pick = hares * each + rest;
    share = { hares, each, rest };
  } else pick = between(rnd, 1, Math.min(top - 1, big ? 6 : 4));
  const n = Math.min(top, pick + between(rnd, 1, big ? 4 : 2));
  // About every fifth time the apples fall by themselves; always once picking ("legen") left the Fragenkatalog or
  // is sicher and not wanted this time (the main goal: no task that teaches nothing).
  const fall = rnd() < FALL || !asks(rec, "legen", now) || !(DRAN.includes(stand(rec, "legen", now)) || rnd() < often(rec, "legen", now));
  return { n, pick, share, fall };
}

/**
 * One round at the tree: the apples grow (the child taps the crown in the first round of a visit), then the
 * GameRun, planned by the one owl of every place (gamerun.js):
 *   { n, pick, share, fall, steps: [{ q, skill, p, at }] }
 * For the checks also: askFirst, askBasket, askLeft, oneFalls, sagt (what the steps ask).
 */
export function plan(rec, rnd = Math.random, now = Date.now()) {
  const s = setup(rec, rnd, now);
  const c = { rec, now, rnd, setup: s, early: early(rec) };
  const steps = GameRun.plan(RUN, {
    rec,
    rnd,
    now,
    world: create({ tree: s.n, basket: 0, hares: [] }),
    byId,
    offer: (q, state) => q.offer(state, c),
    events: (q, state, p) => q.events?.(state, p) ?? [],
  });
  const has = (id) => steps.some((x) => x.q.id === id);
  return {
    ...s,
    steps,
    askFirst: has("am-baum"),
    sagt: steps.find((x) => x.q.id === "am-baum")?.p.sagt ?? null,
    askBasket: has("im-korb"),
    askLeft: has("noch"),
    oneFalls: has("einer-faellt"),
  };
}

/** How many questions a plan asks (scene steps and picking not counted, as before). */
export const questions = (p) => p.steps.filter((x) => x.skill && x.q.id !== "pflueck").length;
