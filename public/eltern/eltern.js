// For parents (#/eltern), the one place for grown-ups. Home opens it with a held button (engine/ui/home.js), so a
// small child does not wander in; the places themselves show nothing for parents.
//
//   - whose progress: one tab per child (and the guest, once the guest has played);
//   - what that child can, place by place in the ring's order (eltern/report.js): each skill with its stand, the
//     last answers and all of them; the memory tables with their level; the child's settings (reading aloud) and
//     deleting their progress;
//   - the children: add, change, delete (engine/ui/kidform.js);
//   - the language, how a child learns here, backup to a file and back (engine/backup.js), privacy.
// Texts in eltern/lang/<language>.js; the names of the places come from offen/lang, of the memory tables from
// memory/lang. Nothing here is read aloud.

import { shared as S, textsIn, num, lang, LANGS, setLang } from "../engine/i18n.js";
import * as profiles from "../engine/profiles.js";
import { store } from "../engine/store.js";
import { load } from "../engine/app.js";
import * as backup from "../engine/backup.js";
import { href, go } from "../engine/router.js";
import { el, button, link, icons } from "../engine/ui/parts.js";
import { kidForm } from "../engine/ui/kidform.js";
import { voice } from "../engine/ui/voice.js";
import { owl } from "../engine/ui/owl.js";
import * as Skills from "../offen/skills.js";
import { progress, memoryLevels } from "./report.js";
import * as spielzeit from "../engine/spielzeit.js";
import * as Weg from "../offen/weg.js";
import { figure, mountFigures } from "../offen/figures.js";

const T = await textsIn(new URL("./lang/", import.meta.url));
const O = await textsIn(new URL("../offen/lang/", import.meta.url));
const M = await textsIn(new URL("../memory/lang/", import.meta.url));

const kidName = (kid) => (kid ? kid.name || T.noName : T.guest);

/** An on/off switch: a checkbox that looks like one. */
function toggle(checked, label, onChange) {
  const wrap = el("label", "switch");
  const box = el("input");
  box.type = "checkbox";
  box.setAttribute("role", "switch");
  box.checked = checked;
  box.setAttribute("aria-label", label);
  box.addEventListener("change", () => onChange(box.checked));
  wrap.append(box, el("span", "slider"));
  return wrap;
}

/** A card with a heading. */
const card = (title, cls = "") => {
  const c = el("section", `card p-card ${cls}`);
  c.append(el("h2", "", title));
  return c;
};

export async function render(root, route) {
  voice.aloud = false; // this page is for grown-ups: nothing is read aloud
  document.title = `${T.title} · ${S.app}`;
  root.classList.add("parents");
  const kids = profiles.all();
  const guestRec = Skills.valid(store.get("offen:guest", null));
  const guestPlayed = guestRec.stars > 0 || Object.keys(guestRec.skills).length > 0 || store.get("memory:guest", null) !== null;
  // The child whose progress is shown: ?kind=<id>, else the child playing now, else the first, else the guest.
  const wanted = route.q.kind;
  const shown = wanted === "guest" ? null : (profiles.get(wanted) ?? profiles.current() ?? kids[0] ?? null);

  const top = el("div", "topbar");
  const home = link("icon-btn", href.home());
  home.setAttribute("aria-label", S.labels.home);
  home.innerHTML = icons.home;
  top.append(home, el("h1", "title middle", T.title), el("div", "icon-gap"));
  root.append(top, el("p", "intro", T.intro));

  // ---------- Whose progress: tabs, with two or more (or a guest who played beside children)

  const tabsFor = [...kids, ...(guestPlayed || !kids.length ? [null] : [])];
  if (tabsFor.length > 1) {
    const tabs = el("nav", "kid-tabs");
    for (const kid of tabsFor) {
      const on = (kid?.id ?? null) === (shown?.id ?? null);
      const a = link("kid-tab" + (on ? " on" : ""), href.parents(kid?.id ?? "guest"));
      a.append(owl(kid?.hat ?? null, "tab-owl"), el("span", "", kidName(kid)));
      if (on) a.setAttribute("aria-current", "page");
      tabs.append(a);
    }
    root.append(tabs);
  }

  // ---------- What this child can, place by place

  const rec = Skills.valid(store.get(`offen:${shown?.id ?? "guest"}`, null));
  const P = progress(rec);
  const prog = card(T.progressOf(kidName(shown)), "progress");
  prog.append(el("p", "p-summary", T.summary(num(P.stars), num(P.sure), num(P.skills))));
  if (!P.answers) prog.append(el("p", "muted", T.nothingYet));
  // Everything learned: the end, with a certificate to print.
  if (Weg.growth(rec).every((g) => g.done)) prog.append(finished(shown, P.skills));
  // Learned this week: what to praise the child for.
  const WEEK = 7 * 864e5;
  const fresh = Object.entries(rec.skills).filter(([, s]) => s.wasSure && s.sureSince && Date.now() - s.sureSince < WEEK).map(([id]) => id);
  if (fresh.length) {
    const box = el("div", "p-new");
    box.append(el("strong", "", T.newTitle));
    const ul = el("ul", "p-new-list");
    for (const id of fresh) if (T.skills[id]) ul.append(el("li", "", T.skills[id]));
    box.append(ul, el("p", "muted small", T.newPraise));
    prog.append(box);
  }
  for (const place of P.places) {
    const box = el("details", "place-report" + (place.played ? "" : " not-played"));
    const sum = el("summary");
    sum.append(el("span", "place-name", O.places[place.id]));
    sum.append(el("span", "muted", place.played ? T.placeSure(num(place.sure), num(place.skills.length)) : T.placeNotPlayed));
    const meter = el("span", "meter");
    const fill = el("span", "meter-fill");
    fill.style.width = (place.skills.length ? (place.sure / place.skills.length) * 100 : 0) + "%";
    meter.append(fill);
    sum.append(meter);
    box.append(sum, el("p", "muted small", T.about[place.id]));
    if (T.alltag[place.id]) {
      const idea = el("p", "small p-idea");
      idea.append(el("strong", "", `${T.everyday}: `), T.alltag[place.id]);
      box.append(idea);
    }
    const list = el("ul", "skill-list");
    for (const r of place.skills) {
      const li = el("li", `skill st-${r.stand}`);
      const head = el("div", "skill-head");
      head.append(el("span", "skill-name", T.skills[r.id]), el("span", "badge", T.stands[r.stand]));
      li.append(head);
      if (r.right + r.wrong) li.append(el("span", "muted small", `${T.lastOf(num(r.lastRight), num(r.lastN))} · ${T.total(num(r.right), num(r.wrong))}`));
      list.append(li);
    }
    box.append(list);
    prog.append(box);
  }
  // The memory world: a game without questions, only its level per table.
  const mem = memoryLevels(store.get(`memory:${shown?.id ?? "guest"}`, null));
  const memBox = el("details", "place-report" + (mem.length ? "" : " not-played"));
  const memSum = el("summary");
  memSum.append(el("span", "place-name", T.memoryTitle), el("span", "muted", mem.length ? "" : T.placeNotPlayed));
  memBox.append(memSum, el("p", "muted small", T.about.memory));
  const memList = el("ul", "skill-list");
  for (const m of mem) {
    const li = el("li", "skill");
    const head = el("div", "skill-head");
    head.append(el("span", "skill-name", M.tables[m.id]), el("span", "badge plain", T.memoryLevel(num(m.level), num(m.of))));
    li.append(head);
    memList.append(li);
  }
  memBox.append(memList);
  prog.append(memBox);
  root.append(prog);

  // ---------- Settings of this child: reading aloud; deleting their progress

  const settings = card(T.settingsTitle(kidName(shown)));
  if (shown) {
    const hint = el("span", "muted small");
    const say = () => (hint.textContent = profiles.readAloud(profiles.get(shown.id), "vorschule") ? T.readAloudOn : T.readAloudOff);
    say();
    settings.append(
      settingRow(T.readAloudTitle, hint, toggle(profiles.readAloud(shown, "vorschule"), T.readAloudLabel(kidName(shown)), (on) => {
        profiles.setReadAloud(shown.id, on ? null : false);
        say();
      })),
    );
  } else settings.append(el("p", "muted", T.guestSettings));
  settings.append(playTime(shown));
  const reset = button("btn small danger", T.reset, T.reset);
  reset.addEventListener("click", () => {
    if (!confirm(T.resetConfirm(kidName(shown)))) return;
    profiles.forget(shown?.id ?? null);
    go(href.parents(shown?.id ?? "guest"));
  });
  settings.append(reset);
  root.append(settings);

  /** All learned: a note for the parents and a certificate to print (only it is printed, see eltern.css). */
  function finished(kid, n) {
    mountFigures();
    const box = el("div", "p-done");
    box.append(el("strong", "", T.doneTitle(kidName(kid))), el("p", "small", T.doneNote));
    const cert = el("div", "p-cert");
    const ring = el("div", "p-cert-ring");
    for (const k of Object.values(Weg.KEEPSAKES)) {
      const s = el("span", "p-cert-schatz");
      s.append(figure(k));
      ring.append(s);
    }
    cert.append(el("h2", "", T.certTitle), owl(kid?.hat ?? null, "p-cert-owl"), el("p", "p-cert-name", kidName(kid)), el("p", "", T.certText(kidName(kid), num(n))), ring, el("p", "muted", new Date().toLocaleDateString(lang)));
    const print = button("btn sun", T.certPrint, T.certPrint);
    print.addEventListener("click", () => {
      document.body.classList.add("print-cert");
      window.print();
      setTimeout(() => document.body.classList.remove("print-cert"), 500);
    });
    box.append(cert, print);
    return box;
  }

  /** The daily play time (engine/spielzeit.js): minutes a day, played today, extra time for today. */
  function playTime(kid) {
    const box = el("div", "p-play");
    const pick = el("select", "p-select");
    pick.setAttribute("aria-label", T.playLabel(kidName(kid)));
    const option = (value, text) => {
      const o = el("option", "", text);
      o.value = value;
      pick.append(o);
    };
    option("age", T.playByAge(num(spielzeit.byAge(kid))));
    for (const m of spielzeit.CHOICES) option(String(m), m ? T.playMin(num(m)) : T.playFree);
    pick.value = spielzeit.chosen(kid) ? String(spielzeit.minutes(kid)) : "age";
    const today = el("span", "muted small");
    const extra = button("btn small sun", "");
    const show = () => {
      const played = num(Math.floor(spielzeit.played(kid) / 60000));
      const m = spielzeit.minutes(kid);
      today.textContent = m ? T.playToday(played, num(m + spielzeit.extraToday(kid))) : T.playTodayFree(played);
      const given = spielzeit.extraToday(kid);
      extra.textContent = given ? T.playExtraDone(num(given)) : T.playExtra(num(spielzeit.extraStep(kid)));
      extra.disabled = !!given || !m;
      extra.hidden = !m;
    };
    pick.addEventListener("change", () => {
      spielzeit.setMinutes(kid, pick.value === "age" ? null : Number(pick.value));
      show();
    });
    extra.addEventListener("click", () => {
      spielzeit.giveExtra(kid);
      show();
    });
    show();
    box.append(settingRow(T.playTitle, today, pick), extra, el("p", "muted small", T.playAbout));
    return box;
  }

  function settingRow(title, hint, control) {
    const row = el("div", "p-row");
    const info = el("div", "p-row-info");
    info.append(el("strong", "", title), hint);
    row.append(info, control);
    return row;
  }

  // ---------- Children: add, change, delete

  const kidsCard = card(T.kidsTitle);
  kidsCard.append(el("p", "muted", kids.length ? T.kidsNote : T.noKids));
  const list = el("ul", "kid-list");
  for (const kid of kids) {
    const li = el("li", "kid-row");
    const info = el("div", "kid-info");
    info.append(el("strong", "", kidName(kid)), el("span", "muted", T.years(num(profiles.age(kid)))));
    const edit = button("btn small", `${T.edit}: ${kidName(kid)}`, T.edit);
    edit.addEventListener("click", () => openForm(kid));
    const del = button("btn small", `${T.remove}: ${kidName(kid)}`, T.remove);
    del.addEventListener("click", () => {
      if (!confirm(T.removeConfirm(kidName(kid)))) return;
      profiles.remove(kid.id);
      load();
      go(href.parents());
    });
    const buttons = el("div", "kid-buttons");
    buttons.append(edit, del);
    li.append(owl(kid.hat, "row-owl"), info, buttons);
    list.append(li);
  }
  const form = el("form", "kid-form");
  form.hidden = true;
  const add = button("btn ok", T.addKid, T.addKid);
  function openForm(kid) {
    add.hidden = true;
    kidForm(form, {
      kid,
      saveText: kid ? S.home.save : T.addKid,
      onSave: (values) => {
        const id = kid ? (profiles.update(kid.id, values), kid.id) : profiles.add(values);
        load();
        go(href.parents(id));
      },
      onCancel: () => (add.hidden = false),
    });
    form.scrollIntoView({ block: "nearest" });
  }
  add.addEventListener("click", () => openForm(null));
  kidsCard.append(list, form, add);
  root.append(kidsCard);

  // ---------- Language

  const langCard = card(T.langTitle);
  const langs = el("div", "langs");
  for (const [code, l] of Object.entries(LANGS)) {
    const b = button("btn small lang-choice" + (code === lang ? " on" : ""), l.name, l.name);
    b.setAttribute("aria-pressed", String(code === lang));
    b.addEventListener("click", () => setLang(code));
    langs.append(b);
  }
  langCard.append(langs, el("p", "muted small", T.langNote));
  root.append(langCard);

  // ---------- How a child learns here

  const how = el("details", "card p-card how");
  how.append(el("summary", "", T.howTitle));
  for (const p of T.how) how.append(el("p", "", p));
  root.append(how);

  // ---------- Backup: everything to a file and back

  const bk = el("details", "card p-card");
  bk.append(el("summary", "", T.backupTitle), el("p", "", T.backupNote));
  const status = el("p", "status");
  status.setAttribute("aria-live", "polite");
  const save = button("btn sun", T.backupSave, T.backupSave);
  save.addEventListener("click", () => {
    const day = profiles.today();
    const file = new Blob([JSON.stringify(backup.pack(backup.read(), day), null, 1)], { type: "application/json" });
    const a = el("a");
    a.href = URL.createObjectURL(file);
    a.download = `ankaplay-${day}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    status.textContent = T.backupSaved;
  });
  const input = el("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.hidden = true;
  const open = button("btn", T.backupLoad, T.backupLoad);
  open.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const chosen = input.files[0];
    input.value = "";
    if (!chosen) return;
    let file = null;
    try {
      file = JSON.parse(await chosen.text());
    } catch {
      /* not JSON: unpack says it does not fit */
    }
    const got = backup.unpack(file);
    if (got.error) return void (status.textContent = got.error === "thinklab" ? T.backupOld : T.backupBad);
    if (!confirm(T.backupConfirm)) return;
    backup.write(got.data);
    load();
    status.textContent = T.backupLoaded;
    // Reload, so the language of the file and every screen start fresh.
    setTimeout(() => location.replace(location.pathname + href.parents()), 600);
  });
  const btns = el("div", "p-buttons");
  btns.append(save, open, input);
  bk.append(btns, status);
  const keepStatus = el("p", "status");
  keepStatus.setAttribute("aria-live", "polite");
  const keep = button("btn", T.keep, T.keep);
  keep.addEventListener("click", async () => {
    let kept = false;
    try {
      kept = (await navigator.storage?.persist?.()) === true;
    } catch {
      /* not offered by this browser */
    }
    keepStatus.textContent = kept ? T.kept : T.notKept;
  });
  bk.append(el("p", "muted", T.keepNote), keep, keepStatus, el("p", "muted small", T.offline));
  root.append(bk);

  // ---------- Privacy

  const privacy = card(T.privacyTitle);
  privacy.append(el("p", "", T.privacyNote), link("privacy-link", "/datenschutz/", T.privacyLink));
  root.append(privacy);

  return () => {
    root.classList.remove("parents");
    document.title = S.app;
  };
}
