// Sätze des offenen Tals (Teich), Deutsch. Ein Satz pro Schritt, so wie Eltern zu einem kleinen Kind sprechen.
// Bild und Ton ergänzen sich: Was das Bild allein zeigt (Frösche kommen, Masken auf, alle platschen ins Wasser,
// die Zahl auf dem Schild), wird nicht auch noch gesagt. Ausnahme (28.11.): Kommt vor einer Frage einer dazu
// oder geht einer, wird das vorher angekündigt ("Jetzt kommt einer auf die rote Seerose."), damit das Kind an
// die richtige Stelle schaut. Gesagt wird, was das Kind
// zum Handeln braucht (Frage, Anweisung), Lob oder "Falsch.", und Wörter, die das Bild nicht trägt (mehr, übrig).
// Jede Frage nach einer Zahl nennt den Ort: auf der roten, auf beiden zusammen, auf jeder Seerose.
// w = Zahlwort ("drei"), W = großgeschrieben ("Drei").
const PAD = { rot: "roten", gruen: "grünen" }; // auf der roten Seerose
const TO = { rot: "rote", gruen: "grüne" }; // auf die rote Seerose
const OTHER = { rot: "gruen", gruen: "rot" };
const PERLE = { rot: "rote", blau: "blaue", gelb: "gelbe", gruen: "grüne" }; // die rote Perle
const DEN = { rot: "roten", gruen: "grünen" }; // auf den roten Teller, auf dem roten Teller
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
  // Lob wechselt, damit es nicht abnutzt; nach Fehlern wird das Dranbleiben gelobt (29.11.). Ein Fehler heißt
  // schlicht "Falsch." (nicht "Noch nicht.", das klingt, als würde die Antwort später richtig; 29.11.), und wo es
  // geht, wird die richtige Antwort genannt.
  praise: ["Richtig!", "Genau!", "Super!", "Prima!", "Toll!", "Ja, genau!"],
  effort: ["Geschafft! Gut drangeblieben.", "Super, du hast nicht aufgegeben!"],
  wrong: "Falsch.",
  wrongIs: (w) => `Falsch. Richtig ist ${w}.`,
  // Nach einem Fehler ein zweiter Versuch mit nur zwei Möglichkeiten; er zählt nicht für den Lernstand (29.11.).
  again: "Falsch. Versuch es noch mal!",
  wrongLook: "Falsch. Schau mal, hier.",
  // Der Weg des Kindes (weg.js): Blütenblätter und Schätze auf der Karte, der Tipp der Eule (29.11.).
  // Die tägliche Spielzeit (engine/spielzeit.js): Die Eule verabschiedet sich am Ende einer Runde (29.11.).
  zeit: {
    bye: "Das war schön heute! Die Eule ist jetzt müde. Morgen spielen wir weiter.",
    home: "Nach Hause",
    sleeping: "Die Eule schläft. Morgen spielen wir weiter!",
    morning: "Schön, dass du wieder da bist!",
  },
  weg: {
    at: {
      teich: "beim Picknick", wiese: "beim Hüpfspiel", hasenhaus: "im Hasenhaus", waldrand: "bei den Perlen",
      huette: "in der Hütte", huegel: "auf dem Hügel", werkstatt: "in der Werkstatt", garten: "im Garten", bach: "am Bach", spielplatz: "auf dem Spielplatz",
    },
    start: (at) => `Komm, wir fangen ${at} an!`,
    neu: (at) => `${at[0].toUpperCase()}${at.slice(1)} gibt es etwas Neues!`,
    besuch: (at) => `Warst du schon ${at}? Komm, wir schauen!`,
    ueben: (at) => `Komm, wir spielen ${at}!`,
    alles: "Du hast alle Schätze gefunden!",
    finale: "Du hast alle Schätze gefunden! Du kannst jetzt alles, was die Eule weiß. Du darfst immer wiederkommen.",
    schaetze: "Deine Schätze",
    learned: ["Das kannst du jetzt richtig gut!", "Das hast du gelernt!"],
    placeDone: (at) => `Du hast ${at} alles gelernt! Hier ist ein Geschenk für dich.`,
    weiter: "Weiter",
  },
  make: (pad, k, w) => `${k === 1 ? "Einen Frosch" : `${w[0].toUpperCase()}${w.slice(1)} Frösche`} auf die ${TO[pad]} Seerose!`,
  rest: (pad) => `Die anderen Frösche auf die ${TO[pad]} Seerose!`,
  shareOut: "Verteil die Frösche gleich auf beide Seerosen!",
  shareOutRest: "Verteil die Frösche gleich auf beide Seerosen! Was übrig ist, bleibt am Ufer.",
  leftIs: "Einer bleibt übrig.",
  total: "Wie viele Frösche sitzen auf beiden Seerosen zusammen?",
  now: (pad) => `Wie viele Frösche sitzen jetzt auf der ${PAD[pad]} Seerose?`,
  each: "Wie viele Frösche sitzen auf jeder Seerose?",
  count: (pad) => `Wie viele Frösche sitzen auf der ${PAD[pad]} Seerose?`,

  // Wenn einer dazukommt oder geht, wird es vorher angekündigt: Das Kind schaut dann an die richtige Stelle.
  comes: (pad) => `Jetzt hüpft einer von der ${PAD[OTHER[pad]]} auf die ${TO[pad]} Seerose.`,
  goes: (pad) => `Jetzt hüpft einer von der ${PAD[pad]} auf die ${TO[OTHER[pad]]} Seerose.`,
  // Before frogs hop into the burrow: how many there are is said first (28.11.).
  intoBau: (pad, k, w) => `Auf der ${PAD[pad]} Seerose sitzen ${w}. Jetzt hüpfen ein paar in den Bau.`,
  intoBauAll: (k, w, pad) => `Zusammen sind es ${w} Frösche. Jetzt hüpfen alle von der ${PAD[pad]} Seerose in den Bau.`,
  // The question says again how many there were, so the child need not keep it in mind (28.11.).
  imBau: (both, w, pad) => `${both ? `Zusammen waren es ${w}.` : `Eben saßen ${w} auf der ${PAD[pad]} Seerose.`} Wie viele Frösche sind jetzt im Bau?`,
  same: "Sitzen auf beiden Seerosen gleich viele Frösche?",
  yes: "Ja",
  no: "Nein",
  // Eine Prüffrage: Die Eule sagt etwas, das Kind prüft es am Bild.
  eule: (claim) => `Die Eule sagt: ${claim} Stimmt das?`,
  point: (word) => `Tipp auf die Seerose mit ${word} Fröschen!`,

  share: "Mach auf beiden Seerosen gleich viele Frösche!",
  done: "Fertig",

  look: (pad) => `Schau auf die ${TO[pad]} Seerose!`,
  sum: (a, b, c, minus = false) => `${a[0].toUpperCase()}${a.slice(1)} ${minus ? "minus" : "plus"} ${b} ist ${c}.`,
  won: (pad) => `Yeaaah! ${pad === "rot" ? "Rot" : "Grün"} hat gewonnen!`,
  masked: (pad) => `Wie viele Frösche saßen auf der ${PAD[pad]} Seerose?`,

  // Die Orte und ihre Portale (places.js): jeder Ort führt direkt zu zwei anderen.
  places: {
    home: "Zuhause", teich: "Picknick", wiese: "Hüpfspiel", waldrand: "Perlen",
    huegel: "Hügel", garten: "Garten", huette: "Hütte", bach: "Bach", hasenhaus: "Hasenhaus", spielplatz: "Spielplatz", werkstatt: "Werkstatt",
  },
  portals: "Wege zu anderen Orten",

  // Das Hüpfspiel (bis 29.11. die Wiese mit Steinen, Schmetterlingen, Schnecke und Igeln): Kästchen mit Kreide,
  // ein Ball landet auf einem Feld, ein Blatt versteckt eine Zahl, die Eule hüpft, Kinder stellen sich an.
  wiese: {
    title: "Hüpfspiel",
    lay: "Tipp auf den Boden! Dann malt die Kreide die Felder.",
    call: "Tipp auf den Boden! Dann springen die Bälle.",
    stone: (n) => `Feld ${n}`,
    snail: "Eule",
    // Wer dazukommt, wird vorher angekündigt (28.11.).
    kommt: (f) => `Jetzt kommt der ${f} Ball.`,
    deckt: "Jetzt fällt ein Blatt auf eine Zahl.",
    schnecke: "Jetzt kommt die Eule.",
    anstellen: "Jetzt kommen die Kinder. Sie stellen sich an der Fahne an.",
    farbe: { gelb: "gelbe", blau: "blaue", rot: "rote", lila: "lila", orange: "orange" },
    wo: (f) => `Auf welchem Feld liegt der ${f} Ball?`,
    tipp: (n) => `Der Ball soll auf die ${n}. Tipp auf das Feld mit der ${n}!`,
    nach: (w) => `Ein Blatt versteckt eine Zahl. Welche Zahl kommt nach ${w}?`,
    vor: (w) => `Ein Blatt versteckt eine Zahl. Welche Zahl kommt vor ${w}?`,
    zwischen: (a, b) => `Welche Zahl versteckt das Blatt zwischen ${a} und ${b}?`,
    weiter: (n, w) => (n === 1 ? "Die Eule hüpft ein Feld weiter. Wo kommt sie an?" : `Die Eule hüpft ${w} Felder weiter. Wo kommt sie an?`),
    zurueck: (n, w) => (n === 1 ? "Die Eule hüpft ein Feld zurück. Wo kommt sie an?" : `Die Eule hüpft ${w} Felder zurück. Wo kommt sie an?`),
    rang: ["Tipp auf das erste Kind!", "Tipp auf das zweite Kind!", "Tipp auf das dritte Kind!", "Tipp auf das vierte Kind!", "Tipp auf das fünfte Kind!"],
    erster: "Welches Kind ist das Erste?",
    letzter: "Welches Kind ist das Letzte?",
    wievielte: (d) => `Welchen Platz hat das Kind mit ${d}?`,
    igel: "Kind",
    dinge: { apfel: "dem Apfel", pilz: "dem Pilz", blatt: "dem Blatt", beere: "den Beeren", zapfen: "dem Zapfen" },
    plaetze: ["Erster", "Zweiter", "Dritter", "Vierter", "Fünfter"],
    butterfly: "Ball",
  },


  waldrand: {
    // Die Perlen (bis 29.11. der Waldrand mit Girlande, Vögeln und Nestern): eine Perlenkette, dann kommen die
    // Perlen in Schalen. Vier Perlen, die sich in Farbe und Form unterscheiden.
    title: "Perlen",
    korb: "Tipp auf die Dose! Dann wächst die Kette.",
    korbName: "Perlendose",
    next: "Was kommt als Nächstes an die Kette?",
    dann: "Und was kommt dann?",
    luecke: "Was fehlt an der Kette?",
    // Whatever comes is announced before (28.11.).
    wind: "Jetzt fällt eine Perle ab.",
    vogel: "Jetzt nimmt die Eule eine Perle von der Kette.",
    kuckuck: "Jetzt rollt eine Perle in eine Schale.",
    nest: (d) => `In welche Schale gehört die ${PERLE[d]} Perle?`,
    passt: "Was gehört nicht in die leuchtende Schale?",
    things: { rot: "Rote Perle", blau: "Blaue Perle", gelb: "Gelbe Perle", gruen: "Grüne Perle" },
    nestName: (d) => `Schale für ${PERLE[d]} Perlen`,
    hoer: "Hör gut zu! Die Eule klatscht und stampft.",
    jetzt: "Was kommt jetzt: klatschen oder stampfen?",
    nachHoer: "Hör gut zu! Dann mach es nach.",
    nach: "Jetzt du! Klatsch und stampf wie die Eule.",
    klaenge: { klatsch: "klatschen", stampf: "stampfen" },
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
    spiegel: "Tipp im Spiegelbild auf das Tier, das anders ist!",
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
    // Die Karotte wächst, wo das Kind zusieht (29.11., von der Wiese hierher): Samen, Keim, Karotte.
    vorher: { keim: "Schau, ein Keim! Was war vorher da?", karotte: "Schau, eine Karotte! Was war vorher da?" },
    danach: "Aus dem Samen ist ein Keim geworden. Was kommt danach?",
    ordnen: "Leg die Bilder so hin, wie es passiert ist!",
    pics: { samen: "Samen in der Erde", keim: "Keim", karotte: "Karotte" },
  },

  // Die Hütte: ein Leiterrennen gegen die Eule aus dem Kugelautomaten (29.11.). Kugeln rollen in den Automaten (das
  // zeigt das Bild), das Kind klettert an der Leiter einer Farbe, die Eule an der anderen. Jede Kugel aus dem Automaten
  // wird eine Sprosse auf der Leiter ihrer Farbe; Gelb gehört niemandem und kommt in den Korb. Wer zuerst am Fenster
  // ist, gewinnt. Die gefragte Farbe zeigt zusätzlich eine Kugel mit Fragezeichen am Automaten.
  huette: {
    title: "Hütte",
    draw: "Dreh am Automaten!",
    jar: "Kugelautomat",
    board: "Leitern und Korb",
    fenster: "Fenster",
    du: "Du",
    eule: "Eule",
    ball: (f) => `${KUGEL[f]} Kugel`,
    leiter: (f) => `${KUGEL[f]} Leiter`,
    basket: (f) => `${KUGEL[f].replace(/e$/, "er")} Korb`,
    farben: (k, e) => `Du bist ${KUGEL[k].slice(0, -1)}, die Eule ist ${KUGEL[e].slice(0, -1)}.`,
    // Die Regel, einmal pro Besuch, Satz für Satz.
    regelDu: (k) => `Kommt eine ${KUGEL[k].toLowerCase()} Kugel, kletterst du hoch.`,
    regelEule: (e) => `Kommt eine ${KUGEL[e].toLowerCase()}, klettert die Eule.`,
    regelFenster: "Wer zuerst am Fenster ist, gewinnt!",
    gelb: "Eine gelbe Kugel gehört niemandem.",
    etwa: (a, b) => `Sind im Automaten etwa ${a} oder etwa ${b} Kugeln?`,
    etwaKarte: (n) => `etwa ${n} Kugeln`,
    sind: (k, w) => `Es sind ${w} Kugeln.`,
    eher: "Welche Farbe kommt öfter aus dem Automaten?",
    wer: "Wer hat jetzt mehr Chancen hochzuklettern, du oder die Eule?",
    chanceDu: "Hast du jetzt mehr Chancen hochzuklettern als die Eule?",
    chanceEule: "Hat die Eule jetzt mehr Chancen hochzuklettern als du?",
    kann: (f) => `Kann jetzt eine ${KUGEL[f].toLowerCase()} Kugel aus dem Automaten kommen?`,
    sicher: (f) => `Kommt jetzt sicher eine ${KUGEL[f].toLowerCase()} Kugel aus dem Automaten?`,
    kannDu: "Kannst du jetzt gewinnen?",
    kannEule: "Kann die Eule jetzt gewinnen?",
    sicherDu: "Gewinnst du jetzt sicher?",
    sicherEule: "Gewinnt die Eule jetzt sicher?",
    brauchst: "Wie viele Kugeln brauchst du noch bis zum Fenster?",
    gleich: "Seid ihr beide gleich hoch?",
    meiste: "Von welcher Farbe kamen die meisten Kugeln?",
    gewonnen: "Du bist zuerst am Fenster!",
    verloren: "Die Eule ist zuerst am Fenster. Diesmal hatte sie Glück!",
    neu: "Nach jeder Drehung kommen neue Kugeln in den Automaten.",
  },

  werkstatt: {
    title: "Werkstatt",
    kisteLabel: "Kiste",
    rampe: "Rampe",
    feld: "Feld",
    bildLabel: "Bild",
    // Die Anweisung kommt bei jeder Runde einmal (28.11.).
    kiste: "Tipp auf die Kiste!",
    namen: { kugel: "Tipp auf die Kugel!", wuerfel: "Tipp auf den Würfel!", rolle: "Tipp auf die Rolle!" },
    dinge: { kugel: "Kugel", wuerfel: "Würfel", rolle: "Rolle" },
    kippen: "Gleich stellt die Maus alles auf die Rampe. Was bleibt oben liegen?",
    malt: "Die Maus malt ein Muster.",
    nach: "Mal das gleiche Muster! Dann tipp auf den Haken.",
    gleich: "Welches Bild ist genau gleich wie das Muster?",
    falter: "Die Maus malt einen halben Schmetterling.",
    haelfte: "Mal die andere Hälfte! Dann tipp auf den Haken.",
    falten: "Die Maus faltet das Papier.",
  },

  spielplatz: {
    title: "Spielplatz",
    wuerfelLabel: "Würfel",
    start: "Start",
    rutsche: "Rutsche",
    du: "Du",
    eule: "Eule",
    // Ein Wettlauf zur Rutsche, du gegen die Eule (29.11.). Die Anweisung kommt beim ersten Wurf, danach nur
    // "Du bist dran!".
    wuerfel: "Tipp auf den Würfel!",
    schnell: "Tipp auf den Würfel und schau schnell hin!",
    dran: "Du bist dran! Tipp auf den Würfel!",
    dranSchnell: "Du bist dran! Tipp auf den Würfel und schau schnell hin!",
    euleDran: "Jetzt ist die Eule dran.",
    punkte: "Wie viele Punkte hat der Würfel?",
    punkteZu: "Wie viele Punkte hatte der Würfel?",
    sagt: (n) => (n === "1" ? "Der Würfel hat einen Punkt." : `Der Würfel hat ${n} Punkte.`),
    fingerAn: "Die Eule zeigt dir ihren Wurf mit den Fingern. Schau schnell hin!",
    finger: "Wie viele Finger waren es?",
    wohin: "Auf welchem Feld kommst du an?",
    brauchst: (n) => `Du stehst auf ${n}. Wie viele Punkte brauchst du bis zur Rutsche?`,
    eulesagt: (n) => `Ich bin auf Feld ${n}.`,
    mehr: "Wer hat mehr Punkte gewürfelt?",
    weniger: "Wer hat weniger Punkte gewürfelt?",
    gleich: "Habt ihr beide gleich viele Punkte gewürfelt?",
    vorDir: "Wie viele Felder ist die Eule vor dir?",
    vorEule: "Wie viele Felder bist du vor der Eule?",
    schaetzen: (a, b) => `Ist die Rutsche noch etwa ${a} oder etwa ${b} Felder weit weg?`,
    etwa: (n) => `etwa ${n} Felder`,
    sind: (k, w) => (k === 1 ? "Es ist noch ein Feld." : `Es sind noch ${w} Felder.`),
    zuviel: "Zu viel! Du bleibst stehen.",
    zuvielEule: "Zu viel! Die Eule bleibt stehen.",
    gewonnen: "Du bist zuerst an der Rutsche!",
    verloren: "Die Eule ist zuerst an der Rutsche. Nächstes Mal vielleicht du!",
  },

  hasenhaus: {
    title: "Hasenhaus",
    sunLabel: "Sonne",
    // Die Anweisung kommt bei jedem neuen Tag einmal (28.11.).
    sonne: "Tipp auf die Sonne! Dann geht sie auf.",
    neu: (tag) => `Ein neuer Tag. Heute ist ${tag}.`,
    weiter: "Jetzt wandert die Sonne weiter.",
    jetzt: "Ist es jetzt Morgen, Mittag, Abend oder Nacht?",
    sagt: { morgen: "Jetzt ist Morgen.", mittag: "Jetzt ist Mittag.", abend: "Jetzt ist Abend.", nacht: "Jetzt ist Nacht." },
    danach: "Was macht der Hase als Nächstes?",
    heute: (tag) => `Heute ist ${tag}.`,
    // "morgen" (der nächste Tag) klingt wie "Morgen" (die Tageszeit) im selben Ort: der Satz sagt, welcher gemeint ist.
    gestern: "Tipp auf gestern, den Tag vor heute!",
    morgen: "Tipp auf morgen, den Tag nach heute!",
    wetter: "Wie war das Wetter gestern?",
    wochentag: (tag) => `Tipp auf den ${tag}!`,
    tage: { montag: "Montag", dienstag: "Dienstag", mittwoch: "Mittwoch", donnerstag: "Donnerstag", freitag: "Freitag", samstag: "Samstag", sonntag: "Sonntag" },
    zeiten: { morgen: "Morgen", mittag: "Mittag", abend: "Abend", nacht: "Nacht" },
    tun: { fruehstueck: "frühstücken", spielen: "spielen", baden: "baden", schlafen: "schlafen" },
    wetterName: { sonne: "Sonne", wolke: "Wolken", regen: "Regen" },
    uhrLabel: "Uhr",
    uhr: "Schau auf die Uhr! Wie spät ist es?",
    stunde: (h) => `${h} Uhr`,
    um: {
      fruehstueck: (h) => `Um ${h} Uhr frühstückt der Hase.`,
      spielen: (h) => `Um ${h} Uhr spielt der Hase.`,
      baden: (h) => `Um ${h} Uhr badet der Hase.`,
      schlafen: (h) => `Um ${h} Uhr schläft der Hase.`,
    },
    welcheUhr: (h) => `Welche Uhr zeigt ${h} Uhr?`,
  },

  bach: {
    title: "Bach",
    wash: "Tipp ins Wasser! Dann bringt der Bach Steine.",
    mauer: "Die Eule baut die übrigen Steine in die Mauer.",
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
    kurz: "Der kürzere Stock reicht nicht bis ans andere Ufer.",
    lang: "Der längere reicht hinüber. Jetzt ist er eine Brücke.",
    schwerer: "Was ist schwerer?",
    ordnen: "Leg die Stöcke vom kurzen zum langen!",
    stick: "Stock",
    things: { kuerbis: "Kürbis", stein: "Stein", apfel: "Apfel", kiesel: "Kiesel" },
  },

  // Das Picknick (#/picknick, 29.11.): dieselbe Runde wie am Teich, mit Dingen aus dem Alltag. Zwei Teller statt
  // zwei Seerosen, Kekse statt Fröschen, die Schüssel statt des Ufers, die Keksdose statt des Baus, eine Serviette
  // statt der Masken. Einer mehr heißt: Die Eule legt einen Keks dazu; einer weniger: Die Eule isst einen.
  picknick: {
    title: "Picknick",
    pads: { rot: "roter Teller", gruen: "grüner Teller", shore: "Schüssel", bau: "Keksdose", blau: "blauer Teller" },
    frog: "Keks",
    place: "Leg die Kekse auf die Teller.",
    make: (pad, k, w) => `Leg ${k === 1 ? "einen Keks" : `${w} Kekse`} auf den ${DEN[pad]} Teller!`,
    rest: (pad) => `Leg die anderen Kekse auf den ${DEN[pad]} Teller!`,
    shareOut: "Verteil die Kekse gleich auf beide Teller!",
    shareOutRest: "Verteil die Kekse gleich auf beide Teller! Was übrig ist, bleibt in der Schüssel.",
    leftIs: "Einer bleibt übrig.",
    total: "Wie viele Kekse liegen auf beiden Tellern zusammen?",
    now: (pad) => `Wie viele Kekse liegen jetzt auf dem ${DEN[pad]} Teller?`,
    each: "Wie viele Kekse liegen auf jedem Teller?",
    count: (pad) => `Wie viele Kekse liegen auf dem ${DEN[pad]} Teller?`,
    comes: (pad) => `Jetzt legt die Eule einen Keks auf den ${DEN[pad]} Teller.`,
    goes: (pad) => `Jetzt isst die Eule einen Keks vom ${DEN[pad]} Teller.`,
    intoBau: (pad, k, w) => `Auf dem ${DEN[pad]} Teller ${k === 1 ? "liegt einer" : `liegen ${w}`}. Jetzt kommen ein paar in die Dose.`,
    intoBauAll: (k, w, pad) => `Zusammen sind es ${w} Kekse. Jetzt kommen alle vom ${DEN[pad]} Teller in die Dose.`,
    imBau: (both, w, pad) => `${both ? `Zusammen waren es ${w}.` : w === "eins" ? `Eben lag einer auf dem ${DEN[pad]} Teller.` : `Eben lagen ${w} auf dem ${DEN[pad]} Teller.`} Wie viele Kekse sind jetzt in der Dose?`,
    same: "Liegen auf beiden Tellern gleich viele Kekse?",
    point: (word) => `Tipp auf den Teller mit ${word} Keksen!`,
    share: "Mach auf beiden Tellern gleich viele Kekse!",
    look: (pad) => `Schau auf den ${DEN[pad]} Teller!`,
    masked: (pad) => `Wie viele Kekse lagen auf dem ${DEN[pad]} Teller?`,
    // Gerecht teilen (vom Apfelbaum, 29.11.): auf zwei oder drei Teller, was übrig ist, bleibt in der Schüssel.
    teilen2: "Teil die Kekse gerecht auf die zwei Teller auf!",
    teilen3: "Teil die Kekse gerecht auf die drei Teller auf!",
    teilenRest: "Was übrig ist, bleibt in der Schüssel.",
    restQ: "Wie viele Kekse bleiben in der Schüssel?",
  },

  next: "Nochmal spielen",

};
