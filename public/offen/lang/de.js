// Sätze des offenen Tals (Teich), Deutsch. Ein Satz pro Schritt, so wie Eltern zu einem kleinen Kind sprechen.
// Bild und Ton ergänzen sich: Was das Bild allein zeigt (Frösche kommen, Masken auf, alle platschen ins Wasser,
// die Zahl auf dem Schild), wird nicht auch noch gesagt. Ausnahme (28.11.): Kommt vor einer Frage einer dazu
// oder geht einer, wird das vorher angekündigt ("Jetzt kommt einer auf die rote Seerose."), damit das Kind an
// die richtige Stelle schaut. Gesagt wird, was das Kind
// zum Handeln braucht (Frage, Anweisung), Richtig/Falsch, und Wörter, die das Bild nicht trägt (mehr, übrig).
// Jede Frage nach einer Zahl nennt den Ort: auf der roten, auf beiden zusammen, auf jeder Seerose.
// w = Zahlwort ("drei"), W = großgeschrieben ("Drei").
const PAD = { rot: "roten", gruen: "grünen" }; // auf der roten Seerose
const TO = { rot: "rote", gruen: "grüne" }; // auf die rote Seerose
const OTHER = { rot: "gruen", gruen: "rot" };
const KUGEL = { rot: "Rote", blau: "Blaue", gelb: "Gelbe" }; // eine rote Kugel
const sitzen = (k, w) => (k === 1 ? "sitzt einer" : k === 0 ? "sitzt keiner" : `sitzen ${w}`);

export default {
  title: "Teich",
  open: "Teich frei spielen",
  stars: "Sterne",
  pads: { rot: "rote Seerose", gruen: "grüne Seerose", shore: "Ufer", bau: "Bau der Frösche" },
  frog: "Frosch",

  place: "Setz die Frösche auf die Seerosen.",

  right: "Richtig!",
  wrong: "Falsch.",
  make: (pad, k, w) => `${k === 1 ? "Einen Frosch" : `${w[0].toUpperCase()}${w.slice(1)} Frösche`} auf die ${TO[pad]} Seerose!`,
  rest: (pad) => `Die anderen auf die ${TO[pad]}!`,
  shareOut: "Verteil die Frösche gleich auf beide Seerosen!",
  shareOutRest: "Verteil die Frösche gleich auf beide Seerosen! Was übrig ist, bleibt am Ufer.",
  leftIs: "Einer bleibt übrig.",
  total: "Wie viele auf beiden zusammen?",
  now: (pad) => `Wie viele jetzt auf der ${PAD[pad]}?`,
  each: "Wie viele auf jeder Seerose?",
  count: (pad) => `Wie viele auf der ${PAD[pad]}?`,

  // Wenn einer dazukommt oder geht, wird es vorher angekündigt: Das Kind schaut dann an die richtige Stelle.
  comes: (pad) => `Jetzt hüpft einer von der ${PAD[OTHER[pad]]} auf die ${TO[pad]} Seerose.`,
  goes: (pad) => `Jetzt hüpft einer von der ${PAD[pad]} auf die ${TO[OTHER[pad]]} Seerose.`,
  // Before frogs hop into the burrow: how many there are is said first (28.11.).
  intoBau: (pad, k, w) => `Auf der ${PAD[pad]} Seerose sitzen ${w}. Jetzt hüpfen ein paar in den Bau.`,
  intoBauAll: (k, w, pad) => `Zusammen sind es ${w} Frösche. Jetzt hüpfen alle von der ${PAD[pad]} Seerose in den Bau.`,
  // The question says again how many there were, so the child need not keep it in mind (28.11.).
  imBau: (both, w, pad) => `${both ? `Zusammen waren es ${w}.` : `Eben saßen ${w} auf der ${PAD[pad]} Seerose.`} Wie viele sind jetzt im Bau?`,
  same: "Sitzen auf beiden gleich viele?",
  yes: "Ja",
  no: "Nein",
  point: (word) => `Wo sind ${word}? Zeig!`,

  share: "Mach es auf beiden Seerosen gleich!",
  done: "Fertig",

  look: (pad) => `Schau auf die ${TO[pad]}!`,
  sum: (a, b, c, minus = false) => `${a[0].toUpperCase()}${a.slice(1)} ${minus ? "minus" : "plus"} ${b} ist ${c}.`,
  won: (pad) => `Yeaaah! ${pad === "rot" ? "Rot" : "Grün"} hat gewonnen!`,
  masked: (pad) => `Wie viele waren auf der ${PAD[pad]}?`,

  // Die Orte und ihre Portale (places.js): jeder Ort führt direkt zu zwei anderen.
  places: {
    home: "Zuhause", teich: "Teich", apfelbaum: "Apfelbaum", wiese: "Wiese", waldrand: "Waldrand",
    huegel: "Hügel", garten: "Garten", huette: "Hütte", bach: "Bach", hasenhaus: "Hasenhaus", spielplatz: "Spielplatz", werkstatt: "Werkstatt",
  },
  portals: "Wege zu anderen Orten",

  apfel: {
    title: "Apfelbaum",
    apple: "Apfel",
    basket: "Korb",
    hare: "Hase",
    grow: "Tipp auf den Baum, bis alle Äpfel rot sind!",
    pick: (k, w) => (k === 1 ? "Pflück einen Apfel!" : `Pflück ${w} Äpfel!`),
    first: "Wie viele Äpfel hängen auf dem Baum?",
    left: "Wie viele hängen noch am Baum?",
    inBasket: "Wie viele Äpfel sind im Korb?",
    basketNow: "Wie viele sind jetzt im Korb?",
    share: "Gib jedem Hasen gleich viele!",
    shareRest: "Was übrig bleibt, bleibt im Korb.",
    each: "Wie viele hat jeder Hase?",
    rest: "Wie viele bleiben übrig?",
    // Whatever comes is announced before (28.11.).
    wind: "Jetzt kommt der Wind.",
    hares: (n) => (n === 3 ? "Jetzt kommen drei Hasen." : "Jetzt kommen zwei Hasen."),
  },

  wiese: {
    title: "Wiese",
    lay: "Tipp auf die Wiese! Dann liegt der Weg.",
    call: "Tipp auf die Wiese! Dann kommen die Schmetterlinge.",
    stone: (n) => `Stein ${n}`,
    snail: "Schnecke",
    // Wer dazukommt, wird vorher angekündigt (28.11.).
    kommt: (f) => `Jetzt kommt der ${f} Schmetterling.`,
    deckt: "Jetzt setzt sich ein Schmetterling auf eine Zahl.",
    schnecke: "Jetzt kommt die Schnecke.",
    anstellen: "Jetzt kommen die Igel. Sie laufen zur Blume.",
    farbe: { gelb: "gelbe", blau: "blaue", rot: "rote", lila: "lila", orange: "orange" },
    wo: (f) => `Auf welchem Stein sitzt der ${f} Schmetterling?`,
    tipp: (n) => `Der Schmetterling will auf die ${n}. Tipp auf den Stein mit der ${n}!`,
    nach: (w) => `Der Schmetterling versteckt eine Zahl. Welche Zahl kommt nach ${w}?`,
    vor: (w) => `Der Schmetterling versteckt eine Zahl. Welche Zahl kommt vor ${w}?`,
    zwischen: (a, b) => `Welche Zahl versteckt der Schmetterling zwischen ${a} und ${b}?`,
    weiter: (n, w) => (n === 1 ? "Die Schnecke will einen Stein weiter kriechen. Wo kommt sie an?" : `Die Schnecke will ${w} Steine weiter kriechen. Wo kommt sie an?`),
    zurueck: (n, w) => (n === 1 ? "Die Schnecke will einen Stein zurück kriechen. Wo kommt sie an?" : `Die Schnecke will ${w} Steine zurück kriechen. Wo kommt sie an?`),
    rang: ["Tipp auf den ersten Igel!", "Tipp auf den zweiten Igel!", "Tipp auf den dritten Igel!", "Tipp auf den vierten Igel!", "Tipp auf den fünften Igel!"],
    erster: "Welcher Igel ist der Erste?",
    letzter: "Welcher Igel ist der Letzte?",
    wievielte: (d) => `Der wievielte Igel trägt ${d}?`,
    igel: "Igel",
    dinge: { apfel: "den Apfel", pilz: "den Pilz", blatt: "das Blatt", beere: "die Beeren", zapfen: "den Zapfen" },
    plaetze: ["Erster", "Zweiter", "Dritter", "Vierter", "Fünfter"],
    vorher: { blume: "Schau, es ist gewachsen. Was war vorher?", raupe: "Schau, es hat sich verwandelt. Was war vorher?" },
    danach: { blume: "Aus dem Samen ist ein Keim geworden. Was kommt danach?", raupe: "Die Raupe ist jetzt eine Puppe. Was kommt danach?" },
    ordnen: "Leg die Bilder so hin, wie es passiert ist!",
    butterfly: "Schmetterling",
    pics: { samen: "Samen in der Erde", keim: "Keim", bluete: "Blume", raupe: "Raupe", puppe: "Puppe", falter: "Schmetterling" },
  },


  waldrand: {
    title: "Waldrand",
    korb: "Tipp auf den Korb! Dann wächst die Kette.",
    korbName: "Korb",
    next: "Was kommt als Nächstes an die Kette?",
    dann: "Und was kommt dann?",
    luecke: "Was fehlt an der Kette?",
    // Whatever comes is announced before (28.11.).
    wind: "Jetzt kommt der Wind.",
    vogel: "Jetzt holt ein Vogel etwas von der Kette.",
    kuckuck: "Jetzt kommt der Kuckuck.",
    nest: (d) => `In welches Nest gehört ${{ pilz: "der Pilz", blatt: "das Blatt", beere: "die Beere", zapfen: "der Zapfen" }[d]}?`,
    passt: "Was passt in diesem Nest nicht?",
    things: { pilz: "Pilz", blatt: "Blatt", beere: "Beere", zapfen: "Zapfen" },
    nestName: (d) => `Nest für ${{ pilz: "Pilze", blatt: "Blätter", beere: "Beeren", zapfen: "Zapfen" }[d]}`,
  },

  huegel: {
    title: "Hügel",
    sit: "Tipp auf einen Platz! Dann setzt sich ein Tier dorthin.",
    animals: { hase: ["der Hase", "den Hasen"], frosch: ["der Frosch", "den Frosch"], maus: ["die Maus", "die Maus"], vogel: ["der Vogel", "den Vogel"] },
    // wo es sitzt (Dativ) und wohin es soll (Akkusativ)
    at: { auf: "auf der Bank", unter: "unter der Bank", neben: "neben der Bank", vor: "vor der Bank", hinter: "hinter dem Stein", zwischen: "zwischen der Bank und dem Stein" },
    to: { auf: "auf die Bank", unter: "unter die Bank", neben: "neben die Bank", vor: "vor die Bank", hinter: "hinter den Stein", zwischen: "zwischen die Bank und den Stein" },
    wer: (at) => `Wer sitzt jetzt ${at}?`,
    setz: (animal, to) => `Setz ${animal} ${to}!`,
    spot: "Platz",
    // Whatever comes is announced before, without giving the answer away (28.11.).
    huepft: "Jetzt hüpft ein Tier auf einen anderen Platz.",
    wind: "Jetzt weht der Wind über die Pfütze.",
    schau: "Schau gut hin! Gleich kommt eine Wolke.",
    spiegel: "Was ist im Spiegelbild anders?",
    weg: "Wer ist weggelaufen?",
  },

  // Der Garten: eine Schleife. Eine Karotte wächst, das Kind lenkt den Maulwurf hin, dann ein- oder zweimal raten,
  // wo er nach den Pfeilen auf dem Zettel rauskommt. Die Pfeile sagen die Richtung; gesagt wird nur, was das Bild
  // nicht trägt: die Anweisung beim Lenken und die Frage. Dass die Karotte wächst, zeigt das Bild.
  garten: {
    title: "Garten",
    steer: "Hilf dem Maulwurf zur Karotte!",
    mole: "Maulwurf",
    bed: "Beet",
    carrot: "Karotte",
    dir: { hoch: "nach oben", runter: "nach unten", links: "nach links", rechts: "nach rechts" },
    wo: "In welchem Beet kommt der Maulwurf raus?",
    trifft: "Kommt der Maulwurf genau bei der Karotte raus?",
  },

  // Die Hütte: ein Glas mit Murmeln. Kugeln rollen hinein (das zeigt das Bild), das Kind zieht eine nach der
  // anderen, jede kommt in den Korb ihrer Farbe und stapelt sich dort zu einer Säule. Gesagt wird nur die Anweisung und die Frage;
  // die gefragte Farbe zeigt zusätzlich eine Kugel mit Fragezeichen am Glas.
  huette: {
    title: "Hütte",
    draw: "Zieh eine Kugel aus dem Glas!",
    jar: "Glas",
    board: "Körbe",
    ball: (f) => `${KUGEL[f]} Kugel`,
    kann: (f) => `Kann jetzt eine ${KUGEL[f].toLowerCase()} Kugel aus dem Glas kommen?`,
    sicher: (f) => `Kommt jetzt sicher eine ${KUGEL[f].toLowerCase()} Kugel aus dem Glas?`,
    eher: "Welche Farbe kommt eher aus dem Glas?",
    meiste: "In welchem Korb liegen die meisten Kugeln?",
    basket: (f) => `${KUGEL[f].replace(/e$/, "er")} Korb`,
  },

  werkstatt: {
    title: "Werkstatt",
    kisteLabel: "Kiste",
    feld: "Feld",
    bildLabel: "Bild",
    // Die Anweisung kommt bei jeder Runde einmal (28.11.).
    kiste: "Tipp auf die Kiste!",
    namen: { kugel: "Tipp auf die Kugel!", wuerfel: "Tipp auf den Würfel!", rolle: "Tipp auf die Rolle!" },
    dinge: { kugel: "Kugel", wuerfel: "Würfel", rolle: "Rolle" },
    kippen: "Gleich kippt die Maus das Brett. Was bleibt liegen?",
    malt: "Die Maus malt ein Muster.",
    nach: "Mal das gleiche Muster! Dann tipp auf den Haken.",
    gleich: "Welches Bild ist genau gleich wie das Muster?",
    falter: "Die Maus malt einen halben Schmetterling.",
    haelfte: "Mal die andere Hälfte! Dann tipp auf den Haken.",
  },

  spielplatz: {
    title: "Spielplatz",
    wuerfelLabel: "Würfel",
    // Die Anweisung kommt bei jeder Runde einmal (28.11.).
    wuerfel: "Tipp auf den Würfel!",
    schnell: "Tipp auf den Würfel und schau schnell hin!",
    punkte: "Wie viele Punkte hat der Würfel?",
    punkteZu: "Wie viele Punkte hatte der Würfel?",
    fingerAn: "Die Eule zeigt dir Finger. Schau schnell hin!",
    finger: "Wie viele Finger waren es?",
    schaetzen: (a, b) => `Sind im Bällebad eher ${a} oder eher ${b} Bälle?`,
    eher: (n) => `eher ${n}`,
    sind: (n) => `Es sind ${n} Bälle.`,
    eimerAn: "Die Eule füllt die Eimer. In jeden kommen gleich viele.",
    eimer: "Wie viele Bälle sind unter dem Tuch?",
  },

  hasenhaus: {
    title: "Hasenhaus",
    sunLabel: "Sonne",
    // Die Anweisung kommt bei jedem neuen Tag einmal (28.11.).
    sonne: "Tipp auf die Sonne! Dann geht sie auf.",
    neu: (tag) => `Ein neuer Tag. Heute ist ${tag}.`,
    weiter: "Jetzt wandert die Sonne weiter.",
    jetzt: "Ist es jetzt Morgen, Mittag, Abend oder Nacht?",
    danach: "Was macht der Hase als Nächstes?",
    heute: (tag) => `Heute ist ${tag}.`,
    gestern: "Tipp auf gestern!",
    morgen: "Tipp auf morgen!",
    wetter: "Wie war das Wetter gestern?",
    wochentag: (tag) => `Tipp auf den ${tag}!`,
    tage: { montag: "Montag", dienstag: "Dienstag", mittwoch: "Mittwoch", donnerstag: "Donnerstag", freitag: "Freitag", samstag: "Samstag", sonntag: "Sonntag" },
    zeiten: { morgen: "Morgen", mittag: "Mittag", abend: "Abend", nacht: "Nacht" },
    tun: { fruehstueck: "frühstücken", spielen: "spielen", baden: "baden", schlafen: "schlafen" },
    wetterName: { sonne: "Sonne", wolke: "Wolken", regen: "Regen" },
  },

  bach: {
    title: "Bach",
    wash: "Tipp ins Wasser! Dann bringt der Bach Steine.",
    water: "Wasser",
    form: { kreis: "Leg den runden Stein in die Mauer!", dreieck: "Leg das Dreieck in die Mauer!", quadrat: "Leg das Quadrat in die Mauer!", rechteck: "Leg das Rechteck in die Mauer!" },
    noch: { kreis: "Wo ist noch ein runder Stein?", dreieck: "Wo ist noch ein Dreieck?", quadrat: "Wo ist noch ein Quadrat?", rechteck: "Wo ist noch ein Rechteck?" },
    names: { kreis: "runder Stein", dreieck: "Dreieck", quadrat: "Quadrat", rechteck: "Rechteck" },
    // Was der Bach bringt, wird vorher angekündigt.
    bringt: { steine: "Jetzt bringt der Bach neue Steine.", stoecke2: "Jetzt bringt der Bach zwei Stöcke.", stoecke3: "Jetzt bringt der Bach drei Stöcke.", dinge: "Jetzt bringt der Bach etwas.", tuerme: "Jetzt bringt der Bach Kiesel für zwei Türme.", glaeser: "Jetzt kommt Wasser in zwei Gläser." },
    malt: { haus: "Die Eule malt ein Haus in den Sand.", baum: "Die Eule malt einen Baum in den Sand.", boot: "Die Eule malt ein Boot in den Sand.", eis: "Die Eule malt ein Eis in den Sand." },
    bau: "Bau es mit den Steinen!",
    hoeher: "Welcher Turm ist höher?",
    wasser: "In welchem Glas ist mehr Wasser?",
    tower: "Turm",
    glass: "Glas",
    laenger: "Welcher Stock ist länger?",
    schwerer: "Was ist schwerer?",
    ordnen: "Leg die Stöcke vom kurzen zum langen!",
    stick: "Stock",
    things: { kuerbis: "Kürbis", stein: "Stein", apfel: "Apfel", kiesel: "Kiesel" },
  },

  next: "Weiter",

  parents: {
    title: "Für Eltern: was gezählt wird",
    note: "Sicher ist eine Fähigkeit ab 20 Antworten, wenn 18 der letzten 20 richtig sind.",
    head: ["Fähigkeit", "richtig", "falsch", "letzte 20", "Stand"],
    of: (r, n) => `${r} von ${n}`,
    skills: {
      zaehlen5: "zählen bis 5",
      merken: "Menge merken bis 5",
      mehr: "zeigen, wo mehr sind",
      gleich: "gleich viele oder nicht",
      weniger: "zeigen, wo weniger sind",
      legen: "eine Menge legen",
      zaehlen10: "zählen bis 10",
      dazu: "einer mehr",
      weg: "einer weniger",
      verteilen: "gleich auf beide verteilen",
      umverteilen: "umverteilen, bis es gleich ist",
      fuenfer: "Fünferfreunde",
      zehner: "Zehnerfreunde",
      zerlegen5: "zerlegen bis 5: wie viele im Bau",
      zerlegen10: "zerlegen bis 10",
      teilen: "gerecht teilen",
      rest: "teilen mit Rest",
      stein: "eine Zahl auf dem Zahlenweg finden",
      reihe10: "Zahlenreihe bis 10: was kommt davor und danach",
      reihe20: "Zahlenreihe bis 20",
      weiter: "auf dem Zahlenweg weiter und zurück",
      muster2: "Muster mit zwei Dingen fortsetzen",
      muster3: "Muster mit drei Dingen fortsetzen",
      erster: "Erster, Zweiter, Letzter",
      vorher: "vorher und nachher",
      sortieren: "ins Nest mit dem passenden Schild sortieren",
      regel: "eine Regel finden: wohin es gehört, was nicht passt",
      vergleichen: "genau vergleichen",
      bildmerken: "ein Bild merken",
      lage1: "auf, unter, neben",
      lage2: "vor, hinter, zwischen",
      formen: "Formen erkennen",
      formen2: "Formen gedreht, groß und klein",
      bauen: "ein Bild aus Formen bauen",
      laenger: "länger und kürzer",
      hoeher: "höher und niedriger: Türme",
      wasser: "mehr Wasser im Glas",
      schwerer: "schwerer",
      ordnen3: "drei Dinge der Größe nach ordnen",
      koerper: "Kugel, Würfel, Rolle: was rollt",
      genau: "genau gleiche Bilder finden",
      nachmalen: "ein Muster nachmalen",
      symmetrie: "die andere Hälfte malen (Symmetrie)",
      wuerfelbild: "Würfelbilder auf einen Blick",
      fingerbild: "Fingerbilder auf einen Blick",
      schaetzen: "schätzen: eher wenige oder viele",
      gruppen: "gleich viele in jedem Eimer",
      tageszeit: "Morgen, Mittag, Abend, Nacht",
      ablauf: "was im Tag als Nächstes kommt",
      gestern: "gestern, heute, morgen",
      woche: "die Wochentage",
      pfeil: "einem Pfeil folgen: oben, unten, links, rechts",
      pfeilweg: "einen Weg aus Pfeilen lesen",
      moeglich: "möglich oder unmöglich: Kann diese Farbe kommen?",
      gewiss: "sicher oder nur möglich",
      eher: "was eher kommt (wahrscheinlicher)",
      saeulen: "ein Säulenbild lesen: wovon die meisten",
    },
    stands: { zu: "noch nicht dran", neu: "neu", uebt: "übt", sicher: "sicher", lange: "lange sicher", wackelt: "wackelt" },
  },
};
