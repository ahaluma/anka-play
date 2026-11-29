# AnkaPlay

Small maths and thinking games for children from 3 to 12 („अङ्क“ / *anka* = number), in German, English
and Nepali.

**Status: Neubau.** AnkaPlay is being rebuilt from the ground up, step by step. The pond („Teich“: frogs on two lily pads, and
their burrow on the shore: how many hopped in?), the apple tree (picking, sharing among hares, the rest), the
meadow, the garden, the hut and more. An owl asks what the child is ready for, a simulated world is behind each
place, and every place has portals to exactly two others, each with a small picture of where it leads.
The old game (maps, stations, Berg, the old Eltern area) is kept in the git history at commit `5bad194`.

## Try it

```sh
node tools/serve.mjs        # then open http://localhost:8080 (Node 22 or newer, nothing to install)
```

## What is where

- `public/index.html`, `public/app.css`: the one page. Routes after `#`, see `engine/router.js`.
- `public/engine/ui/home.js`: Home, the child's start: who plays (each child taps their owl with a hat, `ui/owl.js`),
  the map (`offen/karte.js`: an open meadow with every place on it and the memory table in the middle, the child's
  owl beside the place played last), and one small button at the bottom that opens the parents' page when
  held down.
- `public/eltern/`: the parents' page (`#/eltern`), the one place for grown-ups: what each child can, place by place
  (`report.js`), reading aloud and deleting progress per child, adding and changing children, the language, how a
  child learns here, backup to a file (`engine/backup.js`) and privacy. The places show nothing for parents.
- `public/engine/`: what every place shares: who plays (`profiles.js`), languages (`i18n.js`, texts in
  `public/lang/`), the saved data on this device (`store.js`), and the screen parts in `ui/` (top bar, voice,
  sounds, buttons).
- `public/offen/`: the places. `places.js` the places and their two links each, `portals.js` the portals,
  `skills.js` what a child can (shared by all places), `figures.js` the drawn figures.
  - the pond: `teich.js` the screen, `world.js` the simulated frogs, `questions.js` the question catalogue,
    `owl.js` which question comes next, `runs.js`;
  - the apple tree: `apfelbaum.js` the screen, `apfel.js` its world and plan, in the shared frame `scene.js`;
  - the meadow (with the sky folded in): `wiese.js` the screen, `wiese-welt.js` its world, question catalogue
    and run (every question right after the event that makes its state);
  - the edge of the wood (with the nests folded in): `waldrand.js` the screen, `waldrand-welt.js` its world:
    a chain the child hangs, birds that take it into the nests, the cuckoo, the owl's clapping rhythms;
  - the hut (chance and data: marbles out of a glass, a column picture of them): `huette.js` the screen,
    `huette-welt.js` its world, question catalogue and loop;
  - the stream: `bach.js` the screen, `bach-welt.js` its world: stones the child washes ashore, built into a
    dam, a bridge of the longer stick, a fence of sticks in order, a seesaw that tips;
  - the hare's house (time): `hasenhaus.js` the screen, `hasenhaus-welt.js` its world: one round is one day,
    the sun wanders from morning to night, the clock beside the house shows the full hour, the week row keeps
    each day's weather;
  - the playground (amounts at a glance): `spielplatz.js` the screen, `spielplatz-welt.js` its world: the
    child rolls, the owl shows fingers, the balls of every roll stay in the pit for estimating;
  - the workshop (solids, looking closely, copying, symmetry): `werkstatt.js` the screen, `werkstatt-welt.js`
    its world: solids come out of the box and roll off the tipped bench, the mouse paints patterns and half
    butterflies the child copies or completes;
  - `tal.js` lists the skills of each place, in the order the parents' page shows them.
- `public/memory/`: the memory world, its own door on Home: three tables in a ring (numbers and dots, shapes,
  sums and their results from plus up to divided). `deck.js` the boards and levels, `memory.js` the screen.
- `public/datenschutz/`: the privacy policy.
- `public/sw.js`: offline after the first visit.

## Checks (Node 22 or newer)

```sh
node tools/check-offen.mjs     # simulated children at all places, the owl's choices, the portals, the texts
node tools/check-memory.mjs    # the memory boards: one partner per card, right sums, levels
node tools/check-eltern.mjs    # the parents' page: every skill under a place, the report, memory levels, the backup
node tools/check-texts.mjs     # every text of the places, the memory world and the parents' page in English and Nepali too, no German left
node tools/check-offline.mjs   # sw.js lists every file (after a change: --write)
```

## Deploy

Plain HTML, CSS and JavaScript. No libraries, no build step, no tracking. Served as static files by the
Cloudflare Worker `anka-play` (`wrangler.jsonc`); every branch gets a preview link.

To set the Worker up in the Cloudflare dashboard (Workers & Pages → Create → Import a repository):

- Name `anka-play` (must match `wrangler.jsonc`), repository `ahaluma/anka-play`, production branch `main`.
- Root directory and build command: empty. Deploy command: `npx wrangler deploy`.
- Non-production branch deploy command: `npx wrangler versions upload` (the preview links).
- Settings → Domains & Routes: workers.dev and Preview URLs enabled. No variables or secrets.
