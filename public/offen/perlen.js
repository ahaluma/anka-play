// The bead string of the open Tal (#/perlen, 30.11.): a string across the wall, a bowl of beads on the table, a hook
// for finished chains. The world is simulated in perlen-welt.js; this screen only draws it and plays its events. The
// setup stays the same all the time (asked for 30.11.: "easy setup, like the picnic"). Each bead colour has its own
// note, so a pattern can be seen and heard. What the owl claps and stamps appears as a row of little pictures under
// the string; clapping and stamping as answers come as two cards under the scene.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./perlen-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

const ICON = { klatsch: "👏", stampf: "🦶" };

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.perlen;
  const S = setup(root, { place: "perlen", X, title: Y.title });
  const { rec, scene, below, askTap, cards, yesNo } = S;

  const stage = el("div", "pe-stage");
  const layer = (cls) => {
    const n = el("div", cls);
    stage.append(n);
    return n;
  };
  layer("pe-wand");
  layer("pe-tisch");
  const haken = layer("pe-haken");
  haken.setAttribute("aria-label", Y.haken);
  layer("pe-schnur");
  const kette = layer("pe-kette");
  const takt = layer("pe-takt");
  const schale = layer("pe-schale");
  schale.setAttribute("aria-label", Y.schale);
  const bowl = {}; // the beads in the bowl by colour: they are what the child taps
  for (const f of Welt.FARBEN) {
    const b = button(`pe-perle pe-${f}`, Y.farbe[f]);
    b.dataset.item = f;
    bowl[f] = b;
    schale.append(b);
  }
  scene.append(stage);

  const world = Welt.create();
  let perlen = []; // the beads on the string, by index
  let deckel = false; // the next beat is covered (the question "taktDanach")

  /** The string, the hook and the beats from the state of the world; `neu` from this index on pops in. */
  function draw(neu = Infinity) {
    const s = world.state;
    perlen = s.kette.map((f, i) => {
      const b = button(`pe-perle pe-${f}${i >= neu ? " neu" : ""}${i === s.zu ? " zu" : ""}${i === s.loch ? " loch" : ""}`, i === s.zu || i === s.loch ? Y.versteckt : Y.farbe[f]);
      b.dataset.item = String(i);
      return b;
    });
    kette.replaceChildren(...perlen);
    haken.replaceChildren(...Array.from({ length: Math.min(s.haken, 6) }, () => el("span", "pe-hängt")));
    const beats = s.takt?.schlaege ?? [];
    const beat = (x) => {
      const n = el("span", "pe-schlag");
      n.append(figure(x));
      return n;
    };
    takt.replaceChildren(...beats.map(beat), ...(deckel ? [el("span", "pe-schlag zu")] : []));
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) return false;
    const s = world.state;
    if (e.type === "faedeln") {
      // One bead after the other, each with its note.
      for (let i = before.kette.length; i < s.kette.length; i++) {
        draw(i);
        perlen.slice(i + 1).forEach((n) => (n.style.visibility = "hidden"));
        sound.perle(s.kette[i]);
        await wait(e.farben.length > 3 ? 260 : 380);
      }
      draw();
    } else if (e.type === "zudecken") {
      draw(s.kette.length - 1);
      await wait(500);
    } else if (e.type === "spielen") {
      for (let i = before.takt.schlaege.length; i < s.takt.schlaege.length; i++) {
        const shown = { ...s, takt: { ...s.takt, schlaege: s.takt.schlaege.slice(0, i + 1) } };
        world.state = shown;
        draw();
        world.state = s;
        sound.move(ICON[s.takt.schlaege[i]]);
        await wait(520);
      }
      draw();
    } else if (e.type === "aufhaengen") {
      kette.classList.add("weg");
      await wait(700);
      kette.classList.remove("weg");
      draw();
      sound.tap();
    } else if (e.type === "vertauschen" || e.type === "fallen") {
      draw();
      if (e.type === "fallen") sound.wrong();
      await wait(600);
    } else {
      draw();
      if (e.type === "richten" || e.type === "einsetzen") sound.perle(s.kette[before.falsch ?? before.loch]);
      await wait(350);
    }
    return true;
  }

  /** Taps one after the other on `nodes` for each item of `truth` ("perlen": beads, "schlaege": claps and stamps).
   *  A wrong one: the right one lights up. One answer for the skill: right when no tap went wrong. */
  async function inOrder(text, st, nodes, onTap) {
    voice.ask(text, true, true);
    let ok = true;
    for (const want of st.answer) {
      const node = await new Promise((resolve) => {
        const offs = nodes.map((n) => {
          const f = () => {
            offs.forEach((off) => off());
            resolve(n);
          };
          n.classList.add("choosable");
          n.disabled = false;
          n.addEventListener("click", f);
          return () => {
            n.removeEventListener("click", f);
            n.classList.remove("choosable");
          };
        });
      });
      if (node.dataset.item !== want) {
        ok = false;
        sound.wrong();
        shake(node);
        const right = nodes.find((n) => n.dataset.item === want);
        right?.classList.add("answer");
        await Promise.all([voice.tell(X.wrongLook), wait(900)]);
        right?.classList.remove("answer");
      }
      await onTap(want);
    }
    S.count(st.skill, ok);
    if (ok) {
      sound.right();
      await voice.tell(S.said(true));
    }
  }

  const schlagKarten = () => cards(["klatsch", "stampf"], (x) => figure(x), (x) => Y.schlag[x]);

  /** One question on the string as it is now: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    if (st.id === "taktDanach") deckel = true;
    for (const e of st.events) await act(e);
    const is = (n) => String(n.dataset.item) === String(st.answer);
    const farben = Object.values(bowl);
    if (st.id === "weiter") await askTap(Y.weiter, st.skill, farben, is);
    else if (st.id === "danach") await askTap(Y.danach, st.skill, farben, is);
    else if (st.id === "loch") await askTap(Y.loch, st.skill, farben, is);
    else if (st.id === "fehler") await askTap(Y.fehler, st.skill, perlen, is);
    else if (st.id === "faedeln") {
      // Each bead tapped goes onto the string with its note.
      let n = world.state.kette.length;
      const s0 = world.state;
      await inOrder(Y.faedeln, st, farben, async (f) => {
        world.state = { ...world.state, kette: [...world.state.kette, f] };
        draw(n++);
        sound.perle(f);
        await wait(250);
      });
      world.state = s0;
      draw();
    } else if (st.id === "jetzt") await askTap(Y.jetzt, st.skill, schlagKarten(), is);
    else if (st.id === "taktDanach") await askTap(Y.taktDanach, st.skill, schlagKarten(), is);
    else if (st.id === "taktStimmt") await askTap(X.eule(Y.taktSagt[st.p.sagt]), st.skill, yesNo(), is);
    else if (st.id === "nach" || st.id === "uebertragen") {
      const text = st.id === "nach" ? Y.nach : Y.uebertragen(st.p.a, st.p.b);
      await inOrder(text, st, schlagKarten(), async (x) => {
        sound.move(ICON[x]);
        await wait(200);
      });
    } else if (st.id === "wachsend") await askTap(Y.wachsend(st.p.a), st.skill, cards(st.p.zahlen.map(String), (n) => el("b", "pe-zahl", num(Number(n))), (n) => n), is);
    below.replaceChildren();
    deckel = false;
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
    await act(Welt.anfang(world.state));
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
