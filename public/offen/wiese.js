// The meadow of the open Tal (#/wiese): the number path. The world is simulated in wiese-welt.js; this screen
// only draws it and plays its events. A run: the child lays the stones of the path (or, once it lies, calls the
// butterflies): nothing to get wrong. Then the owl's questions, each right after the event that makes its state:
// a butterfly lands beside a number ("Auf welchem Stein sitzt der gelbe Schmetterling?"), sits on a number and
// hides it ("Welche Zahl kommt nach sechs?"), the snail comes onto a stone ("Die Schnecke will zwei Steine weiter
// kriechen. Wo kommt sie an?"), hedgehogs walk to the flower one behind the other ("Tipp auf den dritten Igel!"; the
// path is put away meanwhile, no numbers in sight), the story beside the flower grows ("Was war vorher?"). The path
// stays while the child is here.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./wiese-welt.js";
import { figure } from "./figures.js";
import { setup, w } from "./scene.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.wiese;
  const S = setup(root, { place: "wiese", X, title: Y.title });
  const { rec, count, scene, below, askNumber, askTap, cards, onward } = S;

  const top = el("div", "wiese-top");
  const flower = el("div", "wiese-flower");
  flower.append(figure("blume"));
  const story = el("div", "wiese-story");
  top.append(el("span", "wiese-reihe"), flower, story);
  const path = el("div", "wiese-path");
  // The hedgehogs' trail to the flower: shown instead of the path while they walk (first one in front, at the flower).
  const trail = el("div", "wiese-trail");
  const goal = el("span", "wiese-goal");
  goal.append(figure("blume"));
  scene.append(top, trail, path);

  const world = Welt.create();
  const stones = []; // stones[k - 1] is stone k
  let snail = null;
  let seeker = null;

  const falter = (farbe, tap = false) => {
    const f = tap ? button(`wiese-falter c-${farbe}`, `${Y.farbe[farbe]} ${Y.butterfly}`) : el("span", `wiese-falter c-${farbe}`);
    f.dataset.farbe = farbe;
    f.append(figure("falter"));
    return f;
  };
  const showStory = (grow) => {
    const { art, stufe } = world.state.geschichte;
    story.replaceChildren(figure(Welt.STORIES[art].at(stufe - 1)));
    story.setAttribute("aria-label", Y.pics[Welt.STORIES[art].at(stufe - 1)]);
    if (grow) {
      story.classList.remove("grow");
      void story.offsetWidth;
      story.classList.add("grow");
    }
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
      const f = falter(e.farbe);
      f.classList.add("pop");
      if (e.type === "zudecken") f.classList.add("deckt");
      stone(e.stein).append(f);
      await wait(600);
    } else if (e.type === "suchen") {
      seeker = falter(e.farbe);
      seeker.classList.replace("wiese-falter", "wiese-seeker");
      scene.append(seeker);
      await wait(400);
    } else if (e.type === "wegfliegen") {
      const f = stone(e.stein).querySelector(".wiese-falter");
      f.classList.add("away");
      await wait(500);
      f.remove();
    } else if (e.type === "schnecke") {
      snail?.remove();
      snail = el("span", "wiese-snail pop");
      snail.append(figure("schnecke"));
      stone(e.stein).append(snail);
      await wait(600);
    } else if (e.type === "kriechen") {
      // Stone by stone, so the child sees each step.
      const step = Math.sign(e.n);
      for (let k = s.schnecke - e.n + step; ; k += step) {
        stone(k).append(snail);
        sound.tap();
        await wait(450);
        if (k === s.schnecke) break;
      }
    } else if (e.type === "anstellen") {
      // The path goes away, the hedgehogs walk in one behind the other, the first one up to the flower.
      trail.replaceChildren(goal);
      scene.classList.add("walking");
      for (const ding of e.dinge) {
        const h = button("wiese-igel", `${Y.igel}, ${Y.dinge[ding]}`);
        h.dataset.ding = ding;
        const d = el("span", "wiese-ding");
        d.append(figure(ding === "apfel" ? "apple" : ding));
        h.append(figure("igel"), d);
        trail.append(h);
        sound.tap();
        await wait(450);
      }
      await wait(500);
    } else if (e.type === "saeen") {
      showStory(true);
      await wait(700);
    } else if (e.type === "wachsen") {
      showStory(true);
      await wait(900);
    } else if (e.type === "wind") {
      const gone = [...scene.querySelectorAll(".wiese-falter, .wiese-snail, .wiese-seeker, .wiese-igel")];
      gone.forEach((g) => g.classList.add("away"));
      await wait(500);
      gone.forEach((g) => g.remove());
      scene.classList.remove("walking");
      snail = null;
      seeker = null;
    }
  }

  /** The free action: every tap lays the next stone, or (once the path lies) calls a butterfly. */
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
          const r = scene.getBoundingClientRect();
          const v = falter(Welt.COLOURS.at(k % Welt.COLOURS.length));
          v.className = `wiese-visit c-${v.dataset.farbe}`;
          v.style.left = `${ev.clientX - r.left - 20}px`;
          v.style.top = `${ev.clientY - r.top - 20}px`;
          scene.append(v);
          setTimeout(() => v.remove(), 1700);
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
      const row = [...trail.querySelectorAll(".wiese-igel")];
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
    const { art } = world.state.geschichte;
    const frames = Welt.STORIES[art];
    if (st.form === "pic") {
      const nodes = cards(Welt.shuffled(Math.random, frames), (f) => figure(f), (f) => Y.pics[f]);
      const right = await askTap((st.id === "vorher" ? Y.vorher : Y.danach)[art], st.skill, nodes, (b) => b.dataset.item === st.answer);
      below.replaceChildren();
      return right;
    }
    return order(st, frames);
  }

  /** "Leg die Bilder so hin, wie es passiert ist!": three pictures tapped in order. One answer for the skill. */
  async function order(st, frames) {
    // One row of cards, no second row (one screen, 29.11.): a card tapped in the right order gets its number, and at
    // the end the cards lie in that order.
    const nodes = cards(Welt.shuffled(Math.random, frames), (f) => figure(f), (f) => Y.pics[f]);
    const row = nodes[0].parentNode;
    const place = (b, i) => {
      b.dataset.n = num(i + 1);
      b.classList.add("placed");
    };
    await voice.ask(Y.ordnen, true, true);
    let right = true;
    let done = 0;
    for (let i = 0; i < 3; i++) {
      const node = await new Promise((resolve) => {
        const left = nodes.filter((b) => !b.classList.contains("placed"));
        const offs = left.map((b) => {
          const f = () => {
            if (document.body.classList.contains("listening")) return;
            offs.forEach((off) => off());
            resolve(b);
          };
          b.classList.add("choosable");
          b.addEventListener("click", f);
          return () => {
            b.removeEventListener("click", f);
            b.classList.remove("choosable");
          };
        });
      });
      if (node.dataset.item !== frames.at(i)) {
        right = false;
        shake(node);
        break;
      }
      sound.tap();
      place(node, i);
      done++;
    }
    if (right) sound.right();
    else sound.wrong();
    count(st.skill, right);
    await voice.tell(right ? X.right : X.wrong);
    if (!right) {
      // The owl numbers the rest in order.
      for (let i = done; i < frames.length; i++) {
        place(nodes.find((x) => x.dataset.item === frames[i]), i);
        sound.tap();
        await wait(450);
      }
    }
    // The cards lie down in the order it happened.
    await wait(300);
    for (const f of frames) row.append(nodes.find((x) => x.dataset.item === f));
    await wait(900);
    below.replaceChildren();
    return right;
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
  showStory(false);
  run().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
