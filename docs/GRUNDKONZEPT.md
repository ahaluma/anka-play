# AnkaPlay – Grundkonzept

Stand: 29.11.2026. Die bearbeitbare Fassung liegt als Dokument in Claude: https://claude.ai/artifact/Taa6ggLjPjkFUhpzdsbeFE. Die Fragen selbst stehen in [FRAGENKATALOG.md](FRAGENKATALOG.md).

Dieses Dokument hält nur fest, was bisher entschieden ist. Was noch offen ist oder zweimal verschieden entschieden wurde, steht am Ende unter „Offene Punkte“. Was ich nur ableite und nicht ausdrücklich gefunden habe, ist mit *(abgeleitet)* markiert.

## Ziel und Zielgruppe

- **Zielgruppe: Kinder im Vorschulalter** (ab 3 Jahren bis zur Einschulung). Sprachen: Deutsch, Englisch, Nepali.
- **Inhalt:** Jede mathematische Fähigkeit, die für Vorschulkinder gedacht ist, kann an mindestens einem Ort spielerisch gelernt werden.
- **Hauptziel (README, 29.11.):** So wenig Spielzeit wie möglich, bis alles gemeistert ist, für Kinder, die bis zum Ende bleiben.
- **Erfolg pro Runde:** etwa 3 von 4 Antworten richtig, damit das Kind dranbleibt.
- AnkaPlay soll das Kind nicht am Spielen halten. Spaß ist nur dazu da, das Kind bis zum Ziel zu tragen. Was nur Spielzeit hinzufügt, fliegt raus.
- Jede Änderung, die den Weg zum Meistern betrifft, sagt, wie viele Fragen und Minuten sie kostet oder spart.

## Die Orte

Wenige Spiele statt vieler: **vier Orte plus das Memory**. So steht es seit 29.11. auf main.

| Ort | Was das Kind tut | Was dort gelernt wird (Stand main) |
| --- | --- | --- |
| Picknick (früher Teich) | Kekse auf zwei Teller (Zehnerfelder), Schüssel und Keksdose; Verteilen auf zwei oder drei Teller | Zählen bis 5 und 10, mehr/weniger/gleich, Menge legen, merken, dazu, weg, verteilen, Fünfer und Zehner, Zerlegen, Teilen, Rest |
| Spielplatz | Wettlauf gegen die Eule zur Rutsche, mit Würfel und Fingern | Würfelbild, Fingerbild, weiter und zurück auf dem Zahlenweg, genanntes Feld antippen, Erster/Zweiter/Letzter in der Reihe |
| Garten | Maulwurf mit Pfeilen zur Karotte lenken; die Karotte wächst (Samen, Keim, Karotte) | Ein Pfeil, ein Weg aus Pfeilen, „Was war vorher, was kommt danach?“ |
| Hütte | Leiter-Wettlauf gegen die Eule am Kugelautomaten | Kann die Farbe kommen? Kommt sie sicher? Was kommt eher? Säulen lesen |
| Memory | Eigene Tür auf der Startseite, mehrere Tische | Zahl und Punkte, Formen, Rechnungen (plus, minus, später mal und geteilt), das alte Zahlen-Memory |

- **Von der Karte genommen** (Pull Request 108, gemergt): Hüpfspiel/Wiese, Perlen, Hügel, Bach, Hasenhaus, Werkstatt. Ihre Vorschul-Inhalte sollen in die vier Orte wandern.
- **Schon umgezogen** (Pull Request 109, gemergt): genanntes Feld antippen und Erster/Zweiter/Letzter in der Schlange an der Rutsche, beides jetzt auf dem Spielplatz. „Was war vorher?“ ist vom Hüpfspiel in den Garten gewandert.
- **Die vier Orte bleiben und werden erweitert** (29.11.): Picknick, Spielplatz, Garten und Hütte bleiben. Was fehlt, kommt als neue Spiele oder Runden in diese Orte oder in weitere Orte dazu.
- **Verworfen:** ein einziges endloses Picknick-Spiel für alles.
- **Behalten, obwohl über Vorschule hinaus:** „Was kommt eher?“, Teilen mit Rest, mal und geteilt im Memory.

## Grundrezept für jedes Spiel

Eine Handlung oder Szene führt zu mehreren Fragen. Das Picknick ist das Vorbild.

1. Das Kind (oder die Eule) tut etwas, und die Situation ändert sich.
2. Die neue Situation ermöglicht die nächste Frage.
3. Daraus folgt der nächste Zug, und so weiter.

- Lange Abläufe, lange Zyklen, mehrere Fähigkeiten in einem Spiel.
- Keine kurzen Runden, die dieselbe Anweisung wiederholen.
- Die Eule fragt nach dem, was gerade geschehen ist.

## Fragenkatalog und GameRun

Jeder Ort läuft auf denselben zwei Bausteinen. Das Grundrezept „eine Szene, mehrere Fragen“ sitzt darauf: Der Ort liefert die Szene, der Fragenkatalog die möglichen Fragen, der GameRun wählt aus.

**Fragenkatalog** (pro Ort, als Daten)

- Alle Fragen, die ein Ort stellen kann. Jede Frage zählt für genau eine Fähigkeit.
- Jede Frage sagt, wann sie zur Szene passt, und liest ihre Antwort aus der Szene, so wie sie gerade ist.
- **Der Fragenkatalog eines Kindes** enthält nur Fähigkeiten, die offen und noch nicht gemeistert sind, plus eine fällige Stichprobe. Was gemeistert ist, wird nicht mehr gefragt.

**GameRun** (ein Ablauf an einem Ort)

- Eine feste Reihe von Positionen, z. B. im Picknick: merken, zählen, zusammen, vergleichen, gerecht machen, in die Dose, einer dazu/weg.
- Pro Position höchstens einige Fragen, pro Lauf mindestens und höchstens eine Zahl von Fragen (Picknick: 3 bis 6).
- **Eine Eule für alle Orte** plant jeden Lauf nach denselben Regeln. Sie fragt eine Fähigkeit fast immer, solange das Kind sie übt, etwa jedes vierte Mal, wenn sie sicher ist, und gemeistert nur noch als Stichprobe.
- Die Eule spielt den Lauf vorher auf einer Kopie der Szene durch. So passt jede Frage zu dem, was die Fragen davor verändert haben.
- Aufgefüllt wird nur mit Fähigkeiten, die gerade geübt werden. Reicht das nicht, wird der Lauf kürzer. Einen Lauf ganz ohne Frage gibt es nicht.

**Stand einer Fähigkeit** (Code, 28./29.11.)

| Stand | Wann |
| --- | --- |
| neu / übt | weniger als 20 Antworten oder unter 18 von 20 richtig |
| sicher | 18 der letzten 20 richtig, oder die ersten 8 alle richtig |
| lange sicher | eine Woche sicher; die Wochenprüfung läuft |
| gemeistert | Wochenprüfung bestanden; raus aus dem Fragenkatalog |
| wackelt | war sicher, jetzt wieder darunter; wird wieder geübt |

Stichproben: Alle 2 bis 6 Wochen kommt eine gemeisterte Fähigkeit einmal zurück, nur auf ihrer höchsten Stufe. Falsch: Sie wird wieder geübt, und die Stufe darunter wird geprüft.

Was einen Ort besonders macht, steht nur in seinen Daten: welche Positionen, welche Fragen, wie sich eine Frage in der Szene anbietet. In Hütte und Garten plant die Eule jeweils nur einen Moment, weil Züge und Lenken des Kindes dazwischenkommen.

**Eine Fähigkeit, mehrere Spiele** (entschieden 29.11.)

- Dieselbe Fähigkeit kann in mehreren Spielen gelernt werden, z. B. Zählen im Picknick und auf dem Spielplatz.
- Ist eine Fähigkeit in einem Spiel schon ausreichend gelernt, stellt kein anderes Spiel mehr Fragen dazu. Das regelt der GameRun.
- **So ist es auf main schon gebaut:** Der Stand einer Fähigkeit gehört dem Kind, nicht dem Ort. Alle vier Orte planen mit demselben GameRun. Gemeistert heißt deshalb: an keinem Ort mehr gefragt, außer als Stichprobe. Sicher heißt: überall nur noch etwa jedes vierte Mal.

## Spiele gegen die Eule

Kind und Eule sind abwechselnd dran. Der Ausgang muss offen bleiben: Ein Spiel macht keinen Spaß, wenn der Sieger von Anfang an feststeht.

- **Spielplatz:** Wettlauf zur Rutsche. Jeder Wurf bringt die nächsten Fragen (Würfelaugen, Finger der Eule, Feld, wer mehr gewürfelt hat, Felder dazwischen, Zehnerfreunde am Ende).
- **Hütte:** Leiter-Wettlauf am Kugelautomaten. Vor jedem Zug kommen neue Kugeln in den Automaten. Der Zufall ist ehrlich. Die Eule darf anbieten, die Farben zu tauschen.
- **Dinge müssen zum Ort passen.** Kugeln passten nicht auf den Spielplatz.

## Regeln für den Inhalt

- **Schätzen** nur dort, wo das Kind nicht einfach hinschauen und zählen kann. Es wurde aus Spielplatz und Hütte genommen und bekommt später ein eigenes Spiel mit anderem Aufbau.
- **Fairness im Picknick:** Tiere setzen sich nur an die Teller, wenn ein gerechtes Teilen möglich ist. Das Kind darf dann gerecht teilen oder nicht. Das Spiel selbst gibt nie einem Tier weniger.
- **Altersgerecht:** Für jede Fähigkeit gilt die Prüfung, ob Vorschulkinder sie wirklich lernen. Ausnahme: die oben genannten Inhalte, die bewusst behalten werden.
- **Fortschritt bleibt erhalten:** Umziehende Fähigkeiten behalten ihren Namen im Code, damit der Stand eines Kindes mitkommt (README/Code).

## Rückmeldung, Sprache und Bedienung

- **Rückmeldung:** schlicht richtig oder falsch. „Falsch.“, auf Nepali „बेठिक।“. Nicht „Noch nicht“.
- **Nepali:** Ja/Nein-Fragen beginnen mit „के“.
- **Eine Anweisung führt immer zu etwas Sichtbarem.**
- **Ein Tippen erledigt die ganze Handlung.**
- **Tippen geht auch, während die Eule spricht.**
- **Das, worauf getippt werden soll, zieht selbst die Aufmerksamkeit auf sich.**

## Offene Punkte

1. **Welche Vorschul-Inhalte der sechs entfernten Orte fehlen noch, und wohin kommen sie?** Noch ohne Ort auf main:
   - Bach: Formen, Formen bauen, länger, höher, Wasser, schwerer, drei der Größe nach ordnen
   - Hügel: Lage (auf, unter, neben, vor, hinter, links, rechts), Bilder vergleichen, Bild merken
   - Waldrand/Perlen: Muster mit 2 und 3 Teilen, Rhythmus, Sortieren, Regel finden
   - Hasenhaus: Tageszeit, Ablauf, Uhr, gestern/morgen, Woche
   - Werkstatt: Körper, genau hinschauen, nachmalen, Symmetrie
   - Hüpfspiel: Zahlenreihe bis 10 und bis 20
2. **Welche davon sind wirklich Vorschule?** *(abgeleitet)* Uhr, Woche und Symmetrie standen früher eher beim Schulalter. Das ist für jede einzelne Fähigkeit zu prüfen.
3. **Garten:** Der Umzug von Inhalten in den Garten war geplant, ist aber pausiert. Was genau kommt dorthin?
4. **Spielplatz: offener Ausgang oder gelenkt?** Beschlossen ist „der Ausgang muss offen bleiben“. Im Code lenkt das Spiel aber die Würfe, sodass das Kind meist gewinnt und die Eule nur etwa jedes fünfte Mal. In der Hütte ist der Zufall ehrlich. Gilt die Hütten-Regel auch für den Spielplatz?
5. **Schätzen:** Welches eigene Spiel, an welchem Ort, mit welchem Aufbau?
6. **„Noch nicht“ im README:** Der Code sagt „Falsch.“, das README beschreibt noch „Noch nicht.“ und „Noch nicht. Versuch es noch mal!“. Nur Text, der nachgezogen werden muss *(abgeleitet)*.
7. **Inhalte über Vorschule:** Behalten ist entschieden. Offen ist, ob sie gesperrt bleiben, bis die Vorschul-Inhalte gemeistert sind, oder ob jedes Kind sie bekommt.
8. **Erfolgsquote:** Hauptziel ist 3 von 4 richtig pro Runde. Daneben gibt es eine zweite Chance mit nur zwei Antworten. Zählt die zweite Chance für die 3 von 4? (Im Code zählt nur die erste Antwort für die Fähigkeit.)
9. **Memory:** Gehört es zum Konzept „jede Vorschul-Fähigkeit an einem Ort“, oder ist es nur ein Zusatz? Das README spricht von drei Tischen, der Code hat vier.
10. **Altersspanne:** Das README sagt „ab 3“. Gibt es ein oberes Ende (Einschulung mit 6)?
