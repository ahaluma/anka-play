# AnkaPlay

Small maths and thinking games for children from 3, in the years before school („अङ्क“ / *anka* = number), in German, English
and Nepali.

**Status: Neubau.** AnkaPlay is being rebuilt from the ground up, step by step. The picnic („Picknick“, the pond until 29.11.: biscuits
on two plates that are ten-frames, a bowl and a biscuit tin: how many went into the tin? sharing among two or three plates, what is left in the bowl), the
playground, the garden and the hut: four places since 29.11., decided so that every maths skill meant for preschool
children is learned at one of them (the hopscotch, the beads, the hill, the stream, the hare's house and the workshop
left the map; their skills move into the four, the old places stay in the git history at commit `60cc988`). An owl asks what the child is ready for, a simulated world is behind each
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

What is decided: `docs/GRUNDKONZEPT.md`; every question a child must be asked: `docs/FRAGENKATALOG.md`; which
question is asked at which place, in which game and with which learning method: `docs/ORTE.md`.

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
    `owl.js` which question comes next, `runs.js`; since 30.11. also: the owl counts aloud (did she count right?), the owl
    says which plate has more (is that right?), and the child says before how many there will be with one more;
  - `gamerun.js` the one owl of every place: plans a run from a place's GameRun (positions as data) and its
    Fragenkatalog with the same rules everywhere; a place only says how a question offers itself (every place since
    29.11.; the hut plans one moment of a round at a time, the garden each guess, since the child's draws and
    steering come in between);
  - the apple tree left the map on 29.11.: its sharing among two or three and the rest are the picnic's now
    (a third, blue plate comes for sharing among three); `#/apfelbaum` leads to the picnic;
  - the garden: `garten.js` the screen, `garten-welt.js` its world: the child steers a mole to a carrot with
    arrows and guesses where a plan of arrows leads him; now and then the carrot grows where the child sees it
    (seed, sprout, carrot) with "what was before, what comes next" (from the meadow since 29.11.), and the owl says an order of
    two pictures: does it fit? Rand: is the carrot left or right of the mole? (the plan `docs/ORTE.md`: only
    questions the garden's picture carries);
  - the hut (chance and data, a ladder race against the owl, 29.11.): `huette.js` the screen, `huette-welt.js` its
    world: the child climbs red or blue, the owl the other; new balls roll into the ball machine before every turn
    (so the race stays open), the crank brings one by honest chance, a rung on the ladder of its colour (yellow is
    nobody's and goes into a basket); whoever is at the window first wins. Between the draws: can this colour come,
    does it come for sure, can the owl win now, do you win for sure now, who has the better chance to climb, how
    many balls you still need, whether to swap colours with the owl, of which colour came the most;
  - the building blocks (30.11.): `bauklotz.js` the screen, `bauklotz-welt.js` its world: a table with a box of
    shaped blocks and a picture card that never change. The owl takes blocks out ("Tipp auf das Dreieck!", "Das ist
    ein Kreis. Stimmt das?"), puts up a card ("Bau das Haus nach!"), a block falls off ("Welcher passt in die
    Lücke?") or one lights up ("Wo ist noch ein Dreieck?"); Rand: how many corners. What the child did not build, the
    owl builds herself, so the picture always stands;
  - the sticks by the stream (30.11.): `bach.js` the screen, `bach-welt.js` its world: sand, a stream and a row of
    pebbles that never change. The owl brings sticks: the longer one becomes a bridge ("Welcher Stock ist länger?",
    "Reicht der Stock über den Bach?"), the flag goes on the higher of two upright sticks, three in order become a
    fence; Rand: how many pebbles long. The bridge always stands;
  - the animal house (30.11.): `tierhaus.js` the screen, `tierhaus-welt.js` its world: a house on stilts and a tree
    that never change. Animals come one by one ("Setz den Hasen auf das Dach!"), then "Wer sitzt unter dem Haus?",
    "Stimmt das?", two swap places, rain ("Wo bleibt der Frosch trocken?"); Rand: in front of, behind, between;
  - the bead string (30.11.): `perlen.js` the screen, `perlen-welt.js` its world: a string, a bowl of beads (each colour
    its own note) and a hook. The owl threads a pattern ("Welche Perle kommt als Nächstes?", the covered one, the
    mistake, the gap, three more), then claps and stamps ("klatschen oder stampfen?", "Mach es nach!"); Rand: growing
    chains and the chain clapped;
  - the owl's room (30.11.): `zimmer.js` the screen, `zimmer-welt.js` its world: a window with the sky, a calendar, a
    day plan and a table. Morning, noon, evening or night; the order of the owl's day ("vorher"); what takes longer;
    Rand: yesterday's weather and the days of the week;
  - the drawing boards (30.11.): `malbrett.js` the screen, `malbrett-welt.js` its world: two boards of nine fields,
    the owl's and the child's. Copy a picture exactly, which little picture is the same, the same only in blue; what
    differs, make the boards alike again, how many fields differ; Rand: the other half like in a mirror;
  - the ramp (30.11.): `rampe.js` the screen, `rampe-welt.js` its world: a board down to a basket and a crate with a
    ball, a cube, a roll and a brick. Which solid, what rolls and what stays, what looks like it at home; Rand: what
    a solid looks like from above;
  - the seesaw (30.11.): `wippe.js` the screen, `wippe-welt.js` its world: a seesaw and a basket with a pumpkin, a
    stone, an apple, a pebble and a big light balloon. Which is heavier, put something heavier on, which side goes
    down before the owl lets go, heavier or lighter, which animal makes the mouse go up;
  - the playground (a race to the slide, 29.11.): `spielplatz.js` the screen, `spielplatz-welt.js` its world: the
    child and the owl take turns on a path of 10 numbered fields (20 once counting to 10 is sicher); each roll
    makes the next questions (the dots of the die, the owl's roll shown with her fingers, the field the child lands
    on, who rolled more, how many fields lie between, the friends of ten near the end);
    the slide needs the exact number; the game decides the rolls so the race stays close and the child wins most;
  - the Fragenkatalog of a child (`skills.js` `asks`): a skill sicher for a week whose next two answers are right is
    gemeistert and leaves it; no GameRun asks it any more, and no run is filled up with it. Now and then (2 to 6
    weeks, spread out) one question comes back as a Stichprobe, only at the highest gemeistert level (`LEVELS`):
    wrong, and that level is practised again and the level below is checked next;
  - `tal.js` lists the skills of each place, in the order the parents' page shows them.
  - `weg.js` what the child sees of their own way: a petal round a place on the map for every skill learned
    there, a keepsake once all of a place is learned (kept on Home under the map), a sparkle where something new
    opened, and the owl's tip above the map where to go next (only a suggestion: every place stays open; once
    every place is done it leads to where a week's check or a Stichprobe is due);
    `meilenstein.js` what the owl says after an answer (changing praise, "Falsch." with the right number) and
    the moment at the end of a round when a skill or a whole place was learned. After a miss on a question with
    three or more choices (numbers, picture cards) the child gets a second try with only two left ("Falsch.
    Versuch es noch mal!", `scene.js`, `teich.js`, `zahlen.js` secondTry); only the first answer counts for the
    skill, so the second try makes rounds feel successful without making a skill look learnt; once every skill is
    gemeistert (the week's check passed everywhere; Rand skills, `rand` in `skills.js`, do not count for a keepsake
    or the end, 29.11.), every keepsake comes together and the owl lets the child go
    (the parents' page then offers a certificate to print).
- Sound: `engine/ui/sound.js` makes every sound with Web Audio (no files). Every place of the open Tal has its own
  short motif (`MOTIFS`: the lid of the biscuit tin, the crank, a drop of water, a bouncing ball), played on arrival and at the end of every round, never
  waited for, so it costs no play time.
- `public/memory/`: the memory world, its own door on Home: four tables in a ring (numbers and dots, shapes,
  sums and their results from plus up to divided, the old number memory). An extra: it keeps no skill record. `deck.js` the boards and levels, `memory.js` the screen.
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
