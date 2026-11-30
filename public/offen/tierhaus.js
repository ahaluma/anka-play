// The animal house of the open Tal (#/tierhaus, 30.11.): a little house on stilts and a tree; animals come and look
// for a place. The world is simulated in tierhaus-welt.js; this screen only draws it and plays its events. The setup
// stays the same all the time (asked for 30.11.: "easy setup, like the picnic"): the house, the tree, the path where
// the animals come. The places glow when the child is to seat an animal; the animals are what the child taps.
//
// The stage is 100cqw square. Where each place is (the middle of the animal's feet, its size), in cqw:

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./tierhaus-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

const ORT = {
  auf: { x: 58, y: 25, size: 17 },
  unter: { x: 58, y: 75, size: 13 },
  neben: { x: 89, y: 76, size: 18 },
  vor: { x: 58, y: 95, size: 19 },
  hinter: { x: 47, y: 44, size: 18 }, // behind the left half of the roof: only the head shows
  zwischen: { x: 30.5, y: 76, size: 14.5 },
  weg: { x: 11, y: 97, size: 17 }, // the path, where an animal comes
};

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.tierhaus;
  const S = setup(root, { place: "tierhaus", X, title: Y.title });
  const { rec, scene, below, askTap, askStimmt, yesNo } = S;

  const stage = el("div", "th-stage");
  const layer = (cls) => {
    const n = el("div", cls);
    stage.append(n);
    return n;
  };
  layer("th-himmel");
  layer("th-wiese");
  layer("th-pfad");
  const baum = layer("th-baum");
  baum.append(el("span", "th-stamm"), el("span", "th-krone"));
  const hinten = layer("th-hinten"); // the animal behind the house is drawn under it
  const haus = layer("th-haus");
  haus.setAttribute("aria-label", Y.haus);
  haus.innerHTML = `<svg viewBox="0 0 40 52" preserveAspectRatio="none" aria-hidden="true">
    <rect x="4" y="38" width="3" height="14" rx="1" class="th-stelze"/><rect x="33" y="38" width="3" height="14" rx="1" class="th-stelze"/>
    <rect x="3" y="18" width="34" height="21" rx="1.5" class="th-wand"/>
    <path d="M0 19 20 2 40 19Z" class="th-dach"/>
    <rect x="16" y="25" width="8" height="14" rx="4" class="th-tuer"/>
    <rect x="6.5" y="23" width="6" height="6" rx="1" class="th-fenster"/><rect x="27.5" y="23" width="6" height="6" rx="1" class="th-fenster"/></svg>`;
  const vorne = layer("th-vorne"); // every other animal, and the places
  const wolke = layer("th-wolke"); // the rain cloud (the 🔑 question "Wo bleibt … trocken?")
  wolke.append(el("span", "th-wolke-in"), el("span", "th-tropfen"));
  scene.append(stage);

  const world = Welt.create();
  const tiere = {}; // the animals by art, kept, so they walk from place to place

  const place = (n, ort) => {
    const o = ORT[ort];
    n.style.cssText = `left:${o.x - o.size / 2}cqw;top:${o.y - o.size}cqw;width:${o.size}cqw;height:${o.size}cqw`;
    n.dataset.ort = ort;
  };

  const tier = (art) => {
    if (!tiere[art]) {
      const b = button("th-tier", Y.tierName[art]);
      b.dataset.item = art;
      b.append(figure(art));
      place(b, "weg");
      b.classList.add("kommt");
      tiere[art] = b;
    }
    return tiere[art];
  };

  /** The animals from the state of the world. */
  function draw() {
    const s = world.state;
    const da = new Set([...s.tiere.map((t) => t.art), ...(s.wartet ? [s.wartet] : [])]);
    for (const art of Object.keys(tiere)) {
      if (!da.has(art)) {
        tiere[art].remove();
        delete tiere[art];
      }
    }
    if (s.wartet) {
      const n = tier(s.wartet);
      place(n, "weg");
      vorne.append(n);
    }
    for (const t of s.tiere) {
      const n = tier(t.art);
      place(n, t.platz);
      (t.platz === "hinter" ? hinten : vorne).append(n);
    }
  }

  /** The free places glow, each a button; resolves nothing itself (askTap does). */
  const plaetze = (nur = null) =>
    Welt.spots(world.state)
      .filter((p) => !Welt.auf(world.state, p) && (!nur || nur.includes(p)))
      .map((p) => {
        const b = button("th-platz", Y.platzName[p]);
        b.dataset.item = p;
        place(b, p);
        vorne.append(b);
        return b;
      });

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) return false;
    if (e.type === "regen" || e.type === "sonne") {
      stage.classList.toggle("regnet", world.state.regen);
      await wait(700);
    } else if (e.type === "tauschen") {
      draw();
      sound.tap();
      await wait(700);
    } else if (e.type === "kommen") {
      draw();
      sound.tap();
      await wait(600);
    } else if (e.type === "setzen") {
      draw();
      sound.tap();
      await wait(650);
    } else if (e.type === "schlafen") {
      // All go into the house through the door.
      Object.values(tiere).forEach((n) => n.classList.add("schlaeft"));
      await wait(900);
      draw();
    } else {
      draw();
      await wait(250);
    }
    return true;
  }

  /** One question at the house as it is now: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    const is = (n) => String(n.dataset.item) === String(st.answer);
    if (st.id === "setz") {
      const spots = plaetze();
      await askTap(Y.setz(st.p.art, st.p.platz), st.skill, spots, is);
      spots.forEach((n) => n.remove());
    } else if (st.id === "grund") {
      const spots = plaetze(st.p.wahl);
      await askTap(Y[st.p.grund](st.p.art), st.skill, spots, is);
      spots.forEach((n) => n.remove());
    } else if (st.id === "tausch") {
      [st.p.a, st.p.b].forEach((a) => tiere[a].classList.add("gehoben"));
      await askTap(Y.tausch(st.p.a, st.p.b, st.p.sagt), st.skill, yesNo(), is);
      [st.p.a, st.p.b].forEach((a) => tiere[a]?.classList.remove("gehoben"));
    } else if (st.id === "wo") await askTap(Y.wo(st.p.platz), st.skill, Object.values(tiere), is);
    else if (st.id === "stimmt") {
      tiere[st.p.art].classList.add("gehoben");
      await askStimmt(Y.ist(st.p.art, st.p.sagt), st.skill, st.answer === "ja");
      tiere[st.p.art]?.classList.remove("gehoben");
    }
    below.replaceChildren();
    for (const e of st.after ?? []) await act(e);
    await wait(250);
  }

  let erklaert = false;
  async function runde() {
    voice.newTask();
    await act(Welt.start(rec));
    if (!erklaert) {
      erklaert = true;
      await voice.tell(Y.start);
    }
    const p = Welt.plan(rec, world.state);
    for (const st of p.steps) {
      if (st.plain) {
        // What the owl does herself: quickly, without a question.
        for (const e of st.events) await act(e);
        continue;
      }
      await question(st);
    }
    voice.newTask();
    await wait(500);
    await voice.tell(Y.ende);
    for (const e of p.end) await act(e);
    await S.roundEnd();
    return runde();
  }

  draw();
  runde().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
