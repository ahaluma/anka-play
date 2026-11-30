// The hut of the open Tal (#/huette): a ladder race against the owl, out of a ball machine. The world is simulated
// in huette-welt.js; this screen only draws it and plays its events. The child climbs red or blue (the owl the
// other). Balls roll into the machine, and the turn of the crank brings one by chance: it becomes a rung on the
// ladder of its colour, and whoever climbs there goes up. Yellow belongs to nobody and goes into the small basket.
// Then the balls left roll out and new ones roll in. Whoever is at the window of the hut first wins. Between the
// draws the owl asks what the balls in the machine make possible.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import { owl } from "../engine/ui/owl.js";
import * as Welt from "./huette-welt.js";
import { setup, w } from "./scene.js";
import { figure } from "./figures.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.huette;
  const S = setup(root, { place: "huette", X, title: Y.title });
  const { rec, scene, below, askTap, yesNo, cards } = S;

  const row = el("div", "hu-row");
  // The ball machine: every ball is seen in the round globe, but the child cannot choose. Tap it, the crank turns,
  // one ball rolls out of the chute.
  const glas = button("hu-glas", Y.jar);
  const globe = el("span", "hu-globe");
  const pile = el("span", "hu-pile");
  const base = el("span", "hu-base");
  const kurbel = el("span", "hu-kurbel");
  const schacht = el("span", "hu-schacht");
  const frage = el("span", "hu-frage"); // the asked colour: a ball with a question mark beside the machine
  globe.append(pile);
  base.append(kurbel, schacht);
  glas.append(globe, base);
  const glasBox = el("div", "hu-glasbox");
  glasBox.append(frage, glas);

  // The two ladders up to the window of the hut, and the small basket for yellow.
  const brett = el("div", "hu-brett");
  brett.setAttribute("aria-label", Y.board);
  const cols = {};
  const spots = { rot: [], blau: [] };
  for (const f of Welt.LEITERN) {
    const c = button(`hu-leiter c-${f}`, Y.leiter(f));
    c.dataset.f = f;
    cols[f] = c;
  }
  const korb = button("hu-col c-gelb", Y.basket("gelb"));
  korb.dataset.f = "gelb";
  cols.gelb = korb;
  brett.append(cols.rot, cols.blau, korb);
  row.append(glasBox, brett);
  scene.append(row);

  const kid = el("span", "hu-fig hu-kid");
  kid.append(figure("kind"));
  const eule = el("span", "hu-fig hu-eule");
  eule.append(owl(null, "hu-owl"));
  const figs = { kind: kid, eule };

  const world = Welt.create();
  const ball = (f, cls = "") => {
    const b = el("span", `hu-ball b-${f} ${cls}`.trim());
    b.setAttribute("aria-label", Y.ball(f));
    return b;
  };

  /** The ladders for a new race: a spot on the ground, `ziel` rungs, the window at the top. */
  function drawLadders() {
    const { ziel } = world.state;
    for (const f of Welt.LEITERN) {
      const c = cols[f];
      c.replaceChildren();
      const fenster = el("span", "hu-fenster");
      fenster.setAttribute("aria-label", Y.fenster);
      const list = [el("span", "hu-spot hu-boden")];
      for (let i = 1; i <= ziel; i++) list.push(el("span", "hu-spot hu-sprosse"));
      list.push(fenster);
      spots[f] = list;
      c.append(...[...list].reverse());
    }
    korb.replaceChildren();
    kid.remove();
    eule.remove();
  }
  /** Each figure stands on the top rung of its ladder (or on the ground, or in the window). */
  function place(wer) {
    const s = world.state;
    const f = Welt.farbeOf(s, wer);
    if (!f) return;
    const n = Math.min(s.brett[f], s.ziel);
    spots[f][s.sieger === wer ? s.ziel + 1 : n].append(figs[wer]);
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) throw new Error(`huette: the event ${e.type} cannot happen`);
    const s = world.state;
    if (e.type === "fuellen") {
      // The balls left roll out, then the new ones roll in, quickly one after the other, in a mixed order.
      const old = [...pile.children];
      if (old.length) {
        old.forEach((b) => b.classList.add("away"));
        await wait(450);
        old.forEach((b) => b.remove());
      }
      pile.classList.toggle("voll", Welt.total(s.glas) > 9);
      const order = Welt.FARBEN.flatMap((f) => Array(e.kugeln[f] ?? 0).fill(f)).sort(() => Math.random() - 0.5);
      for (const f of order) {
        pile.append(ball(f, "in"));
        sound.tap();
        await wait(90);
      }
      await wait(450);
    } else if (e.type === "start") {
      drawLadders();
      for (const wer of ["kind", "eule"]) {
        place(wer);
        figs[wer].classList.add("comes");
      }
      sound.tap();
      voice.newTask();
      await voice.tell(Y.farben(s.farben.kind, s.farben.eule));
      kid.classList.remove("comes");
      eule.classList.remove("comes");
    } else if (e.type === "ziehen") {
      // The crank turns, the balls jiggle, one leaves the globe and rolls out of the chute, then onto its ladder.
      kurbel.classList.add("turn");
      globe.classList.add("shake");
      sound.tap();
      await wait(420);
      kurbel.classList.remove("turn");
      globe.classList.remove("shake");
      const out = [...pile.children].filter((b) => b.classList.contains(`b-${e.farbe}`)).at(-1);
      out?.classList.add("out");
      await wait(250);
      out?.remove();
      const rolling = ball(e.farbe, "rolls");
      schacht.append(rolling);
      sound.tap();
      await wait(450);
      rolling.remove();
      if (e.farbe === "gelb") korb.append(ball("gelb", "lands"));
      else spots[e.farbe][s.brett[e.farbe]].prepend(ball(e.farbe, "lands rung"));
      sound.tap();
      await wait(400);
      // Whoever climbs on this ladder goes one rung up.
      const wer = e.farbe === "gelb" ? null : s.farben.kind === e.farbe ? "kind" : "eule";
      if (wer) {
        place(wer);
        figs[wer].classList.remove("climbs");
        void figs[wer].offsetWidth;
        figs[wer].classList.add("climbs");
        await wait(350);
      }
      if (s.sieger && !before.sieger) {
        sound.right();
        figs[s.sieger].classList.add("wins");
        await voice.tell(s.sieger === "kind" ? Y.gewonnen : Y.verloren);
      }
    } else if (e.type === "tauschen") {
      // The two figures change ladders, at the same height.
      await voice.tell(Y.wirTauschen);
      for (const wer of ["kind", "eule"]) {
        place(wer);
        figs[wer].classList.remove("comes");
        void figs[wer].offsetWidth;
        figs[wer].classList.add("comes");
      }
      sound.tap();
      await wait(400);
      voice.newTask();
      await voice.tell(Y.farben(s.farben.kind, s.farben.eule));
    } else if (e.type === "leeren") {
      scene.querySelectorAll(".hu-glas .hu-ball, .hu-brett .hu-ball").forEach((b) => b.classList.add("away"));
      await wait(500);
      scene.querySelectorAll(".hu-glas .hu-ball, .hu-brett .hu-ball").forEach((b) => b.remove());
      kid.classList.remove("wins");
      eule.classList.remove("wins");
    }
  }

  /** The child's draw: tap the machine. "Dreh am Automaten!" only at the first draw of a race; after that the
   *  nodding machine says it. The machine takes the tap even while the owl still says it. */
  function pull(event, say) {
    glas.classList.add("offer");
    if (say) voice.ask(Y.draw, true, true);
    return new Promise((resolve) => {
      const f = async () => {
        glas.removeEventListener("click", f);
        glas.classList.remove("offer");
        await act(event);
        resolve();
      };
      glas.addEventListener("click", f);
    });
  }

  const picks = (options) => {
    const box = el("div", "answers hu-picks");
    const nodes = options.map((f) => {
      const b = button("btn hu-pick", Y.ball(f));
      b.dataset.f = f;
      b.append(ball(f));
      box.append(b);
      return b;
    });
    below.replaceChildren(box);
    return nodes;
  };
  const numbers = (list, label) => cards(list, (z) => el("b", "hu-zahl", num(z)), label);
  /** The figure asked about stands out for the question. */
  const about = async (wer, ask) => {
    figs[wer].classList.add("gefragt");
    try {
      return await ask();
    } finally {
      figs[wer].classList.remove("gefragt");
    }
  };

  /** One question on the world as it is now. */
  async function question(st) {
    voice.newTask();
    const s = world.state;
    const janein = (text) => askTap(text, st.skill, yesNo(), (b) => b.dataset.item === st.answer);
    if (st.id === "kann" || st.id === "sicher" || st.id === "sagtEher" || st.id === "sagtMeiste" || st.id === "sagtSicher") {
      frage.replaceChildren(ball(st.p.farbe, "q"));
      frage.classList.add("on");
      const text = { kann: Y.kann, sicher: Y.sicher, sagtEher: (f) => X.eule(Y.sagtEher(f)), sagtSicher: (f) => X.eule(Y.sagtSicher(f)), sagtMeiste: (f) => X.eule(Y.sagtMeiste(f)) }[st.id];
      await janein(text(st.p.farbe));
      frage.classList.remove("on");
      frage.replaceChildren();
    } else if (st.id === "kannGewinnen") await about(st.p.wer, () => janein(st.p.wer === "kind" ? Y.kannDu : Y.kannEule));
    else if (st.id === "sicherGewinnen") await about(st.p.wer, () => janein(st.p.wer === "kind" ? Y.sicherDu : Y.sicherEule));
    else if (st.id === "mehrChance") await about(st.p.wer, () => janein(st.p.wer === "kind" ? Y.chanceDu : Y.chanceEule));
    else if (st.id === "gleich") await janein(Y.gleich);
    else if (st.id === "tauschen") {
      await janein(Y.tauschen);
      if (st.answer === "nein") await voice.tell(Y.nichtTauschen);
    }
    else if (st.id === "eher") await askTap(Y.eher, st.skill, picks(st.options), (b) => b.dataset.f === st.answer);
    else if (st.id === "nie") await askTap(Y.nie, st.skill, picks(st.options), (b) => b.dataset.f === st.answer);
    else if (st.id === "wer") {
      const nodes = cards(["kind", "eule"], (wer) => (wer === "kind" ? figure("kind", "hu-wer-fig") : owl(null, "hu-wer-fig")), (wer) => (wer === "kind" ? Y.du : Y.eule));
      await askTap(Y.wer, st.skill, nodes, (n) => n.dataset.item === st.answer);
    } else if (st.id === "brauchst") await askTap(Y.brauchst, st.skill, numbers(st.p.zahlen, (z) => String(z)), (n) => Number(n.dataset.item) === st.answer);
    else await askTap(Y.meiste, st.skill, [cols.rot, cols.blau, korb], (b) => b.dataset.f === st.answer);
    below.replaceChildren();
    for (const e of st.after ?? []) await act(e);
    await wait(300);
  }

  let erklaert = false;
  async function race() {
    voice.newTask();
    await act(Welt.start(rec));
    // The rules once a visit, before the first balls roll in.
    if (!erklaert) {
      erklaert = true;
      for (const line of [Y.regelDu(world.state.farben.kind), Y.regelEule(world.state.farben.eule), Y.gelb, Y.neu, Y.regelFenster]) {
        voice.newTask();
        await voice.tell(line);
      }
    }
    const p = Welt.plan(rec, world.state);
    let first = true;
    for (const st of p.steps) {
      if (st.tap) {
        await pull(st.events[0], first);
        first = false;
        await wait(250);
        continue;
      }
      if (st.plain) {
        for (const e of st.events) await act(e);
        continue;
      }
      await question(st);
    }
    voice.newTask();
    await wait(500);
    await act({ type: "leeren" });
    await wait(300);
    await S.roundEnd();
    return race();
  }

  race().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
