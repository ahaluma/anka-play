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

const GT_STUFE = { samen: "der Samen", keim: "der Keim", karotte: "die Karotte" };
// Die Bauklötze: Formen und Bilder im richtigen Fall.
const BK_AKK = { kreis: "den Kreis", dreieck: "das Dreieck", quadrat: "das Quadrat", rechteck: "das Rechteck" };
const BK_NOM = { kreis: "ein Kreis", dreieck: "ein Dreieck", quadrat: "ein Quadrat", rechteck: "ein Rechteck" };
const BK_BILD = { haus: "das Haus", baum: "den Baum", boot: "das Boot", auto: "das Auto" };
const ZI_TUN = { fruehstueck: "das Frühstück", spielen: "das Spielen", mittagessen: "das Mittagessen", baden: "das Baden", schlafen: "das Schlafen" };
const ZI_DING = { klatschen: "einmal klatschen", keks: "einen Keks essen", baden: "baden", schlafen: "schlafen" };
const ZI_TAG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const WI_NOM = { kuerbis: "Der Kürbis", stein: "Der Stein", apple: "Der Apfel", kiesel: "Der Kiesel", ballon: "Der Ballon" };
const PE_NAME = { rot: "Rot", blau: "Blau", gelb: "Gelb", gruen: "Grün" };
const TH_AKK = { hare: "den Hasen", frog: "den Frosch", maus: "die Maus", igel: "den Igel", vogel: "den Vogel", katze: "die Katze" };
const TH_NOM = { hare: "Der Hase", frog: "Der Frosch", maus: "Die Maus", igel: "Der Igel", vogel: "Der Vogel", katze: "Die Katze" };
const TH_HIN = { auf: "auf das Dach", unter: "unter das Haus", neben: "neben das Haus", vor: "vor das Haus", hinter: "hinter das Haus", zwischen: "zwischen das Haus und den Baum" };
const klein = (w) => w[0].toLowerCase() + w.slice(1);
const TH_WO = { auf: "auf dem Dach", unter: "unter dem Haus", neben: "neben dem Haus", vor: "vor dem Haus", hinter: "hinter dem Haus", zwischen: "zwischen dem Haus und dem Baum" };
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
      teich: "beim Picknick",
      huette: "in der Hütte", garten: "im Garten", spielplatz: "auf dem Spielplatz", bauklotz: "bei den Bauklötzen", bach: "am Bach", tierhaus: "am Tierhaus", perlen: "an der Perlenkette", zimmer: "im Eulenzimmer", malbrett: "am Malbrett", rampe: "an der Rampe", wippe: "an der Wippe",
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
  // Neue Blickwinkel (30.11.): die Eule zählt (manchmal falsch), sie behauptet, wo mehr sind, und vorher sagen.
  euleZaehltAn: (pad) => `Die Eule zählt die Frösche auf der ${PAD[pad]} Seerose.`,
  euleZaehlt: "Hat die Eule richtig gezählt?",
  mehrSagt: (pad) => `Auf der ${PAD[pad]} Seerose sitzen mehr Frösche.`,
  dannDazu: (pad, k, w) => `Auf der ${PAD[pad]} Seerose ${k === 0 ? "sitzt noch keiner" : k === 1 ? "sitzt einer" : `sitzen ${w}`}. Gleich hüpft einer dazu. Wie viele Frösche sind es dann?`,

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
    home: "Zuhause", teich: "Picknick",
    garten: "Garten", huette: "Hütte", spielplatz: "Spielplatz", bauklotz: "Bauklötze", bach: "Bach", tierhaus: "Tierhaus", perlen: "Perlenkette", zimmer: "Eulenzimmer", malbrett: "Malbrett", rampe: "Rampe", wippe: "Wippe",
  },
  portals: "Wege zu anderen Orten",

  // Der Garten: eine Schleife. Eine Karotte wächst, das Kind lenkt den Maulwurf hin, dann ein- oder zweimal raten,
  // wo er nach den Pfeilen auf dem Zettel rauskommt. Die Pfeile sagen die Richtung; gesagt wird nur, was das Bild
  // nicht trägt: die Anweisung beim Lenken und die Frage. Dass die Karotte wächst, zeigt das Bild.
  // Die Bauklötze (bauklotz.js, 30.11.): ein Tisch, eine Kiste, eine Bildkarte. Gesagt wird nur, was das Bild nicht trägt.
  bauklotz: {
    title: "Bauklötze",
    start: "Die Eule hat Bauklötze mitgebracht. Spielst du mit?",
    form: (f) => `Tipp auf ${BK_AKK[f]}!`,
    ist: (f) => `Das ist ${BK_NOM[f]}.`,
    dreh: (f) => `Gleich dreht die Eule den Stein. Ist er dann ${BK_NOM[f]}?`,
    bauen: (b) => `Bau ${BK_BILD[b]} wie auf der Karte!`,
    luecke: "Ein Stein ist heruntergefallen. Welcher passt in die Lücke?",
    noch: (f) => `Wo ist noch ${BK_NOM[f]}?`,
    ecken: "Wie viele Ecken hat der Stein?",
    ende: "Alles kommt zurück in die Kiste.",
    formName: { kreis: "Kreis", dreieck: "Dreieck", quadrat: "Quadrat", rechteck: "Rechteck" },
    kiste: "Kiste",
    karte: "Bildkarte",
  },
  // Die Stöcke am Bach (bach.js, 30.11.): Sand, ein Bach, eine Reihe Steine. Gesagt wird nur, was das Bild nicht trägt.
  bach: {
    title: "Bach",
    start: "Die Eule sammelt Stöcke am Bach. Hilfst du mit?",
    laenger: "Welcher Stock ist länger?",
    reicht: "Reicht der Stock über den Bach?",
    zuKurz: "Zu kurz! Der Stock fällt ins Wasser.",
    hoeher: "Welcher Stock ist höher?",
    welcher: "Welcher Stock reicht über den Bach?",
    zaunStimmt: "Der Zaun geht vom kurzen zum langen.",
    dieser: "Dieser Stock ist länger.",
    luecke: "Im Zaun fehlt ein Stock. Welcher passt in die Lücke?",
    ordnen: "Leg die Stöcke vom kurzen zum langen!",
    messen: "Wie viele Steine lang ist der Stock?",
    ende: "Der Bach nimmt die Stöcke mit.",
    stockName: "Stock",
    bach: "Bach",
    steine: "Steine",
  },
  // Das Tierhaus (tierhaus.js, 30.11.): ein Haus auf Stelzen und ein Baum; Tiere suchen einen Platz.
  tierhaus: {
    title: "Tierhaus",
    start: "Die Tiere suchen einen Platz am Tierhaus. Hilfst du ihnen?",
    setz: (t, p) => `Setz ${TH_AKK[t]} ${TH_HIN[p]}!`,
    wo: (p) => `Wer sitzt ${TH_WO[p]}?`,
    ist: (t, p) => `${TH_NOM[t]} sitzt ${TH_WO[p]}.`,
    trocken: (t) => `Gleich regnet es. Wo bleibt ${klein(TH_NOM[t])} trocken?`,
    versteck: (t) => `${TH_NOM[t]} will sich verstecken. Wo sieht man ${TH_AKK[t]} nicht?`,
    tausch: (a, b, p) => `${TH_NOM[a]} und ${klein(TH_NOM[b])} tauschen gleich. Sitzt ${klein(TH_NOM[a])} dann ${TH_WO[p]}?`,
    ende: "Gute Nacht, ihr Tiere!",
    tierName: { hare: "Hase", frog: "Frosch", maus: "Maus", igel: "Igel", vogel: "Vogel", katze: "Katze" },
    platzName: TH_WO,
    haus: "Tierhaus",
  },
  // Die Perlenkette (perlen.js, 30.11.): eine Schnur, eine Schale mit Perlen, ein Haken. Jede Farbe klingt anders.
  perlen: {
    title: "Perlenkette",
    start: "Die Eule fädelt eine Perlenkette. Machst du mit?",
    weiter: "Welche Perle kommt als Nächstes?",
    faedeln: "Fädel noch drei Perlen auf!",
    danach: "Eine Perle ist zugedeckt. Welche kommt danach?",
    fehler: "Die Eule hat eine Perle falsch aufgefädelt. Welche?",
    loch: "Eine Perle ist herausgefallen. Welche fehlt?",
    jetzt: "Was kommt jetzt: klatschen oder stampfen?",
    nach: "Mach es nach!",
    taktDanach: "Ein Bild ist zugedeckt. Was kommt danach?",
    taktSagt: { klatsch: "Jetzt kommt klatschen.", stampf: "Jetzt kommt stampfen." },
    uebertragen: (a, b) => `${PE_NAME[a]} heißt klatschen, ${PE_NAME[b].toLowerCase()} heißt stampfen. Klatsch und stampf die Kette!`,
    wachsend: (a) => `Wie viele ${PERLE[a]} Perlen kommen jetzt?`,
    ende: "Die Kette kommt an den Haken.",
    farbe: PE_NAME,
    schlag: { klatsch: "Klatschen", stampf: "Stampfen" },
    versteckt: "Versteckte Perle",
    haken: "Haken",
    schale: "Schale",
  },
  // Das Eulenzimmer (zimmer.js, 30.11.): Fenster, Kalender, Tagesplan, Tisch.
  zimmer: {
    title: "Eulenzimmer",
    start: "Das ist das Zimmer der Eule. Schau mal aus dem Fenster!",
    zeit: "Ist es Morgen, Mittag, Abend oder Nacht?",
    machZeit: { morgen: "Mach es Morgen im Fenster!", mittag: "Mach es Mittag im Fenster!", abend: "Mach es Abend im Fenster!", nacht: "Mach es Nacht im Fenster!" },
    zeitDanach: "Die Sonne wandert weiter. Wie sieht der Himmel gleich aus?",
    zeitSagt: { morgen: "Es ist Morgen.", mittag: "Es ist Mittag.", abend: "Es ist Abend.", nacht: "Es ist Nacht." },
    zeitTun: "Was macht die Eule jetzt?",
    vorher: "Was hat die Eule vorher gemacht?",
    naechstes: "Was macht die Eule als Nächstes?",
    tagOrdnen: "Leg den Tag der Reihe nach!",
    erstDann: (a, b) => `Erst kommt ${ZI_TUN[a]}, dann ${ZI_TUN[b]}.`,
    tagLuecke: "Im Tagesplan fehlt ein Bild. Welches?",
    dauer: (a, b) => `Was dauert länger: ${ZI_DING[a]} oder ${ZI_DING[b]}?`,
    dauerOrdnen: "Leg vom kurzen zum langen!",
    zuerst: "Die Eule fängt beides zugleich an. Was ist zuerst fertig?",
    laenger: (a, b) => `${ZI_DING[a][0].toUpperCase()}${ZI_DING[a].slice(1)} dauert länger als ${ZI_DING[b]}.`,
    kurz: "Die Eule hat nur ganz kurz Zeit. Was kann sie noch machen?",
    gestern: "Wie war das Wetter gestern?",
    woche: (h) => `Heute ist ${ZI_TAG[h]}. Welcher Tag ist morgen?`,
    ende: "Die Eule winkt aus dem Fenster.",
    zeitName: { morgen: "Morgen", mittag: "Mittag", abend: "Abend", nacht: "Nacht" },
    tun: { fruehstueck: "Frühstück", spielen: "Spielen", mittagessen: "Mittagessen", baden: "Baden", schlafen: "Schlafen" },
    ding: { klatschen: "Einmal klatschen", keks: "Einen Keks essen", baden: "Baden", schlafen: "Schlafen" },
    wetter: { sonne: "Sonne", regen: "Regen", wolke: "Wolken" },
    tage: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    tagName: ZI_TAG,
    fenster: "Fenster",
    kalender: "Kalender",
    plan: "Tagesplan",
  },

  // Das Malbrett (malbrett.js, 30.11.): zwei Tafeln mit neun Feldern, links die der Eule, rechts die des Kindes.
  malbrett: {
    title: "Malbrett",
    start: "Hier sind zwei Tafeln. Links malt die Eule, rechts malst du.",
    waehle: "Welches kleine Bild ist genau gleich wie die Tafel der Eule?",
    nach: "Mal das Bild der Eule genau nach!",
    naechstes: "Die Eule malt ihr Bild ab. Wo fehlt noch ein Punkt?",
    genauSagt: "Ich habe genau gleich gemalt.",
    blau: { blau: "Welches Bild ist gleich, nur in Blau?", rot: "Welches Bild ist gleich, nur in Rot?" },
    anders: "Ein Feld ist anders. Tipp darauf!",
    richten: "Zwei Felder sind anders. Mach deine Tafel wieder gleich!",
    wieviele: "Wie viele Felder sind anders?",
    hierAnders: "Hier ist es anders.",
    schau: "Schau gut hin! Gleich deckt die Eule ihre Tafel zu.",
    merken: "Die Eule hat etwas geändert. Welches Feld ist jetzt anders?",
    haelfte: "Mal die andere Hälfte, wie im Spiegel!",
    ende: "Die Eule wischt die Tafeln sauber.",
    eule: "Tafel der Eule",
    kind: "Deine Tafel",
    feld: (i) => `Feld ${i + 1}`,
    karte: (i) => `Bild ${i + 1}`,
  },

  // Die Rampe (rampe.js, 30.11.): ein Brett vom Kasten zum Korb, eine Kiste mit Kugel, Würfel, Rolle und Quader.
  rampe: {
    title: "Rampe",
    start: "Das ist die Rampe. Schau mal in die Kiste!",
    zeig: { kugel: "Tipp auf die Kugel!", wuerfel: "Tipp auf den Würfel!", rolle: "Tipp auf die Rolle!", quader: "Tipp auf den Quader!" },
    leg: { rollt: "Leg etwas auf die Rampe, das rollt!", bleibt: "Leg etwas auf die Rampe, das liegen bleibt!" },
    rollt: { rollt: "Gleich lässt die Eule los. Was rollt herunter?", bleibt: "Gleich lässt die Eule los. Was bleibt oben liegen?" },
    sagt: { kugel: "Die Kugel rollt.", wuerfel: "Der Würfel rollt.", rolle: "Die Rolle rollt.", quader: "Der Quader rollt." },
    alltag: { kugel: "Was sieht aus wie eine Kugel?", rolle: "Was sieht aus wie eine Rolle?", wuerfel: "Was sieht aus wie ein Würfel?" },
    vonoben: {
      kugel: "Die Eule schaut von oben auf die Kugel. Was sieht sie?",
      wuerfel: "Die Eule schaut von oben auf den Würfel. Was sieht sie?",
      rolle: "Die Eule schaut von oben auf die Rolle. Was sieht sie?",
      quader: "Die Eule schaut von oben auf den Quader. Was sieht sie?",
    },
    ende: "Die Eule räumt alles in die Kiste.",
    name: { kugel: "Kugel", wuerfel: "Würfel", rolle: "Rolle", quader: "Quader" },
    ding: { ball: "Ball", dose: "Dose", paket: "Paket" },
    form: { kreis: "Kreis", dreieck: "Dreieck", quadrat: "Quadrat", rechteck: "Rechteck" },
    kiste: "Kiste",
    korb: "Korb",
  },

  // Die Wippe (wippe.js, 30.11.): eine Wippe auf der Wiese und ein Korb mit Kürbis, Stein, Apfel, Kiesel und Ballon.
  wippe: {
    title: "Wippe",
    start: "Das ist die Wippe. Was schwerer ist, geht nach unten.",
    sehen: "Was ist schwerer?",
    leg: { apple: "Leg etwas auf die Wippe, das schwerer ist als der Apfel!", kiesel: "Leg etwas auf die Wippe, das schwerer ist als der Kiesel!", ballon: "Leg etwas auf die Wippe, das schwerer ist als der Ballon!" },
    vorher: "Gleich lässt die Eule los. Was geht nach unten?",
    sagt: { schwerer: (d) => `${WI_NOM[d]} ist schwerer.`, leichter: (d) => `${WI_NOM[d]} ist leichter.` },
    tiere: { maus: "Die Maus will hoch hinauf. Wer setzt sich auf die andere Seite?", katze: "Die Katze will hoch hinauf. Wer setzt sich auf die andere Seite?" },
    ende: "Die Eule legt alles zurück in den Korb.",
    name: { kuerbis: "Kürbis", stein: "Stein", apple: "Apfel", kiesel: "Kiesel", ballon: "Ballon" },
    tier: { baer: "Bär", katze: "Katze", maus: "Maus", vogel: "Vogel" },
    seite: { links: "Linker Sitz", rechts: "Rechter Sitz" },
    korb: "Korb",
  },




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
    seite: { links: "Ist die Karotte links vom Maulwurf?", rechts: "Ist die Karotte rechts vom Maulwurf?" },
    // ✅ zur Reihenfolge (29.11.): die zwei Bilder liegen darunter in der Reihenfolge, die die Eule sagt.
    erstDann: (a, b) => `Erst kommt ${GT_STUFE[a]}, dann ${GT_STUFE[b]}.`,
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
    tauschen: "Die Eule möchte die Farbe tauschen. Willst du tauschen?",
    wirTauschen: "Wir tauschen.",
    nichtTauschen: "Wir tauschen nicht.",
    meiste: "Von welcher Farbe kamen die meisten Kugeln?",
    gewonnen: "Du bist zuerst am Fenster!",
    verloren: "Die Eule ist zuerst am Fenster. Diesmal hatte sie Glück!",
    neu: "Nach jeder Drehung kommen neue Kugeln in den Automaten.",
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
    zuviel: "Zu viel! Du bleibst stehen.",
    zuvielEule: "Zu viel! Die Eule bleibt stehen.",
    gewonnen: "Du bist zuerst an der Rutsche!",
    verloren: "Die Eule ist zuerst an der Rutsche. Nächstes Mal vielleicht du!",
    zeigFeld: (n) => `Ich hüpfe auf Feld ${n}. Tipp auf Feld ${n}!`,
    // Nach dem Rennen stellen sich die anderen Kinder an der Rutsche an (vom Hüpfspiel, 29.11.).
    anstellen: "Jetzt kommen die anderen Kinder. Sie stellen sich an der Rutsche an.",
    rang: ["Tipp auf das erste Kind!", "Tipp auf das zweite Kind!", "Tipp auf das dritte Kind!", "Tipp auf das vierte Kind!", "Tipp auf das fünfte Kind!"],
    erster: "Welches Kind ist das Erste?",
    letzter: "Welches Kind ist das Letzte?",
    wievielte: (d) => `Welchen Platz hat das Kind mit ${d}?`,
    dinge: { apfel: "dem Apfel", pilz: "dem Pilz", blatt: "dem Blatt", beere: "den Beeren", zapfen: "dem Zapfen" },
    plaetze: ["Erster", "Zweiter", "Dritter", "Vierter", "Fünfter"],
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
    // Neue Blickwinkel (30.11.): die Eule zählt (manchmal falsch), sie behauptet, wo mehr sind, und vorher sagen.
    euleZaehltAn: (pad) => `Die Eule zählt die Kekse auf dem ${DEN[pad]} Teller.`,
    euleZaehlt: "Hat die Eule richtig gezählt?",
    mehrSagt: (pad) => `Auf dem ${DEN[pad]} Teller liegen mehr Kekse.`,
    dannDazu: (pad, k, w) => `Auf dem ${DEN[pad]} Teller ${k === 0 ? "liegt noch keiner" : k === 1 ? "liegt einer" : `liegen ${w}`}. Gleich legt die Eule einen dazu. Wie viele Kekse sind es dann?`,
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
