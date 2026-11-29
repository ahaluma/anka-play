// The playground of the open Tal (#/spielplatz): amounts at a glance. The world is simulated in
// spielplatz-welt.js; this screen only draws it and plays its events. A round: "Tipp auf den Würfel!" The child
// rolls; "Wie viele Punkte hat der Würfel?" (later the cup covers it at once: "Schau schnell hin!"). The owl shows
// fingers for a moment: "Wie viele Finger waren es?" The balls of every roll jump into the ball pit: "Sind im
// Bällebad eher 5 oder eher 20 Bälle?" The owl fills buckets, the same into each, a cloth over one: "Wie viele
// Bälle sind unter dem Tuch?"

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./spielplatz-welt.js";
import { setup, w } from "./scene.js";

/** Where the pips of a die face sit, in a 3 × 3 grid. */
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** The other five faces of the die and their pips (seen only while it tumbles). */
const SIDES = [["back", 6], ["left", 4], ["bottom", 5], ["top", 2], ["right", 3]];
const FARBEN = ["rot", "gelb", "blau", "gruen"];

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.spielplatz;
  const S = setup(root, { place: "spielplatz", X, title: Y.title });
  const { rec, scene, below, askNumber, askTap, askStimmt, cards, onward } = S;

  // Above: the owl's hands and the big die with its cup. Below: the ball pit and the buckets.
  const top = el("div", "sp-top");
  const haende = el("div", "sp-haende");
  const hands = [0, 1].map(() => {
    const h = el("span", "sp-hand");
    for (let i = 0; i < 5; i++) h.append(el("span", "sp-finger"));
    h.append(el("span", "sp-palm"));
    haende.append(h);
    return h;
  });
  // The die is a small cube in 3D (asked 29.11.): the front face shows the roll, its top and right side are seen at
  // a slant and stay without pips at rest, so only the front is counted. They show pips only while it tumbles.
  const die = button("sp-wuerfel", Y.wuerfelLabel);
  const face = el("span", "sp-face");
  for (let i = 0; i < 9; i++) face.append(el("span", "sp-pip"));
  const cube = el("span", "sp-cube");
  for (const [side, n] of SIDES) {
    const f = el("span", `sp-side s-${side}`);
    for (let i = 0; i < 9; i++) f.append(el("span", `sp-pip${PIPS[n].includes(i) ? " on" : ""}`));
    cube.append(f);
  }
  for (const c of ["x", "y", "z"]) cube.append(el("span", `sp-core c-${c}`));
  cube.append(face);
  const hop = el("span", "sp-hop");
  hop.append(cube);
  const cup = el("span", "sp-becher");
  die.append(el("span", "sp-ring"), el("span", "sp-shadow"), hop, cup);
  top.append(haende, die);
  const pit = el("div", "sp-pit");
  const eimerRow = el("div", "sp-eimer-row");
  scene.append(top, pit, eimerRow);

  const world = Welt.create();
  let farbe = 0;
  const ball = () => el("span", `sp-ball b-${FARBEN[farbe++ % FARBEN.length]}`);
  /** The pit shows as many balls as the world has; new ones drop in one after the other. */
  async function fillPit(slow = true) {
    const n = world.state.baelle;
    while (pit.children.length > n) pit.lastChild.remove();
    while (pit.children.length < n) {
      const b = ball();
      b.classList.add("drop");
      pit.append(b);
      if (slow) {
        sound.tap();
        await wait(140);
      }
    }
  }
  const drawDie = () => {
    const wurf = world.state.wurf;
    die.classList.toggle("covered", !!wurf?.zu);
    const on = wurf ? PIPS[wurf.augen] : [];
    [...face.children].forEach((p, i) => p.classList.toggle("on", on.includes(i)));
  };
  const drawHands = () => {
    const f = world.state.finger;
    const n = f && !f.zu ? f.n : 0;
    haende.classList.toggle("shown", !!f);
    hands.forEach((h, k) => {
      h.hidden = k === 1 && !(f && f.n > 5);
      [...h.querySelectorAll(".sp-finger")].forEach((x, i) => x.classList.toggle("up", k * 5 + i < n));
      h.classList.toggle("fist", !!f?.zu);
    });
  };
  const drawEimer = () => {
    const e = world.state.eimer;
    eimerRow.replaceChildren(
      ...(e
        ? Array.from({ length: e.k }, (_, i) => {
            const b = el("span", `sp-eimer${e.tuch === i ? " tuch" : ""}`);
            const inner = el("span", "sp-inner");
            for (let j = 0; j < e.je; j++) inner.append(ball());
            b.append(inner, el("span", "sp-cloth"));
            return b;
          })
        : []),
    );
  };
  drawHands();

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) throw new Error(`spielplatz: the event ${e.type} cannot happen`);
    if (e.type === "wuerfeln") {
      die.classList.add("roll");
      sound.tap();
      await wait(700);
      drawDie();
      die.classList.remove("roll");
      await wait(300);
    } else if (e.type === "becher") {
      await wait(900); // a short look, then the cup
      drawDie();
      await wait(500);
    } else if (e.type === "rein") {
      die.classList.remove("covered");
      await wait(500);
      drawDie();
      await fillPit();
      await wait(300);
    } else if (e.type === "zeigen") {
      drawHands();
      await wait(1300); // a short look
    } else if (e.type === "zu") {
      drawHands();
      await wait(400);
    } else if (e.type === "fingerRein") {
      drawHands();
      await fillPit();
      await wait(300);
    } else if (e.type === "fuellen") {
      await fillPit(false);
      drawEimer();
      sound.tap();
      await wait(800);
    } else if (e.type === "tuch") {
      drawEimer();
      await wait(600);
    } else if (e.type === "leeren") {
      eimerRow.querySelectorAll(".sp-eimer").forEach((b) => b.classList.add("away"));
      await wait(450);
      drawEimer();
      await fillPit(false);
    } else if (e.type === "abend") {
      if (!world.state.baelle && pit.children.length) {
        pit.classList.add("rollout");
        await wait(700);
        pit.classList.remove("rollout");
      }
      await fillPit(false);
    }
  }

  /** The free action: tap the die. Said each round (once per new start). The die takes the tap even while the
   *  owl still says it (29.11., as the hut's machine: a tap that does nothing reads as a broken die). */
  function roll(event, quick) {
    die.classList.add("offer");
    const asked = voice.ask(quick ? Y.schnell : Y.wuerfel, true, true);
    return new Promise((resolve) => {
      const f = async () => {
        die.removeEventListener("click", f);
        die.classList.remove("offer");
        await act(event);
        await asked;
        resolve();
      };
      die.addEventListener("click", f);
    });
  }

  async function ask(st) {
    if (st.id === "wuerfelSagt") return askStimmt(Y.sagt(String(st.p.sagt)), st.skill, st.answer === "ja");
    if (st.id === "wuerfel") return askNumber(st.p.zu ? Y.punkteZu : Y.punkte, st.skill, st.answer, 6, 1);
    if (st.id === "finger") return askNumber(Y.finger, st.skill, st.answer, st.answer > 5 ? 10 : 5, 1);
    if (st.id === "eimer") return askNumber(Y.eimer, st.skill, st.answer, 5, 1);
    const [a, b] = st.p.zahlen;
    const nodes = cards(st.p.zahlen, (z) => el("b", "sp-zahl", String(z)), (z) => Y.eher(String(z)));
    const right = await askTap(Y.schaetzen(String(a), String(b)), st.skill, nodes, (n) => Number(n.dataset.item) === st.answer);
    below.replaceChildren();
    await voice.tell(Y.sind(w(world.state.baelle)));
    return right;
  }

  async function round() {
    voice.newTask();
    // The round is planned before the roll, on a copy of the world with the roll in it, so the words before the
    // roll fit: "… schau schnell hin!" only when the cup will cover the die and it is asked.
    const event = { type: "wuerfeln", augen: Welt.augen(rec) };
    const ahead = world.fork();
    ahead.send(event);
    const p = Welt.plan(rec, ahead.state);
    await roll(event, p.steps.some((st) => st.id === "wuerfel" && st.p.zu));
    voice.newTask();
    for (const st of p.steps) {
      voice.newTask();
      if (st.plain) {
        for (const e of st.events) await act(e);
        continue;
      }
      if (st.id === "finger") await voice.tell(Y.fingerAn);
      if (st.id === "eimer") await voice.tell(Y.eimerAn);
      for (const e of st.events) await act(e);
      await ask(st);
      for (const e of st.after) await act(e);
      await wait(300);
    }
    voice.newTask();
    for (const e of p.end) await act(e);
    await onward();
    return round();
  }

  round().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
