// Texte der Elternseite (#/eltern), Deutsch. Für Erwachsene: ganze Sätze, Sie-Form, nichts wird vorgelesen.
// Zahlen kommen schon in den Ziffern der Sprache (num) und werden nur eingesetzt. Die Namen der Orte stehen in
// offen/lang, die der Memory-Tische in memory/lang.
export default {
  title: "Für Eltern",
  intro: "Hier sehen Sie, was Ihr Kind schon kann, und stellen AnkaPlay ein. Alles bleibt auf diesem Gerät.",

  // Kinder
  kidsTitle: "Kinder",
  kidsNote: "Jedes Kind hat seine eigene Eule und seinen eigenen Fortschritt. Auf der Startseite tippt Ihr Kind auf seine Eule und spielt los.",
  noKids: "Noch kein Kind angelegt. Ohne Kind spielt ein Gast.",
  addKid: "Kind hinzufügen",
  edit: "Ändern",
  remove: "Löschen",
  removeConfirm: (name) => `${name} und den ganzen Fortschritt löschen?`,
  years: (a) => `${a} Jahre`,
  noName: "Ohne Namen",
  guest: "Gast",

  // Fortschritt
  progressOf: (name) => `Was ${name} kann`,
  summary: (stars, sure, of) => `${stars} Sterne · ${sure} von ${of} Fähigkeiten sicher`,
  nothingYet: "Noch nicht gespielt. Sobald die Eule Fragen stellt, sehen Sie hier jede Fähigkeit.",
  placeSure: (sure, of) => `${sure} von ${of} sicher`,
  placeNotPlayed: "noch nicht gespielt",
  lastOf: (right, n) => `zuletzt ${right} von ${n} richtig`,
  total: (right, wrong) => `insgesamt ${right} richtig, ${wrong} falsch`,
  stands: { zu: "noch nicht dran", neu: "neu", uebt: "übt", sicher: "sicher", lange: "lange sicher", gemeistert: "gemeistert", wackelt: "wackelt" },
  memoryTitle: "Memory",
  memoryLevel: (level, of) => `Stufe ${level} von ${of}`,

  // Was an jedem Ort geschieht
  about: {
    teich: "Kekse auf zwei Tellern, einer Schüssel und in einer Dose: zählen, vergleichen, einer mehr und einer weniger, gerecht verteilen und auf drei Teller teilen, was übrig bleibt, Zahlen zerlegen.",
    huette: "Ein Leiterrennen gegen die Eule aus dem Kugelautomaten: was kommen kann, was sicher kommt, wer eher gewinnt; dazu ein Säulenbild lesen.",
    garten: "Dem Maulwurf mit Pfeilen den Weg zeigen: Richtungen und erste Pläne, ein früher Schritt zum Programmieren. Dazu wächst eine Karotte: vorher und nachher, und als Ausblick: liegt sie links oder rechts vom Maulwurf.",
    spielplatz: "Ein Wettlauf zur Rutsche gegen die Eule: Würfel- und Fingerbilder auf einen Blick, Zahlen auf dem Spielfeld finden, wohin man kommt, wer mehr gewürfelt hat, wie viele Felder dazwischen liegen. Danach stellen sich Kinder an der Rutsche an: Erster, Zweiter, Letzter.",
    bauklotz: "Ein Tisch mit Bauklötzen und einer Bildkarte: Kreis, Dreieck, Quadrat und Rechteck erkennen, auch gedreht und anders groß, nach einem Bild bauen, die Lücke füllen.",
    bach: "Am Bach liegen Stöcke: länger und kürzer, höher, drei der Reihe nach, mit Steinen messen. Eine Brücke über den Bach, eine Fahne, ein kleiner Zaun.",
    memory: "Paare finden, ohne Fragen und ohne Sterne: Zahlen und Punkte, Formen, Aufgaben und ihre Ergebnisse. Die Stufe passt sich nach jedem Spiel an.",
  },

  // Die Fähigkeiten (offen/skills.js)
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
    zerlegen5: "zerlegen bis 5: wie viele in der Dose",
    zerlegen10: "zerlegen bis 10",
    teilen: "gerecht teilen",
    rest: "teilen mit Rest",
    weiter: "auf dem Zahlenweg weiter und zurück",
    stein: "eine Zahl auf dem Spielfeld finden",
    erster: "Erster, Zweiter, Letzter",
    vorher: "vorher und nachher",
    linksrechts: "links und rechts (Ausblick)",
    wuerfelbild: "Würfelbilder auf einen Blick",
    fingerbild: "Fingerbilder auf einen Blick",
    pfeil: "einem Pfeil folgen: oben, unten, links, rechts",
    pfeilweg: "einen Weg aus Pfeilen lesen",
    moeglich: "möglich oder unmöglich: Kann diese Farbe kommen?",
    gewiss: "sicher oder nur möglich",
    eher: "was eher kommt (wahrscheinlicher)",
    saeulen: "ein Säulenbild lesen: wovon die meisten",
    formen: "Kreis, Dreieck, Quadrat, Rechteck",
    formen2: "Formen auch gedreht und anders groß erkennen",
    bauen: "nach einem Bild aus Formen bauen",
    ecken: "Ecken zählen (Ausblick)",
    laenger: "länger, kürzer, höher",
    ordnen3: "drei der Länge nach ordnen",
    messen: "mit Steinen messen (Ausblick)",
  },

  // Einstellungen pro Kind
  // Die tägliche Spielzeit (engine/spielzeit.js).
  // Was das Kind neu kann, Ideen für den Alltag, das Ende (29.11.).
  newTitle: "Diese Woche neu gelernt",
  newPraise: "Loben Sie Ihr Kind dafür ganz konkret, zum Beispiel: „Du kannst jetzt bis zehn zählen!“ Das wirkt stärker als jeder Stern.",
  everyday: "Im Alltag",
  alltag: {
    teich: "Beim Treppensteigen zählen; Kekse gerecht auf zwei oder drei Teller verteilen: Bleibt etwas übrig?",
    huette: "Socken aus dem Wäschekorb ziehen: Welche Farbe kommt eher?",
    garten: "Einen Weg ansagen: zwei Schritte vor, einmal nach links.",
    spielplatz: "Würfelspiele spielen; Finger zeigen und schnell sagen, wie viele es sind. Hausnummern lesen; wer ist Erster in der Schlange?",
    bauklotz: "Mit Bauklötzen nach einem Bild bauen; im Alltag Formen suchen: Der Teller ist rund, das Fenster ein Rechteck.",
    bach: "Stöcke vergleichen: Welcher ist länger? Beim Spaziergang drei Stöcke der Länge nach hinlegen.",
  },
  doneTitle: (name) => `${name} hat alles gelernt!`,
  doneNote:
    "Ihr Kind hat alle Fähigkeiten von AnkaPlay gelernt. Es darf weiterspielen, wann es mag, die Eule drängt aber nicht mehr zum Üben. Feiern Sie es zusammen und drucken Sie die Urkunde aus. Der nächste Schritt ist das Rechnen in der Schule.",
  certPrint: "Urkunde drucken",
  certTitle: "Urkunde",
  certText: (name, n) => `${name} hat in AnkaPlay alle ${n} Fähigkeiten gelernt: zählen, vergleichen, teilen, Formen, Muster, die Zeit und vieles mehr.`,
  playTitle: "Spielzeit pro Tag",
  playAbout:
    "Ist die Zeit um, verabschiedet sich die Eule am Ende der Runde, nie mitten in einer Frage, und die Karte schläft bis morgen. Ohne Ihre Wahl gilt das Alter: unter 6 Jahren 20 Minuten, ab 6 Jahren 30 Minuten. Zusätzliche Zeit können Sie einmal am Tag geben: 15 Minuten unter 6 Jahren, 30 Minuten ab 6.",
  playLabel: (name) => `Spielzeit pro Tag für ${name}`,
  playByAge: (m) => `${m} Min. (Alter)`,
  playMin: (m) => `${m} Min.`,
  playFree: "Ohne Grenze",
  playToday: (played, total) => `Heute gespielt: ${played} von ${total} Minuten.`,
  playTodayFree: (played) => `Heute gespielt: ${played} Minuten.`,
  playExtra: (m) => `+${m} Minuten für heute`,
  playExtraDone: (m) => `Heute ${m} Minuten dazu gegeben`,
  settingsTitle: (name) => `Einstellungen für ${name}`,
  readAloudTitle: "Vorlesen",
  readAloudOn: "Die Eule liest jede Frage vor. Das brauchen Kinder, die noch nicht lesen.",
  readAloudOff: "Es wird nichts von selbst vorgelesen. Ein Tipp auf den Lautsprecher liest die Frage.",
  readAloudLabel: (name) => `Für ${name} vorlesen`,
  guestSettings: "Ein Gast hat keine eigenen Einstellungen: Ihm wird alles vorgelesen.",
  reset: "Fortschritt löschen",
  resetConfirm: (name) => `Den ganzen Fortschritt von ${name} löschen? Das Kind bleibt und fängt neu an.`,

  // Sprache
  langTitle: "Sprache",
  langNote: "Die Sprache gilt für alle Kinder auf diesem Gerät. Die Eule spricht in dieser Sprache.",

  // So funktioniert es
  howTitle: "So lernt Ihr Kind hier",
  how: [
    "Jeder Ort ist eine kleine Welt. Ihr Kind tut dort etwas: Kekse auf Teller legen, einen Maulwurf durch den Garten lenken, mit der Eule um die Wette zur Rutsche würfeln. Danach fragt die Eule nach dem, was gerade geschehen ist.",
    "Jede Frage zählt für eine kleine Fähigkeit. Was Ihr Kind gerade übt, fragt die Eule oft. Was sicher sitzt, kommt nur ab und zu wieder, damit es nicht vergessen wird.",
    "Sicher ist eine Fähigkeit nach mindestens 20 Antworten, wenn 18 der letzten 20 richtig waren, oder schon nach 8 Antworten, wenn alle davon richtig waren: So langweilt sich ein Kind nicht bei dem, was es schon kann. Nach einer Woche heißt sie „lange sicher“; sind dann die nächsten zwei Antworten richtig, ist sie „gemeistert“ und kommt nicht mehr dran. Ab und zu, alle zwei bis sechs Wochen, fragt die Eule sie einmal als Stichprobe, immer auf der höchsten erreichten Stufe: Wer bis 10 zählen kann, wird bei 10 geprüft, nicht bei 5. Ist die Antwort falsch, übt die Eule diese Stufe wieder und prüft die Stufe darunter. Wackelt eine Fähigkeit wieder, übt die Eule sie wie eine neue.",
    "Manche Fähigkeiten öffnen sich erst, wenn eine andere sicher ist. Zwischen den Orten ist nichts gesperrt: Jeder Ort hat Wege zu zwei anderen, und was Ihr Kind an einem Ort lernt, zählt an jedem anderen.",
    "Für jede richtige Antwort gibt es einen Stern. Es gibt keine Zeitvorgabe, keinen Wettbewerb und kein Verlieren. Die Spiele zeigen Bilder statt Wörter, damit Ihr Kind allein spielen kann. Am Anfang hilft es, wenn Sie daneben sitzen.",
  ],

  // Sichern
  backupTitle: "Sichern und umziehen",
  backupNote: "Speichern Sie alles (alle Kinder und ihren Fortschritt) als Datei, zum Beispiel für ein neues Handy. Dort laden Sie die Datei hier wieder. Die App verschickt nichts.",
  backupSave: "Als Datei speichern",
  backupLoad: "Aus Datei laden",
  backupSaved: "Die Datei wurde gespeichert.",
  backupLoaded: "Der Fortschritt wurde geladen.",
  backupBad: "Diese Datei passt nicht. Bitte wählen Sie eine Datei, die hier mit AnkaPlay gespeichert wurde.",
  backupOld: "Das ist eine Datei des alten Spiels. AnkaPlay fängt neu an und übernimmt sie nicht.",
  backupConfirm: "Alles auf diesem Gerät wird durch die Datei ersetzt. Fortfahren?",
  keepNote: "Der Browser darf Daten löschen, wenn die Seite lange nicht geöffnet wird. Legen Sie AnkaPlay auf den Home-Bildschirm und tippen Sie hier, dann bleibt der Fortschritt erhalten.",
  keep: "Speicher behalten",
  kept: "Der Browser behält den Speicher dauerhaft.",
  notKept: "Der Browser hat das nicht zugesagt. Sichern Sie ab und zu als Datei.",
  offline: "AnkaPlay funktioniert nach dem ersten Besuch auch ohne Internet.",

  // Datenschutz
  privacyTitle: "Datenschutz",
  privacyNote: "Kein Konto, keine Werbung, kein Tracking, keine Käufe. Namen und Fortschritt bleiben auf diesem Gerät und werden nie verschickt. Geben Sie als Namen am besten nur einen Vornamen oder Spitznamen ein.",
  privacyLink: "Die ganze Datenschutzerklärung",
};
