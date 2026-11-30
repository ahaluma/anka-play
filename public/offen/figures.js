// The figures of the open Tal, drawn here as light vector shapes (no emoji, no picture files): the same few
// figures come back at every place. Plain and calm: few colours, no outlines, one shared definition per figure
// (<symbol>, drawn with <use>), so even a slow phone draws a pond full of frogs easily.
//
//   mountFigures()        once per screen: the shared definitions
//   figure("frog")        an <svg> that shows one figure; also "apple", "hare", "star", "ring" (a frog under water),
//                         "mask", "pad"

const NS = "http://www.w3.org/2000/svg";

const SYMBOLS = {
  // A sitting frog seen from the front: body, two eye bumps, a smile.
  frog: `<symbol id="fig-frog" viewBox="0 0 40 40">
      <ellipse cx="20" cy="26" rx="15" ry="11" class="f-body"/>
      <circle cx="12.5" cy="14.5" r="6" class="f-body"/><circle cx="27.5" cy="14.5" r="6" class="f-body"/>
      <ellipse cx="20" cy="30" rx="8.5" ry="5.5" class="f-belly"/>
      <circle cx="12.5" cy="14" r="3.4" class="f-eye"/><circle cx="27.5" cy="14" r="3.4" class="f-eye"/>
      <circle cx="13.2" cy="14.4" r="1.7" class="f-ink"/><circle cx="28.2" cy="14.4" r="1.7" class="f-ink"/>
      <path d="M14.5 24.5q5.5 4 11 0" class="f-line"/>
    </symbol>`,
  // A round apple with a stalk and a leaf.
  apple: `<symbol id="fig-apple" viewBox="0 0 40 40">
      <path d="M20 12C13 7 5 11 5 21c0 9 6 16 11 16c2 0 3-1 4-1s2 1 4 1c5 0 11-7 11-16c0-10-8-14-15-9Z" class="f-apple"/>
      <path d="M20 12q0-5 3-8" class="f-stalk"/><path d="M22 8q5-5 10-2q-4 5-10 2Z" class="f-leaf"/>
      <ellipse cx="13" cy="19" rx="2.5" ry="4" class="f-shine"/>
    </symbol>`,
  // A hare seen from the front: two long ears, a round head, eyes, a pink nose.
  hare: `<symbol id="fig-hare" viewBox="0 0 40 40">
      <ellipse cx="14" cy="11" rx="4" ry="10" class="f-fur"/><ellipse cx="26" cy="11" rx="4" ry="10" class="f-fur"/>
      <ellipse cx="14" cy="12" rx="1.8" ry="7" class="f-ear"/><ellipse cx="26" cy="12" rx="1.8" ry="7" class="f-ear"/>
      <ellipse cx="20" cy="28" rx="13" ry="11" class="f-fur"/>
      <ellipse cx="20" cy="32" rx="7" ry="5" class="f-muzzle"/>
      <circle cx="15" cy="25" r="2" class="f-ink"/><circle cx="25" cy="25" r="2" class="f-ink"/>
      <ellipse cx="20" cy="30" rx="2.2" ry="1.6" class="f-nose"/>
    </symbol>`,
  star: `<symbol id="fig-star" viewBox="0 0 40 40">
      <path d="M20 3.5l4.9 10.4 11.4 1.4-8.4 7.8 2.2 11.3L20 28.8 9.9 34.4l2.2-11.3-8.4-7.8 11.4-1.4z" class="f-star"/>
    </symbol>`,
  // Where a frog dove: two rings on the water.
  ring: `<symbol id="fig-ring" viewBox="0 0 40 40">
      <ellipse cx="20" cy="22" rx="13" ry="5" class="f-ring"/><ellipse cx="20" cy="22" rx="6.5" ry="2.4" class="f-ring"/>
    </symbol>`,
  // A funny eye mask, drawn in the frog's own box so it sits right over the eyes; the eyes look through the holes.
  mask: `<symbol id="fig-mask" viewBox="0 0 40 40">
      <path d="M3 12Q20 5 37 12Q39.5 20.5 31 21.8Q24 22.6 20 18.6Q16 22.6 9 21.8Q.5 20.5 3 12ZM9 14.5a3.5 2.8 0 1 0 7 0a3.5 2.8 0 1 0-7 0ZM24 14.5a3.5 2.8 0 1 0 7 0a3.5 2.8 0 1 0-7 0Z" fill-rule="evenodd" class="f-mask"/>
      <path d="M3 13.5l-2.5-2.5M37 13.5l2.5-2.5" class="f-line"/>
    </symbol>`,
  // ---- The newer places (tal.js). Colours come from offen.css; a bird takes its colour from --bird.
  falter: `<symbol id="fig-falter" viewBox="0 0 40 40">
      <ellipse cx="12" cy="14" rx="9" ry="10" class="f-wing"/><ellipse cx="28" cy="14" rx="9" ry="10" class="f-wing"/>
      <ellipse cx="13" cy="28" rx="6.5" ry="7" class="f-wing2"/><ellipse cx="27" cy="28" rx="6.5" ry="7" class="f-wing2"/>
      <rect x="18.3" y="9" width="3.4" height="24" rx="1.7" class="f-ink"/>
      <path d="M19 9q-3-5-6-6M21 9q3-5 6-6" class="f-line"/>
    </symbol>`,
  pilz: `<symbol id="fig-pilz" viewBox="0 0 40 40">
      <rect x="15" y="18" width="10" height="17" rx="4" class="f-stem"/>
      <path d="M4 21C4 9 36 9 36 21Z" class="f-cap"/>
      <circle cx="14" cy="15" r="2.4" class="f-dot"/><circle cx="24" cy="13.5" r="2" class="f-dot"/><circle cx="29" cy="18" r="1.6" class="f-dot"/>
    </symbol>`,
  blatt: `<symbol id="fig-blatt" viewBox="0 0 40 40">
      <path d="M8 33C6 17 18 5 34 6C35 22 24 34 8 33Z" class="f-leafbig"/>
      <path d="M9 32L30 10" class="f-vein"/>
    </symbol>`,
  beere: `<symbol id="fig-beere" viewBox="0 0 40 40">
      <circle cx="14" cy="25" r="8" class="f-berry"/><circle cx="26" cy="25" r="8" class="f-berry"/><circle cx="20" cy="15" r="8" class="f-berry"/>
      <path d="M20 7q2-4 6-4" class="f-stalk"/>
    </symbol>`,
  zapfen: `<symbol id="fig-zapfen" viewBox="0 0 40 40">
      <path d="M20 3C30 10 31 26 20 37C9 26 10 10 20 3Z" class="f-cone"/>
      <path d="M13 14q7 4 14 0M11.5 21q8.5 5 17 0M13 28q7 4 14 0" class="f-scale"/>
    </symbol>`,
  vogel: `<symbol id="fig-vogel" viewBox="0 0 40 40">
      <ellipse cx="19" cy="24" rx="14" ry="11" class="f-bird"/>
      <circle cx="28" cy="14" r="8" class="f-bird"/>
      <path d="M35 13l5 2.5-5 2.5Z" class="f-beak"/>
      <circle cx="30" cy="12.5" r="1.8" class="f-ink"/>
      <path d="M8 22q8 10 18 2" class="f-wingline"/>
    </symbol>`,
  maus: `<symbol id="fig-maus" viewBox="0 0 40 40">
      <circle cx="11" cy="13" r="7" class="f-mouse"/><circle cx="29" cy="13" r="7" class="f-mouse"/>
      <circle cx="11" cy="13" r="4" class="f-ear"/><circle cx="29" cy="13" r="4" class="f-ear"/>
      <ellipse cx="20" cy="26" rx="12" ry="11" class="f-mouse"/>
      <circle cx="15.5" cy="24" r="1.8" class="f-ink"/><circle cx="24.5" cy="24" r="1.8" class="f-ink"/>
      <circle cx="20" cy="30" r="2" class="f-nose"/>
    </symbol>`,
  schnecke: `<symbol id="fig-schnecke" viewBox="0 0 40 40">
      <path d="M3 34h30q4 0 5-5" class="f-slug"/>
      <circle cx="18" cy="22" r="11" class="f-shell"/><path d="M18 22m-6 0a6 6 0 1 0 6-6a3 3 0 1 0 0 6" class="f-curl"/>
      <path d="M33 28l2-9M37 29l3-8" class="f-line"/>
    </symbol>`,
  blume: `<symbol id="fig-blume" viewBox="0 0 40 40">
      <path d="M20 22v16" class="f-stalk"/>
      <circle cx="20" cy="8" r="6" class="f-petal"/><circle cx="29" cy="15" r="6" class="f-petal"/><circle cx="11" cy="15" r="6" class="f-petal"/>
      <circle cx="25" cy="24" r="6" class="f-petal"/><circle cx="15" cy="24" r="6" class="f-petal"/>
      <circle cx="20" cy="17" r="5" class="f-heart"/>
    </symbol>`,
  stein: `<symbol id="fig-stein" viewBox="0 0 40 40"><path d="M4 32C3 20 12 12 22 13C32 14 38 22 36 32Z" class="f-stone"/></symbol>`,
  gras: `<symbol id="fig-gras" viewBox="0 0 40 40"><path d="M6 37Q8 18 4 8Q13 20 14 37ZM15 37Q18 14 20 3Q24 16 25 37ZM26 37Q30 20 37 10Q32 24 34 37Z" class="f-grass"/></symbol>`,
  kuerbis: `<symbol id="fig-kuerbis" viewBox="0 0 40 40">
      <ellipse cx="13" cy="24" rx="9" ry="12" class="f-pumpkin"/><ellipse cx="27" cy="24" rx="9" ry="12" class="f-pumpkin"/>
      <ellipse cx="20" cy="24" rx="8" ry="13" class="f-pumpkin2"/><path d="M20 11q0-5 4-7" class="f-stalk"/>
    </symbol>`,
  // ---- The garden (garten.js): the mole, his hill, the vegetables, the arrow of a plan.
  // The mole looking out of his hill: dark velvet head, pink nose and hands, small eyes.
  maulwurf: `<symbol id="fig-maulwurf" viewBox="0 0 40 40">
      <path d="M1 39C3 27 11 23 20 23S37 27 39 39Z" class="f-soilhill"/>
      <ellipse cx="20" cy="20" rx="11" ry="12" class="f-mole"/>
      <ellipse cx="20" cy="26" rx="4.2" ry="3" class="f-molenose"/>
      <circle cx="15" cy="18" r="1.6" class="f-ink"/><circle cx="25" cy="18" r="1.6" class="f-ink"/>
      <ellipse cx="10.5" cy="31" rx="4.2" ry="3" class="f-molenose"/><ellipse cx="29.5" cy="31" rx="4.2" ry="3" class="f-molenose"/>
    </symbol>`,
  karotte: `<symbol id="fig-karotte" viewBox="0 0 40 40">
      <path d="M20 12q-6-8-3-11q3 4 3 8q0-6 4-8q2 5-4 11Z" class="f-leaf"/>
      <path d="M13 13C13 9 27 9 27 13L21 37Q20 39 19 37Z" class="f-carrot"/>
      <path d="M15 19h4M17 26h4M18 32h3" class="f-carrotline"/>
    </symbol>`,
  salat: `<symbol id="fig-salat" viewBox="0 0 40 40">
      <ellipse cx="20" cy="27" rx="17" ry="10" class="f-lettuce"/>
      <ellipse cx="13" cy="22" rx="8" ry="9" class="f-lettuce2"/><ellipse cx="27" cy="22" rx="8" ry="9" class="f-lettuce2"/>
      <ellipse cx="20" cy="20" rx="8" ry="10" class="f-lettuce"/>
      <path d="M20 13v16M14 18l6 6 6-6" class="f-vein"/>
    </symbol>`,
  radieschen: `<symbol id="fig-radieschen" viewBox="0 0 40 40">
      <path d="M20 16q-8-6-6-13q5 3 6 10q1-7 6-10q2 7-6 13Z" class="f-leaf"/>
      <circle cx="20" cy="26" r="10" class="f-radish"/>
      <path d="M20 36v3" class="f-carrotline"/><ellipse cx="16" cy="23" rx="2.4" ry="3.4" class="f-shine"/>
    </symbol>`,
  // One arrow, pointing up; turned by its class (dir-rechts, …).
  pfeil: `<symbol id="fig-pfeil" viewBox="0 0 40 40"><path d="M20 34V8M9 18L20 7l11 11" class="f-sign"/></symbol>`,
  kiesel: `<symbol id="fig-kiesel" viewBox="0 0 40 40"><ellipse cx="20" cy="28" rx="9" ry="6" class="f-stone"/></symbol>`,
  wolke: `<symbol id="fig-wolke" viewBox="0 0 40 40"><path d="M9 28a7 7 0 0 1 1-14a9 9 0 0 1 17-2a7 7 0 0 1 4 16Z" class="f-cloud"/></symbol>`,
  regen: `<symbol id="fig-regen" viewBox="0 0 40 40"><path d="M9 22a7 7 0 0 1 1-14a9 9 0 0 1 17-2a7 7 0 0 1 4 16Z" class="f-cloud dark"/>
      <path d="M12 27l-2 6M20 27l-2 6M28 27l-2 6" class="f-rain"/></symbol>`,
  regenbogen: `<symbol id="fig-regenbogen" viewBox="0 0 40 40"><path d="M4 32a16 16 0 0 1 32 0" class="f-rb1"/><path d="M8.5 32a11.5 11.5 0 0 1 23 0" class="f-rb2"/><path d="M13 32a7 7 0 0 1 14 0" class="f-rb3"/></symbol>`,
  // ---- The workshop (werkstatt.js): the solids.
  kugel: `<symbol id="fig-kugel" viewBox="0 0 40 40"><circle cx="20" cy="21" r="15" class="f-solid"/><ellipse cx="15" cy="15" rx="5" ry="3.5" class="f-shine"/></symbol>`,
  wuerfel: `<symbol id="fig-wuerfel" viewBox="0 0 40 40"><path d="M6 14 20 7 34 14 20 21Z" class="f-solid wf top"/><path d="M6 14v15l14 7V21Z" class="f-solid wf"/><path d="M34 14v15l-14 7V21Z" class="f-solid wf side"/></symbol>`,
  rolle: `<symbol id="fig-rolle" viewBox="0 0 40 40"><path d="M10 10h20v20H10Z" class="f-solid ro"/><ellipse cx="10" cy="20" rx="5" ry="10" class="f-solid ro side"/><ellipse cx="30" cy="20" rx="5" ry="10" class="f-solid ro top"/></symbol>`,
  // ---- The hare's house (hasenhaus.js): the weather and what the hare does through the day.
  sonne: `<symbol id="fig-sonne" viewBox="0 0 40 40"><path d="M20 3v6M20 31v6M3 20h6M31 20h6M8 8l4 4M28 28l4 4M8 32l4-4M28 12l4-4" class="f-ray"/>
      <circle cx="20" cy="20" r="8.5" class="f-sun"/></symbol>`,
  klatsch: `<symbol id="fig-klatsch" viewBox="0 0 40 40"><path d="M20 2v5M12 4l2.5 4M28 4l-2.5 4" class="f-ray"/>
      <rect x="7" y="12" width="11" height="24" rx="5.5" transform="rotate(-14 12.5 24)" class="f-hand"/><rect x="22" y="12" width="11" height="24" rx="5.5" transform="rotate(14 27.5 24)" class="f-hand"/></symbol>`,
  stampf: `<symbol id="fig-stampf" viewBox="0 0 40 40"><path d="M3 37h34" class="f-ground"/><path d="M12 4h9v19c0 3 3 4 7 5s6 3 6 5v2H11c-2 0-3-1-3-3l1-21c0-4 1-7 3-7Z" class="f-hand"/></symbol>`,
  ball: `<symbol id="fig-ball" viewBox="0 0 40 40"><circle cx="20" cy="22" r="13" class="f-ball"/>
      <path d="M8 18q12 6 24 0M10 29q10-5 20 0" class="f-ballline"/></symbol>`,
  wanne: `<symbol id="fig-wanne" viewBox="0 0 40 40"><circle cx="13" cy="13" r="4" class="f-bubble"/><circle cx="22" cy="9" r="3" class="f-bubble"/><circle cx="29" cy="14" r="3.5" class="f-bubble"/>
      <path d="M3 19h34v4q0 11-11 11H14Q3 34 3 23Z" class="f-tub"/><path d="M10 34l-2 4M30 34l2 4" class="f-ballline"/></symbol>`,
  bett: `<symbol id="fig-bett" viewBox="0 0 40 40"><path d="M4 12v24M36 22v14M4 30h32" class="f-bedframe"/>
      <rect x="6" y="20" width="28" height="9" rx="3" class="f-blanket"/><ellipse cx="11" cy="18" rx="5" ry="3.5" class="f-pillow"/>
      <path d="M26 6a5 5 0 1 0 6 6a4 4 0 0 1-6-6Z" class="f-moon"/></symbol>`,
  ei: `<symbol id="fig-ei" viewBox="0 0 40 40"><ellipse cx="20" cy="22" rx="11" ry="14" class="f-egg"/></symbol>`,
  riss: `<symbol id="fig-riss" viewBox="0 0 40 40"><ellipse cx="20" cy="22" rx="11" ry="14" class="f-egg"/><path d="M10 20l4 3 3-4 3 4 3-4 3 4 4-3" class="f-crack"/></symbol>`,
  kueken: `<symbol id="fig-kueken" viewBox="0 0 40 40"><path d="M9 30q11 9 22 0l-2 6H11Z" class="f-egg"/><circle cx="20" cy="20" r="10" class="f-chick"/>
      <circle cx="17" cy="18" r="1.6" class="f-ink"/><circle cx="23" cy="18" r="1.6" class="f-ink"/><path d="M18 22h4l-2 3Z" class="f-beak"/></symbol>`,
  samen: `<symbol id="fig-samen" viewBox="0 0 40 40"><path d="M2 28h36v10H2Z" class="f-soil"/><ellipse cx="20" cy="32" rx="3.5" ry="2.2" class="f-seed"/></symbol>`,
  keim: `<symbol id="fig-keim" viewBox="0 0 40 40"><path d="M2 28h36v10H2Z" class="f-soil"/><path d="M20 30V18" class="f-stalk"/>
      <path d="M20 20q-8-1-9-8q8 0 9 8ZM20 18q6-6 11-4q-4 6-11 4Z" class="f-leaf"/></symbol>`,
  bluete: `<symbol id="fig-bluete" viewBox="0 0 40 40"><path d="M2 32h36v8H2Z" class="f-soil"/><path d="M20 32V16" class="f-stalk"/>
      <circle cx="20" cy="7" r="4.5" class="f-petal"/><circle cx="26" cy="12" r="4.5" class="f-petal"/><circle cx="14" cy="12" r="4.5" class="f-petal"/>
      <circle cx="23" cy="18" r="4.5" class="f-petal"/><circle cx="17" cy="18" r="4.5" class="f-petal"/><circle cx="20" cy="13" r="3.6" class="f-heart"/></symbol>`,
  // The flowers at the garden's fence (29.11.): shape and colour both tell them apart (a tulip, a bell, a
  // sunflower, a star), and a pot for the flowers that grow by one.
  "blume-rot": `<symbol id="fig-blume-rot" viewBox="0 0 40 40"><path d="M20 26V39" class="f-stalk"/><path d="M20 34q-7-1-9-7q7 0 9 7Z" class="f-leaf"/>
      <path d="M11 8l4.5 6L20 7l4.5 7L29 8c2 12-2 19-9 19S9 20 11 8Z" class="f-fl-rot"/></symbol>`,
  "blume-blau": `<symbol id="fig-blume-blau" viewBox="0 0 40 40"><path d="M20 39V8" class="f-stalk"/><path d="M20 34q7-1 9-7q-7 0-9 7Z" class="f-leaf"/>
      <path d="M12 26C12 15 15 8 20 8s8 7 8 18l3 3H9Z" class="f-fl-blau"/></symbol>`,
  "blume-gelb": `<symbol id="fig-blume-gelb" viewBox="0 0 40 40"><path d="M20 24V39" class="f-stalk"/><path d="M20 34q-7-1-9-7q7 0 9 7Z" class="f-leaf"/>
      <g class="f-fl-gelb"><ellipse cx="20" cy="5" rx="3.6" ry="5"/><ellipse cx="20" cy="23" rx="3.6" ry="5"/><ellipse cx="11" cy="14" rx="5" ry="3.6"/><ellipse cx="29" cy="14" rx="5" ry="3.6"/>
      <ellipse cx="13.6" cy="7.6" rx="3.6" ry="5" transform="rotate(-45 13.6 7.6)"/><ellipse cx="26.4" cy="7.6" rx="3.6" ry="5" transform="rotate(45 26.4 7.6)"/>
      <ellipse cx="13.6" cy="20.4" rx="3.6" ry="5" transform="rotate(45 13.6 20.4)"/><ellipse cx="26.4" cy="20.4" rx="3.6" ry="5" transform="rotate(-45 26.4 20.4)"/></g>
      <circle cx="20" cy="14" r="5.5" class="f-fl-mitte"/></symbol>`,
  "blume-lila": `<symbol id="fig-blume-lila" viewBox="0 0 40 40"><path d="M20 22V39" class="f-stalk"/><path d="M20 34q7-1 9-7q-7 0-9 7Z" class="f-leaf"/>
      <path d="M20 2l3.5 8.2 8.9.8-6.7 5.9 2 8.7L20 21l-7.7 4.6 2-8.7-6.7-5.9 8.9-.8Z" class="f-fl-lila"/><circle cx="20" cy="14.5" r="3" class="f-fl-herz"/></symbol>`,
  topf: `<symbol id="fig-topf" viewBox="0 0 40 40"><path d="M8 20h24v4H8Z" class="f-pot"/><path d="M10 24h20l-3 14H13Z" class="f-pot dark"/></symbol>`,
  // A hedgehog walking to the right: spiky back, light face with a nose in front, little legs.
  // Two guests of the picnic (29.11.): a cat and a bear, faces like the hare's and the mouse's.
  katze: `<symbol id="fig-katze" viewBox="0 0 40 40"><path d="M7 20L8 5L17 13ZM33 20L32 5L23 13Z" class="f-cat"/>
      <path d="M10 18L10.5 10L15 14ZM30 18L29.5 10L25 14Z" class="f-ear"/>
      <ellipse cx="20" cy="25" rx="14" ry="12" class="f-cat"/>
      <circle cx="14.5" cy="23" r="2" class="f-ink"/><circle cx="25.5" cy="23" r="2" class="f-ink"/>
      <path d="M18.5 27.5h3l-1.5 1.8Z" class="f-nose"/><path d="M8 28l7 .5M8 31l7-1M32 28l-7 .5M32 31l-7-1" class="f-whisker"/></symbol>`,
  baer: `<symbol id="fig-baer" viewBox="0 0 40 40"><circle cx="9" cy="11" r="6" class="f-bear"/><circle cx="31" cy="11" r="6" class="f-bear"/>
      <circle cx="9" cy="11" r="3" class="f-bear-in"/><circle cx="31" cy="11" r="3" class="f-bear-in"/>
      <circle cx="20" cy="24" r="14" class="f-bear"/><ellipse cx="20" cy="29" rx="7" ry="5.5" class="f-bear-in"/>
      <circle cx="15" cy="21" r="2" class="f-ink"/><circle cx="25" cy="21" r="2" class="f-ink"/><ellipse cx="20" cy="27" rx="2.6" ry="2" class="f-ink"/></symbol>`,
  // The hopscotch's keepsake: three chalk fields 1, 2, 3 on grey ground, a ball in the last one.
  huepf: `<symbol id="fig-huepf" viewBox="0 0 40 40"><rect x="2" y="9" width="36" height="22" rx="4" class="f-ground"/>
      <path d="M5 13h10v14H5ZM15 13h10v14H15ZM25 13h10v14H25Z" class="f-chalk"/>
      <path d="M10 16v8M18 17q2-2 3.5 0t-3.5 7h4M28 16.5q3-1.5 3.5 1t-2 2.5q3 0 2 3t-3.5 1" class="f-chalk-n"/>
      <circle cx="31.5" cy="31" r="5" class="f-chalk-ball"/></symbol>`,
  // A child of the hopscotch queue (29.11.): the shirt colour comes from the <use> (--shirt).
  // The flag at the front of the line on the hopscotch (29.11.): a pole at field 1, the pennant waving.
  fahne: `<symbol id="fig-fahne" viewBox="0 0 40 40"><path d="M8 3v37" class="f-pole"/><path d="M9 4 34 11 9 18Z" class="f-pennant"/></symbol>`,
  kind: `<symbol id="fig-kind" viewBox="0 0 40 40">
      <path d="M15 38v-7M25 38v-7" class="f-kidleg"/>
      <path d="M11 32Q11 19 20 19Q29 19 29 32Z" class="f-shirt"/>
      <circle cx="20" cy="12" r="7" class="f-skin"/>
      <path d="M13 11Q13 4 20 4Q27 4 27 11Q24 7 20 8Q16 7 13 11Z" class="f-hair"/>
      <circle cx="17.5" cy="12.5" r="1.1" class="f-ink"/><circle cx="22.5" cy="12.5" r="1.1" class="f-ink"/>
      <path d="M17.5 15.5q2.5 2 5 0" class="f-smile"/>
    </symbol>`,
  igel: `<symbol id="fig-igel" viewBox="0 0 40 40">
      <path d="M3 32L4 26L1 22L6 20L4 14L10 14L10 8L16 10L18 4L22 9L27 6L28 12L33 13L31 19L30 32Z" class="f-spikes"/>
      <path d="M25 18Q33 18 39 28Q37 32 30 32L24 32Z" class="f-face"/>
      <circle cx="38.6" cy="28.4" r="1.9" class="f-ink"/><circle cx="31" cy="23.5" r="1.5" class="f-ink"/>
      <path d="M9 32v4M16 32v4M23 32v4M28 32v4" class="f-legs"/>
    </symbol>`,
  // The caterpillar's story on the meadow: caterpillar on a leaf, the pupa hanging from a twig, then the butterfly.
  raupe: `<symbol id="fig-raupe" viewBox="0 0 40 40"><path d="M2 36C8 26 30 26 38 36Z" class="f-leafbig"/>
      <circle cx="9" cy="26" r="4.2" class="f-worm"/><circle cx="15" cy="24.5" r="4.2" class="f-worm"/><circle cx="21" cy="24" r="4.2" class="f-worm"/>
      <circle cx="27" cy="24.5" r="4.2" class="f-worm"/><circle cx="32.5" cy="22" r="4.8" class="f-worm"/>
      <circle cx="34" cy="21" r="1.2" class="f-ink"/><path d="M32 17.5l-1-4M35 17.5l1.5-4" class="f-line"/></symbol>`,
  puppe: `<symbol id="fig-puppe" viewBox="0 0 40 40"><path d="M4 5h32" class="f-twig"/><path d="M20 5v4" class="f-line"/>
      <path d="M20 9C27 12 27 28 20 36C13 28 13 12 20 9Z" class="f-pupa"/>
      <path d="M15.5 17q4.5 2 9 0M15 23q5 2.5 10 0M16 29q4 2 8 0" class="f-vein"/></symbol>`,
  // The building site (baustelle.js): a big light balloon for the crane, a brick that does not roll.
  ballon: `<symbol id="fig-ballon" viewBox="0 0 40 40"><path d="M20 30q-2 4 1 9" class="f-line"/><ellipse cx="20" cy="15" rx="12" ry="14" class="f-apple"/>
      <path d="M18 29h4l-2 2Z" class="f-apple"/><ellipse cx="15" cy="10" rx="3" ry="5" class="f-shine"/></symbol>`,
  quader: `<symbol id="fig-quader" viewBox="0 0 40 40"><path d="M3 18 12 11H37L28 18Z" class="f-solid qd top"/><path d="M3 18H28V32H3Z" class="f-solid qd"/><path d="M28 18 37 11V25L28 32Z" class="f-solid qd side"/></symbol>`,
  kreis: `<symbol id="fig-kreis" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" class="f-shape"/></symbol>`,
  dreieck: `<symbol id="fig-dreieck" viewBox="0 0 40 40"><path d="M20 4L37 34H3Z" class="f-shape"/></symbol>`,
  quadrat: `<symbol id="fig-quadrat" viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="2" class="f-shape"/></symbol>`,
  rechteck: `<symbol id="fig-rechteck" viewBox="0 0 40 40"><rect x="2" y="11" width="36" height="18" rx="2" class="f-shape"/></symbol>`,
  // Signs on buttons, so a child who cannot read knows them: done (a tick), no (a cross), on (an arrow).
  ok: `<symbol id="fig-ok" viewBox="0 0 40 40"><path d="M8 21l8 8 16-17" class="f-sign"/></symbol>`,
  no: `<symbol id="fig-no" viewBox="0 0 40 40"><path d="M11 11l18 18M29 11L11 29" class="f-sign"/></symbol>`,
  // "Nochmal spielen" (asked 29.11.: the key only ever starts a new round): a round arrow, not an arrow onward.
  next: `<symbol id="fig-next" viewBox="0 0 40 40"><path d="M30.5 24A11 11 0 1 1 27.8 12.2" class="f-sign"/><path d="M29.5 5.5v8h-8" class="f-sign"/></symbol>`,
  // A lily pad with its notch, stretched to the size of its place.
  // A simple lotus flower on each lily pad (asked 29.11.): five petals and a yellow heart.
  lotus: `<symbol id="fig-lotus" viewBox="0 0 40 40"><g class="f-lotus"><ellipse cx="20" cy="11" rx="6" ry="10"/><ellipse cx="20" cy="11" rx="6" ry="10" transform="rotate(60 20 22)"/><ellipse cx="20" cy="11" rx="6" ry="10" transform="rotate(-60 20 22)"/><ellipse cx="20" cy="13" rx="5" ry="9" transform="rotate(120 20 22)"/><ellipse cx="20" cy="13" rx="5" ry="9" transform="rotate(-120 20 22)"/></g><circle cx="20" cy="22" r="5" class="f-lotus-heart"/></symbol>`,
  // The beads (waldrand.js): a red ball, a blue cube, a yellow flower, a green drop, each with its hole.
  "perle-rot": `<symbol id="fig-perle-rot" viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" class="f-bead-rot"/><circle cx="20" cy="20" r="3" class="f-bead-hole"/><ellipse cx="14" cy="14" rx="4" ry="2.6" class="f-shine"/></symbol>`,
  "perle-blau": `<symbol id="fig-perle-blau" viewBox="0 0 40 40"><rect x="7" y="7" width="26" height="26" rx="5" class="f-bead-blau"/><circle cx="20" cy="20" r="3" class="f-bead-hole"/></symbol>`,
  "perle-gelb": `<symbol id="fig-perle-gelb" viewBox="0 0 40 40"><g class="f-bead-gelb"><circle cx="20" cy="9.5" r="7"/><circle cx="30" cy="16.6" r="7"/><circle cx="26.2" cy="28.5" r="7"/><circle cx="13.8" cy="28.5" r="7"/><circle cx="10" cy="16.6" r="7"/><circle cx="20" cy="20" r="8"/></g><circle cx="20" cy="20" r="3" class="f-bead-hole"/></symbol>`,
  "perle-gruen": `<symbol id="fig-perle-gruen" viewBox="0 0 40 40"><path d="M20 4C27 14 33 20 33 26a13 13 0 0 1-26 0C7 20 13 14 20 4Z" class="f-bead-gruen"/><circle cx="20" cy="25" r="3" class="f-bead-hole"/></symbol>`,
  // The picnic (teich.js): a biscuit with chocolate chips, a plate (stretched like the lily pad), a napkin.
  keks: `<symbol id="fig-keks" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="f-keks"/><circle cx="20" cy="20" r="13.5" class="f-keks-edge"/>
      <circle cx="14" cy="15" r="2.2" class="f-chip"/><circle cx="24" cy="13" r="1.9" class="f-chip"/><circle cx="26" cy="23" r="2.3" class="f-chip"/><circle cx="16" cy="25" r="2" class="f-chip"/><circle cx="20" cy="19" r="1.5" class="f-chip"/></symbol>`,
  // A plate with rounded corners, so the ten-frame of two rows of five fits inside it (review, 29.11.: on a round
  // plate the outer places lay on the rim).
  teller: `<symbol id="fig-teller" viewBox="0 0 200 120" preserveAspectRatio="none"><rect x="2" y="2" width="196" height="116" rx="34"/><rect x="10" y="9" width="180" height="102" rx="27" class="f-plate-in"/></symbol>`,
  serviette: `<symbol id="fig-serviette" viewBox="0 0 40 40"><path d="M3 6Q20 3 37 6L36 34Q20 37 4 34Z" class="f-napkin"/>
      <path d="M4 11Q20 8 36.8 11M4 29Q20 32 36 29M9 6.5 9.5 34.5M31 5.5 30.5 34.5" class="f-napkin-line"/></symbol>`,
  // A big paper napkin laid over a whole plate (29.11.): the biscuits stay underneath, only hidden.
  tuch: `<symbol id="fig-tuch" viewBox="0 0 200 120"><path d="M6 14Q30 4 60 10T120 8T194 12L196 104Q170 116 140 110T80 112T4 106Z" class="f-napkin"/>
      <path d="M8 26Q100 18 194 24M6 94Q100 102 195 92M52 9 50 111M100 8 101 112M148 9 150 111" class="f-napkin-line"/>
      <path d="M6 14Q30 4 60 10T120 8T194 12" class="f-napkin-edge"/></symbol>`,
  pad: `<symbol id="fig-pad" viewBox="0 0 200 120" preserveAspectRatio="none">
      <path d="M100 60L29.8 21.8A96 56 0 1 1 23.3 26.3Z"/>
    </symbol>`,
};

export function mountFigures() {
  if (document.getElementById("fig-defs")) return;
  const svg = document.createElementNS(NS, "svg");
  svg.id = "fig-defs";
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.innerHTML = Object.values(SYMBOLS).join("");
  document.body.prepend(svg);
}

/** One figure as an <svg> element that fills its box. */
export function figure(name, className = "") {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", `fig fig-${name} ${className}`.trim());
  svg.setAttribute("aria-hidden", "true");
  const wide = name === "pad" || name === "teller" || name === "tuch";
  if (wide) svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("viewBox", wide ? "0 0 200 120" : "0 0 40 40");
  const use = document.createElementNS(NS, "use");
  use.setAttribute("href", `#fig-${name}`);
  svg.append(use);
  return svg;
}
