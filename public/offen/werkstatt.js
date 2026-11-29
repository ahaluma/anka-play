// The mouse's workshop of the open Tal (#/werkstatt): solids, looking closely, copying and symmetry. The world is
// simulated in werkstatt-welt.js; this screen only draws it and plays its events. A round: "Tipp auf die Kiste!"
// The box opens, solids roll onto the bench: "Tipp auf die Kugel!" Later: "Gleich stellt die Maus alles auf die
// Rampe. Was bleibt oben liegen?" One by one: the ball and the roll roll down into the basket, the cube stays (a
// ramp since 29.11., before the bench tipped). The mouse paints a pattern: "Mal das gleiche Muster!" or "Welches
// Bild ist genau gleich?"; or half a butterfly: "Mal die andere Hälfte!" Then she folds the paper: the left half
// lies on the right one, so the child sees whether both halves are the same (29.11.).

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./werkstatt-welt.js";
import { figure } from "./figures.js";
import { setup } from "./scene.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.werkstatt;
  const S = setup(root, { place: "werkstatt", X, title: Y.title });
  const { rec, count, scene, below, askTap, cards, done, onward } = S;

  // Above: the mouse, the box, the workbench, the ramp down to the floor and the basket. Below: the boards.
  const top = el("div", "ws-top");
  const maus = el("span", "ws-maus");
  maus.append(figure("maus"));
  const kiste = button("ws-kiste", Y.kisteLabel);
  kiste.append(el("span", "ws-lid"));
  const bank = el("div", "ws-bank");
  const rampe = el("span", "ws-rampe");
  rampe.setAttribute("aria-label", Y.rampe);
  const korb = el("span", "ws-korb");
  top.append(maus, kiste, bank, rampe, korb);
  const boards = el("div", "ws-boards");
  scene.append(top, boards);

  const world = Welt.create();
  const solids = {}; // ding -> its button on the bench
  const drawBank = () => {
    bank.replaceChildren(
      ...world.state.bank.map((d) => {
        const b = (solids[d] ??= button(`ws-ding d-${d}`, Y.dinge[d]));
        if (!b.firstChild) b.append(figure(d));
        b.dataset.item = d;
        b.classList.remove("roll-in");
        b.style.visibility = "";
        b.getAnimations().forEach((a) => a.cancel());
        return b;
      }),
    );
    korb.replaceChildren(...world.state.korb.map((d) => figure(d)));
  };

  /** One board: cells in a grid, painted where felder has "1". Buttons when the child paints on it. */
  const grid = (cols, rows, felder, cls, tap = false) => {
    const g = el("div", `ws-brett ${cls}`);
    g.style.setProperty("--cols", cols);
    for (let i = 0; i < cols * rows; i++) {
      const c = tap ? button("ws-feld", Y.feld) : el("span", "ws-feld");
      c.dataset.i = i;
      if (felder[i] === "1") c.classList.add("on");
      g.append(c);
    }
    return g;
  };
  let kopieBrett = null;
  let falterBrett = null;
  const drawBoards = () => {
    const s = world.state;
    if (s.vorlage) {
      kopieBrett = grid(s.vorlage.n, s.vorlage.n, s.kopie, "kopie idle", true); // shown once the child copies
      boards.replaceChildren(grid(s.vorlage.n, s.vorlage.n, s.vorlage.felder, "vorlage"), kopieBrett);
    } else if (s.falter) {
      const f = s.falter;
      const show = [...f.felder].map((x, i) => (Welt.rechtsHalb(f, i) ? f.rechts[i] : x)).join("");
      falterBrett = grid(f.cols, f.rows, show, "falter", true);
      [...falterBrett.children].forEach((c, i) => c.classList.toggle("links", !Welt.rechtsHalb(f, i)));
      falterBrett.append(el("span", "ws-koerper"));
      boards.replaceChildren(falterBrett);
    } else boards.replaceChildren();
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) throw new Error(`werkstatt: the event ${e.type} cannot happen`);
    if (e.type === "auspacken") {
      kiste.classList.add("open");
      sound.tap();
      await wait(400);
      drawBank();
      bank.querySelectorAll(".ws-ding").forEach((b) => b.classList.add("roll-in"));
      await wait(700);
      bank.querySelectorAll(".ws-ding").forEach((b) => b.classList.remove("roll-in"));
    } else if (e.type === "kippen") {
      // One by one: the mouse sets each solid on the top of the ramp. What rolls, rolls down into the basket; the
      // cube comes last and stays up there for a moment, then she puts it back on the bench.
      const top0 = rampe.getBoundingClientRect();
      const end = korb.getBoundingClientRect();
      const order = [...bank.querySelectorAll(".ws-ding")].reverse().sort((a, b) => !Welt.ROLLT[a.dataset.item] - !Welt.ROLLT[b.dataset.item]);
      for (const b of order) {
        const r = b.getBoundingClientRect();
        const up = `translate(${top0.left - r.left - r.width * 0.55}px, 0)`;
        const lift = `translate(${(top0.left - r.left) / 2}px, -26px)`;
        if (Welt.ROLLT[b.dataset.item]) {
          const down = `translate(${end.left + end.width / 2 - r.left - r.width / 2}px, ${end.top - r.top - r.height * 0.3}px) rotate(540deg) scale(0.5)`;
          const run = b.animate([{ transform: "none" }, { transform: lift, offset: 0.25 }, { transform: up, offset: 0.4 }, { transform: down }], { duration: 1100, easing: "ease-in", fill: "forwards" });
          await run.finished;
          b.style.visibility = "hidden";
          sound.tap();
        } else {
          const run = b.animate([{ transform: "none" }, { transform: lift, offset: 0.6 }, { transform: up }], { duration: 800, easing: "ease-in-out", fill: "forwards" });
          await run.finished;
          await wait(1200);
        }
      }
      drawBank();
      await wait(400);    } else if (e.type === "malen" || e.type === "falter") {
      drawBoards();
      boards.querySelectorAll(".ws-feld.on").forEach((c, i) => {
        c.style.animationDelay = `${i * 120}ms`;
        c.classList.add("paint");
      });
      await wait(900);
    } else if (e.type === "setzen") {
      kopieBrett.children[e.i].classList.toggle("on", world.state.kopie[e.i] === "1");
    } else if (e.type === "fluegel") {
      falterBrett.children[e.i].classList.toggle("on", world.state.falter.rechts[e.i] === "1");
    } else if (e.type === "richten" || e.type === "spiegeln") {
      const brett = e.type === "richten" ? kopieBrett : falterBrett;
      const soll = e.type === "richten" ? world.state.kopie : world.state.falter.rechts;
      const fix = [...brett.children].filter((c, i) => c.dataset.i !== undefined && !c.classList.contains("links") && c.classList.contains("on") !== (soll[i] === "1"));
      for (const c of fix) {
        c.classList.toggle("on");
        c.classList.add("fix");
        sound.tap();
        await wait(350);
      }
      if (fix.length) await wait(700);
    } else if (e.type === "abend") {
      kiste.classList.remove("open");
      drawBank();
      drawBoards();
    }
  }

  /** The free action: tap the box, it opens. Said each round (once per new start). */
  function open() {
    kiste.classList.add("offer");
    const asked = voice.ask(Y.kiste, true, true);
    return new Promise((resolve) => {
      const f = async () => {
        if (document.body.classList.contains("listening")) return;
        kiste.removeEventListener("click", f);
        kiste.classList.remove("offer");
        await act({ type: "auspacken", dinge: Welt.kiste(rec) });
        await asked;
        resolve();
      };
      kiste.addEventListener("click", f);
    });
  }

  /** The mouse folds the butterfly paper: the left half turns over onto the right one and back. The child sees
   *  whether the two halves lie on each other. */
  async function fold() {
    const f = world.state.falter;
    const half = el("div", "ws-fold");
    half.style.setProperty("--cols", f.cols / 2);
    [...f.felder].forEach((x, i) => {
      if (Welt.rechtsHalb(f, i)) return;
      half.append(el("span", x === "1" ? "ws-feld on" : "ws-feld"));
    });
    falterBrett.append(half);
    const told = voice.tell(Y.falten);
    await wait(100);
    half.classList.add("folded");
    await wait(900);
    sound.tap();
    await wait(1300);
    half.classList.remove("folded");
    await wait(800);
    half.remove();
    await told;
  }

  /** Painting on a board: every tap paints or wipes a cell; Fertig ends it. One answer for the skill. */
  async function paint(st, text, brett, type, now) {
    await voice.ask(text, true, true);
    brett.classList.add("painting");
    const cells = [...brett.querySelectorAll("button.ws-feld")].filter((c) => !c.classList.contains("links"));
    const offs = cells.map((c) => {
      const f = () => {
        if (document.body.classList.contains("listening")) return;
        sound.tap();
        act({ type, i: Number(c.dataset.i) });
      };
      c.addEventListener("click", f);
      return () => c.removeEventListener("click", f);
    });
    await done();
    offs.forEach((off) => off());
    brett.classList.remove("painting");
    if (type === "fluegel") await fold();
    const right = now() === st.answer;
    if (right) sound.right();
    else sound.wrong();
    count(st.skill, right);
    await voice.tell(S.said(right));
    return right;
  }

  async function ask(st) {
    if (st.form === "ding") {
      const text = st.id === "kippen" ? Y.kippen : Y.namen[st.answer];
      return askTap(text, st.skill, world.state.bank.map((d) => solids[d]), (n) => n.dataset.item === st.answer);
    }
    if (st.form === "malen") kopieBrett.classList.remove("idle");
    if (st.form === "malen") return paint(st, Y.nach, kopieBrett, "setzen", () => world.state.kopie);
    if (st.form === "falter") return paint(st, Y.haelfte, falterBrett, "fluegel", () => world.state.falter.rechts);
    const n = world.state.vorlage.n;
    const nodes = cards(st.p.bilder, (f) => grid(n, n, f, "mini"), () => Y.bildLabel);
    const right = await askTap(Y.gleich, st.skill, nodes, (x) => x.dataset.item === st.answer);
    below.replaceChildren();
    return right;
  }

  async function round() {
    voice.newTask();
    await open();
    voice.newTask();
    await wait(300);
    const p = Welt.plan(rec, world.state);
    for (const st of p.steps) {
      voice.newTask();
      const e = st.events[0];
      if (e?.type === "malen") await voice.tell(Y.malt);
      if (e?.type === "falter") await voice.tell(Y.falter);
      for (const ev of st.events) await act(ev);
      await ask(st);
      for (const ev of st.after) await act(ev);
      await wait(300);
    }
    voice.newTask();
    await onward();
    for (const e of p.end) await act(e);
    return round();
  }

  round().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
