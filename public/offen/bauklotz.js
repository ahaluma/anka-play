// The building blocks of the open Tal (#/bauklotz, 30.11.): a table with a box of shaped blocks and a picture card.
// The world is simulated in bauklotz-welt.js; this screen only draws it and plays its events. The setup stays the
// same all the time (asked for 30.11.: "easy setup, like the picnic"): the card on the wall, the box on the left of the
// table, the blocks beside it. The blocks themselves are what the child taps; a number to choose comes as
// cards under the scene.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./bauklotz-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

/** Where each block of a picture lies on the (square) card, in percent: x, y, width, height. */
const LAGE = {
  haus: [[10, 8, 80, 40], [27, 48, 46, 46]],
  baum: [[22, 6, 56, 56], [40, 58, 20, 36]],
  boot: [[30, 6, 40, 52], [10, 62, 80, 26]],
  auto: [[10, 28, 80, 36], [14, 62, 28, 28], [58, 62, 28, 28]],
};
const SHAPE = {
  dreieck: `<polygon points="50,2 98,98 2,98"/>`,
  kreis: `<ellipse cx="50" cy="50" rx="48" ry="48"/>`,
  quadrat: `<rect x="2" y="2" width="96" height="96" rx="3"/>`,
  rechteck: `<rect x="2" y="2" width="96" height="96" rx="3"/>`,
};

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.bauklotz;
  const S = setup(root, { place: "bauklotz", X, title: Y.title });
  const { rec, scene, below, askTap, cards, askStimmt, yesNo } = S;

  const raum = el("div", "bk-raum");
  const tisch = el("div", "bk-tisch");
  const kiste = el("div", "bk-kiste");
  kiste.setAttribute("aria-label", Y.kiste);
  kiste.append(el("span", "bk-kiste-in"));
  const flaeche = el("div", "bk-flaeche");
  const karte = el("div", "bk-karte");
  karte.setAttribute("aria-label", Y.karte);
  // The card hangs on the wall above the table, the box stands on the table, the blocks lie beside it.
  tisch.append(kiste, flaeche);
  raum.append(karte, tisch);
  scene.append(raum);

  const world = Welt.create();
  let nodes = {}; // the blocks on the table by id

  const stein = (x) => {
    const b = button(`bk-stein c-${x.farbe}${x.gross ? " gross" : ""}`, Y.formName[x.form]);
    b.dataset.item = String(x.id);
    const f = figure(x.form);
    if (x.dreh) f.style.transform = `rotate(${x.dreh}deg)`;
    b.append(f);
    return b;
  };

  /** The table and the card from the state of the world; `fresh` are the ids just taken out of the box. */
  function draw(fresh = [], landed = -1) {
    const s = world.state;
    nodes = {};
    flaeche.replaceChildren(
      ...s.tisch.map((x) => {
        const b = stein(x);
        if (fresh.includes(x.id)) b.classList.add("neu");
        nodes[x.id] = b;
        return b;
      }),
    );
    karte.replaceChildren();
    karte.classList.toggle("on", !!s.karte);
    if (!s.karte) return;
    s.karte.teile.forEach((t, i) => {
      const [x, y, w, h] = LAGE[s.karte.bild][i];
      const part = el("span", `bk-teil${t.farbe ? ` voll c-${t.farbe}` : ""}${i === landed ? " neu" : ""}`);
      part.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
      part.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${SHAPE[t.form]}</svg>`;
      part.dataset.at = i;
      karte.append(part);
    });
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) return false;
    const s = world.state;
    if (e.type === "auspacken") {
      draw(s.tisch.filter((x) => !before.tisch.some((y) => y.id === x.id)).map((x) => x.id));
      sound.tap();
      await wait(450);
    } else if (e.type === "drehen") {
      // The block turns where it lies, so the child sees its shape stay.
      const f = nodes[e.id]?.querySelector("svg");
      if (f) {
        f.style.transition = "transform 0.8s ease-in-out";
        f.style.transform = `rotate(${world.state.tisch.find((x) => x.id === e.id).dreh}deg)`;
      }
      sound.tap();
      await wait(1000);
    } else if (e.type === "zurueck") {
      const n = nodes[e.id];
      n?.classList.add("heim");
      await wait(n ? 320 : 0);
      draw();
    } else if (e.type === "legen") {
      const at = before.karte.teile.findIndex((t) => !t.farbe && t.form === before.tisch.find((x) => x.id === e.id).form);
      draw([], at);
      sound.tap();
      await wait(350);
    } else if (e.type === "fallen") {
      karte.querySelector(`[data-at="${e.at}"]`)?.classList.add("faellt");
      sound.wrong();
      await wait(600);
      draw();
    } else {
      draw();
      await wait(250);
    }
    return true;
  }

  /** "Bau es nach!": every block of the picture tapped, in any order; one answer for the skill, right when no tap
   *  went wrong. A wrong tap: the right one lights up and goes onto the card. */
  async function bauen(st) {
    voice.ask(Y.bauen(world.state.karte.bild), true, true);
    const left = st.answer.map(String);
    let ok = true;
    while (left.length) {
      const free = Object.values(nodes);
      const node = await new Promise((resolve) => {
        const offs = free.map((n) => {
          const f = () => {
            offs.forEach((off) => off());
            resolve(n);
          };
          n.classList.add("choosable");
          n.addEventListener("click", f);
          return () => {
            n.removeEventListener("click", f);
            n.classList.remove("choosable");
          };
        });
      });
      let id = node.dataset.item;
      if (!left.includes(id)) {
        ok = false;
        sound.wrong();
        shake(node);
        id = left[0];
        nodes[id].classList.add("answer");
        await Promise.all([voice.tell(X.wrongLook), wait(900)]);
      }
      left.splice(left.indexOf(id), 1);
      await act({ type: "legen", id: Number(id) });
    }
    S.count(st.skill, ok);
    if (ok) {
      sound.right();
      await voice.tell(S.said(true));
    }
  }

  /** One question on the table as it is now: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    const is = (n) => String(n.dataset.item) === String(st.answer);
    const glow = (at) => karte.querySelector(`[data-at="${at}"]`)?.classList.add("gefragt");
    if (st.id === "form") await askTap(Y.form(st.p.form), st.skill, Object.values(nodes), is);
    else if (st.id === "dreh") {
      nodes[st.p.id].classList.add("gehoben");
      await askTap(Y.dreh(st.p.sagt), st.skill, yesNo(), is);
      nodes[st.p.id]?.classList.remove("gehoben");
    } else if (st.id === "name") {
      nodes[st.p.id].classList.add("gehoben");
      await askStimmt(Y.ist(st.p.sagt), st.skill, st.answer === "ja");
      nodes[st.p.id]?.classList.remove("gehoben");
    } else if (st.id === "bauen") await bauen(st);
    else if (st.id === "luecke") await askTap(Y.luecke, st.skill, Object.values(nodes), is);
    else if (st.id === "noch") {
      glow(st.p.at);
      await askTap(Y.noch(world.state.karte.teile[st.p.at].form), st.skill, Object.values(nodes), is);
    } else if (st.id === "ecken") {
      glow(st.p.at);
      await askTap(Y.ecken, st.skill, cards(st.p.zahlen.map(String), (n) => el("b", "bk-zahl", num(Number(n))), (n) => n), is);
    }
    below.replaceChildren();
    karte.querySelectorAll(".gefragt").forEach((n) => n.classList.remove("gefragt"));
    for (const e of st.after ?? []) await act(e);
    await wait(250);
  }

  let erklaert = false;
  async function runde() {
    voice.newTask();
    if (!erklaert) {
      erklaert = true;
      await voice.tell(Y.start);
    }
    await act(Welt.auspacken(rec));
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
