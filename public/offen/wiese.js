// The hopscotch of the open Tal (#/wiese, the meadow until 29.11.): the number line, chalked on the ground. The
// world is simulated in wiese-welt.js; this screen only draws it and plays its events. A run: the child taps the
// ground and the chalk draws the fields (or, once they are there, balls bounce): nothing to get wrong. Then the
// owl's questions, each right after the event that makes its state: a ball lands on a field ("Auf welchem Feld
// liegt der gelbe Ball?"), a leaf falls on a number and hides it ("Welche Zahl kommt nach sechs?"), the owl hops
// ("Die Eule hüpft zwei Felder weiter. Wo kommt sie an?", a hop sound per field), children line up on the fields,
// the first on field 1 ("Tipp auf das dritte Kind!"). The fields stay while the child is here. The world keeps its
// old words: falter is a ball (deckt: a leaf), schnecke is the owl, reihe the children.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./wiese-welt.js";
import { figure } from "./figures.js";
import { setup, w } from "./scene.js";
import { owl } from "../engine/ui/owl.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.wiese;
  const S = setup(root, { place: "wiese", X, title: Y.title });
  const { rec, scene, below, askNumber, askTap, cards, onward } = S;

  const path = el("div", "wiese-path");
  scene.append(path);

  const world = Welt.create();
  const stones = []; // stones[k - 1] is field k
  let snail = null; // the owl that hops
  let seeker = null;

  /** A ball (falter in the world), or a leaf when it hides the number. Spans: they sit inside the field buttons. */
  const falter = (farbe, deckt = false) => {
    const f = el("span", deckt ? "wiese-leaf" : `wiese-ball c-${farbe}`);
    f.dataset.farbe = farbe;
    if (deckt) f.append(figure("blatt"));
    else f.setAttribute("aria-label", `${Y.farbe[farbe]} ${Y.butterfly}`);
    return f;
  };
  const drawPath = () => {
    const s = world.state;
    path.classList.toggle("long", s.laenge > 10);
    while (stones.length < s.laenge) {
      const k = stones.length + 1;
      const b = button("wiese-stone bud", Y.stone(k));
      b.dataset.n = k;
      b.textContent = num(k);
      stones.push(b);
      path.append(b);
    }
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) throw new Error(`wiese: the event ${e.type} cannot happen`);
    const s = world.state;
    const stone = (k) => stones.at(k - 1);
    if (e.type === "verlaengern") drawPath();
    else if (e.type === "legen") {
      const b = stone(s.gelegt);
      b.classList.remove("bud");
      b.classList.add("pop");
    } else if (e.type === "landen" || e.type === "zudecken") {
      seeker?.remove();
      seeker = null;
      const f = falter(e.farbe, e.type === "zudecken");
      f.classList.add(e.type === "zudecken" ? "falls" : "lands");
      stone(e.stein).append(f);
      sound.hop();
      await wait(650);
    } else if (e.type === "suchen") {
      // The ball bounces above the fields: it wants to land on one.
      seeker = falter(e.farbe);
      seeker.classList.add("wiese-seeker");
      scene.append(seeker);
      await wait(400);
    } else if (e.type === "wegfliegen") {
      const f = stone(e.stein).querySelector(".wiese-ball, .wiese-leaf");
      f.classList.add("away");
      await wait(500);
      f.remove();
    } else if (e.type === "schnecke") {
      snail?.remove();
      snail = owl(null, "wiese-owl pop");
      snail.setAttribute("aria-label", Y.snail);
      stone(e.stein).append(snail);
      sound.hop();
      await wait(600);
    } else if (e.type === "kriechen") {
      // Field by field, a hop each, so the child sees and hears each step.
      const step = Math.sign(e.n);
      for (let k = s.schnecke - e.n + step; ; k += step) {
        stone(k).append(snail);
        snail.classList.remove("hops");
        void snail.offsetWidth;
        snail.classList.add("hops");
        sound.hop();
        await wait(480);
        if (k === s.schnecke) break;
      }
    } else if (e.type === "anstellen") {
      // The children come and stand on the fields one behind the other, the first on field 1. The owl makes room.
      if (snail) {
        snail.classList.add("away");
        await wait(400);
        snail.remove();
        snail = null;
      }
      // A flag at the front of the line, at field 1: the first child stands next to it (29.11.).
      scene.querySelector(".wiese-fahne")?.remove();
      const flag = el("span", "wiese-fahne");
      flag.append(figure("fahne"));
      stone(1).append(flag);
      await wait(300);
      for (const [i, ding] of e.dinge.entries()) {
        const h = el("span", `wiese-kind s-${ding}`);
        h.setAttribute("role", "button");
        h.setAttribute("aria-label", `${Y.igel}, ${Y.dinge[ding]}`);
        h.dataset.ding = ding;
        const d = el("span", "wiese-ding");
        d.append(figure(ding === "apfel" ? "apple" : ding));
        h.append(figure("kind"), d);
        stone(i + 1).append(h);
        sound.hop();
        await wait(420);
      }
      await wait(400);
    } else if (e.type === "wind") {
      const gone = [...scene.querySelectorAll(".wiese-ball, .wiese-leaf, .wiese-owl, .wiese-kind, .wiese-fahne")];
      gone.forEach((g) => g.classList.add("away"));
      await wait(500);
      gone.forEach((g) => g.remove());
      snail = null;
      seeker = null;
    }
  }

  const dist = (b, ev) => {
    const t = b.getBoundingClientRect();
    return Math.hypot(t.left + t.width / 2 - ev.clientX, t.top + t.height / 2 - ev.clientY);
  };

  /** The free action: every tap draws the next field, or (once the fields are there) sends a ball onto one. */
  function freeAction(start, n) {
    const text = start === "legen" ? Y.lay : Y.call;
    scene.classList.add("offer");
    const asked = voice.ask(text, true, true);
    return new Promise((resolve) => {
      let k = 0;
      const f = (ev) => {
        if (document.body.classList.contains("listening")) return;
        sound.tap();
        if (start === "legen") act({ type: "legen" });
        else {
          // The ball jumps from where the child tapped onto the nearest field, stays a moment, and rolls off.
          const r = scene.getBoundingClientRect();
          const v = falter(Welt.COLOURS.at(k % Welt.COLOURS.length));
          v.classList.add("wiese-visit");
          sound.hop();
          const x0 = ev.clientX - r.left - 17;
          const y0 = ev.clientY - r.top - 17;
          v.style.left = `${x0}px`;
          v.style.top = `${y0}px`;
          scene.append(v);
          const open = stones.filter((b) => !b.classList.contains("bud"));
          const near = open.length ? open.reduce((a, b) => (dist(b, ev) < dist(a, ev) ? b : a)) : null;
          if (near) {
            const t = near.getBoundingClientRect();
            const dx = t.left + t.width / 2 - r.left - 17 - x0;
            const dy = t.top + t.height / 2 - r.top - 17 - y0;
            const up = Math.min(dy, 0) - 50;
            v.animate(
              [
                { transform: "scale(0.6)" },
                { transform: `translate(${dx / 2}px, ${up}px)`, offset: 0.35 },
                { transform: `translate(${dx}px, ${dy}px)`, offset: 0.6 },
                { transform: `translate(${dx}px, ${dy - 14}px)`, offset: 0.72 },
                { transform: `translate(${dx}px, ${dy}px)`, offset: 0.84, opacity: 1 },
                { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 },
              ],
              { duration: 1900, easing: "ease-out", fill: "forwards" },
            );
          } else v.classList.add("bounce");
          setTimeout(() => v.remove(), 2000);
        }
        if (++k >= n) {
          scene.removeEventListener("click", f);
          scene.classList.remove("offer");
          asked.then(resolve);
        }
      };
      scene.addEventListener("click", f);
    });
  }

  /** Whoever comes is announced before, so the child watches the right place (28.11.). */
  async function announce(e) {
    const text = !e ? null : e.type === "landen" ? Y.kommt(Y.farbe[e.farbe]) : e.type === "zudecken" ? Y.deckt : e.type === "schnecke" ? Y.schnecke : e.type === "anstellen" ? Y.anstellen : null;
    if (text) await voice.tell(text);
  }

  /** The number buttons for an answer on the path: 1 to 10, or 11 to 20. Read, not counted: no dots. */
  const numberRange = (answer) => (answer > 10 ? [20, 11] : [Math.min(world.state.laenge, 10), 1]);

  async function ask(st) {
    const p = st.p;
    const farbe = (f) => Y.farbe[f];
    if (st.form === "number") {
      const text = st.id === "stein-wo" ? Y.wo(farbe(p.farbe)) : st.id === "nach" ? Y.nach(w(p.at)) : st.id === "vor" ? Y.vor(w(p.at)) : Y.zwischen(w(p.a), w(p.b));
      const [hi, lo] = numberRange(st.answer);
      return askNumber(text, st.skill, st.answer, hi, lo, true);
    }
    if (st.form === "stone") {
      const text = st.id === "stein-tipp" ? Y.tipp(num(p.stein)) : (st.id === "schnecke-weiter" ? Y.weiter : Y.zurueck)(Math.abs(p.n), w(Math.abs(p.n)));
      const open = stones.filter((b) => !b.classList.contains("bud"));
      return askTap(text, st.skill, open, (b) => Number(b.dataset.n) === st.answer);
    }
    if (st.form === "igel") {
      const row = [...path.querySelectorAll(".wiese-kind")];
      const last = st.id === "reihe-erster" && p.rank > 0;
      const text = st.id === "reihe-tipp" ? Y.rang.at(p.rank) : last ? Y.letzter : Y.erster;
      return askTap(text, st.skill, row, (h) => h.dataset.ding === st.answer);
    }
    if (st.form === "rank") {
      const n = world.state.reihe.length;
      const nodes = cards(
        Array.from({ length: n }, (_, i) => i + 1),
        (k) => el("span", "wiese-word", Y.plaetze.at(k - 1)),
        (k) => Y.plaetze.at(k - 1),
      );
      const right = await askTap(Y.wievielte(Y.dinge[p.ding]), st.skill, nodes, (b) => Number(b.dataset.item) === st.answer);
      below.replaceChildren();
      return right;
    }
  }

  async function run() {
    voice.newTask();
    scene.classList.remove("bye");
    const p = Welt.plan(rec, world.state);
    for (const e of p.before) await act(e);
    await freeAction(p.start, p.start === "legen" ? p.lay : 3);
    voice.newTask();
    await wait(500);
    for (const st of p.steps) {
      voice.newTask();
      await announce(st.events.at(0));
      for (const e of st.events) await act(e);
      await ask(st);
      for (const e of st.after) await act(e);
      await wait(300);
    }
    voice.newTask();
    for (const e of p.end) await act(e);
    await onward();
    return run();
  }

  drawPath();
  run().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
