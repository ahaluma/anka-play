// The garden of the open Tal (#/garten): directions and ways, as a loop. The world is simulated in garten-welt.js;
// this screen only draws it and plays its events. A carrot grows (seen, not said), "Hilf dem Maulwurf zur Karotte!", the child steers the mole to it with
// the four arrow buttons (free, cannot be wrong: at the edge he bumps), he eats it. Then one or two guesses: a plan
// of arrows lies by the garden, "In welchem Beet kommt der Maulwurf raus?", and he digs it. Then the next carrot.
// About every second time a guess comes right after the carrot grew: "Kommt der Maulwurf genau bei der Karotte
// raus?" (tick or cross) or "In welchem Beet kommt er raus?"; if the plan brings him there, he eats it at once.
// Now and then the carrot grows where the child sees it (from the meadow, 29.11.): seed, sprout, carrot, and right
// after a step "Was war vorher?", "Was kommt danach?" or "Leg die Bilder so hin, wie es passiert ist!".
// Since the plan "Orte nach Fragenkatalog" (29.11.) every carrot is one time of the garden's day: above the garden the
// sky (the sun rises, wanders to noon and to the evening, then the night, and the mole sleeps), between the sky and
// the garden the flowers at the fence, a pattern the owl plants. After the guesses the rest of the day (garten-welt.js
// day()): the next flower, the gap the mole dug, the owl's wrong flower, her clapping, what the mole does next, the
// time of day, at night what takes longer; Rand: the week row in the sky, pots that grow by one, the flowers
// clapped, left or right of the mole. What is not asked the owl does herself, and the child sees it.

import { textsIn, num, helpers } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./garten-welt.js";
import { figure } from "./figures.js";
import { setup } from "./scene.js";
import { isOpen } from "./skills.js";

/** The figure of what the mole does, of what takes long or short, and of the weather. */
const TUN_FIG = { fruehstueck: "karotte", spielen: "ball", baden: "wanne", schlafen: "bett" };
const DAUER_FIG = { ...TUN_FIG, wachsen: "keim" };
const WETTER_FIG = { sonne: "sonne", wolke: "wolke", regen: "regen" };

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.garten;
  const S = setup(root, { place: "garten", X, title: Y.title });
  const { rec, scene, below, askTap, askStimmt, cards, count } = S;

  // The sky of the garden's day, with the week row (Rand) once yesterday and tomorrow are open.
  const sky = el("div", "gt-sky z-dawn");
  sky.setAttribute("aria-label", Y.sky);
  const sun = el("span", "gt-sun");
  const woche = el("div", "gt-woche");
  const tage = Welt.TAGE.map((t, i) => {
    const b = button("gt-tag", Y.tage[t]);
    b.dataset.tag = i;
    woche.append(b);
    return b;
  });
  sky.append(el("span", "gt-stars"), el("span", "gt-moon"), sun, woche);
  const weekShown = () => isOpen(rec, "gestern");
  // The flowers at the fence, and the air over the garden where the owl's clapping and the pots appear.
  const zaun = el("div", "gt-zaun");
  zaun.setAttribute("aria-label", Y.zaun);
  const zettel = el("div", "gt-zettel");
  const garden = el("div", "gt-garden");
  const field = el("div", "gt-field");
  const air = el("div", "gt-air");
  field.append(garden, air);
  scene.append(sky, zaun, zettel, field);

  const world = Welt.create();
  const beds = {}; // key "x,y" -> bed button
  const mole = el("span", "gt-mole");
  mole.append(figure("maulwurf"));
  mole.setAttribute("aria-label", Y.mole);
  const prop = el("span", "gt-prop");
  mole.append(prop);
  const arrow = (dir, cls = "gt-arrow-fig") => figure("pfeil", `${cls} dir-${dir}`);
  const bed = (k) => beds[k];
  const tile = (d, fresh = false) => {
    const t = el("span", `gt-tile${fresh ? " pop" : ""}`);
    t.setAttribute("aria-label", Y.dir[d]);
    t.append(arrow(d));
    return t;
  };
  let carrotNode = null;

  garden.style.setProperty("--n", world.state.n);
  for (let y = 0; y < world.state.n; y++)
    for (let x = 0; x < world.state.n; x++) {
      const k = Welt.key({ x, y });
      const b = button("gt-bed", Y.bed);
      b.dataset.key = k;
      beds[k] = b;
      garden.append(b);
    }

  const moveMole = (c, bump = false) => {
    bed(Welt.key(c)).append(mole);
    mole.classList.remove("pop");
    void mole.offsetWidth;
    mole.classList.add("pop");
    if (bump) shake(mole);
  };

  const flower = (d, cls = "", at = null) => {
    const f = at === null ? el("span", `gt-blume ${cls}`.trim()) : button(`gt-blume ${cls}`.trim(), d ? Y.blumen[d] : "");
    if (at !== null) f.dataset.at = at;
    if (d) f.append(figure(`blume-${d}`));
    return f;
  };
  /** The fence: a place for every flower, the planted ones, a gap where the mole dug, `next` lit for the answer. */
  const drawZaun = (next = false) => {
    const b = world.state.blumen;
    const slots = Array.from({ length: Welt.LAENGE }, (_, i) => (i < b.length ? flower(b[i], b[i] ? "" : "gap", i) : flower(null, i === b.length && next ? "gap next" : "leer")));
    zaun.replaceChildren(...slots);
  };
  const drawSky = () => {
    const z = world.state.zeit;
    sky.className = `gt-sky ${z === null ? "z-dawn" : `z-${Welt.ZEITEN[z]}`}`;
    scene.classList.toggle("mit-woche", weekShown());
  };
  const drawProp = () => {
    const z = world.state.zeit;
    const t = z === null ? null : Welt.TUN[Welt.ZEITEN[z]];
    prop.replaceChildren(...(t && t !== "fruehstueck" ? [figure(TUN_FIG[t])] : []));
    prop.classList.remove("pop");
    void prop.offsetWidth;
    if (t) prop.classList.add("pop");
    mole.classList.toggle("asleep", t === "schlafen");
  };
  const drawWoche = () => {
    const s = world.state;
    tage.forEach((b, i) => {
      b.classList.toggle("heute", i === s.tag);
      b.classList.toggle("vorbei", i < s.tag);
      b.replaceChildren(...(s.wetter[i] ? [figure(WETTER_FIG[s.wetter[i]])] : []));
    });
  };
  const beat = (d, cls = "") => {
    const b = el("span", `gt-beat ${cls}`.trim());
    if (d) b.append(figure(d));
    return b;
  };
  let takt = null; // the row of the owl's beats, in the air over the garden

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) return false;
    const s = world.state;
    if (e.type === "tag") {
      drawSky();
      drawWoche();
      if (weekShown()) {
        tage[s.tag].classList.add("pop");
        await voice.tell(Y.neu(Y.tage[Welt.TAGE[s.tag]]));
        tage[s.tag].classList.remove("pop");
      }
      drawProp();
    } else if (e.type === "auf" || e.type === "weiter") {
      drawSky();
      await wait(900); // the sun wanders
      drawProp();
      sound.tap();
      await wait(500);
    } else if (e.type === "anfangen") {
      zaun.querySelectorAll(".gt-blume").forEach((f) => f.classList.add("away"));
      await wait(350);
      drawZaun();
    } else if (e.type === "pflanzen" || e.type === "flicken" || e.type === "richten") {
      drawZaun();
      const at = e.type === "pflanzen" ? s.blumen.length - 1 : e.type === "richten" ? e.at : before.blumen.indexOf(null);
      zaun.children[at]?.classList.add("pop");
      sound.tap();
      await wait(e.type === "pflanzen" ? 300 : 500);
    } else if (e.type === "ausgraben" || e.type === "vertauschen") {
      zaun.children[e.at]?.classList.add("away");
      sound.tap();
      await wait(600);
      drawZaun();
      zaun.children[e.at]?.classList.add("pop");
      await wait(300);
    } else if (e.type === "takt") {
      takt = el("div", "gt-takt");
      air.replaceChildren(takt);
      await wait(300);
    } else if (e.type === "schlag") {
      takt.querySelector(".gap")?.remove();
      takt.classList.remove("zu");
      takt.append(beat(e.ding, "pop"));
      sound.move(e.ding === "klatsch" ? "👏" : "🦶");
      await wait(620); // one beat
    } else if (e.type === "still") {
      await wait(500);
      air.replaceChildren();
      takt = null;
    } else if (e.type === "toepfe" || e.type === "topf") {
      const row = air.querySelector(".gt-toepfe") ?? el("div", "gt-toepfe");
      const pot = (k) => {
        const t = el("span", "gt-topf pop");
        const fl = el("span", "gt-topf-blumen");
        for (let i = 0; i < k; i++) fl.append(figure("blume-gelb"));
        t.append(fl, figure("topf"));
        return t;
      };
      if (e.type === "toepfe") {
        row.replaceChildren();
        air.replaceChildren(row);
        for (const k of s.toepfe) {
          row.append(pot(k));
          sound.tap();
          await wait(450);
        }
      } else {
        row.querySelector(".gap")?.remove();
        row.append(pot(s.toepfe.at(-1)));
        sound.tap();
        await wait(900);
      }
    } else if (e.type === "abraeumen") {
      air.replaceChildren();
    } else if (e.type === "auftauchen") {
      moveMole(s.maul);
      sound.tap();
      await wait(500);
    } else if (e.type === "graben") {
      // The step is written on the trail: steering →, → leaves → → on the paper.
      if (before.spur?.length === 0) zettel.replaceChildren();
      zettel.append(tile(e.dir, true));
      moveMole(s.maul);
      sound.tap();
    } else if (e.type === "wachsen") {
      zettel.replaceChildren(); // a new carrot, a fresh trail
      carrotNode = el("span", "gt-veg grow");
      carrotNode.setAttribute("aria-label", Y.carrot);
      carrotNode.append(figure("karotte"));
      bed(Welt.key(e)).append(carrotNode);
      sound.tap();
      await wait(650);
    } else if (e.type === "saeen" || e.type === "spriessen") {
      // The carrot grows step by step where the child sees it: seed, sprout, carrot.
      if (e.type === "saeen") {
        zettel.replaceChildren();
        carrotNode = el("span", "gt-veg");
        bed(Welt.key(e)).append(carrotNode);
      }
      const pic = Welt.STUFEN[s.stufe - 1];
      carrotNode.setAttribute("aria-label", Y.pics[pic]);
      carrotNode.replaceChildren(figure(pic));
      carrotNode.classList.remove("grow");
      void carrotNode.offsetWidth;
      carrotNode.classList.add("grow");
      sound.tap();
      await wait(900);
    } else if (e.type === "fressen") {
      carrotNode?.classList.add("eaten");
      sound.right();
      await wait(700);
      carrotNode?.remove();
      carrotNode = null;
    } else if (e.type === "zettel") {
      zettel.replaceChildren(
        ...s.zettel.map((d) => tile(d, true)),
      );
      await wait(700);
    } else if (e.type === "ablaufen") {
      // Arrow by arrow: the arrow on the plan lights up, the mole digs one bed; at the edge he bumps.
      const way = Welt.walk(before, before.maul, before.zettel);
      const tiles = [...zettel.children];
      for (let i = 1; i < way.length; i++) {
        tiles.forEach((t, j) => t.classList.toggle("now", j === i - 1));
        moveMole(way.at(i), Welt.key(way.at(i)) === Welt.key(way.at(i - 1)));
        sound.tap();
        await wait(520);
      }
      await wait(300);
    } else if (e.type === "weglegen") {
      [...zettel.children].forEach((t) => t.classList.add("away"));
      await wait(450);
      zettel.replaceChildren();
    }
    return true;
  }

  /** The four arrow buttons in a cross, under the garden. */
  function arrowPad() {
    const box = el("div", "gt-pad");
    const keys = Welt.DIR_IDS.map((d) => {
      const b = button(`btn gt-key k-${d}`, Y.dir[d]);
      b.dataset.dir = d;
      b.append(arrow(d, "btn-sign"));
      box.append(b);
      return b;
    });
    below.replaceChildren(box);
    return keys;
  }

  /** Steering: the child digs the mole to the carrot, tap by tap. Nothing is wrong; at the edge he bumps. Every
   *  time the owl says what to do: "Hilf dem Maulwurf zur Karotte!" (asked for 28.11.). */
  function steer() {
    const keys = arrowPad();
    keys.forEach((k) => k.classList.add("offer"));
    voice.ask(Y.steer, true, true);
    return new Promise((resolve) => {
      let busy = false;
      const offs = keys.map((k) => {
        const f = async () => {
          if (busy) return;
          keys.forEach((x) => x.classList.remove("offer"));
          if (!(await act({ type: "graben", dir: k.dataset.dir }))) {
            shake(mole);
            sound.tap();
            return;
          }
          if (Welt.key(world.state.maul) !== Welt.key(world.state.karotte)) return;
          busy = true;
          offs.forEach((off) => off());
          below.replaceChildren();
          await wait(250);
          await act({ type: "fressen" });
          resolve();
        };
        k.addEventListener("click", f);
        return () => k.removeEventListener("click", f);
      });
    });
  }

  /** One guess: the plan lies down, the question, then he digs it (and eats the carrot if he lands on it). */
  async function guess(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    if (st.form === "janein") {
      // Tick or cross, signs instead of words.
      const nodes = S.yesNo();
      bed(Welt.key(world.state.karotte)).classList.add("asked");
      await askTap(Y.trifft, st.skill, nodes, (b) => b.dataset.item === st.answer);
      bed(Welt.key(world.state.karotte)).classList.remove("asked");
      below.replaceChildren();
    } else await askTap(Y.wo, st.skill, Object.values(beds), (b) => b.dataset.key === st.answer);
    for (const e of st.after) await act(e);
    await wait(300);
  }

  /** The carrot grows where the child sees it, then the question about what came before or after. */
  async function story(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    const frames = Welt.STUFEN;
    if (st.form === "pic") {
      const text = st.id === "vorher" ? Y.vorher[Welt.STUFEN[world.state.stufe - 1]] : Y.danach;
      const nodes = cards([...frames].sort(() => Math.random() - 0.5), (f) => figure(f), (f) => Y.pics[f]);
      await askTap(text, st.skill, nodes, (b) => b.dataset.item === st.answer);
      below.replaceChildren();
    } else await order(st, frames);
    for (const e of st.after) await act(e);
    await wait(300);
  }

  /** "Leg die Bilder so hin, wie es passiert ist!": three pictures tapped in order. One answer for the skill. */
  async function order(st, frames) {
    // One row of cards: a card tapped in the right order gets its number, and at the end they lie in that order.
    const nodes = cards([...frames].sort(() => Math.random() - 0.5), (f) => figure(f), (f) => Y.pics[f]);
    const row = nodes[0].parentNode;
    const place = (b, i) => {
      b.dataset.n = num(i + 1);
      b.classList.add("placed");
    };
    await voice.ask(Y.ordnen, true, true);
    let right = true;
    let done = 0;
    for (let i = 0; i < frames.length; i++) {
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
    await voice.tell(S.said(right));
    if (!right) {
      // The owl numbers the rest in order.
      for (let i = done; i < frames.length; i++) {
        place(nodes.find((x) => x.dataset.item === frames[i]), i);
        sound.tap();
        await wait(450);
      }
    }
    await wait(300);
    for (const f of frames) row.append(nodes.find((x) => x.dataset.item === f));
    await wait(900);
    below.replaceChildren();
    return right;
  }

  const mini = (z) => {
    const m = el("span", `gt-mini z-${z}`);
    m.append(el("span", "gt-sun"), el("span", "gt-moon"));
    return m;
  };
  const clapKeys = (onTap) => {
    const box = el("div", "answers tal-cards");
    for (const d of Welt.KLAENGE) {
      const b = button("btn tal-card", Y.klaenge[d]);
      const k = el("span", "gt-klang");
      k.append(figure(d));
      b.append(k);
      b.addEventListener("click", () => {
        if (document.body.classList.contains("listening")) return;
        sound.move(d === "klatsch" ? "👏" : "🦶");
        onTap(d);
      });
      box.append(b);
    }
    below.replaceChildren(box);
  };
  /** The child claps and stamps `n` beats with two big buttons; `mark(i)` shows which beat it is at. Counts once. */
  async function clapBack(st, text, n, mark = () => {}) {
    const mine = el("div", "gt-takt kind");
    air.append(mine);
    const got = [];
    mark(0);
    const asked = voice.ask(text, true, true);
    await new Promise((resolve) =>
      clapKeys((d) => {
        if (got.length >= n) return;
        got.push(d);
        mine.append(beat(d, "pop"));
        mark(got.length);
        if (got.length === n) resolve();
      }),
    );
    await asked;
    below.replaceChildren();
    const right = got.join(" ") === st.answer;
    if (right) sound.right();
    else sound.wrong();
    count(st.skill, right);
    await voice.tell(S.said(right));
    if (!right) {
      // The right beats, to compare.
      mine.replaceChildren(...st.answer.split(" ").map((d) => beat(d)));
      takt?.classList.remove("zu");
      await wait(1400);
    }
    mine.remove();
    return right;
  }

  /** One step of the rest of the day: announced, its events, the question, what follows. */
  async function dayStep(st, prev) {
    voice.newTask();
    if (st.plain) {
      for (const e of st.events) await act(e);
      await wait(200);
      return;
    }
    const e0 = st.events[0];
    if (e0?.type === "ausgraben") await voice.tell(Y.graben);
    else if (e0?.type === "vertauschen") await voice.tell(Y.falsch);
    else if (e0?.type === "takt") await voice.tell(st.form === "nach" ? Y.nachHoer : Y.hoer);
    else if (e0?.type === "weiter") await voice.tell(Y.weiter);
    for (const e of st.events) await act(e);
    await dayAsk(st, prev);
    for (const e of st.after) await act(e);
    await wait(300);
  }

  async function dayAsk(st, prev) {
    const ws = world.state;
    const pick = async (text, items, make, label) => {
      const right = await askTap(text, st.skill, cards(items, make, label), (n) => n.dataset.item === String(st.answer));
      below.replaceChildren();
      return right;
    };
    if (st.form === "blume") {
      if (st.id === "naechstes") drawZaun(true);
      const ks = Welt.kinds(ws.muster);
      const other = Welt.BLUMEN.filter((d) => !ks.includes(d));
      const easy = (rec.skills[st.skill]?.right ?? 0) < 4;
      const options = Welt.shuffled(Math.random, easy || ks.length >= 3 ? ks : [...ks, other[0]]);
      const text = st.id === "luecke" ? Y.luecke : prev?.id === "naechstes" ? Y.dann : Y.next;
      const right = await pick(text, options, (d) => figure(`blume-${d}`), (d) => Y.blumen[d]);
      drawZaun();
      return right;
    }
    if (st.form === "reihe") return askTap(Y.fehler, st.skill, [...zaun.querySelectorAll("button.gt-blume")], (n) => Number(n.dataset.at) === st.answer);
    if (st.form === "klang") {
      takt.append(beat(null, "gap"));
      return pick(Y.klangJetzt, Welt.KLAENGE, (d) => {
        const k = el("span", "gt-klang");
        k.append(figure(d));
        return k;
      }, (d) => Y.klaenge[d]);
    }
    if (st.form === "nach") {
      takt.classList.add("zu");
      return clapBack(st, Y.nach, st.answer.split(" ").length);
    }
    if (st.form === "uebertragen") {
      const ks = Welt.kinds(ws.muster);
      const n = st.answer.split(" ").length;
      const flowers = [...zaun.children];
      return clapBack(st, Y.uebertragen(ks[0], ks[1]), n, (i) => flowers.forEach((f, j) => f.classList.toggle("now", j === i && i < n)));
    }
    if (st.form === "toepfe") {
      const row = air.querySelector(".gt-toepfe");
      row?.append(el("span", "gt-topf gap"));
      const opts = Welt.shuffled(Math.random, [st.answer - 1, st.answer, st.answer + 1]);
      return pick(Y.toepfe, opts, (k) => {
        const c = el("span", "gt-topf-karte");
        c.append(el("b", "", num(k)));
        const fl = el("span", "gt-topf-blumen");
        for (let i = 0; i < k; i++) fl.append(figure("blume-gelb"));
        c.append(fl);
        return c;
      }, (k) => helpers.w(k));
    }
    if (st.form === "tun") return pick(Y.tunNext, Welt.shuffled(Math.random, Object.values(Welt.TUN)), (t) => figure(TUN_FIG[t]), (t) => Y.tun[t]);
    if (st.form === "zeit") return pick(Y.jetzt, Welt.ZEITEN, mini, (z) => Y.zeiten[z]);
    if (st.form === "stimmt") return askStimmt(Y.sagt[st.p.sagt], st.skill, st.answer === "ja");
    if (st.form === "dauer") return pick(Y.dauer(st.p.paar[0], st.p.paar[1]), st.p.paar, (d) => figure(DAUER_FIG[d]), (d) => Y.dauerName[d]);
    if (st.form === "wetter") return pick(Y.wetter, Welt.WETTER, (w) => figure(WETTER_FIG[w]), (w) => Y.wetterName[w]);
    // tag: a day of the week row.
    const text = st.id === "gestern" ? `${Y.heute(Y.tage[Welt.TAGE[ws.tag]])} ${st.p.wann === "gestern" ? Y.gestern : Y.morgen}` : Y.wochentag(Y.tage[Welt.TAGE[st.p.tag]]);
    return askTap(text, st.skill, tage, (n) => Number(n.dataset.tag) === st.answer);
  }

  /** Rand: "Ist die Karotte rechts vom Maulwurf?" right after it grew; tick or cross. */
  async function seite(st) {
    voice.newTask();
    const nodes = S.yesNo();
    await askTap(Y.seite[st.p.frage], st.skill, nodes, (b) => b.dataset.item === st.answer);
    below.replaceChildren();
    await wait(200);
  }

  async function loop() {
    voice.newTask();
    // A new day (at the start, or after the night) and a new row at the fence (at the start, or once it is full).
    for (const e of Welt.morning(rec, world.state)) await act(e);
    // The next carrot: now and then it grows where the child sees it, with a question; else it just grows.
    const c = Welt.carrot(rec, world.state);
    const grows = Welt.story(rec, world.state, c);
    if (grows) await story(grows);
    else await act(c);
    await wait(300);
    const side = Welt.seite(rec, world.state);
    if (side) await seite(side);
    // Now and then a guess right after the carrot grew: does the plan reach it, or where does he come out?
    for (const st of Welt.first(rec, world.state)) await guess(st);
    if (world.state.karotte) await steer();
    voice.newTask();
    await wait(400);
    for (const st of Welt.guesses(rec, world.state)) await guess(st);
    // The rest of this time of day: the fence, the owl's clapping, the sun wanders on, the night.
    let prev = null;
    for (const st of Welt.day(rec, world.state)) {
      await dayStep(st, prev);
      if (!st.plain) prev = st;
    }
    // The next carrot just grows: the picture shows it, nothing is said (28.11.).
    await wait(400);
    await S.roundEnd();
    return loop();
  }

  async function begin() {
    drawSky();
    drawZaun();
    for (const e of Welt.start(world.state)) await act(e);
    return loop();
  }

  begin().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
