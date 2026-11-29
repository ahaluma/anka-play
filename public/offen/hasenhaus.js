// The hare's house of the open Tal (#/hasenhaus): time. The world is simulated in hasenhaus-welt.js; this screen
// only draws it and plays its events. A round is one day: "Ein neuer Tag. Heute ist Dienstag." The child taps the
// sun and it rises; the hare has breakfast. The sun wanders on (announced): "Ist es jetzt Morgen, Mittag, Abend
// oder Nacht?" Before a step: "Was macht der Hase als Nächstes?" At night, the week row below the house:
// "Tipp auf gestern!", "Wie war das Wetter gestern?", "Tipp auf den Freitag!" The clock beside the house shows the
// full hour; later: "Schau auf die Uhr! Wie spät ist es?" and "Um 6 Uhr badet der Hase. Welche Uhr zeigt 6 Uhr?"

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./hasenhaus-welt.js";
import { figure } from "./figures.js";
import { setup } from "./scene.js";

/** The figure of what the hare does, and of the weather. */
const TUN_FIG = { fruehstueck: "karotte", spielen: "ball", baden: "wanne", schlafen: "bett" };
const WETTER_FIG = { sonne: "sonne", wolke: "wolke", regen: "regen" };

/** A clock face with the numbers 1 to 12, a short hour hand and a long minute hand on the 12. */
function clock(cls) {
  const c = el("span", `hs-uhr ${cls}`);
  const nums = Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 1) * Math.PI) / 6;
    return `<text x="${(50 + 36 * Math.sin(a)).toFixed(1)}" y="${(50 - 36 * Math.cos(a)).toFixed(1)}">${i + 1}</text>`;
  }).join("");
  c.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="hs-rand" cx="50" cy="50" r="47"/>${nums}<g class="hs-zeiger m"><line x1="50" y1="54" x2="50" y2="16"/></g><g class="hs-zeiger h"><line x1="50" y1="54" x2="50" y2="28"/></g><circle class="hs-mitte" cx="50" cy="50" r="4"/></svg>`;
  return c;
}
/** Turn the hands to hour h. The hour hand always turns forward; the minute hand goes round once per hour. */
function stellen(c, h, from = null) {
  const [m, s] = [c.querySelector(".hs-zeiger.m"), c.querySelector(".hs-zeiger.h")];
  c.classList.toggle("leer", h === null);
  if (h === null) return;
  const old = Number(s.dataset.deg ?? (from ?? h) * 30);
  const deg = old + ((((h * 30 - old) % 360) + 360) % 360);
  s.dataset.deg = deg;
  s.style.transform = `rotate(${deg}deg)`;
  m.style.transform = `rotate(${deg * 12}deg)`;
}

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.hasenhaus;
  const S = setup(root, { place: "hasenhaus", X, title: Y.title });
  const { rec, scene, below, askTap, askStimmt, cards, onward } = S;

  // The sky with the sun and the moon; the house with the hare; the week row.
  const sky = el("div", "hs-sky z-dawn");
  const sun = button("hs-sun", Y.sunLabel);
  const moon = el("span", "hs-moon");
  sky.append(el("span", "hs-stars"), moon, sun);
  const ground = el("div", "hs-ground");
  const house = el("span", "hs-house");
  house.append(el("span", "hs-roof"), el("span", "hs-wall"), el("span", "hs-window"), el("span", "hs-door"));
  const hare = el("span", "hs-hare");
  hare.append(figure("hare"));
  const prop = el("span", "hs-prop");
  const uhr = clock("gross");
  uhr.setAttribute("role", "img");
  uhr.setAttribute("aria-label", Y.uhrLabel);
  ground.append(house, uhr, hare, prop);
  stellen(uhr, null);
  const woche = el("div", "hs-woche");
  const tage = Welt.TAGE.map((t, i) => {
    const b = button("hs-tag", Y.tage[t]);
    b.dataset.tag = i;
    woche.append(b);
    return b;
  });
  scene.append(sky, ground, woche);

  const world = Welt.create();
  const drawSky = () => {
    const z = world.state.zeit;
    sky.className = `hs-sky ${z === null ? "z-dawn" : `z-${Welt.ZEITEN[z]}`}`;
  };
  const drawProp = () => {
    const t = Welt.tut(world.state);
    prop.replaceChildren(...(t ? [figure(TUN_FIG[t])] : []));
    prop.classList.remove("pop");
    void prop.offsetWidth;
    if (t) prop.classList.add("pop");
    hare.classList.toggle("asleep", t === "schlafen");
  };
  const drawWoche = () => {
    const s = world.state;
    tage.forEach((b, i) => {
      b.classList.toggle("heute", i === s.tag);
      b.classList.toggle("vorbei", i < s.tag);
      b.replaceChildren(...(s.wetter[i] ? [figure(WETTER_FIG[s.wetter[i]])] : []));
    });
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) throw new Error(`hasenhaus: the event ${e.type} cannot happen`);
    if (e.type === "tag") {
      drawSky();
      drawProp();
      drawWoche();
      tage[world.state.tag].classList.add("pop");
      await wait(700);
      tage[world.state.tag].classList.remove("pop");
    } else {
      drawSky();
      stellen(uhr, world.state.stunde);
      await wait(900); // the sun wanders
      drawProp();
      sound.tap();
      await wait(700);
    }
  }

  /** The free action: tap the sun, it rises. Said each new day (once per new start, not per tap). The sun takes
   *  the tap even while the owl still says it (29.11., as the hut's machine: a tap that does nothing reads as broken). */
  function sunrise() {
    sun.classList.add("offer");
    const asked = voice.ask(Y.sonne, true, true);
    return new Promise((resolve) => {
      const f = async () => {
        sun.removeEventListener("click", f);
        sun.classList.remove("offer");
        await act({ type: "auf", stunde: Welt.stunde(0) });
        await asked;
        resolve();
      };
      sun.addEventListener("click", f);
    });
  }

  const mini = (z) => {
    const m = el("span", `hs-mini z-${z}`);
    m.append(el("span", "hs-sun"), el("span", "hs-moon"));
    return m;
  };

  async function ask(st) {
    if (st.form === "zeit") {
      const right = await askTap(Y.jetzt, st.skill, cards(Welt.ZEITEN, mini, (z) => Y.zeiten[z]), (n) => n.dataset.item === st.answer);
      below.replaceChildren();
      return right;
    }
    if (st.form === "tun") {
      const opts = Welt.shuffled(Math.random, Object.values(Welt.TUN));
      const right = await askTap(Y.danach, st.skill, cards(opts, (t) => figure(TUN_FIG[t]), (t) => Y.tun[t]), (n) => n.dataset.item === st.answer);
      below.replaceChildren();
      return right;
    }
    if (st.form === "stimmt") return askStimmt(Y.sagt[st.p.sagt], st.skill, st.answer === "ja");
    if (st.form === "zahl") {
      const right = await askTap(Y.uhr, st.skill, cards(st.p.wahl, (h) => el("b", "hs-stunde", Y.stunde(h)), (h) => Y.stunde(h)), (n) => Number(n.dataset.item) === st.answer);
      below.replaceChildren();
      return right;
    }
    if (st.form === "uhren") {
      const text = `${Y.um[Welt.TUN[Welt.ZEITEN[world.state.zeit + 1]]](st.answer)} ${Y.welcheUhr(st.answer)}`;
      const make = (h) => {
        const c = clock("klein");
        stellen(c, h);
        return c;
      };
      const right = await askTap(text, st.skill, cards(st.p.wahl, make, (h) => Y.stunde(h)), (n) => Number(n.dataset.item) === st.answer);
      below.replaceChildren();
      return right;
    }
    if (st.form === "wetter") {
      const right = await askTap(Y.wetter, st.skill, cards(Welt.WETTER, (w) => figure(WETTER_FIG[w]), (w) => Y.wetterName[w]), (n) => n.dataset.item === st.answer);
      below.replaceChildren();
      return right;
    }
    const heute = Y.heute(Y.tage[Welt.TAGE[world.state.tag]]);
    const text = st.id === "gestern" ? `${heute} ${st.p.wann === "gestern" ? Y.gestern : Y.morgen}` : Y.wochentag(Y.tage[Welt.TAGE[st.p.tag]]);
    return askTap(text, st.skill, tage, (n) => Number(n.dataset.tag) === st.answer);
  }

  async function round() {
    voice.newTask();
    const morgen = (world.state.tag + 1) % 7;
    await voice.tell(Y.neu(Y.tage[Welt.TAGE[morgen]]));
    await act({ type: "tag", wetter: Welt.wetter(world.state) });
    await sunrise();
    voice.newTask();
    await wait(300);
    const p = Welt.plan(rec, world.state);
    for (const st of p.steps) {
      voice.newTask();
      // Announced only when a question follows, so the child watches the sky; a plain step just happens.
      if (!st.plain && st.events.some((e) => e.type === "weiter")) await voice.tell(Y.weiter);
      for (const e of st.events) await act(e);
      if (!st.plain) await ask(st);
      for (const e of st.after ?? []) await act(e);
      await wait(300);
    }
    voice.newTask();
    await onward();
    return round();
  }

  round().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
