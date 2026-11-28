// The hare's house of the open Tal (#/hasenhaus): time. The world is simulated in hasenhaus-welt.js; this screen
// only draws it and plays its events. A round is one day: "Ein neuer Tag. Heute ist Dienstag." The child taps the
// sun and it rises; the hare has breakfast. The sun wanders on (announced): "Ist es jetzt Morgen, Mittag, Abend
// oder Nacht?" Before a step: "Was macht der Hase als Nächstes?" At night, the week row below the house:
// "Tipp auf gestern!", "Wie war das Wetter gestern?", "Tipp auf den Freitag!"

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

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.hasenhaus;
  const S = setup(root, { place: "hasenhaus", X, title: Y.title, skills: Welt.SKILLS });
  const { rec, scene, below, askTap, cards, onward } = S;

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
  ground.append(house, hare, prop);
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
      await wait(900); // the sun wanders
      drawProp();
      sound.tap();
      await wait(700);
    }
  }

  /** The free action: tap the sun, it rises. Said each new day (once per new start, not per tap). */
  function sunrise() {
    sun.classList.add("offer");
    const asked = voice.ask(Y.sonne, true, true);
    return new Promise((resolve) => {
      const f = async () => {
        if (document.body.classList.contains("listening")) return;
        sun.removeEventListener("click", f);
        sun.classList.remove("offer");
        await act({ type: "auf" });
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
