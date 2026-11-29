# AnkaPlay

Small maths and thinking games for children from 3, in the years before school („अङ्क“ / *anka* = number), in German, English
and Nepali.

**Status: Neubau.** AnkaPlay is being rebuilt from the ground up, step by step. The picnic („Picknick“, the pond until 29.11.: biscuits
on two plates that are ten-frames, a bowl and a biscuit tin: how many went into the tin? sharing among two or three plates, what is left in the bowl), the
hopscotch, the garden, the hut and more. An owl asks what the child is ready for, a simulated world is behind each
place. The map on Home (an open meadow) leads to every place; the house at the top left of a place leads back.
Each place fits on one screen without scrolling, and every button has a fixed place (`offen/fit.js`, `offen/scene.js`).
The old game (maps, stations, Berg, the old Eltern area) is kept in the git history at commit `5bad194`.

## The main goal

**As little play time as possible until every skill is mastered, for children who stay until the end** (decided
29.11.). A child who gives up learns nothing more, so staying is part of the goal: every child needs enough success
to go on (about 3 of 4 answers right). AnkaPlay is not made to keep a child playing: engagement is only there to
carry the child to the end, and then the child may leave. Every design choice is judged by this: fewer questions
and fewer minutes until all is gemeistert is better, as long as the success per round does not drop; anything that
only adds play time goes. A change that affects the way to mastery says how many questions and minutes it costs or
saves, and what it does to the right answers per round for weaker children (the simulated child of the checks).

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
- `public/engine/spielzeit.js`: the daily play time the parents set (by age without a choice: 20 minutes under 6,
  30 from 6; extra time once a day: 15 or 30 minutes). When it is up the owl says goodbye at the end of the round
  and the map sleeps until tomorrow.
- `public/engine/`: what every place shares: who plays (`profiles.js`), languages (`i18n.js`, texts in
  `public/lang/`), the saved data on this device (`store.js`), and the screen parts in `ui/` (top bar, voice,
  sounds, buttons).
- `public/offen/`: the places. `places.js` the places in the order of the map's trail, `portals.js` the small pictures of the places (and the memory tables' portals), `karte.js` the map, `fit.js` one screen without scrolling,
  `skills.js` what a child can (shared by all places), `figures.js` the drawn figures.
  - the picnic (id `teich`, the pond until 29.11.; everyday things for the same run: plates, biscuits, a bowl, a tin,
    a napkin; the frogs stay in the code as a skin): `teich.js` the screen, `world.js` the simulated world, `questions.js` the question catalogue,
    `owl.js` which question comes next, `runs.js`;
  - `gamerun.js` the one owl of every place: plans a run from a place's GameRun (positions as data) and its
    Fragenkatalog with the same rules everywhere; a place only says how a question offers itself (every place since
    29.11.; the hut plans one moment of a round at a time, the garden each guess, since the child's draws and
    steering come in between);
  - the apple tree left the map on 29.11.: its sharing among two or three and the rest are the picnic's now
    (a third, blue plate comes for sharing among three); `#/apfelbaum` leads to the picnic;
  - the hopscotch (id `wiese`, the meadow until 29.11.): `wiese.js` the screen, `wiese-welt.js` its world, question
    catalogue and run: chalk fields with numbers, a ball lands on a field, a leaf hides a number, the owl hops on
    and back, children line up on the fields (every question right after the event that makes its state);
  - the garden: `garten.js` the screen, `garten-welt.js` its world: the child steers a mole to a carrot with
    arrows and guesses where a plan of arrows leads him; now and then the carrot grows where the child sees it
    (seed, sprout, carrot) with "what was before, what comes next" (from the meadow since 29.11.);
  - the beads (id `waldrand`, the edge of the wood until 29.11.): `waldrand.js` the screen, `waldrand-welt.js` its
    world: a bead necklace the child threads, the owl takes the beads off into bowls, a bead that rolls into the
    wrong bowl, and the necklace's own pattern as a rhythm to clap and stamp;
  - the hut (chance and data, a ladder race against the owl, 29.11.): `huette.js` the screen, `huette-welt.js` its
    world: the child climbs red or blue, the owl the other; new balls roll into the ball machine before every turn
    (so the race stays open), the crank brings one by honest chance, a rung on the ladder of its colour (yellow is
    nobody's and goes into a basket); whoever is at the window first wins. Between the draws: can this colour come,
    does it come for sure, can the owl win now, do you win for sure now, who has the better chance to climb, how
    many balls you still need, about how many balls are in the machine, of which colour came the most;
  - the stream: `bach.js` the screen, `bach-welt.js` its world: stones the child washes ashore, built into a
    dam, a bridge of the longer stick (the shorter one does not reach the other bank), a fence of sticks in order, a seesaw that tips;
  - the hare's house (time): `hasenhaus.js` the screen, `hasenhaus-welt.js` its world: one round is one day,
    the sun wanders from morning to night, the clock beside the house shows the full hour, the week row keeps
    each day's weather; its GameRun is the day (`RUN`: noon, evening, night, then the week), planned by the one
    owl (`gamerun.js`, which plays a position's `pass` events, here the sun wandering on, also when no question
    came there);
  - the playground (a race to the slide, 29.11.): `spielplatz.js` the screen, `spielplatz-welt.js` its world: the
    child and the owl take turns on a path of 10 numbered fields (20 once counting to 10 is sicher); each roll
    makes the next questions (the dots of the die, the owl's roll shown with her fingers, the field the child lands
    on, who rolled more, how many fields lie between, how far the slide still is, the friends of ten near the end);
    the slide needs the exact number; the game decides the rolls so the race stays close and the child wins most;
  - the workshop (solids, looking closely, copying, symmetry): `werkstatt.js` the screen, `werkstatt-welt.js`
    its world: solids come out of the box and roll down the ramp (or stay at the top), the mouse paints patterns and half
    butterflies the child copies or completes, then folds the paper to check;
  - the Fragenkatalog of a child (`skills.js` `asks`): a skill sicher for a week whose next two answers are right is
    gemeistert and leaves it; no GameRun asks it any more, and no run is filled up with it. Now and then (2 to 6
    weeks, spread out) one question comes back as a Stichprobe, only at the highest gemeistert level (`LEVELS`):
    wrong, and that level is practised again and the level below is checked next;
  - `tal.js` lists the skills of each place, in the order the parents' page shows them.
  - `weg.js` what the child sees of their own way: a petal round a place on the map for every skill learned
    there, a keepsake once all of a place is learned (kept on Home under the map), a sparkle where something new
    opened, and the owl's tip above the map where to go next (only a suggestion: every place stays open; once
    every place is done it leads to where a week's check or a Stichprobe is due);
    `meilenstein.js` what the owl says after an answer (changing praise, "Noch nicht." with the right number) and
    the moment at the end of a round when a skill or a whole place was learned. After a miss on a question with
    three or more choices (numbers, picture cards) the child gets a second try with only two left ("Noch nicht.
    Versuch es noch mal!", `scene.js`, `teich.js`, `zahlen.js` secondTry); only the first answer counts for the
    skill, so the second try makes rounds feel successful without making a skill look learnt; once every skill is
    gemeistert (the week's check passed everywhere), every keepsake comes together and the owl lets the child go
    (the parents' page then offers a certificate to print).
- Sound: `engine/ui/sound.js` makes every sound with Web Audio (no files). Every place of the open Tal has its own
  short motif (`MOTIFS`: the lid of the biscuit tin, two hops, a cuckoo clock, clinking beads, the crank, a bird,
  knocking, a drop of water, a splash, a bouncing ball), played on arrival and at the end of every round, never
  waited for, so it costs no play time.
- `public/memory/`: the memory world, its own door on Home: three tables in a ring (numbers and dots, shapes,
  sums and their results from plus up to divided). `deck.js` the boards and levels, `memory.js` the screen.
- `public/datenschutz/`: the privacy policy.
- `public/sw.js`: offline after the first visit.

## Checks (Node 22 or newer)

```sh
node tools/check-offen.mjs     # simulated children at all places, the owl's choices, the portals, the texts
node tools/check-gamerun.mjs   # the one owl: catalogue only, order, most, min and max, planned ahead
node tools/check-katalog.mjs   # gemeisterte Skills leave the Fragenkatalog, the Stichproben at the highest level
node tools/check-weg.mjs       # the child's way: keepsakes, petals that stay, the owl's tips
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
