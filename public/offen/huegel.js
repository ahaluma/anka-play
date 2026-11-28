// The hill of the open Tal (#/huegel), with the puddle folded in (28.11.): where is it, look closely, remember. The
// world is simulated in huegel-welt.js; this screen only draws it and plays its events. A round: the animals wait
// at the edge, the child taps places and they sit there (nothing to get wrong); the puddle below mirrors the
// hill. An animal hops: "Wer sitzt jetzt unter der Bank?" "Setz den Hasen hinter den Stein!" The wind ripples
// the puddle: "Was ist im Spiegelbild anders?" A cloud, an animal runs away: "Wer ist weggelaufen?"

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./huegel-welt.js";
import { figure } from "./figures.js";
import { setup } from "./scene.js";

const FIG = { hase: "hare", frosch: "frog", maus: "maus", vogel: "vogel" };

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.huegel;
  const S = setup(root, { place: "huegel", X, title: Y.title, skills: Welt.SKILLS });
  const { rec, scene, below, askTap, cards, onward } = S;

  /** The hill: a stone, a bench, the six places. Drawn twice: on top, and upside down in the puddle. */
  const makeHill = (cls) => {
    const hill = el("div", `hg-hill ${cls}`);
    const stone = el("span", "hg-stone");
    stone.append(figure("stein"));
    const bench = el("span", "hg-bench");
    bench.append(el("span", "hg-seat"), el("span", "hg-leg l"), el("span", "hg-leg r"));
    hill.append(stone, bench);
    return hill;
  };
  const edge = el("div", "hg-edge"); // where the animals wait
  const hill = makeHill("land");
  const spots = Object.fromEntries(
    Welt.PLAETZE.map((w) => {
      const s = button(`hg-spot at-${w}`, Y.spot);
      s.dataset.where = w;
      hill.append(s);
      return [w, s];
    }),
  );
  const puddle = el("div", "hg-puddle");
  const mirror = makeHill("mirror");
  puddle.append(mirror);
  const cloud = el("span", "hg-cloud"); // drawn in CSS, so it can cover the hill and the puddle
  scene.append(edge, hill, puddle, cloud);

  const world = Welt.create();
  const nodes = {}; // art -> the animal on the hill
  const animal = (art, cls = "", tap = true) => {
    const a = tap ? button(`hg-animal a-${art} ${cls}`.trim(), Y.animals[art][0]) : el("span", `hg-animal a-${art} ${cls}`.trim());
    a.dataset.art = art;
    a.append(figure(FIG[art]));
    return a;
  };
  /** Draw where every animal is; the mirror shows the hill, with one animal changed while the wind ripples it. */
  const draw = () => {
    const s = world.state;
    for (const t of s.tiere) {
      const a = (nodes[t.art] ??= animal(t.art));
      a.className = `hg-animal a-${t.art}${t.platz ? ` at-${t.platz}` : ""}${s.weg?.art === t.art ? " gone" : ""}`;
      (t.platz ? hill : edge).append(a);
    }
    mirror.querySelectorAll(".hg-animal").forEach((m) => m.remove());
    for (const t of Welt.sitzen(s)) {
      const art = s.spiegel?.art === t.art ? s.spiegel.statt : t.art;
      const m = animal(art, `at-${t.platz}`);
      m.dataset.platz = t.platz;
      mirror.append(m);
    }
  };
  const ripple = () => {
    puddle.classList.remove("ripple");
    void puddle.offsetWidth;
    puddle.classList.add("ripple");
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) throw new Error(`huegel: the event ${e.type} cannot happen`);
    if (e.type === "ankommen") {
      Object.values(nodes).forEach((n) => n.remove());
      for (const k of Object.keys(nodes)) delete nodes[k];
      draw();
      edge.querySelectorAll(".hg-animal").forEach((a) => a.classList.add("pop"));
      await wait(400);
    } else if (e.type === "setzen") {
      draw();
      nodes[e.art].classList.add("hop");
      sound.tap();
      await wait(650);
    } else if (e.type === "kraeuseln" || e.type === "glatt") {
      ripple();
      await wait(350);
      draw();
      await wait(500);
    } else if (e.type === "wolke") {
      scene.classList.add("cloudy");
      await wait(900);
    } else if (e.type === "weglaufen") {
      draw(); // behind the cloud: it is gone, not to be seen at the edge either
      await wait(800);
    } else if (e.type === "sonne") {
      scene.classList.remove("cloudy");
      await wait(900);
    } else if (e.type === "zurueck") {
      draw();
      sound.tap();
      await wait(650);
    } else if (e.type === "abend") {
      Object.values(nodes).forEach((n) => n.classList.add("away"));
      await wait(500);
      Object.values(nodes).forEach((n) => n.remove());
      for (const k of Object.keys(nodes)) delete nodes[k];
      draw();
    }
  }

  /** What comes is announced before, so the child watches the hill (28.11.); the picture says the rest. */
  async function announce(st) {
    const e = st.events.at(0);
    const text = !e ? null : e.type === "setzen" ? Y.huepft : e.type === "kraeuseln" ? Y.wind : e.type === "wolke" ? Y.schau : null;
    if (!text) return;
    await voice.tell(text);
    if (e.type === "wolke") await wait(2200); // time to look before the cloud comes
  }

  /** The free action: every tap on a free place lets the next animal from the edge sit there. "Tipp auf einen
   *  Platz!" only in the first round here; after that the glowing places say it. */
  function placeAll(say) {
    hill.classList.add("offer");
    const asked = say ? voice.ask(Y.sit, true, true) : Promise.resolve();
    return new Promise((resolve) => {
      let busy = Promise.resolve();
      const waiting = world.state.tiere.filter((t) => !t.platz).map((t) => t.art);
      const taken = new Set();
      let k = 0;
      const offs = Object.values(spots).map((s) => {
        const f = () => {
          const where = s.dataset.where;
          if (document.body.classList.contains("listening") || k >= waiting.length || taken.has(where) || Welt.auf(world.state, where)) return;
          taken.add(where);
          const art = waiting[k++]; // taken before the animation, so quick taps seat each animal once
          busy = busy.then(() => act({ type: "setzen", art, platz: where }));
          if (k === waiting.length) {
            offs.forEach((off) => off());
            busy.then(() => asked).then(resolve);
          }
        };
        s.addEventListener("click", f);
        return () => s.removeEventListener("click", f);
      });
    });
  }

  async function ask(st) {
    if (st.form === "tier") {
      const on = Welt.sitzen(world.state).map((t) => nodes[t.art]);
      return askTap(Y.wer(Y.at[st.p.platz]), st.skill, on, (n) => n.dataset.art === st.answer);
    }
    if (st.form === "platz") {
      nodes[st.p.art].classList.add("asked");
      hill.classList.add("choosing");
      const targets = Welt.frei(world.state).map((w) => spots[w]);
      const right = await askTap(Y.setz(Y.animals[st.p.art][1], Y.to[st.p.platz]), st.skill, targets, (n) => n.dataset.where === st.answer);
      hill.classList.remove("choosing");
      nodes[st.p.art].classList.remove("asked");
      return right;
    }
    if (st.form === "spiegel") return askTap(Y.spiegel, st.skill, [...mirror.querySelectorAll(".hg-animal")], (n) => n.dataset.platz === st.answer);
    const all = world.state.tiere.map((t) => t.art);
    const right = await askTap(Y.weg, st.skill, cards(Welt.shuffled(Math.random, all), (a) => figure(FIG[a]), (a) => Y.animals[a][0]), (n) => n.dataset.item === st.answer);
    below.replaceChildren();
    return right;
  }

  let first = true;
  async function round() {
    voice.newTask();
    await act({ type: "ankommen", arten: Welt.arten(rec) });
    await placeAll(first);
    first = false;
    hill.classList.remove("offer");
    voice.newTask();
    await wait(500);
    const p = Welt.plan(rec, world.state);
    for (const st of p.steps) {
      voice.newTask();
      await announce(st);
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
