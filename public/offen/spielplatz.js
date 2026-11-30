// The playground of the open Tal (#/spielplatz): a race to the slide, the child against the owl. The world is
// simulated in spielplatz-welt.js; this screen only draws it and plays its events. A round is one race: the child
// rolls ("Tipp auf den Würfel!"), its figure hops along the numbered fields, then the owl rolls (or shows her roll
// with her fingers) and hops. Between the hops the owl asks what the race makes possible: the dots of the die, the
// field the child lands on, who rolled more, how many fields lie between the two, the field the owl hops to. After
// the race the other children line up at the slide: first, second, last.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import { owl } from "../engine/ui/owl.js";
import * as Welt from "./spielplatz-welt.js";
import { setup, w } from "./scene.js";
import { figure } from "./figures.js";

/** Where the pips of a die face sit, in a 3 × 3 grid. */
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** The other five faces of the die and their pips (seen only while it tumbles). */
const SIDES = [["back", 6], ["left", 4], ["bottom", 5], ["top", 2], ["right", 3]];

/** A small flat die face showing n. */
function miniDie(n) {
  const f = el("span", "sp-mini");
  for (let i = 0; i < 9; i++) f.append(el("span", `sp-pip${PIPS[n]?.includes(i) ? " on" : ""}`));
  return f;
}

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.spielplatz;
  const S = setup(root, { place: "spielplatz", X, title: Y.title });
  const { rec, scene, below, askNumber, askTap, askStimmt, yesNo, cards, onward } = S;

  // Above: the owl's hands and the big die with its cup. Below: the path of numbered fields to the slide.
  const top = el("div", "sp-top");
  const haende = el("div", "sp-haende");
  const hands = [0, 1].map(() => {
    const h = el("span", "sp-hand");
    for (let i = 0; i < 5; i++) h.append(el("span", "sp-finger"));
    h.append(el("span", "sp-palm"));
    haende.append(h);
    return h;
  });
  // The die is a small cube in 3D (asked 29.11.): the front face shows the roll, its top and right side are seen at
  // a slant and stay without pips at rest, so only the front is counted. They show pips only while it tumbles.
  const die = button("sp-wuerfel", Y.wuerfelLabel);
  const face = el("span", "sp-face");
  for (let i = 0; i < 9; i++) face.append(el("span", "sp-pip"));
  const cube = el("span", "sp-cube");
  for (const [side, n] of SIDES) {
    const f = el("span", `sp-side s-${side}`);
    for (let i = 0; i < 9; i++) f.append(el("span", `sp-pip${PIPS[n].includes(i) ? " on" : ""}`));
    cube.append(f);
  }
  for (const c of ["x", "y", "z"]) cube.append(el("span", `sp-core c-${c}`));
  cube.append(face);
  const hop = el("span", "sp-hop");
  hop.append(cube);
  const cup = el("span", "sp-becher");
  die.append(el("span", "sp-ring"), el("span", "sp-shadow"), hop, cup);
  // Whose turn it is: the child's figure or the owl beside the die.
  const turn = el("div", "sp-turn");
  top.append(haende, turn, die);
  const weg = el("div", "sp-weg");
  scene.append(top, weg);

  const kid = el("span", "sp-fig sp-kid");
  kid.append(figure("kind"));
  const eule = el("span", "sp-fig sp-eule");
  eule.append(owl(null, "sp-owl"));
  const turnKid = figure("kind", "sp-turn-kid");
  const turnOwl = owl(null, "sp-turn-owl");
  turn.append(turnKid, turnOwl);

  const world = Welt.create();
  /** The fields of the path: 0 is the start, ziel + 1 the slide. */
  let fields = [];
  let endRow = null;
  /** The children in the line at the slide, the first at the ladder. */
  let line = [];
  function drawPath() {
    const { ziel } = world.state;
    weg.replaceChildren();
    weg.classList.toggle("lang", ziel > 10);
    const startRow = el("div", "sp-startrow");
    const start = el("span", "sp-feld sp-start", Y.start);
    startRow.append(start);
    const grid = el("div", "sp-felder");
    fields = [start];
    for (let i = 1; i <= ziel; i++) {
      const f = el("span", "sp-feld");
      f.dataset.item = String(i);
      f.append(el("b", "sp-num", num(i)));
      grid.append(f);
      fields.push(f);
    }
    endRow = el("div", "sp-endrow");
    line = [];
    const rutsche = el("span", "sp-rutsche");
    rutsche.setAttribute("aria-label", Y.rutsche);
    rutsche.append(el("span", "sp-leiter"), el("span", "sp-bahn"));
    endRow.append(rutsche);
    fields.push(rutsche);
    weg.append(startRow, grid, endRow);
    place();
  }
  /** Each figure stands on its field; two on one field stand side by side. */
  function place() {
    const s = world.state;
    fields[s.kind].append(kid);
    fields[s.eule].append(eule);
    fields.forEach((f) => f.classList.toggle("zwei", f.contains(kid) && f.contains(eule)));
    turn.dataset.dran = s.dran;
  }
  const drawDie = () => {
    const wurf = world.state.wurf;
    die.classList.toggle("covered", !!wurf?.zu);
    const on = wurf ? PIPS[wurf.augen] : [];
    [...face.children].forEach((p, i) => p.classList.toggle("on", on.includes(i)));
  };
  const drawHands = (f = world.state.finger) => {
    const n = f && !f.zu ? f.n : 0;
    haende.classList.toggle("shown", !!f);
    hands.forEach((h, k) => {
      h.hidden = k === 1 && !(f && f.n > 5);
      [...h.querySelectorAll(".sp-finger")].forEach((x, i) => x.classList.toggle("up", k * 5 + i < n));
      h.classList.toggle("fist", !!f?.zu);
    });
  };
  drawHands();

  /** The figure hops field by field from `from` to `to`. */
  async function hopAlong(node, from, to) {
    for (let i = from + 1; i <= to; i++) {
      fields[i].append(node);
      node.classList.remove("hopping");
      void node.offsetWidth;
      node.classList.add("hopping");
      sound.tap();
      await wait(300);
    }
    node.classList.remove("hopping");
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) throw new Error(`spielplatz: the event ${e.type} cannot happen`);
    const s = world.state;
    if (e.type === "start") {
      drawDie();
      drawHands();
      drawPath();
    } else if (e.type === "wuerfeln") {
      die.classList.add("roll");
      sound.tap();
      await wait(700);
      drawDie();
      die.classList.remove("roll");
      await wait(300);
    } else if (e.type === "becher") {
      await wait(900); // a short look, then the cup
      drawDie();
      await wait(500);
    } else if (e.type === "auf") {
      drawDie();
      await wait(500);
    } else if (e.type === "zeigen") {
      drawHands();
      await wait(1300); // a short look
    } else if (e.type === "zu") {
      drawHands();
      await wait(400);
    } else if (e.type === "ziehen") {
      const wer = before.dran;
      if (before.wurf?.zu) {
        die.classList.remove("covered");
        await wait(400);
      }
      if (before.finger) {
        // The hands open again, so the child sees how far the owl hops.
        drawHands({ ...before.finger, zu: false });
        await wait(500);
      }
      if (s.stehen === wer) await voice.tell(wer === "kind" ? Y.zuviel : Y.zuvielEule);
      else await hopAlong(wer === "kind" ? kid : eule, before[wer], s[wer]);
      await wait(250);
      drawDie();
      drawHands();
      place();
    } else if (e.type === "anstellen") {
      // The children come and line up at the ladder, the first next to it.
      const box = el("div", "sp-reihe");
      line = s.reihe.map((ding) => {
        const k = el("span", `sp-anst s-${ding}`);
        k.dataset.item = ding;
        k.setAttribute("aria-label", Y.dinge[ding]);
        const d = el("span", "sp-ding");
        d.append(figure(ding === "apfel" ? "apple" : ding));
        k.append(figure("kind"), d);
        box.append(k);
        return k;
      });
      endRow.append(box);
      await voice.tell(Y.anstellen);
      await wait(300);
    } else if (e.type === "rutschen") {
      const node = s.sieger === "kind" ? kid : eule;
      fields.at(-1).append(node);
      node.classList.add("slide");
      sound.right();
      await wait(1100);
      node.classList.remove("slide");
      await voice.tell(s.sieger === "kind" ? Y.gewonnen : Y.verloren);
    }
  }

  /** The child's roll: tap the die. The die takes the tap even while the owl still says it (29.11., as the hut's
   *  machine: a tap that does nothing reads as a broken die). */
  function roll(event, text) {
    die.classList.add("offer");
    const asked = voice.ask(text, true, true);
    return new Promise((resolve) => {
      const f = async () => {
        die.removeEventListener("click", f);
        die.classList.remove("offer");
        await act(event);
        await asked;
        resolve();
      };
      die.addEventListener("click", f);
    });
  }

  const whoCards = () => {
    const { letzte } = world.state;
    return cards(
      ["kind", "eule"],
      (wer) => {
        const box = el("span", "sp-wer");
        box.append(wer === "kind" ? figure("kind", "sp-wer-fig") : owl(null, "sp-wer-fig"), miniDie(letzte[wer]));
        return box;
      },
      (wer) => (wer === "kind" ? Y.du : Y.eule),
    );
  };

  /** "Tipp von 5 runter bis 1!": the fields one after the other (30.11.). One answer for the skill: right when no
   *  tap went wrong; after a wrong tap the right field lights up and the counting goes on. */
  async function runterTippen(text, st) {
    voice.ask(text, true, true);
    let ok = true;
    const nodes = fields.slice(1, world.state.ziel + 1);
    for (const want of st.answer) {
      const node = await new Promise((resolve) => {
        const offs = nodes.map((n) => {
          const f = () => {
            if (document.body.classList.contains("listening")) return;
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
      const right = fields[want];
      if (node !== right) {
        ok = false;
        sound.wrong();
        shake(node);
        right.classList.add("answer");
        await Promise.all([voice.tell(X.wrongLook), wait(900)]);
        right.classList.remove("answer");
      }
      right.classList.add("gezaehlt");
      sound.tap();
      await wait(200);
    }
    await wait(300);
    nodes.forEach((n) => n.classList.remove("gezaehlt"));
    S.count(st.skill, ok);
    if (ok) {
      sound.right();
      await voice.tell(S.said(true));
    }
    return ok;
  }

  async function ask(st) {
    const s = world.state;
    const zahlen = () => st.p.zahlen.map((z) => num(z)).join(", ");
    if (st.id === "steht") return askNumber(Y.steht, st.skill, st.answer);
    if (st.id === "nach") return askTap(Y.nach, st.skill, fields.slice(1, s.ziel + 1), (n) => Number(n.dataset.item) === st.answer);
    if (st.id === "vorher") return askTap(Y.vorher(String(st.p.n)), st.skill, fields.slice(1, s.kind), (n) => Number(n.dataset.item) === st.answer);
    if (st.id === "runter") return askNumber(Y.runter(zahlen()), st.skill, st.answer, 10, 1);
    if (st.id === "runterSagt") return askStimmt(Y.runterSagt(zahlen()), st.skill, st.answer === "ja");
    if (st.id === "runterTipp") return runterTippen(Y.runterTipp(String(st.p.von)), st);
    if (st.id === "wuerfelSagt") return askStimmt(Y.sagt(String(st.p.sagt)), st.skill, st.answer === "ja");
    if (st.id === "wuerfel") return askNumber(st.p.zu ? Y.punkteZu : Y.punkte, st.skill, st.answer, 6, 1);
    if (st.id === "finger") return askNumber(Y.finger, st.skill, st.answer, 6, 1);
    if (st.id === "brauchst") return askNumber(Y.brauchst(String(s.kind)), st.skill, st.answer, 6, 1);
    if (st.id === "abstand") return askNumber(st.p.vorn === "kind" ? Y.vorEule : Y.vorDir, st.skill, st.answer, 10, 1);
    if (st.id === "eulesagt") return askStimmt(Y.eulesagt(String(st.p.sagt)), st.skill, st.answer === "ja");
    if (st.id === "gleich") {
      const nodes = whoCards();
      nodes.forEach((n) => n.classList.add("sp-zeigen")); // only to look at
      const right = await askTap(Y.gleich, st.skill, yesNo(), (b) => (b.dataset.item === "ja") === (st.answer === "ja"));
      below.replaceChildren();
      return right;
    }
    if (st.id === "mehr" || st.id === "weniger") {
      const right = await askTap(st.id === "mehr" ? Y.mehr : Y.weniger, st.skill, whoCards(), (n) => n.dataset.item === st.answer);
      below.replaceChildren();
      return right;
    }
    if (st.id === "reihe-tipp" || st.id === "reihe-erster") {
      const text = st.id === "reihe-tipp" ? Y.rang[st.p.rank] : st.p.rank === 0 ? Y.erster : Y.letzter;
      return askTap(text, st.skill, line, (n) => n.dataset.item === st.answer);
    }
    if (st.id === "reihe-wievielte") {
      const nodes = cards(
        s.reihe.map((_, i) => String(i + 1)),
        (i) => el("b", "sp-platz", Y.plaetze[Number(i) - 1]),
        (i) => Y.plaetze[Number(i) - 1],
      );
      const right = await askTap(Y.wievielte(Y.dinge[st.p.ding]), st.skill, nodes, (n) => Number(n.dataset.item) === st.answer);
      below.replaceChildren();
      return right;
    }
    // zeigFeld: the owl says where she hops; the child finds that field.
    if (st.id === "zeigFeld") return askTap(Y.zeigFeld(String(st.answer)), st.skill, fields.slice(1, s.ziel + 1), (n) => Number(n.dataset.item) === st.answer);
    // wohin: the child taps the field where it will land.
    const can = fields.slice(s.kind + 1, s.ziel + 1);
    return askTap(Y.wohin, st.skill, can, (n) => Number(n.dataset.item) === st.answer);
  }

  let first = true;
  async function race() {
    voice.newTask();
    await act({ type: "start", ziel: Welt.zielFor(rec) });
    const p = Welt.plan(rec, world.state);
    // "… schau schnell hin!" only when the cup will cover the die this turn.
    const quick = (i) => {
      const nextRoll = p.steps.findIndex((st, j) => j > i && st.id === "rollen");
      const upto = nextRoll < 0 ? p.steps.length : nextRoll;
      return p.steps.slice(i + 1, upto).some((st) => st.id === "wuerfel" && st.p.zu);
    };
    for (let i = 0; i < p.steps.length; i++) {
      const st = p.steps[i];
      voice.newTask();
      if (st.tap) {
        await roll(st.events[0], first ? (quick(i) ? Y.schnell : Y.wuerfel) : quick(i) ? Y.dranSchnell : Y.dran);
        first = false;
        continue;
      }
      if (st.plain) {
        if (st.id === "eule") await voice.tell(Y.euleDran);
        for (const e of st.events) await act(e);
        continue;
      }
      if (st.id === "finger") await voice.tell(Y.fingerAn);
      for (const e of st.events) await act(e);
      await ask(st);
      for (const e of st.after) await act(e);
      await wait(300);
    }
    voice.newTask();
    for (const e of p.end) await act(e);
    await onward();
    return race();
  }

  race().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
