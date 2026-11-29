// Checks the owl of the open Tal (public/offen/): a simulated child plays many events at the pond, in the
// simulated world (world.js), with the question catalogue (questions.js) and the GameRun of the pond (runs.js).
//   - every question in the catalogue has an answer, a position in a run, and a text;
//   - a child who answers well reaches "sicher" in every skill of the pond, one after the other;
//   - "Wie viele?" comes after almost every event at first and gets rarer once counting is sicher, but never stops;
//   - the stands follow the rule: 20 answers, then 18 of the last 20;
//   - while "mehr" or "weniger" is practised, the owl asks to point only at a clear difference (at least 2);
//   - every place links to exactly two others, both ways (places.js);
//   - sharing among two or three plates with a rest (the apple tree's until 29.11.) is part of the picnic's run;
//   - the meadow (wiese-welt.js): every question comes right after the event that makes its state, that event can
//     happen, the answer is read from the world; a new child gets 3 to 5 questions for open skills; a good child
//     becomes sicher in every skill there, and a question of a sicher skill comes rarer than while it is practised;
//   - the garden (garten-welt.js), a loop: a carrot grows away from the mole, the child steers him there, then one
//     or two guesses, each after the plan that makes its state, starting where the one before left the mole; a
//     good child becomes sicher in both skills, and a sicher one comes rarer;
//   - the hut (huette-welt.js), a loop: marbles roll into the empty glass, the child draws them until one colour is left, a
//     question now and then, each answer read from the glass or the board as they are then; "kann" and "sicher"
//     come with yes and with no; a good child becomes sicher in all four skills, and a sicher one comes rarer.
//
//   node tools/check-offen.mjs           prints a short report, exits 1 when a check fails

import * as S from "../public/offen/skills.js";
import * as Owl from "../public/offen/owl.js";
import * as World from "../public/offen/world.js";
import { RUNS } from "../public/offen/runs.js";
import { QUESTIONS, byId, skillOf, answerOf } from "../public/offen/questions.js";
import { PLACES, placeById } from "../public/offen/places.js";
import * as Tal from "../public/offen/tal.js";
import * as Wiese from "../public/offen/wiese-welt.js";
import * as Wald from "../public/offen/waldrand-welt.js";
import * as Huegel from "../public/offen/huegel-welt.js";
import * as Bach from "../public/offen/bach-welt.js";
import * as Haus from "../public/offen/hasenhaus-welt.js";
import * as Spiel from "../public/offen/spielplatz-welt.js";
import * as Werk from "../public/offen/werkstatt-welt.js";
import * as Garten from "../public/offen/garten-welt.js";
import * as Huette from "../public/offen/huette-welt.js";
import { numbersFor, secondTry } from "../public/offen/zahlen.js";
import E from "../public/eltern/lang/de.js";

const RUN = RUNS.teich;

let failed = 0;
const check = (ok, text) => {
  if (!ok) {
    failed++;
    console.error("FAIL " + text);
  }
};

// A seeded chance source, so the report is the same every time.
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Play `events` events; the child answers right with chance `skill`. Returns what happened per block of 20 events. */
function play(events, skill, seed = 1) {
  const rnd = seeded(seed);
  const rec = S.valid(null);
  const now = Date.now();
  const blocks = [];
  const sureAt = {};
  let sharedOnce = false;
  const lengths = [];
  let sharedAt;
  for (let e = 0; e < events; e++) {
    const world = World.create();
    const plan = Owl.placement(rec, rnd, now);
    const n = plan.n;
    world.send({ type: "kommen", n });
    const hop = (to) => world.send({ type: "huepf", from: "shore", to });
    if (plan.kind === "teilen") {
      // Sharing among two or three plates (the apple tree's until 29.11.): its own short event.
      check(S.asks(rec, "teilen", now), "teilen while it is not in the Fragenkatalog");
      check(plan.n === plan.plates * plan.each + plan.rest && plan.rest < plan.plates && plan.n <= 10 && plan.each >= 1, `teilen: ${JSON.stringify(plan)}`);
      check(plan.plates === 2 || S.isSure(rec, "teilen", now), "three plates before sharing among two was sicher");
      if (plan.rest) check(S.isOpen(rec, "rest", now), "a rest to ask before it was open");
      const on = plan.plates === 3 ? ["rot", "gruen", "blau"] : ["rot", "gruen"];
      for (let i = 0; i < plan.each; i++) for (const p of on) check(hop(p), "teilen: a biscuit could not go on its plate");
      check(world.state.shore === plan.rest, "teilen: the rest is not what stays in the bowl");
      if (plan.byOwl) check(plan.rest > 0 && S.asks(rec, "rest", now), "the owl shares without a rest to ask");
      else S.answer(rec, "teilen", rnd() < skill, now);
      if (plan.rest && S.asks(rec, "rest", now)) S.answer(rec, "rest", rnd() < skill, now);
      for (const { id } of S.SKILLS) if (S.isSure(rec, id, now) && sureAt[id] === undefined) sureAt[id] = e + 1;
      continue;
    }
    if (plan.kind === "share" || plan.kind === "rest") {
      const id = "verteilen";
      if (plan.kind === "rest") check(S.isSure(rec, "verteilen", now), "one left over before sharing was sicher");
      check(S.isOpen(rec, id, now), `${id} before it was open`);
      if (plan.kind === "share") check(n % 2 === 0 && (sharedOnce || n <= 4), `sharing ${n} frogs too early`);
      if (plan.kind === "rest") check(n % 2 === 1, "a rest with an even number");
      S.answer(rec, id, rnd() < skill, now);
      if (plan.kind === "share") sharedOnce = (rec.skills.verteilen.right + rec.skills.verteilen.wrong) >= 10;
      for (let i = 0; i < Math.floor(n / 2); i++) hop("rot"), hop("gruen");
    } else {
      if (plan.kind === "make") S.answer(rec, "legen", rnd() < skill, now);
      const a = Math.floor(rnd() * (n + 1)); // the child spreads the frogs somehow
      for (let i = 0; i < n; i++) hop(i < a ? "rot" : "gruen");
    }
    check(world.state.shore === (plan.kind === "rest" ? 1 : 0), "frogs left on the shore");
    const firstShare = plan.kind === "share" && sharedAt === undefined ? (sharedAt = e + 1) : 0;
    const steps = Owl.plan(RUN, rec, world.state, rnd, now);
    check(steps.length > 0, "an event without a question");
    check(steps.length <= RUN.max, `an event with ${steps.length} questions`);
    let pos = -1;
    for (const { q } of steps) {
      const i = RUN.positions.findIndex((p) => p.questions.includes(q.id));
      check(i >= pos, `${q.id} asked out of the order of the run`);
      pos = i;
    }
    lengths.push(steps.length);
    const block = (blocks[Math.floor(e / 20)] ??= { events: 0, withCount: 0, questions: 0 });
    block.events++;
    if (steps.some((s) => s.q.id === "wie-viele")) block.withCount++;
    for (const step of steps) {
      const { q } = step;
      const ctx = { open: (id) => S.isOpen(rec, id, now), dran: () => false, easy: rec.wrongRow >= 3 };
      if (!q.fits(world.state, { ...ctx, dran: (id) => ["neu", "uebt", "wackelt"].includes(S.stand(rec, id, now)) })) continue; // the screen checks again
      const p = q.still && !q.still(world.state, step.p) ? q.params(world.state, rnd, ctx) : step.p;
      const red = world.state.rot;
      const green = world.state.gruen;
      if (q.form !== "action") for (const ev of q.events?.(world.state, p) ?? []) check(world.send(ev), `${q.id}: the world refused ${ev.type}`);
      const id = skillOf(q, world.state, p);
      check(S.isOpen(rec, id, now), `asked ${id} before it was open`);
      if ((id === "mehr" || id === "weniger") && !S.isSure(rec, id, now)) check(Math.abs(red - green) >= 2, `${id} asked at ${red} against ${green} while practised`);
      const truth = answerOf(q, world.state, p);
      if (q.id === "zusammen") check(truth === world.total, "Wie viele zusammen? answers the total");
      S.answer(rec, id, rnd() < skill, now);
      block.questions++;
      if (q.form === "action") for (const ev of q.events(world.state, p)) world.send(ev); // the child (with the owl's help) makes it fair
      if (q.id === "mach-gerecht") check(answerOf(q, world.state, p), "after Mach es gerecht the pads are fair");
    }
    world.send({ type: "platsch" });
    for (const { id } of S.SKILLS) if (S.isSure(rec, id, now) && sureAt[id] === undefined) sureAt[id] = e + 1;
  }
  return { rec, blocks, sureAt, sharedAt, lengths };
}

// The stand rule.
{
  const rec = S.valid(null);
  for (let i = 0; i < 7; i++) S.answer(rec, "zaehlen5", true);
  check(S.stand(rec, "zaehlen5") === "uebt", "7 right answers are not yet sicher");
  S.answer(rec, "zaehlen5", true);
  check(S.stand(rec, "zaehlen5") === "sicher", "the first 8 all right is sicher (the faster way)");
  for (let i = 0; i < 12; i++) S.answer(rec, "zaehlen5", true);
  check(S.stand(rec, "zaehlen5") === "sicher", "20 of 20 is sicher");
  // One miss among the first 8: the usual way, 18 of the last 20 after at least 20 answers.
  const slow = S.valid(null);
  S.answer(slow, "mehr", false);
  for (let i = 0; i < 18; i++) S.answer(slow, "mehr", true);
  check(S.stand(slow, "mehr") === "uebt", "with a miss at the start: 18 right of 19 are not yet sicher");
  S.answer(slow, "mehr", true);
  check(S.stand(slow, "mehr") === "sicher", "19 of 20 is sicher");
  // Sicher the faster way, then up to 2 misses before 20 answers keep it sicher, a third makes it wobble.
  const fast = S.valid(null);
  for (let i = 0; i < 8; i++) S.answer(fast, "gleich", true);
  S.answer(fast, "gleich", false);
  S.answer(fast, "gleich", false);
  check(S.stand(fast, "gleich") === "sicher", "two misses after the faster way: still sicher");
  S.answer(fast, "gleich", false);
  check(S.stand(fast, "gleich") === "wackelt", "a third miss: wackelt");
  check(S.stand(rec, "zaehlen10") === "neu", "the next skill opens when the one before is sicher");
  check(S.stand(rec, "mehr") === "neu" && S.stand(rec, "gleich") === "neu", "comparing is open from the start, beside counting");
  check(S.stand(rec, "weniger") === "zu", "weniger waits until mehr is sicher");
  check(S.stand(rec, "fuenfer") === "zu", "five friends wait for counting and sharing");
  for (let i = 0; i < 6; i++) S.answer(rec, "zaehlen5", false);
  check(S.stand(rec, "zaehlen5") === "wackelt", "6 wrong of the last 20 after sicher: wackelt");
  check(S.isOpen(rec, "zaehlen10"), "a skill that wackelt keeps the next one open");
  check(rec.stars === 20, "one star for every right answer");
}

// The catalogue: every question has a position of a run, an answer, a form and a text.
{
  const { default: T } = await import("../public/offen/lang/de.js");
  const places = new Set(Object.values(RUNS).flatMap((r) => r.positions.flatMap((p) => p.questions)));
  for (const q of QUESTIONS) {
    check(places.has(q.id), `${q.id} fits no position of a run`);
    check(RUN.positions.some((p) => p.id === q.position && p.questions.includes(q.id)), `${q.id}: position ${q.position} does not list it`);
    check(q.answer !== undefined, `${q.id} has no answer`);
    check(["number", "yesno", "pad", "action"].includes(q.form), `${q.id}: unknown form ${q.form}`);
    check(T[q.say] !== undefined, `${q.id}: no text ${q.say}`);
  }
  for (const r of Object.values(RUNS)) for (const p of r.positions) for (const id of p.questions) check(byId[id], `run ${r.place}: unknown question ${id}`);
}

// The world: events change the state, impossible ones are refused.
{
  const w = World.create();
  check(w.send({ type: "kommen", n: 3 }) && w.state.shore === 3, "three frogs come");
  check(w.send({ type: "huepf", from: "shore", to: "rot" }) && w.state.rot === 1 && w.state.shore === 2, "a frog hops onto the red pad");
  check(!w.send({ type: "huepf", from: "gruen", to: "rot" }), "no frog on the green pad to hop");
  check(!w.send({ type: "weg", pad: "gruen" }), "no frog on the green pad to jump off");
  check(w.send({ type: "dazu", pad: "gruen" }) && w.total === 2, "one more comes");
  const f = w.fork();
  f.send({ type: "platsch" });
  check(w.total === 2 && f.total === 0, "a fork plays ahead without changing the world");
  check(w.history.length === 3, "the world remembers what happened");
}

// One more, one fewer: the owl puts a biscuit on a plate or eats one, so the total changes too (the picnic,
// 29.11.). The plan ahead plays the same events, so it knows the number afterwards (review, 29.11.).
{
  const ctx = { open: () => true, dran: () => false, easy: false };
  check(!byId["einer-weg"].fits({ shore: 0, rot: 0, gruen: 0 }, ctx), "einer-weg: no biscuit to eat, so it does not fit");
  check(!byId["einer-dazu"].fits({ shore: 0, rot: 10, gruen: 10 }, ctx), "einer-dazu: no room on a full plate");
  for (const id of ["einer-dazu", "einer-weg"]) {
    const q = byId[id];
    const w = World.create();
    w.send({ type: "kommen", n: 5 });
    for (const to of ["rot", "rot", "rot", "gruen", "gruen"]) w.send({ type: "huepf", from: "shore", to });
    check(q.fits(w.state, ctx), `${id}: fits with biscuits on both plates`);
    const pad = q.params(w.state, Math.random, ctx);
    const before = { ...w.state };
    for (const e of q.events(w.state, pad)) check(w.send(e), `${id}: its event can happen`);
    check(w.state.rot + w.state.gruen === before.rot + before.gruen + (id === "einer-dazu" ? 1 : -1), `${id}: the total changes by one`);
    check(answerOf(q, w.state, pad) === before[pad] + (id === "einer-dazu" ? 1 : -1), `${id}: the answer is read from the world`);
  }
  // Making both plates the same comes before one more or one fewer in the run, and both of those come about
  // equally often (review, 29.11.: "one fewer" came about one time in ten, making the same almost never).
  const ids = RUNS.teich.positions.map((p) => p.id);
  check(ids.indexOf("gerecht") < ids.indexOf("veraendern"), "the picnic: making the plates the same comes before one more or one fewer");
  const rec = S.valid(null);
  for (const k of ["zaehlen5", "zaehlen10", "mehr", "gleich", "weniger", "legen", "verteilen", "merken"]) for (let i = 0; i < 20; i++) S.answer(rec, k, true);
  for (const k of ["dazu", "weg", "umverteilen"]) S.answer(rec, k, true);
  const rnd = seeded(41);
  const n = { dazu: 0, weg: 0, umverteilen: 0 };
  for (let e = 0; e < 2000; e++) {
    const w = World.create();
    const k = 4 + Math.floor(rnd() * 6);
    w.send({ type: "kommen", n: k });
    for (let i = 0; i < k; i++) w.send({ type: "huepf", from: "shore", to: rnd() < 0.5 ? "rot" : "gruen" });
    for (const { q } of Owl.plan(RUNS.teich, rec, w.state, rnd)) if (q.id === "einer-dazu") n.dazu++; else if (q.id === "einer-weg") n.weg++; else if (q.id === "mach-gerecht") n.umverteilen++;
  }
  check(n.weg > 0.6 * n.dazu && n.dazu > 0.6 * n.weg, `the picnic: one more ${n.dazu} times, one fewer ${n.weg} times`);
  check(n.umverteilen > 300, `the picnic: making the plates the same only ${n.umverteilen} times in 2000 rounds`);
}

// The burrow at the pond: some frogs of a pad hop in, or all of one pad while both make 5 or 10 (28.11.).
{
  const ctx = { open: () => true, dran: () => false, easy: false };
  const q = byId["im-bau"];
  check(!q.fits({ shore: 0, rot: 1, gruen: 1, bau: 0 }, ctx), "im-bau: needs 2 on a pad, or 5 or 10 together");
  for (let i = 0; i < 200; i++) {
    const w = World.create();
    const n = 2 + (i % 9);
    w.send({ type: "kommen", n });
    for (let k = 0; k < n; k++) w.send({ type: "huepf", from: "shore", to: k % 3 ? "rot" : "gruen" });
    if (!q.fits(w.state, ctx)) continue;
    const p = q.params(w.state, Math.random, ctx);
    const before = { ...w.state };
    for (const e of q.events(w.state, p)) check(w.send(e), "im-bau: its frogs can hop in");
    check(answerOf(q, w.state, p) === p.n && p.n >= 1 && w.state.bau === p.n, "im-bau: the answer is how many hopped in");
    check(p.both ? p.k === before.rot + before.gruen && w.state[p.pad] === 0 : p.n < p.k && p.k === before[p.pad], "im-bau: the number known before fits");
  }
}

const good = play(600, 0.95);
console.log("A child with 95 % right, 600 events at the pond:");
console.log("  sicher after event: " + S.skillsAt("teich").map(({ id }) => `${id} ${good.sureAt[id] ?? "–"}`).join(", "));
console.log("  events with \"Wie viele?\" per block of 20: " + good.blocks.map((b) => b.withCount).join(" "));
console.log("  first \"Verteil die Frösche\" at event " + good.sharedAt);
const short = good.lengths.filter((n) => n < RUN.min).length;
console.log(`  questions per event: ${Math.min(...good.lengths)} to ${Math.max(...good.lengths)}, fewer than ${RUN.min} in ${short} of ${good.lengths.length}`);
// Since 29.11. a run is filled up only with skills being practised, so short runs are fine (the main goal: as
// little play time as possible); an empty one is not (checked in play()).
for (const { id } of S.skillsAt("teich")) check(good.sureAt[id] !== undefined, `${id} never became sicher`);
// The first five events of 200 children (one child is too few: 5 of 5 at 90 % is luck).
const firsts = Array.from({ length: 200 }, (_, i) => play(5, 0.95, i + 1).blocks[0]);
const first = firsts.reduce((n, b) => n + b.withCount, 0) / firsts.reduce((n, b) => n + b.events, 0);
const late = good.blocks.slice(-5).reduce((n, b) => n + b.withCount, 0) / good.blocks.slice(-5).reduce((n, b) => n + b.events, 0);
check(first >= 0.85, `"Wie viele?" at first after ${Math.round(first * 100)} % of events, wanted almost all`);
check(late < 0.5 && late > 0, `"Wie viele?" late after ${Math.round(late * 100)} % of events, wanted rarer but not never`);

const weak = play(200, 0.6, 7);
console.log("A child with 60 % right, 200 events: " + S.report(weak.rec).filter((r) => S.skillsAt("teich").some((k) => k.id === r.id)).map((r) => `${r.id} ${r.stand}`).join(", "));
const lucky = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((seed) => S.isSure(play(100, 0.6, seed).rec, "zaehlen5")).length;
check(lucky <= 1, `a child with 60 % right is sicher in counting in ${lucky} of 10 plays`);

// The places: each links to exactly two others, both ways, and every place can be reached.
{
  for (const p of PLACES) {
    check(p.links.length === 2 && new Set(p.links).size === 2 && !p.links.includes(p.id), `${p.id} must link to two other places`);
    for (const l of p.links) check(placeById[l]?.links.includes(p.id), `${p.id} -> ${l} has no way back`);
  }
  const seen = new Set(["teich"]);
  const todo = ["teich"];
  while (todo.length) for (const l of placeById[todo.pop()].links) if (!seen.has(l)) seen.add(l), todo.push(l);
  check(seen.size === PLACES.length, "a place that cannot be reached from the pond");
  const { default: T } = await import("../public/offen/lang/de.js");
  for (const p of PLACES) check(T.places[p.id], `no name for ${p.id}`);
  for (const k of S.SKILLS) check(E.skills[k.id], `no parents' name for ${k.id}`);
}


// ---- Every skill of a newer place is in its place's list (tal.js).
for (const k of S.SKILLS) check(Tal.SKILLS_AT[k.places?.[0]] === undefined || Tal.SKILLS_AT[k.places[0]].includes(k.id), `${k.id} missing from its place's list`);

// ---- The stream (bach-welt.js): the child washes stones ashore, every question right after the stream brings
// its things, the answer read from the world, and what is built with it stays.
{
  const rnd = seeded(19);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Bach.SKILLS.every((k) => Tal.SKILLS_AT.bach.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("bach")) && E.skills[k]), "bach: its skills are not all listed in skills.js and the texts");
  for (const b of Object.keys(Bach.BILDER)) check(T.bach.malt[b], `bach: no text for the picture ${b}`);
  for (const k of ["wash", "laenger", "kurz", "lang", "schwerer", "ordnen", "hoeher", "wasser", "tower", "glass", "bau"]) check(T.bach[k], `bach: no text ${k}`);
  for (const f of Bach.FORMEN) check(T.bach.form[f] && T.bach.noch[f] && T.bach.names[f], `bach: no words for ${f}`);
  for (const d of Bach.DINGE) check(T.bach.things[d], `bach: no word for ${d}`);
  for (const k of ["steine", "stoecke2", "stoecke3", "dinge", "tuerme", "glaeser"]) check(T.bach.bringt[k], `bach: no text bringt.${k}`);
  for (const q of Bach.QUESTIONS) check(["tap", "reihe", "bauen"].includes(q.form), `bach: ${q.id} has no form`);
  const w0 = Bach.create();
  check(w0.send({ type: "bringen", sachen: [{ art: "stein", form: "kreis", dreh: 0, gross: false }] }) && !w0.send({ type: "bruecke", id: 1 }) && w0.send({ type: "damm", id: 1 }) && !w0.send({ type: "damm", id: 1 }), "bach: a stone goes into the dam once, not across the water");
  const round = (rec, world, right, asked = {}) => {
    const area = Bach.bereich(rec, rnd, now);
    if (area === "formen") for (const x of Bach.steine(rec, rnd, now)) check(world.send({ type: "bringen", sachen: [x] }), "bach: the stream cannot wash a stone ashore");
    const p = Bach.plan(rec, world.state, rnd, now, area);
    // One area per round: only questions of that area.
    check(p.steps.every((st) => st.plain || Bach.BEREICHE[area].skills.includes(st.skill)), `bach: ${p.steps.map((st) => st.id)} in a round of ${area}`);
    const nq = p.steps.filter((st) => !st.plain).length;
    check(nq >= 1 && nq <= 4, `bach: ${nq} questions in a round`);
    for (const st of p.steps) {
      if (st.plain) {
        // The owl builds the stones left on the bank into the wall.
        for (const e of st.events) check(world.send(e), `bach: the world refused ${e.type} (wall)`);
        check(!world.state.ufer.some((x) => x.art === "stein"), "bach: stones still on the bank after the wall");
        continue;
      }
      check(S.isOpen(rec, st.skill, now), `bach: ${st.skill} asked before it was open`);
      const from = world.state.id;
      for (const e of st.events) check(world.send(e), `bach: the world refused ${e.type}`);
      const s = world.state;
      check(JSON.stringify(Bach.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `bach: ${st.id} answer not read from the world`);
      const fresh = s.ufer.filter((x) => x.id >= from);
      if (st.id === "form") check(s.ufer.filter((x) => x.art === "stein" && x.form === st.p.form).length === 1, "bach: the shape lies on the bank once");
      if (st.id === "noch") check(fresh.length === 3 && s.ufer.filter((x) => x.art === "stein" && x.form === st.p.form).length === 1 && fresh.filter((x) => x.form === st.p.form).length === 1 && s.damm.includes(st.p.form) && fresh.some((x) => x.id === st.answer), "bach: one stone of the dam's shape among the new ones");
      if (st.id === "stock") {
        const [a, b] = fresh.map((x) => x.len);
        check(fresh.length === 2 && Math.abs(a - b) >= 2 && Math.max(a, b) <= 10, `bach: sticks ${a} and ${b}`);
      }
      if (st.id === "waage") check(fresh.length === 2 && fresh[0].ding !== fresh[1].ding, "bach: two different things");
      if (st.id === "bild") check(s.bild?.name === st.p.bild && st.answer.length === Bach.BILDER[st.p.bild].length && st.answer.every((id, i) => s.ufer.filter((x) => x.art === "stein" && x.form === Bach.BILDER[st.p.bild][i]).length === 1 && s.ufer.find((x) => x.id === id).form === Bach.BILDER[st.p.bild][i]), "bach: the picture's shapes lie on the bank, each once");
      if (st.id === "turm") check(fresh.length === 2 && fresh[0].h !== fresh[1].h, "bach: two towers of different heights");
      if (st.id === "glas") check(fresh.length === 2 && fresh[0].fill !== fresh[1].fill, "bach: two glasses with different water");
      const blume = s.blume;
      if (st.id === "ordnen") check(st.answer.length === 3 && st.answer.every((id, i) => !i || s.ufer.find((x) => x.id === id).len > s.ufer.find((x) => x.id === st.answer[i - 1]).len), "bach: the order of the sticks");
      S.answer(rec, st.skill, right(st), now);
      asked[st.skill] = (asked[st.skill] ?? 0) + 1;
      for (const e of st.after) check(world.send(e), `bach: the world refused ${e.type} after ${st.id}`);
      if (st.id === "stock") check(world.state.bruecke === Math.max(...fresh.map((x) => x.len)), "bach: the longer stick goes across the water");
      if (st.id === "waage") check(world.state.wippe && Bach.GEWICHT[world.state.wippe[Bach.tips(world.state.wippe)]] === Math.max(...fresh.map((x) => Bach.GEWICHT[x.ding])), "bach: the seesaw tips to the heavier");
      if (st.id === "bild") check(world.state.bild.teile.every((x) => x.drin), "bach: the picture is built");
      if (st.id === "turm") check(world.state.turm === Math.max(...fresh.map((x) => x.h)), "bach: the higher tower stands in the yard");
      if (st.id === "glas") check(world.state.blume === Math.min(Bach.BLUME, blume + Math.max(...fresh.map((x) => x.fill))), "bach: the fuller glass waters the flower");
      check(world.state.ufer.length <= 8, "bach: too much on the bank");
    }
    for (const e of p.end) check(world.send(e), "bach: the evening cannot come");
    check(!world.state.ufer.length, "bach: something still lies loose");
    return p;
  };
  for (let e = 0; e < 100; e++) {
    const fresh = S.valid(null);
    const p = round(fresh, Bach.create(), () => true);
    check(Bach.steine(S.valid(null), rnd).length === 2 && p.steps.filter((st) => !st.plain).length === 1 && p.steps[0].id === "form", `bach: a new child gets ${p.steps.map((s) => s.id)}`);
  }
  {
    // A new child after a few shapes: one shape or one stick per round, both areas come.
    const seen = new Set();
    for (let e = 0; e < 200; e++) {
      const rec = S.valid(null);
      S.answer(rec, "formen", true, now);
      const p = round(rec, Bach.create(), () => true);
      const qs = p.steps.filter((st) => !st.plain);
      check(qs.length === 1 && ["form", "stock"].includes(qs[0].id), `bach: an early child gets ${p.steps.map((s) => s.id)}`);
      seen.add(p.area);
    }
    check(seen.size === 2, "bach: an early child does not get both areas");
  }
  const rec = S.valid(null);
  const world = Bach.create(); // one visit: the dam, the bridge and the fence stay
  const sureAt = {};
  for (let r = 0; r < 500; r++) {
    round(rec, world, () => rnd() < 0.95);
    for (const k of Bach.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  console.log("The stream, a good child, sicher after round: " + Bach.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Bach.SKILLS) check(rec.skills[k]?.wasSure, `bach: ${k} never became sicher`);
}

// ---- The hare's house (hasenhaus-welt.js): one round is one day; every question right after the event that
// makes its state, the answer read from the world; the week row keeps the weather of each day.
{
  const rnd = seeded(23);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Haus.SKILLS.every((k) => Tal.SKILLS_AT.hasenhaus.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("hasenhaus")) && E.skills[k]), "hasenhaus: its skills are not all listed in skills.js and the texts");
  for (const k of ["sonne", "weiter", "jetzt", "danach", "gestern", "morgen", "wetter", "uhr", "stunde", "welcheUhr"]) check(T.hasenhaus[k], `hasenhaus: no text ${k}`);
  for (const t of Object.values(Haus.TUN)) check(T.hasenhaus.um[t], `hasenhaus: no clock sentence for ${t}`);
  for (const d of Haus.TAGE) check(T.hasenhaus.tage[d], `hasenhaus: no name for ${d}`);
  for (const z of Haus.ZEITEN) check(T.hasenhaus.zeiten[z] && T.hasenhaus.tun[Haus.TUN[z]], `hasenhaus: no words for ${z}`);
  for (const w of Haus.WETTER) check(T.hasenhaus.wetterName[w], `hasenhaus: no word for ${w}`);
  const w0 = Haus.create();
  check(!w0.send({ type: "auf" }) && w0.send({ type: "tag", wetter: "sonne" }) && w0.send({ type: "auf" }) && !w0.send({ type: "tag", wetter: "regen" }), "hasenhaus: a new day only at night");
  const round = (rec, world, right) => {
    check(world.send({ type: "tag", wetter: Haus.wetter(world.state, rnd) }) && world.send({ type: "auf" }), "hasenhaus: the day cannot begin");
    const p = Haus.plan(rec, world.state, rnd, now);
    check(p.steps.filter((s) => !s.plain).length >= 1 && p.steps.filter((s) => !s.plain).length <= 4, "hasenhaus: questions in a day");
    for (const st of p.steps) {
      for (const e of st.events) check(world.send(e), `hasenhaus: the world refused ${e.type}`);
      if (st.plain) continue;
      check(S.isOpen(rec, st.skill, now), `hasenhaus: ${st.skill} asked before it was open`);
      const s = world.state;
      check(Haus.byId[st.id].answer(s, st.p) === st.answer, `hasenhaus: ${st.id} answer not read from the world`);
      if (st.id === "jetzt") check(st.answer === Haus.ZEITEN[s.zeit], "hasenhaus: the time of day");
      if (st.id === "jetztSagt") check((st.answer === "ja") === (st.p.sagt === Haus.ZEITEN[s.zeit]) && T.hasenhaus.sagt[st.p.sagt], "hasenhaus: the owl's claim");
      if (st.id === "danach") check(st.answer === Haus.TUN[Haus.ZEITEN[s.zeit + 1]], "hasenhaus: what the hare does next");
      if (st.id === "gestern") check(s.zeit === 3 && st.answer >= 0 && st.answer <= 6 && Math.abs(st.answer - s.tag) === 1, "hasenhaus: yesterday or tomorrow in this week");
      if (st.id === "wetter") check(s.wetter[s.tag - 1] === st.answer && st.answer !== s.wetter[s.tag], "hasenhaus: yesterday's weather");
      if (st.id === "wochentag") check(st.answer !== s.tag, "hasenhaus: a day but today");
      if (st.id === "uhr") check(st.answer === s.stunde && Haus.STUNDEN[Haus.ZEITEN[s.zeit]].includes(s.stunde), "hasenhaus: the clock does not fit the time of day");
      if (st.form === "zahl" || st.form === "uhren") check(st.p.wahl.length === 3 && new Set(st.p.wahl).size === 3 && st.p.wahl.includes(st.answer), "hasenhaus: three hours to pick, the right one among them");
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `hasenhaus: the world refused ${e.type} after ${st.id}`);
      if (st.id === "uhrbild") check(world.state.stunde === st.answer, "hasenhaus: the clock does not show the hour asked for");
    }
    check(Haus.STUNDEN[Haus.ZEITEN[world.state.zeit]].includes(world.state.stunde), "hasenhaus: the clock at night");
    check(world.state.zeit === 3, "hasenhaus: the day does not end at night");
    return p;
  };
  for (let e = 0; e < 100; e++) {
    const p = round(S.valid(null), Haus.create(), () => true);
    const qs = p.steps.filter((s) => !s.plain);
    check(qs.length === 1 && qs[0].id === "jetzt", `hasenhaus: a new child gets ${qs.map((s) => s.id)}`);
  }
  const rec = S.valid(null);
  const world = Haus.create();
  const sureAt = {};
  for (let r = 0; r < 500; r++) {
    round(rec, world, () => rnd() < 0.95);
    for (const k of Haus.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  console.log("The hare's house, a good child, sicher after day: " + Haus.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Haus.SKILLS) check(rec.skills[k]?.wasSure, `hasenhaus: ${k} never became sicher`);
}

// ---- The playground (spielplatz-welt.js): a race to the slide against the owl; every question right after the
// event that makes its state, the answer read from the world; the child wins most races.
{
  const rnd = seeded(29);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Spiel.SKILLS.every((k) => Tal.SKILLS_AT.spielplatz.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("spielplatz")) && E.skills[k]), "spielplatz: its skills are not all listed in skills.js and the texts");
  for (const k of ["wuerfel", "schnell", "dran", "dranSchnell", "euleDran", "punkte", "punkteZu", "fingerAn", "finger", "wohin", "brauchst", "eulesagt", "mehr", "weniger", "gleich", "vorDir", "vorEule", "schaetzen", "etwa", "sind", "zuviel", "zuvielEule", "gewonnen", "verloren"]) check(T.spielplatz[k], `spielplatz: no text ${k}`);
  for (let n = 2; n <= 20; n++) {
    const z = Spiel.paar(n, 20, rnd);
    if (z) check(z.length === 2 && z[0] !== z[1] && z.every((x) => Spiel.SCHAETZ.includes(x)) && Math.max(Spiel.naeher(n, z) / n, n / Spiel.naeher(n, z)) <= 1.5, `spielplatz: the pair for ${n}`);
  }
  for (let n = 2; n <= 10; n++) check((Spiel.paar(n, 10, rnd) ?? []).every((x) => x <= 10), `spielplatz: a distance beyond the path of 10 for ${n}`);
  const w0 = Spiel.create();
  check(w0.send({ type: "start", ziel: 10 }) && !w0.send({ type: "ziehen" }) && w0.send({ type: "wuerfeln", augen: 3 }) && !w0.send({ type: "wuerfeln", augen: 2 }) && !w0.send({ type: "zeigen", n: 2 }) && w0.send({ type: "ziehen" }) && w0.state.kind === 3 && w0.state.dran === "eule", "spielplatz: one die at a time, the child hops, then the owl");
  check(w0.send({ type: "zeigen", n: 4 }) && w0.send({ type: "zu" }) && w0.send({ type: "ziehen" }) && w0.state.eule === 4 && w0.state.letzte.eule === 4 && !w0.state.finger, "spielplatz: the owl's roll with her fingers");
  const w1 = Spiel.create({ ...Spiel.empty(10), kind: 8 });
  check(w1.send({ type: "wuerfeln", augen: 3 }) && w1.send({ type: "ziehen" }) && w1.state.kind === 8 && w1.state.stehen === "kind" && !w1.state.sieger, "spielplatz: too much, the figure stays");
  const w2 = Spiel.create({ ...Spiel.empty(10), kind: 8 });
  check(w2.send({ type: "wuerfeln", augen: 2 }) && w2.send({ type: "ziehen" }) && w2.state.sieger === "kind" && !w2.send({ type: "wuerfeln", augen: 1 }) && w2.send({ type: "rutschen" }), "spielplatz: the exact number reaches the slide");
  let won = 0;
  let races = 0;
  const race = (rec, right) => {
    const world = Spiel.create();
    check(world.send({ type: "start", ziel: Spiel.zielFor(rec) }), "spielplatz: no race starts");
    const p = Spiel.plan(rec, world.state, rnd, now);
    const asked = p.steps.filter((s) => !s.plain);
    check(asked.length >= 1 && asked.length <= Spiel.MAX, `spielplatz: ${asked.length} questions in a race`);
    check(p.steps[0].id === "rollen" && p.steps[0].tap, "spielplatz: the race does not start with the child's roll");
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `spielplatz: the world refused ${e.type} (${st.id})`);
        continue;
      }
      check(S.isOpen(rec, st.skill, now), `spielplatz: ${st.skill} asked before it was open`);
      for (const e of st.events) check(world.send(e), `spielplatz: the world refused ${e.type}`);
      const s = world.state;
      check(Spiel.byId[st.id].answer(s, st.p) === st.answer, `spielplatz: ${st.id} answer not read from the world`);
      if (st.id === "wuerfel") check(s.wurf.zu === st.p.zu && st.answer >= 1 && st.answer <= 6, "spielplatz: the die");
      if (st.id === "wuerfelSagt") check(!s.wurf.zu && (st.answer === "ja") === (st.p.sagt === s.wurf.augen) && Math.abs(st.p.sagt - s.wurf.augen) <= 1, "spielplatz: the owl's claim about the die");
      if (st.id === "finger") check(s.finger.zu && st.answer === s.finger.n && s.dran === "eule", "spielplatz: the fingers are hidden when asked");
      if (st.id === "wohin") check(s.wurf.wer === "kind" && st.answer > s.kind && st.answer <= s.ziel, "spielplatz: where the child lands");
      if (st.id === "brauchst") check(s.ziel === 10 && st.answer === 10 - s.kind && st.answer <= 6, "spielplatz: the friend of ten");
      if (st.id === "eulesagt") check(Math.abs(st.p.sagt - s.eule) <= 1, "spielplatz: the owl's claim about her field");
      if (st.id === "mehr" || st.id === "weniger") check(Math.abs(s.letzte.kind - s.letzte.eule) >= 2, "spielplatz: comparing rolls that look alike");
      if (st.id === "abstand") check(st.answer >= 1 && st.answer <= 10, "spielplatz: the distance");
      if (st.id === "schaetzen") check(st.p.zahlen.includes(st.answer) && Math.max(st.answer / (s.ziel - s.kind), (s.ziel - s.kind) / st.answer) <= 1.5, `spielplatz: ${st.answer} is not near ${s.ziel - s.kind}`);
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `spielplatz: the world refused ${e.type} after ${st.id}`);
    }
    check(world.state.sieger && !world.state.wurf && !world.state.finger, "spielplatz: the race ends without a winner");
    for (const e of p.end) check(world.send(e), "spielplatz: the winner cannot slide");
    races++;
    if (world.state.sieger === "kind") won++;
    return p;
  };
  for (let e = 0; e < 100; e++) {
    const fresh = S.valid(null);
    const p = race(fresh, () => true);
    const asked = p.steps.filter((s) => !s.plain);
    check(asked.every((s) => s.id === "wuerfel" && !s.p.zu && s.answer <= 3), `spielplatz: a new child gets ${asked.map((s) => s.id)}`);
  }
  const rec = S.valid(null);
  for (const id of ["reihe10", "fuenfer"]) for (let i = 0; i < 8; i++) S.answer(rec, id, true, now);
  const sureAt = {};
  const per = [];
  for (let r = 0; r < 300; r++) {
    const p = race(rec, () => rnd() < 0.95);
    per.push(p.steps.filter((s) => !s.plain).length);
    for (const k of Spiel.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  const kinds = new Set();
  const again = S.valid(null);
  for (const id of ["reihe10", "fuenfer", "zaehlen5"]) for (let i = 0; i < 8; i++) S.answer(again, id, true, now);
  for (let r = 0; r < 60; r++) race(again, () => true).steps.forEach((s) => kinds.add(s.id));
  for (const id of ["wuerfel", "finger", "wohin", "eulesagt", "mehr", "abstand", "schaetzen"]) check(kinds.has(id), `spielplatz: ${id} never asked in a race`);
  console.log(`The playground, a good child, sicher after race: ${Spiel.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", ")}; questions per race ${(per.reduce((a, b) => a + b, 0) / per.length).toFixed(1)}; the child won ${won} of ${races} races`);
  for (const k of Spiel.SKILLS) check(rec.skills[k]?.wasSure, `spielplatz: ${k} never became sicher`);
  check(won >= races * 0.7, `spielplatz: the child won only ${won} of ${races} races`);
}

// ---- The workshop (werkstatt-welt.js): the box opens, every question right after the event that makes its
// state, the answer read from the world; what the child paints is put right by the mouse.
{
  const rnd = seeded(31);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Werk.SKILLS.every((k) => Tal.SKILLS_AT.werkstatt.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("werkstatt")) && E.skills[k]), "werkstatt: its skills are not all listed in skills.js and the texts");
  for (const k of ["kiste", "rampe", "kippen", "malt", "nach", "gleich", "falter", "haelfte", "falten"]) check(T.werkstatt[k], `werkstatt: no text ${k}`);
  for (const d of Werk.DINGE) check(T.werkstatt.namen[d] && T.werkstatt.dinge[d], `werkstatt: no words for ${d}`);
  const w0 = Werk.create();
  check(w0.send({ type: "auspacken", dinge: ["kugel", "wuerfel"] }) && w0.send({ type: "kippen" }) && w0.state.bank.join() === "wuerfel" && !w0.send({ type: "kippen" }), "werkstatt: the ball rolls, the cube stays");
  check(!w0.send({ type: "falter", cols: 4, rows: 3, felder: "100000000000" }), "werkstatt: a butterfly is symmetric");
  // The box mixes all three solids from the first round on: every pair comes (29.11.: it only ever brought the ball
  // and the cube at first).
  const pairs = new Set(Array.from({ length: 60 }, () => [...Werk.kiste(S.valid(null), rnd)].sort().join("+")));
  check(pairs.size === 3, `werkstatt: the first boxes bring only ${[...pairs]}`);
  const round = (rec, right) => {
    const world = Werk.create();
    check(world.send({ type: "auspacken", dinge: Werk.kiste(rec, rnd) }), "werkstatt: the box cannot open");
    const p = Werk.plan(rec, world.state, rnd, now);
    check(p.steps.length >= 1 && p.steps.length <= 3, `werkstatt: ${p.steps.map((s) => s.id)} in a round`);
    for (const st of p.steps) {
      check(S.isOpen(rec, st.skill, now), `werkstatt: ${st.skill} asked before it was open`);
      for (const e of st.events) check(world.send(e), `werkstatt: the world refused ${e.type}`);
      const s = world.state;
      check(Werk.byId[st.id].answer(s, st.p) === st.answer, `werkstatt: ${st.id} answer not read from the world`);
      if (st.id === "kippen") check(!Werk.ROLLT[st.answer] && s.bank.filter((d) => !Werk.ROLLT[d]).length === 1, "werkstatt: one thing stays");
      if (st.id === "name") check(s.bank.includes(st.answer), "werkstatt: the solid is on the bench");
      if (st.id === "bild") check(st.p.bilder.filter((b) => b === st.answer).length === 1 && st.p.bilder.length === 3 && new Set(st.p.bilder).size === 3, "werkstatt: one picture exactly the same");
      if (st.id === "falter") check(st.answer.includes("1") && s.falter.rechts === "0".repeat(st.answer.length), "werkstatt: the right half to paint");
      // The child paints: right, or one cell off.
      const ok = right(st);
      const target = ok ? st.answer : (st.answer[0] === "1" ? "0" : "1") + st.answer.slice(1);
      if (st.id === "nachmalen") for (let i = 0; i < target.length; i++) if (target[i] === "1") world.send({ type: "setzen", i });
      if (st.id === "nachmalen") check((world.state.kopie === st.answer) === ok, "werkstatt: the copy");
      S.answer(rec, st.skill, ok, now);
      for (const e of st.after) check(world.send(e), `werkstatt: the world refused ${e.type} after ${st.id}`);
      if (st.id === "nachmalen") check(world.state.kopie === world.state.vorlage.felder, "werkstatt: the mouse puts the copy right");
      if (st.id === "falter") check(world.state.falter.rechts === Werk.gespiegelt(world.state.falter), "werkstatt: the mouse puts the butterfly right");
    }
    for (const e of p.end) check(world.send(e), "werkstatt: the evening cannot come");
    return p;
  };
  for (let e = 0; e < 100; e++) {
    const p = round(S.valid(null), () => true);
    check(p.steps.length === 1 && p.steps[0].id === "name", `werkstatt: a new child gets ${p.steps.map((s) => s.id)}`);
  }
  const rec = S.valid(null);
  const sureAt = {};
  for (let r = 0; r < 600; r++) {
    round(rec, () => rnd() < 0.95);
    for (const k of Werk.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  console.log("The workshop, a good child, sicher after round: " + Werk.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Werk.SKILLS) check(rec.skills[k]?.wasSure, `werkstatt: ${k} never became sicher`);
}

// ---- The edge of the wood with the nests (waldrand-welt.js): a simulated world, every question right after the
// event that makes its state, the answer read from the world.
{
  const rnd = seeded(13);
  const { default: T } = await import("../public/offen/lang/de.js");
  const now = Date.now();
  for (const q of Wald.QUESTIONS) check(["ding", "nest", "drin", "klang", "nach"].includes(q.form), `waldrand: ${q.id} has no form`);
  check(Wald.SKILLS.every((k) => Tal.SKILLS_AT.waldrand.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("waldrand")) && E.skills[k]), "waldrand: its skills are not all listed in skills.js and the texts");
  for (const k of ["korb", "next", "dann", "luecke", "wind", "vogel", "kuckuck", "passt", "hoer", "jetzt", "nachHoer", "nach"]) check(T.waldrand[k], `waldrand: no text ${k}`);
  for (const d of Wald.KLAENGE) check(T.waldrand.klaenge[d], `waldrand: no word for ${d}`);
  const w0 = Wald.create();
  check(!w0.send({ type: "abholen" }), "waldrand: no garland, no bird");
  check(w0.send({ type: "anfangen", muster: ["rot", "blau"] }) && w0.send({ type: "haengen", ding: "rot" }) && w0.send({ type: "nest", zeichen: "rot" }) && !w0.send({ type: "nest", zeichen: "rot" }), "waldrand: one nest per kind");
  /** One round, played as the screen plays it; `right` says how the child answers. Returns the plan. */
  const round = (rec, world, right, asked = {}) => {
    const p = Wald.plan(rec, world.state, rnd, now);
    for (const e of p.before) check(world.send(e), `waldrand: the world refused ${e.type} before the round`);
    check(p.taps >= 4 && p.taps <= Wald.LAENGE - 2, `waldrand: ${p.taps} taps`);
    for (let i = 0; i < p.taps; i++) check(world.send({ type: "haengen", ding: Wald.nth(world.state.muster, i) }), "waldrand: a tap cannot hang");
    check(p.steps.length >= 1 && p.steps.length <= 5, `waldrand: ${p.steps.length} questions in a round`);
    for (const st of p.steps) {
      check(S.isOpen(rec, st.skill, now), `waldrand: ${st.skill} asked before it was open`);
      for (const e of st.events) check(world.send(e), `waldrand: the world refused ${e.type}`);
      const s = world.state;
      const q = Wald.byId[st.id];
      check(q.answer(s, st.p) === st.answer, `waldrand: ${st.id} answer not read from the world`);
      if (st.id === "naechstes") check(st.answer === Wald.nth(s.muster, s.girlande.length), "waldrand: the next thing does not continue the pattern");
      if (st.id === "luecke") check(s.girlande.includes(null) && st.p.at >= 2, "waldrand: no gap after the wind");
      if (st.id === "nest") check(s.vogel && s.nester[st.answer].zeichen === s.vogel && (st.skill === "regel") === !s.nester[st.answer].schild, "waldrand: the bird's nest does not match");
      if (st.id === "kuckuck") {
        const n = s.nester[st.p.nest];
        check(!n.schild && n.drin.filter((d) => d !== n.zeichen).length === 1 && n.drin[st.answer] !== n.zeichen && n.drin.length >= 3, "waldrand: the cuckoo's thing is not the only odd one");
      }
      if (st.id === "takt") check(s.takt.schlaege.length >= 2 * s.takt.muster.length && s.takt.schlaege.every((d, i) => d === Wald.nth(s.takt.muster, i)) && st.answer === Wald.nth(s.takt.muster, s.takt.schlaege.length), "waldrand: the rhythm is not heard twice before the question");
      if (st.id === "nachmachen") check(s.takt.schlaege.length === 4 && new Set(s.takt.schlaege).size === 2, "waldrand: four beats of both sounds to clap back");
      S.answer(rec, st.skill, right(st), now);
      asked[st.skill] = (asked[st.skill] ?? 0) + 1;
      for (const e of st.after) check(world.send(e), `waldrand: the world refused ${e.type} after ${st.id}`);
    }
    for (const e of p.end) check(world.send(e), "waldrand: the round cannot end");
    check(world.state.nester.every((n) => n.drin.length <= Wald.VOLL), "waldrand: a nest overflows");
    check(world.state.takt === null, "waldrand: the rhythm goes on after the round");
    return p;
  };
  for (let e = 0; e < 100; e++) {
    const fresh = S.valid(null);
    const p = round(fresh, Wald.create(), () => true);
    check(p.steps.length === 2 && p.steps.every((st) => ["muster2", "sortieren"].includes(st.skill)), `waldrand: a new child gets ${p.steps.map((s) => s.id)}`);
    check(Wald.kinds(p.before[0].muster).length === 2 && p.before[0].muster.length === 2, "waldrand: a new child starts with more than AB");
  }
  const rec = S.valid(null);
  const world = Wald.create();
  const sureAt = {};
  const asked = Object.fromEntries(Wald.SKILLS.map((k) => [k, [0, 0, 0]]));
  for (let r = 0; r < 500; r++) {
    const stands = Object.fromEntries(Wald.SKILLS.map((k) => [k, S.stand(rec, k, now)]));
    const got = {};
    round(rec, world, () => rnd() < 0.95, got);
    for (const k of Wald.SKILLS) {
      const at = ["neu", "uebt", "wackelt"].includes(stands[k]) ? 0 : stands[k] === "zu" ? 1 : 2;
      if (S.isOpen(rec, k, now) && at !== 1) (asked[k][at] ??= 0), (asked[k][at] += got[k] ?? 0), (asked[k][at + 1] = (asked[k][at + 1] ?? 0));
      if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
    }
  }
  console.log("The edge of the wood, a good child, sicher after round: " + Wald.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", ") + `; nests ${world.state.nester.length}`);
  for (const k of Wald.SKILLS) check(rec.skills[k]?.wasSure, `waldrand: ${k} never became sicher`);
}

// ---- The hill with the puddle (huegel-welt.js): the child places the animals, every question right after the
// event that makes its state, the answer read from the world.
{
  const rnd = seeded(17);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Huegel.SKILLS.every((k) => Tal.SKILLS_AT.huegel.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("huegel")) && E.skills[k]), "huegel: its skills are not all listed in skills.js and the texts");
  for (const k of ["sit", "huepft", "wind", "schau", "spiegel", "weg"]) check(T.huegel[k], `huegel: no text ${k}`);
  for (const p of Huegel.PLAETZE) check(T.huegel.at[p] && T.huegel.to[p], `huegel: no words for ${p}`);
  const w0 = Huegel.create();
  check(w0.send({ type: "ankommen", arten: ["hase", "maus"] }) && w0.send({ type: "setzen", art: "hase", platz: "auf" }) && !w0.send({ type: "setzen", art: "maus", platz: "auf" }), "huegel: one animal per place");
  check(!w0.send({ type: "weglaufen", art: "hase" }), "huegel: running away only behind the cloud");
  const round = (rec, right, asked = {}) => {
    const world = Huegel.create();
    const arten = Huegel.arten(rec, rnd);
    check(world.send({ type: "ankommen", arten }), "huegel: the animals cannot come");
    // The child places them somewhere.
    for (const art of arten) check(world.send({ type: "setzen", art, platz: Huegel.shuffled(rnd, Huegel.frei(world.state))[0] }), "huegel: no free place");
    const p = Huegel.plan(rec, world.state, rnd, now);
    check(p.steps.length >= 1 && p.steps.length <= 5, `huegel: ${p.steps.length} questions in a round`);
    for (const st of p.steps) {
      check(S.isOpen(rec, st.skill, now), `huegel: ${st.skill} asked before it was open`);
      for (const e of st.events) check(world.send(e), `huegel: the world refused ${e.type}`);
      const s = world.state;
      check(Huegel.byId[st.id].answer(s, st.p) === st.answer, `huegel: ${st.id} answer not read from the world`);
      if (st.id === "wer") check(Huegel.auf(s, st.p.platz) === st.answer && Huegel.lageSkill(st.p.platz) === st.skill, "huegel: who sits there");
      if (st.id === "setz") check(!Huegel.auf(s, st.answer), "huegel: the place to set onto is taken");
      if (st.id === "spiegel") check(s.spiegel && s.spiegel.statt !== s.spiegel.art && Huegel.auf(s, st.answer) === s.spiegel.art, "huegel: the changed place in the mirror");
      if (st.id === "weg") check(s.weg?.art === st.answer && !s.wolke && Huegel.sitzen(s).length >= 2, "huegel: who ran away");
      S.answer(rec, st.skill, right(st), now);
      asked[st.skill] = (asked[st.skill] ?? 0) + 1;
      for (const e of st.after) check(world.send(e), `huegel: the world refused ${e.type} after ${st.id}`);
      check(!world.state.spiegel && !world.state.wolke && !world.state.weg, `huegel: ${st.id} leaves the hill changed`);
    }
    for (const e of p.end) check(world.send(e), "huegel: the evening cannot come");
    return { p, arten };
  };
  for (let e = 0; e < 100; e++) {
    const fresh = S.valid(null);
    const { p, arten } = round(fresh, () => true);
    check(arten.length === 2 && p.steps.length <= 2 && p.steps[0].id === "wer" && p.steps[0].skill === "lage1", `huegel: a new child gets ${p.steps.map((s) => s.id)}`);
  }
  const rec = S.valid(null);
  const sureAt = {};
  for (let r = 0; r < 500; r++) {
    round(rec, () => rnd() < 0.95);
    for (const k of Huegel.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  console.log("The hill, a good child, sicher after round: " + Huegel.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Huegel.SKILLS) check(rec.skills[k]?.wasSure, `huegel: ${k} never became sicher`);
}

// ---- The meadow (wiese-welt.js): a simulated world with its own question catalogue and run.
{
  const rnd = seeded(11);
  const now = Date.now();
  // The catalogue: every question has a run position, a text, and skills of the meadow.
  const inRun = new Set(Wiese.RUN.positions.flatMap((p) => p.questions));
  for (const q of Wiese.QUESTIONS) {
    check(inRun.has(q.id), `wiese: ${q.id} fits no position of the run`);
    check(q.skills.every((k) => Wiese.SKILLS.includes(k)), `wiese: ${q.id} counts for a skill of another place`);
  }
  check(Wiese.SKILLS.every((k) => Tal.SKILLS_AT.wiese.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("wiese"))), "wiese: its skills are not all listed in skills.js");
  // The world refuses what cannot happen.
  const w0 = Wiese.create();
  check(!w0.send({ type: "landen", farbe: "gelb", stein: 1 }), "wiese: a butterfly landed on a stone that does not lie yet");
  check(!w0.send({ type: "kriechen", n: 1 }), "wiese: the snail crawled without being on the path");
  for (let i = 0; i < 5; i++) w0.send({ type: "legen" });
  check(!w0.send({ type: "legen" }), "wiese: a sixth stone on a path of five");
  check(w0.send({ type: "schnecke", stein: 4 }) && !w0.send({ type: "kriechen", n: 2 }), "wiese: the snail crawled past the end of the path");

  /** Play one run on the world the way the screen does; checks the rule: event, then question, answer from the world. */
  const play = (rec, world, right = () => true) => {
    const p = Wiese.plan(rec, world.state, rnd, now);
    for (const e of p.before) check(world.send(e), "wiese: the path could not grow");
    for (let i = 0; i < p.lay; i++) check(world.send({ type: "legen" }), "wiese: a stone could not be laid");
    check(world.state.gelegt === world.state.laenge, "wiese: the path is not whole after the free action");
    for (const st of p.steps) {
      check(S.isOpen(rec, st.skill, now), `wiese: ${st.skill} asked before it was open`);
      check(st.events.length > 0 || st.position === "reihe", `wiese: ${st.id} comes without an event before it`);
      for (const e of st.events) check(world.send(e), `wiese: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      const q = Wiese.byId[st.id];
      check(JSON.stringify(q.answer(s, st.p)) === JSON.stringify(st.answer), `wiese: ${st.id} answer not read from the world`);
      if (st.id === "nach") check(st.answer === st.p.at + 1 && s.falter.some((f) => f.deckt && f.stein === st.answer), "wiese: the hidden number is not the one after");
      if (st.id === "vor") check(st.answer === st.p.at - 1 && s.falter.some((f) => f.deckt && f.stein === st.answer), "wiese: the hidden number is not the one before");
      if (st.id === "zwischen") check(st.answer === st.p.a + 1 && st.answer === st.p.b - 1, "wiese: the hidden number is not between");
      if (st.form === "number") check(st.answer >= 1 && st.answer <= s.gelegt && (st.answer > 10) === (st.skill === "reihe20") || st.skill === "stein", `wiese: ${st.answer} for ${st.skill}`);
      if (st.form === "igel") check(s.reihe.includes(st.answer), "wiese: the child asked for is not in the line");
      if (st.id === "reihe-wievielte") check(s.reihe.at(st.answer - 1) === st.p.ding, "wiese: the place in the line is wrong");
      for (const e of st.after) check(world.send(e), `wiese: the event ${e.type} after ${st.id} cannot happen`);
      if (st.id.startsWith("schnecke")) check(world.state.schnecke === st.answer, "wiese: the snail did not arrive where the answer said");
      S.answer(rec, st.skill, right(st), now);
    }
    for (const e of p.end) world.send(e);
    return p;
  };
  // A new child: 3 to 5 questions, only open skills: finding a number and first-second-last.
  for (let e = 0; e < 200; e++) {
    const fresh = S.valid(null);
    const p = play(fresh, Wiese.create(), () => true);
    check(p.steps.length >= Wiese.MIN_Q && p.steps.length <= Wiese.MAX_Q, `wiese: ${p.steps.length} questions for a new child`);
    check(p.start === "legen" && p.lay === 5, "wiese: a new child does not lay a path of five");
  }
  // A good child, the path kept between runs: every skill becomes sicher, the path grows to 20.
  const rec = S.valid(null);
  const world = Wiese.create();
  const sureAt = {};
  const asked = {}; // per skill: [runs while practised, questions then, runs while sicher, questions then]
  for (let e = 0; e < 500; e++) {
    const stands = Object.fromEntries(Wiese.SKILLS.map((k) => [k, S.stand(rec, k, now)]));
    const p = play(rec, world, () => rnd() < 0.95);
    check(p.steps.length >= 1 && p.steps.length <= Wiese.MAX_Q, `wiese: ${p.steps.length} questions in one run`);
    for (const k of Wiese.SKILLS) {
      const a = (asked[k] ??= [0, 0, 0, 0]);
      const n = p.steps.filter((st) => st.skill === k).length;
      if (["uebt", "neu", "wackelt"].includes(stands[k])) (a[0]++, (a[1] += n));
      else if (stands[k] === "sicher") (a[2]++, (a[3] += n));
      if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = e + 1;
    }
  }
  console.log("The meadow, a good child, sicher after run: " + Wiese.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", ") + `; path ${world.state.laenge}`);
  for (const k of Wiese.SKILLS) check(rec.skills[k]?.wasSure, `wiese: ${k} never became sicher`);
  check(world.state.laenge === 20, "wiese: the path did not grow to 20");
  const rate = (a, i) => (a.at(i) ? a.at(i + 1) / a.at(i) : 0);
  console.log("Questions per run while practised / once sicher: " + Wiese.SKILLS.map((k) => `${k} ${rate(asked[k], 0).toFixed(2)}/${rate(asked[k], 2).toFixed(2)}`).join(", "));
  for (const k of Wiese.SKILLS) {
    const a = asked[k];
    if (a.at(0) >= 5 && a.at(2) >= 20) check(rate(a, 2) < rate(a, 0), `wiese: ${k} does not come rarer once sicher`);
    if (a.at(2) >= 20) check(a.at(3) > 0, `wiese: ${k} never comes back once sicher`);
  }
}

// ---- The garden (garten-welt.js): a loop of steering to a carrot and guessing where the mole comes out.
{
  const rnd = seeded(13);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check([...Garten.QUESTIONS, ...Garten.STORY].every((q) => Garten.SKILLS.includes(q.skill)), "garten: a question counts for a skill of another place");
  check(Garten.SKILLS.every((k) => Tal.SKILLS_AT.garten.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("garten")) && E.skills[k]), "garten: its skills are not all listed in skills.js and the texts");
  // The world refuses what cannot happen.
  const w0 = Garten.create();
  check(w0.state.n === 4, "garten: the garden is not 4 × 4");
  check(!w0.send({ type: "graben", dir: "hoch" }), "garten: the mole dug before he came");
  check(w0.send({ type: "auftauchen", x: 0, y: 0 }) && !w0.send({ type: "graben", dir: "links" }), "garten: the mole dug out of the garden");
  check(!w0.send({ type: "wachsen", x: 0, y: 0 }), "garten: a carrot grew under the mole");
  check(w0.send({ type: "wachsen", x: 1, y: 0 }) && !w0.send({ type: "wachsen", x: 2, y: 0 }), "garten: two carrots at once");
  check(!w0.send({ type: "fressen" }), "garten: the mole ate a carrot he is not at");
  check(w0.send({ type: "graben", dir: "rechts" }) && w0.send({ type: "fressen" }) && !w0.state.karotte, "garten: the mole could not eat the carrot he reached");
  check(w0.send({ type: "zettel", pfeile: ["links", "links", "runter"] }) && w0.send({ type: "ablaufen" }) && Garten.key(w0.state.maul) === "0,1", "garten: a bump at the edge is not a step");
  check(w0.send({ type: "weglegen" }) && w0.send({ type: "saeen", x: 0, y: 2 }) && w0.send({ type: "graben", dir: "runter" }) && !w0.send({ type: "fressen" }), "garten: the mole ate a seed");
  check(w0.send({ type: "spriessen" }) && w0.send({ type: "spriessen" }) && !w0.send({ type: "spriessen" }) && w0.send({ type: "fressen" }), "garten: the carrot does not grow in three steps");

  const firstSeen = {};
  /** One loop the way the screen plays it: a carrot, steering there by the shortest way, then the guesses. */
  const loop = (rec, world, right = () => true) => {
    for (const e of Garten.start(world.state)) check(world.send(e), "garten: the mole cannot come up");
    const c = Garten.carrot(rec, world.state, rnd);
    const d = Garten.dist(c, world.state.maul);
    const early = !rec.skills.pfeil?.wasSure && (rec.skills.pfeil ? rec.skills.pfeil.right + rec.skills.pfeil.wrong : 0) < 10;
    check(d >= 1 && d <= (early ? 2 : 5), `garten: the carrot grows ${d} beds from the mole`);
    const grows = Garten.story(rec, world.state, c, rnd, now);
    if (grows) {
      // The carrot grows where the child sees it: seed, sprout, carrot, and a question about before and after.
      check(S.isOpen(rec, "vorher", now), "garten: vorher asked before it was open");
      for (const e of grows.events) check(world.send(e), `garten: the event ${e.type} before ${grows.id} cannot happen`);
      check(JSON.stringify(Garten.byId[grows.id].answer(world.state)) === JSON.stringify(grows.answer), `garten: ${grows.id} answer not read from the world`);
      if (grows.form === "pic") check(Garten.STUFEN.indexOf(grows.answer) === world.state.stufe - 1 + (grows.id === "danach" ? 1 : -1), `garten: ${grows.id} is not the step before or after`);
      for (const e of grows.after) check(world.send(e), `garten: the event ${e.type} after ${grows.id} cannot happen`);
      check(world.state.stufe === 3, "garten: the carrot did not grow up");
      S.answer(rec, grows.skill, right(grows), now);
    } else check(world.send(c), "garten: the carrot cannot grow");
    for (const st of Garten.first(rec, world.state, rnd, now)) {
      const goal = Garten.key(world.state.karotte);
      check(S.isOpen(rec, st.skill, now), `garten: ${st.skill} asked before it was open`);
      for (const e of st.events) check(world.send(e), `garten: the event ${e.type} before ${st.id} cannot happen`);
      check(JSON.stringify(Garten.byId[st.id].answer(world.state)) === JSON.stringify(st.answer), `garten: ${st.id} answer not read from the world`);
      for (const e of st.after) check(world.send(e), `garten: the event ${e.type} after ${st.id} cannot happen`);
      if (st.id === "trifft") {
        (firstSeen[st.answer] = (firstSeen[st.answer] ?? 0) + 1);
        check((st.answer === "ja") === !world.state.karotte && (st.answer === "nein" || Garten.key(world.state.maul) === goal), "garten: hit or miss is not what happened");
      }
      S.answer(rec, st.skill, right(st), now);
    }
    const told = grows ? [grows] : [];
    if (!world.state.karotte) return told;
    const steps0 = Garten.dist(world.state.maul, world.state.karotte);
    while (Garten.key(world.state.maul) !== Garten.key(world.state.karotte)) {
      const m = world.state.maul;
      const k = world.state.karotte;
      check(world.send({ type: "graben", dir: k.x > m.x ? "rechts" : k.x < m.x ? "links" : k.y > m.y ? "runter" : "hoch" }), "garten: steering failed");
    }
    check(world.state.spur.length === steps0, "garten: the trail does not hold the steered steps");
    check(world.send({ type: "fressen" }), "garten: the mole could not eat the carrot");
    const steps = Garten.guesses(rec, world.state, rnd, now);
    check(steps.length >= 1 && steps.length <= 2, `garten: ${steps.length} guesses after steering`);
    for (const st of steps) {
      check(S.isOpen(rec, st.skill, now), `garten: ${st.skill} asked before it was open`);
      const from = Garten.key(world.state.maul);
      for (const e of st.events) check(world.send(e), `garten: the event ${e.type} before ${st.id} cannot happen`);
      check(Garten.byId[st.id].answer(world.state) === st.answer, `garten: ${st.id} answer not read from the world`);
      check(st.answer !== from, "garten: the plan ends where the mole is");
      if (st.skill === "pfeil") check(world.state.zettel.length === 1, "garten: one arrow is not one arrow");
      for (const e of st.after) check(world.send(e), `garten: the event ${e.type} after ${st.id} cannot happen`);
      check(Garten.key(world.state.maul) === st.answer, "garten: the mole did not come out where the answer said");
      S.answer(rec, st.skill, right(st), now);
    }
    return [...told, ...steps];
  };
  for (let e = 0; e < 200; e++) {
    const fresh = S.valid(null);
    check(loop(fresh, Garten.create()).every((st) => st.skill !== "pfeilweg"), "garten: a new child gets a way of arrows");
  }
  const rec = S.valid(null);
  const world = Garten.create();
  const sureAt = {};
  const asked = {};
  for (let e = 0; e < 600; e++) {
    const stands = Object.fromEntries(Garten.SKILLS.map((k) => [k, S.stand(rec, k, now)]));
    const steps = loop(rec, world, () => rnd() < 0.95);
    for (const k of Garten.SKILLS) {
      const a = (asked[k] ??= [0, 0, 0, 0]);
      const n = steps.filter((st) => st.skill === k).length;
      if (["uebt", "neu", "wackelt"].includes(stands[k])) (a[0]++, (a[1] += n));
      else if (stands[k] === "sicher") (a[2]++, (a[3] += n));
      if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = e + 1;
    }
  }
  check((firstSeen.ja ?? 0) > 20 && (firstSeen.nein ?? 0) > 20, `garten: hit ${firstSeen.ja} and miss ${firstSeen.nein} not both common`);
  console.log("The garden, a good child, sicher after loop: " + Garten.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Garten.SKILLS) check(rec.skills[k]?.wasSure, `garten: ${k} never became sicher`);
  const rate = (a, i) => (a.at(i) ? a.at(i + 1) / a.at(i) : 0);
  console.log("Guesses per loop while practised / once sicher: " + Garten.SKILLS.map((k) => `${k} ${rate(asked[k], 0).toFixed(2)}/${rate(asked[k], 2).toFixed(2)}`).join(", "));
  for (const k of Garten.SKILLS) {
    const a = asked[k];
    if (a.at(0) >= 5 && a.at(2) >= 20) check(rate(a, 2) < rate(a, 0), `garten: ${k} does not come rarer once sicher`);
    if (a.at(2) >= 20) check(a.at(3) > 0, `garten: ${k} never comes back once sicher`);
  }
}

// ---- The hut (huette-welt.js): a ladder race against the owl out of a ball machine; every question right after the
// event that makes its state, the answer read from the world; the chance is honest, the child wins most races.
{
  const rnd = seeded(17);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Huette.SKILLS.every((k) => Tal.SKILLS_AT.huette.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("huette")) && E.skills[k]), "huette: its skills are not all listed in skills.js and the texts");
  check(Huette.QUESTIONS.every((q) => S.SKILLS.some((d) => d.id === q.skill) && E.skills[q.skill]), "huette: a question counts for a skill that does not exist");
  for (const k of ["draw", "farben", "regelDu", "regelEule", "regelFenster", "gelb", "etwa", "etwaKarte", "sind", "nimm", "eher", "wer", "chanceDu", "chanceEule", "kann", "sicher", "kannDu", "kannEule", "sicherDu", "sicherEule", "brauchst", "gleich", "meiste", "gewonnen", "verloren", "leiter", "fenster"]) check(T.huette[k], `huette: no text ${k}`);
  // The world refuses what cannot happen.
  const w0 = Huette.create();
  check(!w0.send({ type: "ziehen", farbe: "rot" }), "huette: a ball came out of the empty machine");
  check(!w0.send({ type: "einfuellen", kugeln: { rot: 1, blau: 1 }, ziel: 2 }), "huette: a race nobody can win");
  check(!w0.send({ type: "einfuellen", kugeln: { rot: 9, blau: 7 }, ziel: 3 }), "huette: too many balls in the machine");
  check(w0.send({ type: "einfuellen", kugeln: { rot: 3, blau: 1, gelb: 1 }, ziel: 2 }) && !w0.send({ type: "einfuellen", kugeln: { rot: 2 }, ziel: 2 }), "huette: balls poured into a machine that is not empty");
  check(!w0.send({ type: "ziehen", farbe: "rot" }), "huette: a ball came out before the colours were chosen");
  check(!w0.send({ type: "waehlen", farbe: "gelb" }) && w0.send({ type: "waehlen", farbe: "rot" }) && w0.state.farben.eule === "blau", "huette: the child takes red, the owl blue");
  check(Huette.chance(w0.state) === 1 && Huette.byId.kannGewinnen.answer(w0.state, { wer: "eule" }) === "nein", "huette: the owl with one blue ball cannot fill two rungs");
  check(w0.send({ type: "ziehen", farbe: "gelb" }) && !w0.state.sieger && w0.state.brett.gelb === 1 && !w0.send({ type: "ziehen", farbe: "gelb" }), "huette: a yellow ball is nobody's");
  check(!w0.send({ type: "leeren" }), "huette: the race was cleared before anyone won");
  check(w0.send({ type: "ziehen", farbe: "rot" }) && w0.send({ type: "ziehen", farbe: "rot" }) && w0.state.sieger === "kind" && !w0.send({ type: "ziehen", farbe: "rot" }), "huette: two red rungs, the child is at the window");
  check(w0.send({ type: "leeren" }) && !Huette.total(w0.state.glas) && !Huette.total(w0.state.brett), "huette: machine and ladders were not emptied");
  // The chance is exact: one red and one blue left, each needs one: even.
  const half = { ...Huette.empty(), ziel: 2, glas: { rot: 1, blau: 1, gelb: 3 }, brett: { rot: 1, blau: 1, gelb: 0 }, farben: { kind: "rot", eule: "blau" } };
  check(Math.abs(Huette.chance(half) - 0.5) < 1e-9, "huette: the chance of an even race is not one half");
  // The draws are by chance, by how many of each colour are inside.
  const drawn = { rot: 0, blau: 0, gelb: 0 };
  for (let i = 0; i < 4000; i++) drawn[Huette.draw({ rot: 3, blau: 1, gelb: 0 }, rnd)]++;
  check(drawn.gelb === 0 && drawn.rot > 2.5 * drawn.blau && drawn.rot < 3.5 * drawn.blau, `huette: draws ${JSON.stringify(drawn)} not 3 to 1`);

  let races = 0;
  const seen = {};
  const draws = [];
  /** One race the way the screen plays it. */
  const race = (rec, right) => {
    const world = Huette.create();
    const pour = Huette.pour(rec, rnd);
    check(world.send(pour), `huette: the balls ${JSON.stringify(pour.kugeln)} cannot roll in`);
    const kind = Huette.FARBEN.filter((f) => f !== "gelb").sort((a, b) => world.state.glas[b] - world.state.glas[a])[0];
    const p = Huette.plan(rec, world.state, rnd, now);
    const asked = p.steps.filter((s) => !s.plain);
    check(asked.length <= Huette.MAX_FRAGEN, `huette: ${asked.length} questions in a race`);
    let n = 0;
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `huette: the world refused ${e.type} (${st.id})`);
        if (st.tap) n++;
        continue;
      }
      check(S.isOpen(rec, st.skill, now), `huette: ${st.skill} asked before it was open`);
      const s = world.state;
      check(Huette.byId[st.id].answer(s, st.p) === st.answer && st.answer !== undefined, `huette: ${st.id} answer not read from the world`);
      if (st.form === "farbe") check(st.options.length >= 2 && st.options.includes(st.answer), `huette: the colours to choose for ${st.id}`);
      if (st.id === "eher") check(st.options.every((f) => s.glas[f] > 0), "huette: a colour to choose that is not in the machine");
      if (st.id === "nimm") check(!s.farben && st.answer === kind, "huette: the child is told to take the colour with fewer balls");
      if (st.id === "meiste") check(s.brett[st.answer] > Math.max(...Huette.FARBEN.filter((f) => f !== st.answer).map((f) => s.brett[f])), "huette: the highest column is not the answer");
      if (st.id === "wer" || st.id === "mehrChance") check(Math.abs(Huette.chance(s) - 0.5) >= 0.25, "huette: who wins more likely, asked when it is close");
      if (st.id === "etwa") check(st.p.zahlen.includes(st.answer) && Math.max(st.answer / Huette.total(s.glas), Huette.total(s.glas) / st.answer) <= 1.5, "huette: the estimate is not near");
      if (st.id === "brauchst") check(st.p.zahlen.includes(st.answer) && st.answer === s.ziel - s.brett[s.farben.kind], "huette: the rungs still needed");
      if (st.id !== "meiste") check(!s.sieger, `huette: ${st.id} asked after the race was over`);
      const k = `${st.id}:${st.answer}`;
      seen[k] = (seen[k] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after ?? []) check(world.send(e), `huette: the world refused ${e.type} after ${st.id}`);
    }
    check(world.state.sieger, "huette: the race ends without a winner");
    check(world.state.farben.kind === kind || world.state.glas.rot + world.state.brett.rot === world.state.glas.blau + world.state.brett.blau, "huette: the child got the colour with fewer balls");
    check(world.send({ type: "leeren" }), "huette: the race cannot be cleared");
    races++;
    draws.push(n);
    return { p, sieger: world.state, n };
  };
  for (let e = 0; e < 200; e++) {
    const fresh = S.valid(null);
    const world = Huette.create();
    const pour = Huette.pour(fresh, rnd);
    check(pour.ziel === 2 && Huette.total(pour.kugeln) <= 4 && !pour.kugeln.gelb, `huette: a new child gets ${JSON.stringify(pour)}`);
    const { p } = race(fresh, () => true);
    check(p.steps.filter((s) => !s.plain).every((s) => s.id === "kann"), "huette: a new child gets another question than can-it-come");
  }
  const rec = S.valid(null);
  for (const id of ["wuerfelbild", "gleich", "zaehlen5"]) for (let i = 0; i < 8; i++) S.answer(rec, id, true, now);
  const sureAt = {};
  const per = [];
  let kidWon = 0;
  for (let r = 0; r < 600; r++) {
    const world = Huette.create();
    const pour = Huette.pour(rec, rnd);
    world.send(pour);
    const p = Huette.plan(rec, world.state, rnd, now);
    per.push(p.steps.filter((s) => !s.plain).length);
    // The race played with the planned order: who wins.
    const w = Huette.create(world.state);
    for (const st of p.steps) for (const e of [...(st.events ?? []), ...(st.after ?? [])]) w.send(e);
    if (w.state.sieger === "kind") kidWon++;
    race(rec, () => rnd() < 0.95);
    for (const k of Huette.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  console.log(`The hut, draws per race: ${Math.min(...draws)} to ${Math.max(...draws)}, ${(draws.reduce((a, b) => a + b, 0) / draws.length).toFixed(1)} on average; questions per race ${(per.reduce((a, b) => a + b, 0) / per.length).toFixed(1)}; the child won ${kidWon} of 600 races`);
  console.log("The hut, questions seen: " + Object.entries(seen).map(([k, n]) => `${k} ${n}`).join(", "));
  for (const k of ["kann:ja", "kann:nein", "sicher:nein", "kannGewinnen:ja", "kannGewinnen:nein", "sicherGewinnen:ja", "sicherGewinnen:nein", "mehrChance:ja", "mehrChance:nein", "wer:kind", "eher:rot", "nimm:blau", "brauchst:1", "gleich:ja", "gleich:nein", "etwa:10", "meiste:rot"]) check((seen[k] ?? 0) > 3, `huette: ${k} came only ${seen[k] ?? 0} times`);
  console.log("The hut, a good child, sicher after race: " + Huette.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Huette.SKILLS) check(rec.skills[k]?.wasSure, `huette: ${k} never became sicher`);
  const ja = (seen["sicher:ja"] ?? 0) + (seen["sicherGewinnen:ja"] ?? 0);
  const nein = (seen["sicher:nein"] ?? 0) + (seen["sicherGewinnen:nein"] ?? 0);
  check(ja > nein / 4, `huette: "sicher" is yes ${ja} times, no ${nein} times`);
  check(kidWon >= 600 * 0.7 && kidWon <= 600 * 0.92, `huette: the child won ${kidWon} of 600 races`);
}

// The second try after a miss (scene.js, teich.js, 29.11.): two numbers stay, the right one and the nearest other
// that was not tapped; the right one is the bigger about half of the time.
{
  let bigger = 0, n = 0;
  for (let i = 0; i < 4000; i++) {
    const truth = Math.floor(Math.random() * 11);
    const shown = numbersFor(truth, 0, 10);
    const picked = shown.filter((x) => x !== truth)[Math.floor(Math.random() * (shown.length - 1))];
    const two = secondTry(shown, truth, picked);
    check(two.length === 2 && two.includes(truth) && !two.includes(picked), `second try for ${truth} after ${picked}: ${two}`);
    const other = two.find((x) => x !== truth);
    check(shown.every((x) => x === truth || x === picked || Math.abs(x - truth) >= Math.abs(other - truth)), `second try for ${truth}: ${other} is not the nearest`);
    check(two.join() === shown.filter((x) => two.includes(x)).join(), "second try: the numbers keep their keys");
    if (truth > 0 && truth < 10) (n++, (bigger += truth > other ? 1 : 0));
  }
  check(Math.abs(bigger / n - 0.5) < 0.1, `second try: the right one is the bigger in ${Math.round((100 * bigger) / n)} %`);
  check(secondTry([0, 1], 1, 0).length === 1, "second try with two numbers: nothing left to choose");
}

// Every place has its own short sound (engine/ui/sound.js MOTIFS, plan step 9, 29.11.).
{
  const { MOTIFS } = await import("../public/engine/ui/sound.js");
  for (const p of PLACES) check(typeof MOTIFS[p.id] === "function", `${p.id}: no sound of its own`);
}

if (failed) process.exit(1);
console.log("ok");
