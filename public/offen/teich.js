// The pond of the open Tal (#/offen/teich): the first scene of the concept "Das offene Tal". No round, no
// station: frogs come to the shore, the child sets them on two lily pads, and the owl (owl.js) asks what the
// skills need (skills.js). The frogs live in a simulated world (world.js): every move is an event sent to it,
// the screen draws its state, and the questions of the catalogue (questions.js) read their answers from it. One star for every right answer. The current Tal stays as it is beside it.
//
// Since 29.11. this place is the picnic (#/teich and #/picknick; the frogs stay in the code as the skin "teich", not
// reached from the game), asked for as a simpler everyday setting for the same run: two plates instead of two lily pads, biscuits instead of frogs, the bowl instead of the shore, the
// biscuit tin instead of the burrow, a napkin instead of the masks. Each plate is a ten-frame (two rows of five
// places), so five and ten are seen at a glance. One more is a biscuit the owl puts on, one fewer one she eats (the
// world's dazu and weg): the total changes, as in daily life. Same progress, same questions, same catalogue.
//
// Moving a frog: drag it, or tap it and then tap where it should go. While the voice reads a question, the
// board takes no taps (body.listening, engine/ui/voice.js).

import { state } from "../engine/app.js";
import { store } from "../engine/store.js";
import * as profiles from "../engine/profiles.js";
import { shared as T, textsIn, num, helpers } from "../engine/i18n.js";
import { href } from "../engine/router.js";
import { el, button, dots, wait, shake } from "../engine/ui/parts.js";
import { topbar } from "../engine/ui/topbar.js";
import { voice } from "../engine/ui/voice.js";
import { sound, celebrate } from "../engine/ui/sound.js";
import * as S from "./skills.js";
import * as Owl from "./owl.js";
import * as World from "./world.js";
import { RUNS } from "./runs.js";
import { skillOf, answerOf } from "./questions.js";
import { mountFigures, figure } from "./figures.js";
import { fitScene, anweisung, hintOnIdle } from "./fit.js";
import { SLOTS, numbersFor, secondTry } from "./zahlen.js";
import { tracker, bedtime } from "./meilenstein.js";
const ZONES = ["gruen", "rot", "shore", "blau"]; // blau: the third plate, only for sharing among three
const OTHER = { rot: "gruen", gruen: "rot" };
/** The guests of the picnic: each plate belongs to an animal, a new one every round (asked 29.11.). */
const GAESTE = ["hare", "maus", "igel", "kueken", "vogel", "maulwurf", "frog", "schnecke", "katze", "baer"];
const w = (n) => helpers.w(n);
const W = (n) => helpers.big(helpers.w(n));

export async function render(root, route, skin = "picknick") {
  const P = skin === "picknick";
  const X0 = await textsIn(new URL("./lang/", import.meta.url));
  const X = P ? { ...X0, ...X0.picknick } : X0;
  const thing = P ? "keks" : "frog";
  const key = `offen:${state.kid?.id ?? "guest"}`;
  const rec = S.valid(store.get(key, null));
  const save = () => store.set(key, rec);
  voice.aloud = profiles.readAloud(state.kid, "vorschule");

  // ---- The screen: top bar with the stars, question, caption, the pond, the answers.
  mountFigures();
  sound.place("teich"); // the place's own sound on arrival (engine/ui/sound.js MOTIFS)
  const starBox = el("span", "offen-stars");
  const starNum = el("b", "", num(rec.stars));
  starBox.append(figure("star"), starNum);
  starBox.setAttribute("aria-label", X.stars);
  root.append(topbar({ back: { href: href.home(), label: T.labels.home, kid: true }, middle: el("h1", "title", X.title), extra: [starBox] }));
  const question = el("p", "question keep");
  question.hidden = true;
  const caption = el("p", "caption");
  caption.setAttribute("aria-live", "polite");
  const board = el("div", P ? "board offen picknick" : "board offen");
  const pond = el("div", "offen-pond card");
  const water = el("div", "offen-water");
  const shoreBox = el("div", "offen-shore");
  const below = el("div", "offen-below");
  pond.append(water, shoreBox);
  board.append(pond, below);
  root.append(anweisung(question, caption), board);
  voice.mount({ caption, question });

  // ---- The frogs: how many sit where, and the zones that draw them.
  const world = World.create();
  const at = world.state; // read only: every change is an event sent to the world
  const hop = (from, to) => world.send({ type: "huepf", from, to });
  const zone = {};
  const signs = {};
  for (const z of ZONES) {
    const box = el("div", `offen-zone z-${z}`);
    if (z !== "shore") box.append(...(P ? [figure("teller", "offen-pad")] : [figure("pad", "offen-pad"), figure("lotus", "offen-lotus")]));
    box.dataset.zone = z;
    box.setAttribute("aria-label", X.pads[z]);
    const frogs = el("div", "offen-frogs");
    box.append(frogs);
    if (z === "blau") {
      // The third plate stands beside the bowl, where the tin is; the tin goes while three share (29.11.).
      shoreBox.append(box);
    } else if (z !== "shore") {
      signs[z] = el("span", "offen-sign", "?");
      box.append(signs[z]);
      water.append(box);
    } else shoreBox.append(box);
    zone[z] = { box, frogs };
  }
  // The picnic's guests: an animal at the edge of each plate, new ones every time. The rule (29.11.): if guests
  // sit at the plates, it must be possible to share fairly, and the game itself never leaves one with less. So
  // they come only when the child fills the plates and a fair share is possible (see fairRound); before the owl
  // brings, eats or puts away a cookie, they go (guestsGo). The child itself is free to share fairly or not.
  const gast = {};
  if (P)
    for (const z of ["rot", "gruen", "blau"]) {
      gast[z] = el("span", "picknick-gast");
      zone[z].box.append(gast[z]);
    }
  const newGuests = (come) => {
    const pick = [...GAESTE].sort(() => Math.random() - 0.5);
    for (const [i, z] of Object.keys(gast).entries()) {
      gast[z].hidden = !come;
      if (!come) continue;
      gast[z].replaceChildren(figure(pick[i]));
      gast[z].classList.remove("kommt");
      void gast[z].offsetWidth;
      gast[z].classList.add("kommt");
    }
    guestsHere = come;
  };
  let guestsHere = false;
  const guestsGo = async () => {
    if (!guestsHere) return;
    guestsHere = false;
    Object.values(gast).forEach((g) => g.classList.add("geht"));
    await wait(450);
    Object.values(gast).forEach((g) => {
      g.hidden = true;
      g.classList.remove("geht");
    });
  };
  /** Whether the guests may sit at the plates this round: the child fills them, and a fair share is possible.
   *  Sharing fairly (on two or three plates, a rest stays in the bowl), making both plates the same (what is
   *  left over stays in the bowl), or the very first free placing with an even number of cookies. Not when the
   *  task asks for different amounts, nor when the cookies hop onto the plates by themselves. */
  const fairRound = (plan) =>
    plan.kind === "teilen" || plan.kind === "share" || plan.kind === "rest" || (plan.kind === "free" && !Object.keys(rec.skills).length && plan.n % 2 === 0);
  // The frogs' burrow on the shore (the place Bau became part of the pond, 28.11.).
  const bau = el("div", "offen-bau");
  bau.setAttribute("aria-label", X.pads.bau);
  const hole = el("div", "offen-hole");
  bau.append(hole);
  // The picnic's tin has a lid; it opens only when the biscuits inside are to be seen.
  if (P) bau.append(el("div", "picknick-lid"));
  /** The biscuits or frogs of a zone, without the empty places of the ten-frame. */
  const kids = (z) => [...zone[z].frogs.querySelectorAll(".offen-frog")];
  shoreBox.insertBefore(bau, zone.blau.box);

  let mode = "wait"; // wait | place | share | pick (tap a pad to answer) | hidden
  let selected = null; // the zone of the tapped frog
  let peek = false; // the frogs in the burrow look out to be counted
  let masked = null; // the pad whose frogs wear their masks: { pad, on } on = invisible behind them
  let onMoved = () => {};
  let onPad = null;

  const draw = () => {
    for (const z of ZONES) {
      const { box, frogs } = zone[z];
      frogs.replaceChildren();
      // Up to 20 frogs fit on a pad, the shore and in the burrow: beyond 10 they sit closer and smaller.
      frogs.classList.toggle("many", at[z] > 10);
      if (masked?.pad === z && masked.on) {
        // Invisible: one mask floats over the pad, never one per frog, so nothing gives the number away.
        const m = el("span", "offen-masked");
        m.append(figure(P ? "serviette" : "mask"));
        frogs.append(m);
        continue;
      }
      box.classList.toggle("target", (mode === "place" || mode === "share") && selected !== null && selected !== z && (mode !== "share" || z !== "shore"));
      box.classList.toggle("tappable", mode === "pick" && z !== "shore");
      // The scene shows what to do, no words: frogs that can be moved bob; once one is lifted, the places glow.
      box.classList.toggle("offer", (mode === "place" || mode === "share") && selected === null && at[z] > 0 && (mode !== "share" || z !== "shore"));
      for (let i = 0; i < at[z]; i++) {
        const movable = (mode === "place" || (mode === "share" && z !== "shore"));
        const f = movable ? button("offen-frog", X.frog) : el("span", "offen-frog");
        f.append(figure(thing));
        if (masked?.pad === z && !P) f.append(figure("mask", "on-frog"));
        if (movable) {
          f.dataset.zone = z;
          if (selected === z && i === at[z] - 1) f.classList.add("lifted");
          grab(f, z);
        }
        frogs.append(f);
      }
      // The ten-frame of a plate: the empty places stay faintly visible.
      if (P && z !== "shore") for (let i = at[z]; i < 10; i++) frogs.append(el("span", "offen-slot"));
    }
    // The burrow: only its entrance is seen; the frogs inside look out only to be counted.
    hole.replaceChildren();
    hole.classList.toggle("many", (at.bau ?? 0) > 10);
    bau.classList.toggle("open", peek);
    if (peek)
      for (let i = 0; i < (at.bau ?? 0); i++) {
        const f = el("span", "offen-frog peek");
        f.append(figure(thing));
        hole.append(f);
      }
  };

  const move = (from, to) => {
    if (mode === "share" && to === "shore") return;
    if (!hop(from, to)) return;
    selected = null;
    sound.tap();
    draw();
    onMoved();
  };

  // A tap on a frog lifts it; a tap on a zone sets it down there. Dragging does both at once.
  function grab(f, z) {
    f.addEventListener("pointerdown", (e) => {
      if (document.body.classList.contains("listening")) return;
      e.preventDefault();
      const start = { x: e.clientX, y: e.clientY };
      let ghost = null;
      const moveTo = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 10) {
          ghost = el("span", "offen-ghost");
          ghost.append(figure(thing));
          document.body.append(ghost);
          f.classList.add("away");
        }
        if (ghost) ghost.style.transform = `translate(${ev.clientX - 24}px, ${ev.clientY - 24}px)`;
      };
      const up = (ev) => {
        removeEventListener("pointermove", moveTo);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", up);
        if (!ghost) {
          selected = selected === z ? null : z;
          sound.tap();
          return draw();
        }
        ghost.remove();
        const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-zone]")?.dataset.zone;
        f.classList.remove("away");
        if (target && target !== z) move(z, target);
        else draw();
      };
      addEventListener("pointermove", moveTo);
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
    });
  }

  for (const z of ZONES)
    zone[z].box.addEventListener("click", (e) => {
      if (mode === "pick" && z !== "shore") return onPad?.(z);
      if (e.target.closest(".offen-frog")) return;
      if (selected && selected !== z) move(selected, z);
    });

  // ---- Answers under the pond. Buttons carry a sign, not a word (a child who cannot read); the word stays as
  // the label for screen readers.
  const signButton = (cls, label, sign) => {
    const b = button(cls, label);
    b.append(figure(sign, "btn-sign"));
    return b;
  };
  // Every answer has a fixed place under the pond (asked for 29.11.: nothing moves, a button is only active or
  // not): two rows kept apart, five number places (zahlen.js: the game puts the numbers of a question on them, the right one
  // always among them) above, and the controls ✗ (no), ✓ (yes, or done) and → (next) below. Only the buttons a step asks for are active; the
  // others stay where they are, faded.
  const numBtns = Array.from({ length: SLOTS }, () => button("btn num-btn"));
  const label = (b, n) => {
    b.replaceChildren();
    b.setAttribute("aria-label", n === null ? "" : w(n));
    if (n !== null) b.append(el("b", "", num(n)), dots(n));
  };
  numBtns.forEach((b) => label(b, null));
  const noBtn = signButton("btn word-btn teich-no", X.no, "no");
  const okBtn = signButton("btn ok teich-ok", X.yes, "ok");
  const nextBtn = signButton("btn go teich-next", X.next, "next");
  const all = [...numBtns, noBtn, okBtn, nextBtn];
  const keys = el("div", "answers teich-keys");
  keys.append(...all);
  below.append(keys);
  hintOnIdle(keys);
  fitScene(pond, below);
  let pending = null;
  /** Nothing to answer: every button stays in its place, inactive. */
  const idle = () => {
    pending = null;
    for (const b of all) b.disabled = true;
  };
  /** Makes the given buttons (a Map button -> value) active; resolves with the one tapped. */
  const offer = (entries) =>
    new Promise((resolve) => {
      idle();
      pending = { entries, resolve };
      for (const b of entries.keys()) b.disabled = false;
    });
  for (const b of all)
    b.addEventListener("click", () => {
      if (!pending?.entries.has(b)) return;
      const { entries, resolve } = pending;
      idle();
      resolve({ value: entries.get(b), node: b });
    });
  idle();
  const choose = (options, truth) => {
    if (options[0] === "ja") {
      okBtn.setAttribute("aria-label", X.yes);
      return offer(new Map([[okBtn, "ja"], [noBtn, "nein"]]));
    }
    return pickNumber(numbersFor(truth, options[0], options.at(-1)));
  };
  /** The numbers `shown` on the five keys; only those in `keep` stand there and can be tapped. */
  const pickNumber = (shown, keep = shown) => {
    numBtns.forEach((b, i) => label(b, i < shown.length && keep.includes(shown[i]) ? shown[i] : null));
    return offer(new Map(shown.map((o, i) => [numBtns[i], o]).filter(([, o]) => keep.includes(o))));
  };
  /** After a number question the five places are empty again. */
  const clearNumbers = () => numBtns.forEach((b) => label(b, null));
  /** The child taps ✓ when done placing. */
  const doneTap = () => {
    okBtn.setAttribute("aria-label", X.done);
    return offer(new Map([[okBtn, "done"]]));
  };

  const showSign = (pad) => {
    signs[pad].textContent = num(at[pad]);
    signs[pad].classList.add("known", "pop");
  };

  // ---- Counting what the owl's questions earn.
  const track = tracker(rec, X);
  const count = (skill, right) => {
    track.count(skill, right, () => S.answer(rec, skill, right));
    save();
    if (right) flyStar(rec.stars);
    else starNum.textContent = num(rec.stars);
  };

  /** A right answer: a big star appears over the pond and flies to the stars in the top bar, which then count
   *  one up. So the child sees the reward land (asked for 28.11.). */
  function flyStar(total) {
    const from = pond.getBoundingClientRect();
    const to = starBox.getBoundingClientRect();
    const star = el("span", "offen-fly");
    star.append(figure("star"));
    star.setAttribute("aria-hidden", "true");
    const x0 = from.left + from.width / 2 - 30;
    const y0 = from.top + from.height / 2 - 30;
    star.style.transform = `translate(${x0}px, ${y0}px) scale(0.2)`;
    document.body.append(star);
    const land = () => {
      star.remove();
      starNum.textContent = num(total);
      starBox.classList.remove("pop");
      void starBox.offsetWidth;
      starBox.classList.add("pop");
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return land();
    requestAnimationFrame(() => {
      star.style.transform = `translate(${x0}px, ${y0}px) scale(1.4)`;
      setTimeout(() => {
        star.classList.add("going");
        star.style.transform = `translate(${to.left + 4}px, ${to.top - 6}px) scale(0.55)`;
      }, 380);
    });
    setTimeout(land, 1250);
  }
  // Changing praise, praise for keeping at it after misses, "Falsch." with the right number where there is
  // one (meilenstein.js, 29.11.); the stars in the top bar show what was earned.
  const praise = () => voice.tell(track.said(true));
  const oops = (word) => voice.tell(track.said(false, word));

  /** The owl counts along: every frog of the pad lights up with its number. */
  async function countAlong(pad) {
    const frogs = kids(pad);
    for (let i = 0; i < frogs.length; i++) {
      frogs[i].classList.add("counted");
      frogs[i].dataset.n = num(i + 1);
      await Promise.all([voice.tell(W(i + 1)), wait(500)]);
    }
  }

  // ---- The steps of an event.
  async function askCount(q, pad) {
    const k = answerOf(q, at, pad);
    const skill = skillOf(q, at, pad);
    zone[pad].box.classList.add("asked");
    await voice.ask(X.count(pad), true, true);
    const found = await numberWithTry(skill, k, skill === "zaehlen5" ? 5 : 10);
    if (found) {
      showSign(pad);
      await praise();
    } else {
      await oops();
      await countAlong(pad);
      showSign(pad);
    }
    clearNumbers();
    zone[pad].box.classList.remove("asked");
  }

  /**
   * A number on the keys 0 to top; counts the first answer for the skill. After a miss a second try (29.11., as
   * in scene.js): only the right number and the nearest other stay; it does not count for the skill. Returns
   * whether the number was found.
   */
  async function numberWithTry(skill, truth, top) {
    const shown = numbersFor(truth, 0, top);
    const first = await pickNumber(shown);
    idle();
    let right = first.value === truth;
    count(skill, right);
    if (right) {
      sound.right();
      return true;
    }
    sound.wrong();
    shake(first.node);
    const two = secondTry(shown, truth, first.value);
    if (two.length < 2) return false;
    await voice.tell(X.again);
    const next = await pickNumber(shown, two);
    idle();
    right = next.value === truth;
    if (right) sound.right();
    else (sound.wrong(), shake(next.node));
    return right;
  }

  /** A number question: the keys 0 to top, with a second try after a miss. Returns whether the number was
   *  found; if not, the owl says the right one and the caller shows it. */
  async function askNumber(text, skill, truth, top) {
    await voice.ask(text, true, true);
    const found = await numberWithTry(skill, truth, top);
    await (found ? praise() : oops(w(truth)));
    clearNumbers();
    return found;
  }
  const topFor = (n) => (n <= 5 ? 5 : 10);

  /** "Wie viele sind es insgesamt?" Both pads together; on a miss the owl counts all of them. */
  async function askTotal(q) {
    const n = answerOf(q, at);
    zone.rot.box.classList.add("asked");
    zone.gruen.box.classList.add("asked");
    if (!(await askNumber(X.total, skillOf(q, at), n, topFor(n)))) {
      await countAll();
    }
    zone.rot.box.classList.remove("asked");
    zone.gruen.box.classList.remove("asked");
  }

  async function countAll() {
    const frogs = [...kids("gruen"), ...kids("rot")];
    for (let i = 0; i < frogs.length; i++) {
      frogs[i].classList.add("counted");
      frogs[i].dataset.n = num(i + 1);
      await Promise.all([voice.tell(W(i + 1)), wait(450)]);
    }
  }

  /** One more or one fewer: the pad's number is shown, the change is announced ("Jetzt kommt einer auf die rote
   *  Seerose."), so the child watches the right pad, then a frog hops on or jumps off: "Wie viele jetzt?" */
  async function askOne(q, pad) {
    const more = q.id === "einer-dazu";
    showSign(pad);
    const before = at[pad];
    zone[pad].box.classList.add("asked");
    await voice.tell(more ? X.comes(pad) : X.goes(pad));
    await wait(300);
    // One frog hops from one pad over to the other: it leaves the first and pops up on the second. Both together
    // stay the same (28.11.).
    // At the picnic the owl brings a biscuit or eats one: the total changes.
    const [from, to] = more ? [null, pad] : [pad, null];
    if (from) kids(from).at(-1)?.classList.add("leave");
    if (P && !more) sound.crunch();
    await wait(500);
    for (const e of q.events(at, pad)) world.send(e);
    signs[pad].textContent = "?";
    signs[pad].classList.remove("known");
    sound.tap();
    draw();
    if (to) kids(to).at(-1)?.classList.add("pop");
    await wait(500);
    const k = answerOf(q, at, pad);
    if (!(await askNumber(X.now(pad), skillOf(q, at, pad), k, q.choices(at, pad)))) {
      await countAlong(pad);
    }
    showSign(pad);
    if ((before === 5 || before === 10) && S.isSure(rec, more ? "dazu" : "weg")) await sayAloud(before, 1, !more);
    zone[pad].box.classList.remove("asked");
  }

  /** After a miss at comparing: "Falsch.", then both numbers are shown and the right pad lights up (none when
   *  both hold the same). Seen, not told. */
  async function explain(word) {
    await oops();
    showSign("rot");
    showSign("gruen");
    const a = at.rot;
    const b = at.gruen;
    if (a === b) return wait(1200);
    const big = a > b ? "rot" : "gruen";
    const pad = word === "weniger" ? OTHER[big] : big;
    zone[pad].box.classList.add("asked");
    await wait(1500);
    zone[pad].box.classList.remove("asked");
  }

  async function askSame(q) {
    await voice.ask(X.same, true, true);
    const { value, node } = await choose(["ja", "nein"]);
    idle();
    const same = answerOf(q, at);
    const skill = skillOf(q, at);
    if ((value === "ja") === same) {
      sound.right();
      count(skill, true);
      await praise();
    } else {
      sound.wrong();
      shake(node);
      count(skill, false);
      await explain();
    }
  }

  /** ✅ "Hat die Eule richtig gezählt?" (30.11.) The owl counts one plate aloud; when `falsch`, she counts one
   *  biscuit twice. After the answer (or a miss) she counts again, right. */
  async function askEuleZaehlt(q, p) {
    const { pad, falsch } = p;
    const skill = skillOf(q, at, p);
    zone[pad].box.classList.add("asked");
    await voice.tell(X.euleZaehltAn(pad));
    const frogs = kids(pad);
    const twice = falsch ? Math.floor(Math.random() * frogs.length) : -1;
    let n = 0;
    for (let i = 0; i < frogs.length; i++) {
      for (let k = 0; k < (i === twice ? 2 : 1); k++) {
        n++;
        frogs[i].classList.add("counted");
        frogs[i].dataset.n = num(n);
        await Promise.all([voice.tell(W(n)), wait(500)]);
      }
    }
    await voice.ask(X.euleZaehlt, true, true);
    const { value, node } = await choose(["ja", "nein"]);
    idle();
    const right = (value === "ja") === answerOf(q, at, p);
    count(skill, right);
    if (right) {
      sound.right();
      await praise();
    } else {
      sound.wrong();
      shake(node);
      await oops();
    }
    clearNumbers();
    const unmark = () => kids(pad).forEach((f) => (f.classList.remove("counted"), delete f.dataset.n));
    // She counts again, right, so the child sees the number.
    if (falsch) {
      unmark();
      await countAlong(pad);
    }
    showSign(pad);
    await wait(400);
    unmark();
    zone[pad].box.classList.remove("asked");
  }

  /** ✅ "Die Eule sagt: Auf dem roten Teller liegen mehr Kekse. Stimmt das?" (30.11.) */
  async function askMehrSagt(q, pad) {
    await voice.ask(X.eule(X.mehrSagt(pad)), true, true);
    const { value, node } = await choose(["ja", "nein"]);
    idle();
    const right = (value === "ja") === answerOf(q, at, pad);
    count(skillOf(q, at, pad), right);
    if (right) {
      sound.right();
      await praise();
    } else {
      sound.wrong();
      shake(node);
      await explain("mehr");
    }
  }

  /** 🔍 "Gleich legt die Eule einen dazu. Wie viele Kekse sind es dann?" (30.11.) Asked before; then the biscuit
   *  comes and the child sees whether it was right. */
  async function askDannDazu(q, pad) {
    const k = at[pad];
    showSign(pad);
    zone[pad].box.classList.add("asked");
    const truth = k + 1;
    const found = await (async () => {
      await voice.ask(X.dannDazu(pad, k, w(k)), true, true);
      return numberWithTry(skillOf(q, at, pad), truth, truth <= 5 ? 5 : 10);
    })();
    clearNumbers();
    for (const e of q.events(at, pad)) world.send(e);
    signs[pad].textContent = "?";
    signs[pad].classList.remove("known");
    sound.tap();
    draw();
    kids(pad).at(-1)?.classList.add("pop");
    await wait(600);
    showSign(pad);
    await (found ? praise() : oops(w(truth)));
    if (!found) await countAlong(pad);
    zone[pad].box.classList.remove("asked");
  }

  /** "Zeig das Blatt, wo mehr (weniger) Frösche sitzen." word: "mehr" | "weniger" */
  async function askPoint(q) {
    const word = q.id === "zeig-mehr" ? "mehr" : "weniger";
    const truth = answerOf(q, at);
    const skill = skillOf(q, at);
    await voice.ask(X.point(word), true, true);
    mode = "pick";
    draw();
    const pad = await new Promise((resolve) => (onPad = resolve));
    onPad = null;
    mode = "wait";
    draw();
    if (pad === truth) {
      sound.right();
      count(skill, true);
      zone[pad].box.classList.add("asked");
      await praise();
      zone[pad].box.classList.remove("asked");
    } else {
      sound.wrong();
      shake(zone[pad].box);
      count(skill, false);
      await explain(word);
    }
  }

  async function askShare(q) {
    const skill = skillOf(q, at);
    await voice.ask(X.share, true, true);
    mode = "share";
    signs.rot.textContent = signs.gruen.textContent = "?";
    draw();
    await doneTap();
    mode = "wait";
    selected = null;
    draw();
    if (answerOf(q, at)) {
      sound.right();
      count(skill, true);
      await praise();
    } else {
      sound.wrong();
      count(skill, false);
      await oops();
      showSign("rot");
      showSign("gruen");
      // The owl lets one frog hop at a time until it is fair.
      while (at.rot !== at.gruen) {
        const from = at.rot > at.gruen ? "rot" : "gruen";
        hop(from, OTHER[from]);
        sound.tap();
        draw();
        showSign("rot");
        showSign("gruen");
        await wait(700);
      }
    }
    // Ask instead of telling: how many sit on each pad now?
    signs.rot.textContent = signs.gruen.textContent = "?";
    signs.rot.classList.remove("known");
    signs.gruen.classList.remove("known");
    const k = q.each(at);
    if (!(await askNumber(X.each, Owl.countSkill(k), k, topFor(k)))) await countAlong("rot");
    showSign("rot");
    showSign("gruen");
  }

  /** Now and then, when one pad holds five or ten and the other some more, the owl says the sum aloud:
   *  "Fünf plus zwei ist sieben." The caption shows it in digits, 5 + 2 = 7: heard and seen, not the same twice. */
  async function sumAloud() {
    const full = ["rot", "gruen"].find((p) => at[p] === 5 || at[p] === 10);
    if (!full || !at[OTHER[full]] || !S.isSure(rec, "zaehlen10")) return;
    await sayAloud(at[full], at[OTHER[full]], false);
  }

  /** "Fünf minus eins ist vier." aloud, 5 − 1 = 4 in digits. Plus and minus come in subtly: only from 100 stars
   *  on, only once the child does it with the frogs for sure (one more / one fewer sicher; for 5 + 2, counting to
   *  10 sicher), and then only about 3 times in 10 when it fits. Never asked, never counted. */
  async function sayAloud(a, b, minus, chance = 0.3) {
    if (rec.stars < 100 || Math.random() >= chance) return;
    const c = minus ? a - b : a + b;
    voice.newTask();
    caption.textContent = `${num(a)} ${minus ? "−" : "+"} ${num(b)} = ${num(c)}`;
    await voice.tell(X.sum(w(a), w(b), w(c), minus), false);
    await wait(800);
  }

  /** Now and then (about every fifth time, only right after "Wo sind mehr?") the pad with more frogs wins: applause, confetti in the pond's
   *  colours, "Yeaaah! Rot hat gewonnen!". A joke of the scene, not praise for the child, and no star. */
  async function cheer() {
    if (P) return; // a joke of the frogs; plates do not win
    if (at.rot === at.gruen || Math.random() >= 0.2) return;
    const pad = at.rot > at.gruen ? "rot" : "gruen";
    zone[pad].box.classList.add("won");
    sound.applause();
    celebrate(36, ["#dca79c", "#86b884", "#f0b232"]);
    await voice.tell(X.won(pad));
    await wait(600);
    zone[pad].box.classList.remove("won");
  }

  /** The frogs on one pad put on their funny masks and are invisible. "Wie viele waren es?" Then masks off. */
  async function askMask(q, pad) {
    const k = answerOf(q, at, pad);
    zone[pad].box.classList.add("asked");
    await voice.tell(X.look(pad));
    await wait(1500);
    if (P) {
      // The picnic: a big paper napkin is laid over the whole plate. The biscuits stay underneath, only hidden,
      // and the same biscuits are there again when it is lifted off (asked 29.11.).
      const tuch = el("span", "picknick-tuch");
      tuch.append(figure("tuch"));
      zone[pad].frogs.setAttribute("aria-hidden", "true");
      zone[pad].box.append(tuch);
      sound.tap();
      await wait(700);
      zone[pad].box.classList.remove("asked");
      const right = await askNumber(X.masked(pad), skillOf(q, at, pad), k, q.choices(at, pad));
      tuch.classList.add("lift");
      sound.tap();
      await wait(650);
      tuch.remove();
      zone[pad].frogs.removeAttribute("aria-hidden");
      if (!right) await countAlong(pad);
      showSign(pad);
      return;
    }
    masked = { pad, on: false };
    sound.tap();
    draw();
    await wait(500);
    masked.on = true;
    draw();
    zone[pad].box.classList.remove("asked");
    const right = await askNumber(X.masked(pad), skillOf(q, at, pad), k, q.choices(at, pad));
    masked.on = false;
    draw();
    await wait(700);
    masked = null;
    sound.tap();
    draw();
    if (!right) await countAlong(pad);
    showSign(pad);
  }

  /** "Wie viele sind jetzt im Bau?" How many there were is known first (the sign on the pad, or both pads
   *  together make 5 or 10); then they hop into the burrow all at once, so they are not counted on the way. */
  async function askBau(q, p) {
    const skill = skillOf(q, at, p);
    if (p.both) {
      signs.rot.textContent = signs.gruen.textContent = "?";
      signs.rot.classList.remove("known");
      signs.gruen.classList.remove("known");
    } else showSign(p.pad);
    zone[p.pad].box.classList.add("asked");
    // Announced before, so the child watches that pad (28.11.).
    await voice.tell(p.both ? X.intoBauAll(p.k, w(p.k), p.pad) : X.intoBau(p.pad, p.k, w(p.k)));
    await wait(300);
    const frogs = kids(p.pad).slice(-p.n);
    frogs.forEach((f) => f.classList.add("leave"));
    await wait(500);
    for (const e of q.events(at, p)) world.send(e);
    if (!p.both) {
      signs[p.pad].textContent = "?";
      signs[p.pad].classList.remove("known");
    }
    sound.tap();
    draw();
    if (P) sound.lid();
    bau.classList.remove("pop");
    void bau.offsetWidth;
    bau.classList.add("pop");
    zone[p.pad].box.classList.remove("asked");
    await wait(500);
    bau.classList.add("asked");
    const truth = answerOf(q, at, p);
    const right = await askNumber(X.imBau(p.both, w(p.k), p.pad), skill, truth, topFor(p.k));
    // The frogs inside look out: on a miss the owl counts them, otherwise they are only seen.
    peek = true;
    draw();
    if (!right) {
      const inside = [...hole.children];
      for (let i = 0; i < inside.length; i++) {
        inside[i].classList.add("counted");
        inside[i].dataset.n = num(i + 1);
        await Promise.all([voice.tell(W(i + 1)), wait(500)]);
      }
    } else await wait(800);
    bau.classList.remove("asked");
  }


  /** "Setz drei Frösche auf die rote Seerose." The child places, then taps Fertig. The other frogs go on the
   *  other pad afterwards. */
  async function makeAmount({ pad, k }) {
    await voice.ask(X.make(pad, k, w(k)), true, true);
    await doneTap();
    const right = at[pad] === k;
    if (right) sound.right();
    else sound.wrong();
    count("legen", right);
    await (right ? praise() : oops());
    if (!right) {
      // The owl puts it right, one frog at a time, and the child sees the number.
      mode = "wait";
      while (at[pad] !== k) {
        if (at[pad] > k) hop(pad, "shore");
        else if (at.shore) hop("shore", pad);
        else hop(OTHER[pad], pad);
        sound.tap();
        draw();
        await wait(600);
      }
      showSign(pad);
      await wait(600);
      mode = "place";
      draw();
    }
    if (!at.shore) return;
    // Half the time the other frogs hop onto the other pad by themselves (seen, not told); otherwise the child
    // sets them: "Die anderen auf die grüne!"
    if (Math.random() < 0.5) {
      mode = "wait";
      selected = null;
      await wait(400);
      while (at.shore) {
        hop("shore", OTHER[pad]);
        sound.tap();
        draw();
        kids(OTHER[pad]).at(-1)?.classList.add("pop");
        await wait(350);
      }
      mode = "place";
      draw();
    } else await voice.ask(X.rest(OTHER[pad]), true, true);
  }

  /** "Verteil die Frösche gleich auf beide Seerosen!" From the shore onto both pads, the same on each; with an
   *  odd number one frog stays on the shore. Then Fertig, and a question about what came out. */
  async function shareOut(withRest) {
    const n = at.shore;
    await voice.ask(withRest ? X.shareOutRest : X.shareOut, true, true);
    await doneTap();
    mode = "wait";
    selected = null;
    draw();
    const half = Math.floor(n / 2);
    const right = at.rot === half && at.gruen === half;
    const skill = "verteilen"; // the frog left over is only to be seen, not practised here
    if (right) sound.right();
    else sound.wrong();
    count(skill, right);
    await (right ? praise() : oops());
    if (!right) {
      // The owl puts it right, one frog at a time: back to the shore what is too many, then onto the pad with fewer.
      const step = async () => {
        sound.tap();
        draw();
        await wait(600);
      };
      for (const p of ["rot", "gruen"])
        while (at[p] > half) {
          hop(p, "shore");
          await step();
        }
      while (at.shore > n - 2 * half) {
        const p = at.rot <= at.gruen ? "rot" : "gruen";
        hop("shore", p);
        await step();
      }
    }
    // Ask instead of telling.
    voice.newTask();
    if (!(await askNumber(X.each, Owl.countSkill(half), half, topFor(half)))) await countAlong("rot");
    showSign("rot");
    showSign("gruen");
    if (withRest) await voice.tell(X.leftIs);
  }

  /** "Teil die Kekse gerecht auf die drei Teller auf!": from the bowl onto two or three plates, the same on each;
   *  what is left stays in the bowl. Then Fertig, and "Wie viele Kekse bleiben in der Schüssel?" (rest) or "Wie
   *  viele Kekse liegen auf jedem Teller?". Its own short event: sharing came from the apple tree (29.11.). */
  async function shareAmong({ plates, each, rest, byOwl }) {
    const on = plates === 3 ? ["rot", "gruen", "blau"] : ["rot", "gruen"];
    if (byOwl) {
      // Sharing is gemeistert: the owl shares, one round of biscuits after the other, then only the rest is asked.
      mode = "wait";
      draw();
      for (let i = 0; i < each; i++)
        for (const p of on) {
          hop("shore", p);
          sound.tap();
          draw();
          await wait(300);
        }
      return askRest(rest, each);
    }
    await voice.ask(plates === 3 ? X.teilen3 : X.teilen2, true, true);
    if (rest) await voice.tell(X.teilenRest);
    await doneTap();
    mode = "wait";
    selected = null;
    draw();
    const right = on.every((p) => at[p] === each) && at.shore === rest;
    if (right) sound.right();
    else sound.wrong();
    count("teilen", right);
    await (right ? praise() : oops());
    if (!right) {
      // The owl puts it right, one biscuit at a time: what is too many back into the bowl, then onto the plates.
      const step = async () => {
        sound.tap();
        draw();
        await wait(500);
      };
      for (const p of on)
        while (at[p] > each) {
          hop(p, "shore");
          await step();
        }
      for (const p of on)
        while (at[p] < each) {
          hop("shore", p);
          await step();
        }
    }
    return askRest(rest, each);
  }

  /** After sharing: "Wie viele Kekse bleiben in der Schüssel?" (rest), else "Wie viele Kekse liegen auf jedem Teller?". */
  async function askRest(rest, each) {
    voice.newTask();
    if (rest && S.asks(rec, "rest")) {
      zone.shore.box.classList.add("asked");
      const ok = await askNumber(X.restQ, "rest", rest, topFor(rest));
      zone.shore.box.classList.remove("asked");
      if (!ok) await countAlong("shore");
    } else if (!(await askNumber(X.each, Owl.countSkill(each), each, topFor(each)))) await countAlong("rot");
  }

  // ---- One event, then the next. The first event after coming here starts with free placing (the very first
  // time ever by the child, later the frogs hop on by themselves).
  let first = true;
  async function event() {
    voice.newTask();
    idle();
    peek = false;
    masked = null;
    root.querySelectorAll(".picknick-tuch").forEach((t) => t.remove());
    selected = null;
    world.send({ type: "platsch" });
    for (const p of ["rot", "gruen"]) {
      signs[p].textContent = "?";
      signs[p].classList.remove("known");
    }
    const owlPlan = Owl.placement(rec);
    const plan = first ? { kind: "free", n: owlPlan.n } : owlPlan;
    first = false;
    world.send({ type: "kommen", n: plan.n });
    newGuests(P && fairRound(plan));
    board.classList.toggle("drei", plan.kind === "teilen" && plan.plates === 3);
    mode = "wait";
    draw();
    pond.classList.remove("bye");
    await wait(700);
    mode = "place";
    draw();
    if (plan.kind === "teilen") {
      await shareAmong(plan);
      return endEvent();
    }
    if (plan.kind === "make") await makeAmount(plan);
    else if (plan.kind === "share" || plan.kind === "rest") await shareOut(plan.kind === "rest");
    else if (!Object.keys(rec.skills).length) {
      // The very first time ever: the child places freely, the first thing it does has no wrong answer.
      await voice.ask(X.place, true, true);
    } else {
      // Placing is no task now: the frogs hop onto the pads by themselves, quickly (the main goal: no play time
      // that does not help learning, 29.11.).
      mode = "wait";
      while (at.shore) {
        world.send({ type: "huepf", from: "shore", to: Math.random() < 0.5 ? "rot" : "gruen" });
        sound.tap();
        draw();
        await wait(180);
      }
    }
    if (at.shore && plan.kind !== "rest") await new Promise((resolve) => (onMoved = () => at.shore === 0 && resolve()));
    onMoved = () => {};
    mode = "wait";
    draw();
    await wait(400);

    // The questions start with fresh signs: what was shown while placing is not given away.
    for (const p of ["rot", "gruen"]) {
      signs[p].textContent = "?";
      signs[p].classList.remove("known");
    }
    // The GameRun of the pond: the owl picks questions of the catalogue per position, or skips a position. Each
    // is checked again against the world as it is now, since the child's answers and the owl's help change it.
    const ASK = {
      maske: askMask,
      "wie-viele": askCount,
      zusammen: askTotal,
      "gleich-viele": askSame,
      "zeig-mehr": askPoint,
      "zeig-weniger": askPoint,
      "einer-dazu": askOne,
      "einer-weg": askOne,
      "mach-gerecht": askShare,
      "im-bau": askBau,
      "eule-zaehlt": askEuleZaehlt,
      "mehr-sagt": askMehrSagt,
      "vorher-dazu": askDannDazu,
    };
    const run = Owl.plan(RUNS.teich, rec, at);
    for (const [i, { q, p: planned }] of run.entries()) {
      voice.newTask();
      if (!q.fits(at, Owl.context(rec))) continue;
      const p = q.still && !q.still(at, planned) ? q.params(at, Math.random, Owl.context(rec)) : planned;
      if (q.events && q.form !== "action" && !q.events(at, p).every((e) => World.next(at, e))) continue;
      // The owl brings, eats or puts away a cookie: the guests go first, so no guest gets less by the game.
      if (["einer-dazu", "einer-weg", "im-bau", "vorher-dazu"].includes(q.id)) await guestsGo();
      await ASK[q.id](q, p);
      // Only after "Wo sind mehr?": the pad with more wins. After "gleich viele?" or "weniger" it makes no sense.
      if (q.id === "zeig-mehr") await cheer();
      await wait(300);
    }

    await sumAloud();
    return endEvent();
  }

  /** The end of an event: the biscuits go, then → for the next one. */
  async function endEvent() {
    voice.newTask();
    pond.classList.add("bye");
    await wait(900);
    if (rec.stars && rec.stars % 10 === 0) celebrate(40);
    sound.place("teich");
    await track.play(pond);
    if (await bedtime(X)) return;
    offer(new Map([[nextBtn, "next"]])).then(() => event());
  }


  event().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-ghost, .offen-fly").forEach((g) => g.remove());
  };
}
