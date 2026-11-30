# AnkaPlay – Welche Frage an welchem Ort

Stand: 29.11.2026. Der Plan, wie die Orte den [Fragenkatalog](FRAGENKATALOG.md) abdecken, mit OK vom 29.11. (alle Empfehlungen unten angenommen, die Rand-Regel gilt auch für `eher` und `rest`). Gebaut wird Ort für Ort, je ein Pull Request.

| Pull Request | Stand |
| --- | --- |
| 1 Garten | zurückgebaut (30.11.): bleibt wie vorher, dazu nur links/rechts und „Stimmt das?“ |
| 2 bis 9: acht kleine Orte (statt Baustelle, 30.11.) | alle acht gebaut: Bauklötze, Hölzer am Bach, Tierhaus, Perlenkette, Eulenzimmer, Malbrett, Rampe, Wippe |
| 3 Spielplatz | offen |
| 4 Picknick | offen |
| 5 Hütte | ergänzt (30.11.): Welche Farbe kann nicht kommen?, drei Prüffragen der Eule (sicher, öfter, die meisten) |

## Änderung vom 30.11.: Szenen nicht mischen

Der Garten-Ausbau (Gartentag mit Himmel, Blumen am Zaun, Klatschen, Töpfe) war zu eng und hat das bisherige Spiel kaputt gemacht. Neue Regel: **Ein Ort bekommt eine neue Frage nur, wenn seine Szene sie von selbst trägt. Sonst kommt sie an einen neuen Ort.** Der Garten bleibt deshalb, wie er war. Dazu kommen nur „Ist die Karotte links oder rechts vom Maulwurf?“ (Rand) und „Erst kommt der Samen, dann der Keim. Stimmt das?“ (✅ zu `vorher`).

**Jeder Ort wie das Picknick (30.11.):** ein einfacher, fester Aufbau, der sich kaum ändert; nur Handlungen ändern die Lage, daraus kommen die Fragen. Lieber viele kleine Orte. Entschieden am 30.11.: acht kleine Orte statt Baustelle, je ein Pull Request, in dieser Reihenfolge:

| Ort (neu) | Fester Aufbau | Fähigkeiten | Stand |
| --- | --- | --- | --- |
| Bauklötze | Tisch, Kiste mit Formsteinen, Bildkarte an der Wand | `formen`, `formen2`, `bauen`; Rand `ecken` | gebaut |
| Hölzer am Bach | Sandplatz mit Stöcken, ein Bach, eine Reihe Steine | `laenger` (auch höher), `ordnen3`; Rand `messen` | gebaut |
| Tierhaus | Haus auf Stelzen und ein Baum, Tiere kommen | `lage1`; Rand `lage2` | gebaut |
| Perlenkette | Schnur, Schale mit Perlen, jede Farbe klingt | `muster2`, `muster3`, `rhythmus`; Rand `uebertragen`, `wachsend` | gebaut |
| Eulenzimmer | Fenster mit Himmel, Zimmer der Eule, Kalender | `tageszeit`, `dauer`, Tagesablauf als `vorher`; Rand `gestern`, `woche` | gebaut |
| Malbrett | zwei Tafeln | `genau`, `vergleichen`; Rand `symmetrie` | gebaut |
| Rampe | Brett, Kiste mit Körpern | `koerper`; Rand `vonoben` | gebaut |
| Wippe | eine Wippe | `schwerer` | gebaut |

Die Baustelle fällt weg (ihr Zwischenstand liegt auf dem Branch `claude/orte-baustelle`, Teile werden weiterverwendet).

`bildmerken` gilt als abgedeckt durch das Merken unter der Serviette im Picknick und durch das Memory (entschieden am 30.11.). Es bekommt keine eigene Frage.

## Ergebnis in Kürze

- **Alle 104 Fragen, die nicht „Schule“ sind, bekommen einen Ort.** Die 5 Schul-Fragen (Gruppen bilden, mal, 3 + 2 mit Zeichen, Geld, Uhr) bleiben draußen (Memory behält Rechnen als Zusatz).
- **Die vier Orte behalten ihr Spiel und bekommen neue Positionen** im selben Ablauf. Kein Ort bekommt ein zweites Spiel.
- **Ein neuer Ort, ein neues Spiel: die Baustelle.** Kind und Eule bauen den Tieren ein Haus. Dort landen Raum und Lage, Formen und Größen (25 Fragen), für die keiner der vier Orte passt, ohne sein Spiel zu brechen.
- **Lernmethoden sind Varianten derselben Frage, nicht eigene Fähigkeiten.** „Gleich kommt einer dazu: wie viele dann?“ (🔍) zählt für `dazu` wie „Wie viele jetzt?“ (👁️). So kosten Forschen, Anwenden und Prüfen keine zusätzlichen Fragen bis zum Meistern.
- **Kosten:** 27 neue Kern-Fähigkeiten (22 davon alte ids, die wiederkommen). Das sind etwa 320 bis 680 Fragen mehr, rund 55 bis 115 Minuten Spielzeit pro Kind bis alles gemeistert ist. **Ersparnis** gegenüber „eine Fähigkeit pro Katalogfrage“: 19 Fragen werden in vorhandene Fähigkeiten gefaltet, das spart etwa 230 bis 480 Fragen (40 bis 80 Minuten). Drei optionale Zusammenlegungen sparen weitere 6 bis 12 Minuten.

**Rechengrundlage (Annahme, nicht gemessen):** Eine neue Fähigkeit kostet ein starkes Kind etwa 12 Fragen (8 richtige für „sicher“, 2 für die Wochenprüfung, ein paar Fehler) und ein schwächeres etwa 25 (20 für „sicher“ plus Wochenprüfung). Eine Frage dauert mit Szene und Stimme etwa 10 Sekunden. Gefaltete Fragen kosten 0 zusätzliche Fragen, weil sie eine Frage derselben Fähigkeit ersetzen. Die Checks messen im Bau die echten Zahlen pro Ort.

**Legende:** 👁️ Sehen · ✋ Machen · 🔍 Forschen · 🔑 Anwenden · ✅ Prüfen. **neu** = neue Fähigkeit mit neuer id, **alt** = id aus `skills.js` vor PR 108, die zurückkommt (Fortschritt bleibt), **gefaltet** = zählt für eine vorhandene Fähigkeit. Rand-Fragen öffnen erst, wenn ihre Grundlage sicher ist (`after` in `skills.js`).

## Die fünf Orte

| Ort | Spiel (ein Ablauf) | Bereiche | Neue Positionen |
| --- | --- | --- | --- |
| Picknick | Teller, Kekse, Schüssel, Dose; Gäste kommen und gehen; am Ende Aufräumen | 1 Zählen, 2 Vergleichen, 4 Zerlegen, 5 Dazu/weg/teilen, 8 Sortieren, Wasser aus 11 | Gäste und Becher, Saft, Aufräumen |
| Spielplatz | Wettlauf gegen die Eule zur Rutsche | 3 Zahlenreihe, Würfel- und Fingerbild | Countdown am Start, Blatt auf dem Weg, Pfütze „zurück“, Ball auf einem Feld |
| Garten | Maulwurf lenken; Karotte wächst (bleibt wie vorher, 30.11.) | 9 Wege, „vorher“ aus 12 | nur Fragen, die das Bild schon trägt: links oder rechts vom Maulwurf, „Erst …, dann … Stimmt das?“ |
| Hütte | Leiter-Wettlauf am Kugelautomaten | 13 Daten und Zufall, Schätzen (wenn so entschieden) | Kugelsack vor dem Rennen, Strichliste (Rand) |
| **Baustelle (neu)** | Kind und Eule bauen den Tieren ein Haus, Schritt für Schritt | 9 Lage und Bild, 10 Formen, 11 Größen | ganzer Ablauf neu |

**Der Ablauf der Baustelle** (Grundrezept: jeder Bauschritt ändert die Szene für die nächste Frage):

1. Material rollt die Rampe herunter: „Was rollt, was bleibt liegen?“ (vorher sagen, dann rollt es).
2. Boden: zwei Bretter, „Welches ist länger?“, „Reicht das Brett über den Graben?“, drei Bretter der Reihe nach legen.
3. Wände: „Tipp auf das Quadrat!“, „Welches Teil passt in die Lücke?“, „Die Eule sagt: Das ist ein Dreieck. Stimmt das?“
4. Dach und Fenster nach Bauplan: „Bau es nach!“, „Ist es genau gleich?“
5. Der Kran hebt zwei Steine: der Haken biegt sich, „Welcher ist schwerer?“; zwei Türme: „Welcher ist höher?“
6. Die Tiere ziehen ein: „Setz den Igel unter das Dach!“, „Wer sitzt neben der Tür?“
7. Eine Staubwolke vom Bagger: „Wer ist weg?“ / das Haus spiegelt sich in der Pfütze: „Was ist anders?“

Was ein Kind schon gemeistert hat, baut die Eule selbst (Regel unten gilt für alle Orte). Das Haus wird also immer fertig, und das Spiel ergibt auch mit wenigen offenen Fähigkeiten Sinn. Es gibt keinen Wettlauf, deshalb stellt sich die Frage nach dem offenen Ausgang hier nicht.

## Regeln für jeden Ort (ergänzt 29.11.)

**1. Was ein Kind gemeistert hat, macht die Eule selbst, in jedem Spiel.** Jeder Schritt eines Ablaufs, der zu einer Fähigkeit gehört, hat zwei Formen: Das Kind tut ihn (Frage oder Handlung), oder die Eule tut ihn sichtbar und kurz, ohne Frage. Welche Form kommt, entscheidet GameRun nach dem Lernstand, der überall gilt. Eine Stichprobe holt den Schritt einmal zurück zum Kind.

| Ort | Die Eule übernimmt zum Beispiel |
| --- | --- |
| Picknick | Kekse hinlegen (`legen`), gerecht verteilen (`verteilen`, `umverteilen`), aufteilen (`teilen`; das gibt es heute schon für `rest`), aufräumen (`sortieren`), Becher hinstellen (`reicht`) |
| Spielplatz | die Figur hüpfen lassen (`weiter`), das Feld zeigen (`stein`), den Countdown sprechen (`rueckwaerts`), die Würfelaugen sagen (`wuerfelbild`) |
| Garten | die Karottenbilder ordnen (`vorher`). Das Lenken des Maulwurfs bleibt beim Kind, weil es keine Fähigkeit zählt und das Spiel trägt |
| Hütte | die Säulen lesen (`saeulen`), eintragen (`eintragen`). Das Kurbeln bleibt beim Kind, es ist der Zug im Wettlauf |
| Baustelle | Bretter ordnen (`ordnen3`), nach Plan bauen (`bauen`, `nachmalen`), Tiere setzen (`lage1`), Formen einsetzen (`formen`) |

*Kosten:* keine zusätzlichen Fragen. *Ersparnis:* Heute macht das Kind gemeisterte Handlungen oft weiter selbst (zum Beispiel Kekse legen und verteilen am Start jedes Picknicks, etwa 10 bis 20 Sekunden). Pro Lauf spart das schätzungsweise 10 bis 30 Sekunden, sobald die ersten Fähigkeiten gemeistert sind. Die Checks messen es im Bau.

**2. Das Bild erklärt die Lage, die Stimme ergänzt.** Jede Frage ist so gezeichnet, dass ein Kind sie auch ohne Ton fast versteht: Das Gefragte leuchtet oder bewegt sich (die fehlende Perle in der Kette, das Brett über dem Graben, das Blatt auf dem Feld), und die Antwortmöglichkeiten sind die Dinge selbst oder Bilder davon, keine Wörter. Die Stimme sagt nur, was das Bild nicht tragen kann (mehr, vorher, sicher, unter).

**3. Jede Anweisung ist eindeutig.** Es gibt genau eine richtige Antwort, und das Bild lässt keine zweite zu. Für den Bau heißt das:
- Lage: Ein Tier steht nur so, dass genau ein Lagewort passt (nicht zugleich „neben“ und „vor“).
- Muster: Die Reihe zeigt mindestens zwei ganze Wiederholungen, bevor gefragt wird.
- Größen: Der Unterschied ist deutlich sichtbar (wie heute bei „mehr“: mindestens 2).
- Schätzen: Die Wahl liegt weit auseinander („eher 5 oder 50?“), nie knapp.
- Formen: „Quadrat“ und „Rechteck“ nie als Falle nebeneinander, solange `formen` geübt wird.
Ein Check prüft für jede Frage mit Auswahl, dass in der Szene genau eine Möglichkeit richtig ist.

**4. Jeder Text wird gesprochen.** Jeder Satz einer Frage, Anweisung und Rückmeldung hat einen Sprechtext in de, en und ne. Er ist kurz, so wie Eltern mit einem kleinen Kind sprechen, und muss ohne Lesen verständlich sein. Ziffern auf dem Bild sind erlaubt, Wörter als Antwort nicht. `check-texts.mjs` prüft weiter, dass jeder Text in drei Sprachen da ist.

## Jede Frage: Ort, Spiel, Methode, Fähigkeit

### 1 Zählen und Anzahl

| Frage | Stand | Ort · Stelle im Ablauf | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Wie viele? | im Spiel | Picknick · zählen; Spielplatz · Abstand | 👁️ | `zaehlen5`, `zaehlen10` |
| Wie viele zusammen? | im Spiel | Picknick · zusammen | 👁️ | `zaehlen5/10` |
| Leg … hin! | im Spiel | Picknick · Start | ✋ | `legen` |
| Auf einen Blick | im Spiel | Spielplatz · Würfel unter dem Becher, Finger der Eule | 👁️ | `wuerfelbild`, `fingerbild` |
| Wie viele waren es? (gemerkt) | im Spiel | Picknick · Serviette | 🔑 | `merken` |
| Null: keiner mehr | neu | Picknick · der letzte Keks eines Tellers wird gegessen, „Wie viele jetzt?“ | 👁️ | gefaltet `zaehlen5` |
| Hat die Eule richtig gezählt? | neu | Picknick · die Eule zählt laut und tippt einen Keks zweimal | ✅ | gefaltet `zaehlen5/10` |
| Von der anderen Seite gezählt | neu | Picknick · nach „Wie viele?“: „Und wenn du von hier zählst?“ | 🔍 | gefaltet `zaehlen5/10` |
| Noch gleich viele? (auseinandergeschoben) | neu, Rand | Picknick · ein Gast schiebt die Kekse auseinander | 🔍 | neu `invarianz` |
| Wie viele? (11 bis 20) | Memory, Rand | Picknick · ein Teller voll (Zehnerfeld) und Kekse in der Schüssel | 👁️ | neu `zaehlen20` (Stufe nach `zaehlen10`) |

### 2 Mengen vergleichen

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Sind es gleich viele? | im Spiel | Picknick · vergleichen; Hütte · gleich hoch | 👁️ | `gleich` |
| Wo sind mehr? | im Spiel | Picknick · vergleichen; Spielplatz · wer mehr gewürfelt hat | 👁️ | `mehr` |
| Wo sind weniger? | im Spiel | dieselben | 👁️ | `weniger` |
| Mach gleich viele! | im Spiel | Picknick · gerecht | ✋ | `umverteilen` |
| (Variante) Die Eule sagt: Rot hat mehr. Stimmt das? | neu | Picknick · vergleichen | ✅ | gefaltet `mehr` |
| (Variante) Ich lege einen rüber: gleich viele? | neu | Picknick · vor „gerecht“ | 🔍 | gefaltet `gleich` |
| Reicht es für alle? (jedem eins) | neu | Picknick · Gäste kommen, Becher stehen da: „Bekommt jedes Tier einen Becher?“, dann holt das Kind die fehlenden | 🔑 ✋ | neu `reicht` |
| Wo sind am meisten? (drei) | neu | Picknick · drei Teller (gibt es schon beim Teilen) | 👁️ | gefaltet `mehr` |
| Wie viele mehr? | im Spiel, Rand | Spielplatz · Abstand | 👁️ | wie heute `zaehlen5/10` |
| Wie viele fehlen bis gleich? | neu, Rand | Picknick · vor „gerecht“: „Wie viele Kekse fehlen auf dem grünen Teller?“ | 🔑 | neu `fehlen` |

### 3 Zahlen, Ziffern, Zahlenreihe

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Zähl weiter ab …! | neu | Spielplatz · die Figur hüpft, jedes Feld wird von ihrer Zahl aus mitgezählt | ✋ | gefaltet `weiter` |
| Zähl rückwärts! | neu | Spielplatz · Countdown 5, 4, 3 … am Start: „Welche Zahl kommt jetzt?“ | 🔍 | neu `rueckwaerts` |
| Welche Zahl kommt nach …? | früher | Spielplatz · ein Blatt weht auf das Feld nach der Eule | 🔍 | alt `reihe10` |
| Welche Zahl kommt vor …? | früher | Spielplatz · ein Blatt auf dem Feld davor | 🔍 | alt `reihe10` |
| Welche Zahl fehlt dazwischen? | früher | Spielplatz · ein Blatt zwischen den Figuren | 🔍 | alt `reihe10` |
| Tipp auf die …! | im Spiel | Spielplatz · „Tipp auf Feld 7!“ | ✋ | `stein` |
| Welche Zahl ist das? | früher | Spielplatz · ein Ball rollt auf ein Feld: „Auf welchem Feld liegt der Ball?“ | 👁️ | gefaltet `stein` |
| Welche Ziffer passt zur Menge? | Memory | Spielplatz und Picknick · jede Zahl-Antwort ist eine Zifferntaste; Würfel → Feld | 👁️ | gefaltet `wuerfelbild`, `zaehlen5/10` |
| Wo kommst du an? (weiter) | im Spiel | Spielplatz · vor dem Hüpfen | 🔍 | `weiter` |
| Wo kommst du an? (zurück) | früher | Spielplatz · Pfütze auf einem Feld: zwei zurück | 🔍 | gefaltet `weiter` |
| (Variante) Du bist mit einer 3 auf der 8 gelandet: wo warst du? | neu | Spielplatz · nach dem Hüpfen | 🔑 | gefaltet `weiter` |
| (Variante) Die Eule sagt: Ich bin auf Feld 6. Stimmt das? | im Spiel | Spielplatz | ✅ | `weiter` |
| Der Wievielte? | im Spiel | Spielplatz · Schlange an der Rutsche | 👁️ ✋ | `erster` |
| Welche Zahl ist größer? (ohne Dinge) | neu, Rand | Spielplatz · „Wer steht auf der größeren Zahl?“ | 🔑 | neu `groesser` |
| Zahlenreihe bis 20 | früher, Rand | Spielplatz · Weg mit 20 Feldern (gibt es) | 🔍 | alt `reihe20` |

### 4 Zerlegen und Zusammensetzen

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Wie viele sind versteckt? | im Spiel | Picknick · Dose | 🔍 | `zerlegen5/10` |
| Wie viele fehlen bis 5? | im Spiel | Picknick · Dose; Hütte · wie viele Kugeln noch | 🔑 | `fuenfer`, `zerlegen5` |
| Wie viele fehlen bis 10? | im Spiel | Spielplatz · bis zur Rutsche; Picknick · Dose | 🔑 | `zehner` |
| In Teilen gesehen | im Spiel | Spielplatz · Hand und noch 2 Finger | 👁️ | `fingerbild` |
| Wie kann man es noch aufteilen? | neu | Picknick · nach „Leg … hin“: „Leg die fünf anders auf die zwei Teller!“ | ✋ 🔑 | gefaltet `zerlegen5/10` |
| (Variante) 3 und 3 sind 5. Stimmt das? | neu | Picknick · nach der Dose | ✅ | gefaltet `zerlegen5/10` |
| Verdoppeln | neu, Rand | Picknick · nach „gerecht“: „Auf jedem Teller 3. Wie viele zusammen?“ | 🔍 | neu `doppelt` |

### 5 Dazu, weg, teilen

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Einer kommt dazu | im Spiel | Picknick · verändern; neu auch vorher: „Gleich legt die Eule einen dazu. Wie viele sind es dann?“ | 👁️ 🔍 | `dazu` |
| Einer geht weg | im Spiel | ebenso | 👁️ 🔍 | `weg` |
| Mehrere kommen oder gehen | neu | Picknick · zwei Gäste gehen heim und nehmen ihren Keks mit | 🔍 | neu `mehrere` |
| Verteil gleich! | im Spiel | Picknick · Start | ✋ | `verteilen` |
| (Variante) Jeder hat gleich viele. Stimmt das? | neu | Picknick · nach dem Verteilen | ✅ | gefaltet `verteilen` |
| Wie viele bekommt jeder? | im Spiel | Picknick · Teilen | 👁️ | `teilen` |
| Wie viele bleiben übrig? | im Spiel | Picknick · Schüssel; neu auch vorher: „Bleibt einer übrig?“ | 👁️ 🔍 | `rest` |
| Wie viele waren es vorher? | neu, Rand | Picknick · „Jetzt 4. Ein Gast ging mit einem Keks. Wie viele waren es?“ | 🔑 | neu `vorherzahl` |
| Gruppen bilden, mal, 3 + 2 | Schule | nicht im Kernspiel (Memory behält Rechnen) | – | – |

### 6 Schätzen (hängt an Frage 4 unten)

| Frage | Stand | Ort · Stelle (Vorschlag) | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Eher wenige oder viele? | neu | Hütte · vor dem Rennen poltert ein Sack voller Kugeln durch den Automaten, zu schnell zum Zählen | 👁️ | neu `schaetzen` |
| Wo sind ungefähr mehr? | neu | Hütte · zwei Säcke, nur kurz offen | 👁️ | `schaetzen` |
| Passt alles hinein? | neu | Picknick · „Passen alle Kekse in die Dose?“, dann kommen sie hinein | 🔍 | `schaetzen` |
| Was ist schwerer? (ohne zu heben) | neu | Baustelle · Kran: großer Ballon oder kleiner Stein, dann hebt er | 🔍 | gefaltet `schwerer` |
| Wie viele Schritte ungefähr? | neu, Rand | Baustelle · „Wie viele Bretter bis zum Dach, eher 3 oder 20?“, dann legen | 🔑 | neu `schaetzzahl` |
| Wie viele ungefähr? (Zahl) | neu, Rand | Picknick · Kekse in der Dose, dann nachzählen | 🔑 ✅ | `schaetzzahl` |

### 7 Muster und Reihenfolgen (neuer Ort, Vorschlag vom 30.11.: Perlen-Werkstatt)

Die Zeilen unten beschreiben den zurückgebauten Garten-Ausbau. Sie gelten sinngemäß für die Perlenkette: Jede Perlenfarbe klingt anders.

Jede Blume klingt beim Gießen anders. So wird aus der Farbreihe eine Tonreihe, und Rhythmus braucht kein eigenes Spiel.

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Was kommt als Nächstes? | früher | Garten · rot, gelb, rot, gelb, …: „Welche Blume pflanzt du jetzt?“ | 🔍 | alt `muster2` |
| Und was kommt dann? | früher | Garten · rot, rot, gelb, … | 🔍 | alt `muster3` |
| Was fehlt? | früher | Garten · der Maulwurf hat eine Blume ausgegraben | 🔑 | gefaltet `muster2/3` |
| Mach es nach! | früher | Garten · die Eule gießt eine Tonfolge vor, das Kind gießt sie nach | ✋ | alt `rhythmus` |
| Klatschen oder stampfen? (gehört) | früher | Garten · nur Töne, wie geht es weiter? | 🔍 | `rhythmus` |
| Wo ist der Fehler? | neu | Garten · die Eule pflanzt eine falsche Blume | ✅ | gefaltet `muster2` |
| Gleiches Muster mit etwas anderem | neu, Rand | Garten · aus der Farbreihe die Tonreihe machen | 🔑 | neu `uebertragen` |
| Wachsendes Muster | neu, Rand | Garten · 1 Karotte, 2, 3 in den Beeten | 🔍 | neu `wachsend` |

### 8 Sortieren und Zuordnen (Picknick · Aufräumen am Ende)

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Wohin gehört das? | früher | Picknick · Becher in den Korb, Kekse in die Dose, eins nach dem anderen | ✋ | alt `sortieren` |
| Was gehört nicht dazu? | früher | Picknick · „Was gehört nicht in die Dose?“ | 👁️ | gefaltet `sortieren` |
| Was passt zusammen? (Paare) | Memory | Picknick · Deckel auf die passende Dose, Becher auf die Untertasse | ✋ | gefaltet `sortieren` |
| (Variante) Das gehört in den Korb. Stimmt das? | neu | Picknick | ✅ | gefaltet `sortieren` |
| Wie wurde sortiert? | neu | Picknick · die Eule hat schon aufgeräumt: nach Farbe oder nach Art? | 🔍 | alt `regel` |
| Sortier anders! | neu, Rand | Picknick · jetzt nach Größe | 🔑 | neu `andersort` |

### 9 Raum und Lage

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Wo ist …? (auf, unter, neben, vor, hinter) | früher | Baustelle · die Tiere ziehen ein | 👁️ | alt `lage1` |
| Setz es …! | früher | Baustelle · „Setz den Igel unter das Dach!“ | ✋ | `lage1` |
| Wo ist …? (zwischen) | früher, Rand | Baustelle | 👁️ ✋ | alt `lage2` |
| Wohin muss er gehen? | im Spiel | Garten · lenken (kann nicht falsch sein, zählt wie heute nicht) | ✋ | – |
| Wo kommt er raus? | im Spiel | Garten · Zettel mit Pfeilen | 🔍 | `pfeil`, `pfeilweg` |
| Links oder rechts? (von sich aus) | neu, Rand | Garten · „Ist die Karotte links oder rechts vom Maulwurf?“ | 👁️ | neu `linksrechts` |
| Was ist anders? | früher | Baustelle · das Haus in der Pfütze, eins fehlt im Spiegelbild | 👁️ | alt `vergleichen` |
| Wer ist weg? (Bild merken) | früher | Baustelle · nach der Staubwolke fehlt ein Tier | 🔑 | alt `bildmerken` |
| Ist es genau gleich? | früher | Baustelle · Fenster nach Bauplan | ✅ | alt `genau` |
| Mal es nach! | früher | Baustelle · Fenstermuster auf dem Raster nachlegen | ✋ | alt `nachmalen` |
| Mal die andere Hälfte! | früher, Rand | Baustelle · die zweite Hälfte des Giebels | ✋ | alt `symmetrie` |
| Passt es hinein? | neu | Baustelle · welches Teil passt in die Lücke der Mauer | 🔑 | gefaltet `formen2` |
| Wie sieht es von oben aus? | neu, Rand | Baustelle · der Kranführer sieht das Haus von oben | 🔑 | neu `vonoben` |

### 10 Formen (Baustelle)

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Tipp auf das …! | früher | Baustelle · Wände | ✋ | alt `formen` |
| Wo ist noch ein …? (gedreht, anders groß) | früher | Baustelle · Steine liegen gedreht | 👁️ | alt `formen2` |
| Wie heißt die Form? | neu | Baustelle · „Das ist ein …?“ mit Bildkarten | 👁️ | gefaltet `formen` |
| (Variante) Das ist ein Quadrat. Stimmt das? | neu | Baustelle | ✅ | gefaltet `formen` |
| Bau es nach! | früher | Baustelle · Haus aus Dreieck und Quadrat | ✋ | alt `bauen` |
| Was rollt, was bleibt liegen? | früher | Baustelle · Rampe, erst vorhersagen | 🔍 | alt `koerper` |
| Was sieht aus wie …? (Alltag) | neu | Baustelle · Ball, Dose, Fenster: welche Form? | 🔑 | gefaltet `koerper` / `formen2` |
| Wie viele Ecken? | neu, Rand | Baustelle | 🔍 | neu `ecken` |

### 11 Größen und Messen

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Was ist länger / kürzer? | früher | Baustelle · zwei Bretter | 👁️ | alt `laenger` |
| Was ist höher? | früher | Baustelle · zwei Türme | 👁️ | alt `hoeher` |
| Wo ist mehr drin? | früher | Picknick · Saft in den Bechern der Gäste | 👁️ | alt `wasser` |
| Was ist schwerer? | früher | Baustelle · Kran, der Haken biegt sich | 👁️ 🔍 | alt `schwerer` |
| Reicht es? | früher | Baustelle · Reicht das Brett über den Graben? | 🔍 | gefaltet `laenger` |
| Leg der Reihe nach! | früher | Baustelle · drei Bretter | ✋ | alt `ordnen3` |
| Mehr drin? (hohes schmales Glas) | neu, Rand | Picknick · die Eule gießt den Saft um | 🔍 | neu `umfuellen` |
| Wie viele … lang? | neu, Rand | Baustelle · Wie viele Steine lang ist das Brett? | 🔑 | neu `messen` |
| Geld | Schule | nicht im Kernspiel | – | – |

### 12 Zeit (neuer Ort, Vorschlag vom 30.11.: Eulenhaus)

Die Zeilen mit Tageszeit, Tagesablauf, Dauer, gestern und Woche beschreiben den zurückgebauten Garten-Ausbau. Sie kommen ins Eulenhaus. „Was war vorher?“ bleibt im Garten bei der Karotte.

Mit jeder Karotte wandert die Sonne weiter: Morgen, Mittag, Abend, Nacht. Dann schläft der Maulwurf, und ein neuer Tag beginnt.

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Was war vorher? | im Spiel | Garten · Karotte wächst | 🔑 | `vorher` |
| Was kommt danach? | im Spiel | ebenso | 🔍 | `vorher` |
| Leg es der Reihe nach! | im Spiel | ebenso | ✋ | `vorher` |
| (Variante) Erst die Karotte, dann der Samen. Stimmt das? | neu | ebenso | ✅ | gefaltet `vorher` |
| Morgen, Mittag, Abend oder Nacht? | früher | Garten · Stand der Sonne | 👁️ | alt `tageszeit` |
| Was machst du als Nächstes? | früher | Garten · der Tag des Maulwurfs: frühstücken, spielen, baden, schlafen | 🔍 | `vorher` (`ablauf` ist darin aufgegangen) |
| Was dauert länger? | neu | Garten · einmal gießen oder bis die Karotte groß ist | 🔑 | neu `dauer` |
| Gestern, heute, morgen | früher, Rand | Garten · das Beet über drei Tage | 🔑 | alt `gestern` |
| Welcher Tag kommt nach …? | früher, Rand | Garten · Wochentafel am Schuppen | 🔍 | alt `woche` |
| Wie spät ist es? | Schule | nicht im Kernspiel (id `uhr` bleibt reserviert) | – | – |

### 13 Daten und Zufall (Hütte)

| Frage | Stand | Ort · Stelle | Methode | Fähigkeit |
| --- | --- | --- | --- | --- |
| Kann … kommen? | im Spiel | Hütte · vor dem Ziehen | 🔍 | `moeglich` |
| Kommt sicher …? | im Spiel | ebenso | 🔍 | `gewiss` |
| (Variante) Rot kommt sicher. Stimmt das? | im Spiel (30.11.) | ebenso | ✅ | gefaltet `gewiss` |
| Was kann nie kommen? | im Spiel (30.11.) | Hütte · „Welche Farbe kann jetzt nicht kommen?“ (die Kugeln wechseln nach jedem Zug, darum „jetzt nicht“) | 🔑 | gefaltet `moeglich` |
| Wovon am meisten? (Säulen) | im Spiel | Hütte · nach dem Rennen | 👁️ | `saeulen` |
| (Variante) Von Rot kamen die meisten Kugeln. Stimmt das? | im Spiel (30.11.) | Hütte · nach dem Rennen | ✅ | gefaltet `saeulen` |
| Zähl und trag ein! | neu, Rand | Hütte · das Kind tippt nach jedem Zug, wohin die Kugel kommt | ✋ | neu `eintragen` |
| Was kommt eher? | im Spiel, Rand | Hütte | 🔍 | `eher` |
| (Variante) Rote Kugeln kommen öfter. Stimmt das? | im Spiel (30.11.), Rand | Hütte · vor dem Ziehen | ✅ | gefaltet `eher` |
| Wer hat mehr Chancen? | im Spiel, Rand | Hütte · Farbe tauschen | 🔑 | `eher` |

## Lücken heute und nach dem Plan

| Bereich | heute im Spiel | nach dem Plan | Ort |
| --- | --- | --- | --- |
| 7 Muster | 0 Fragen | 8 | neuer Ort (Vorschlag) |
| 6 Schätzen | 0 | 6 | Hütte, Picknick, Baustelle |
| 11 Größen | 0 | 8 (+ Geld Schule) | Baustelle, Picknick |
| 10 Formen | nur Memory | 7 | Baustelle |
| 9 Raum und Lage | 2 (Maulwurf) | 12 | Baustelle, Garten |
| 8 Sortieren | nur Memory | 5 | Picknick |
| 3 Zahlenreihe | 5 | 12 | Spielplatz |
| 12 Zeit | 3 | 8 (+ Uhr Schule) | Garten (vorher), neuer Ort (Vorschlag) |
| 1, 2, 4, 5, 13 | gut abgedeckt | ergänzt um Null, Reicht es, mehrere, anders aufteilen, nie | Picknick, Hütte |

**Lernmethoden pro Fähigkeit:** Heute hat fast jede Fähigkeit 1 Methode (👁️ oder ✋). Nach dem Plan hat jede Kern-Fähigkeit mindestens 2, die meisten 3 bis 4. ✅ Prüfen kommt überall über eine Form: „Die Eule sagt: … Stimmt das?“ (gibt es auf dem Spielplatz schon, wird allgemein). 🔍 und 🔑 kommen als „vorher sagen“ (vor einem Ereignis der Szene) und „rückwärts denken“ (nach dem Ereignis). Was digital nicht geht („Woher weißt du das?“, echte Dinge, der eigene Körper), bekommt einen Tipp auf der Elternseite.

**Damit 3 von 4 richtig bleiben:** 🔍, 🔑 und ✅ einer Fähigkeit kommen erst, wenn das Kind ihre 👁️/✋-Frage meist richtig beantwortet (etwa 6 der letzten 8). Bis dahin fragt die Eule die leichte Form.

## Kosten und Ersparnis pro Ort

| Pull Request | Neue Kern-Fähigkeiten | Kostet (Fragen / Minuten pro Kind) | Spart |
| --- | --- | --- | --- |
| 1 Garten (nach dem Rückbau) | `linksrechts` (Rand, zählt nicht zum Ziel); `ablauf` geht in `vorher` auf | 0 bis zum Ziel | Muster und Zeit kommen an neue Orte (Kosten dort) |
| 2 Baustelle (neuer Ort) | `lage1`, `vergleichen`, `bildmerken`, `genau`, `nachmalen`, `formen`, `formen2`, `bauen`, `koerper`, `laenger`, `hoeher`, `schwerer`, `ordnen3` (alle alt) | 156–325 / 26–54 | Ersetzt drei frühere Orte (Bach, Hügel, Werkstatt) durch einen Ablauf. 6 gefaltete Fragen: 72–150 / 12–25 |
| 3 Spielplatz | `reihe10` (alt), `rueckwaerts` (neu) | 24–50 / 4–8 | 5 gefaltete Fragen: 60–125 / 10–21 |
| 4 Picknick | `reicht`, `mehrere` (neu), `sortieren`, `regel`, `wasser` (alt) | 60–125 / 10–21 | 9 gefaltete Fragen: 108–225 / 18–38 |
| 5 Hütte (mit Schätzen) | `schaetzen` (neu) | 12–25 / 2–4 | 2 gefaltete Fragen, Schätzen ohne eigenes Spiel |
| **Summe** | **27** (22 alt, 5 neu) | **324–675 / 54–112** | gefaltet: etwa 230–480 / 40–80 |

Rand-Fähigkeiten (21: `invarianz`, `zaehlen20`, `fehlen`, `groesser`, `reihe20`, `doppelt`, `vorherzahl`, `schaetzzahl`, `uebertragen`, `wachsend`, `andersort`, `lage2`, `linksrechts`, `symmetrie`, `vonoben`, `ecken`, `umfuellen`, `messen`, `gestern`, `woche`, `eintragen`) kommen im Pull Request ihres Ortes, öffnen aber erst, wenn ihre Grundlage sicher ist. Ob sie zum Ziel „alles gemeistert“ zählen, ist Frage 6 unten.

**Optional mehr sparen (je 12–25 Fragen, 2–4 Minuten):** `hoeher` in `laenger` aufgehen lassen (beides „Größe vergleichen“), `nachmalen` in `genau`, `ablauf` in `vorher` (beides Reihenfolge in der Zeit). Der Stand der wegfallenden id ginge an die bleibende über (der höhere zählt). Zusammen 6 bis 12 Minuten pro Kind. Entschieden: ja (siehe unten).

## Gemessen nach dem Bau

**Garten (Pull Request 1, nach dem Rückbau am 30.11.).** Simuliertes Kind mit 95 % richtig (`tools/check-offen.mjs`): `pfeil` sicher nach 6 Schleifen, `vorher` nach 8, `pfeilweg` nach 13, `linksrechts` (Rand) nach 22. Die Kern-Fähigkeiten des Gartens bleiben dieselben drei wie vorher; links oder rechts kommt nur dazu, wenn `pfeil` sicher ist, und zählt nicht zu „alles gemeistert“. Mehrzeit für das Ziel: keine.

Der zurückgebaute Ausbau hatte für ein 95-%-Kind 171 statt 39 Fragen bis „alles sicher“ im Garten gebraucht (etwa +22 Minuten). Diese Fragen kommen an den neuen Orten wieder, dann aber ohne das Gedränge im Garten.

**Bauklötze (30.11.).** Simuliertes Kind, fünf Läufe, bis `formen`, `formen2` und `bauen` sicher sind: 95 % richtig etwa 53 Fragen (30–93), 90 % richtig etwa 67 Fragen (30–100), also etwa 9 bis 11 Minuten, rund 18 bis 22 Fragen pro Fähigkeit. Das liegt im Plan (12–25) und deutlich unter dem Garten-Versuch mit vielen Fähigkeiten an einem Ort (26–54). Eine Runde hat 1 bis 3 Fragen. Mit 🔍 „Gleich dreht die Eule den Stein …“ (30.11.): 95 % richtig etwa 45 Fragen (33–61), 90 % richtig etwa 72 Fragen (44–88); im Rahmen der Streuung gleich, die neue Perspektive ersetzt eine Frage derselben Fähigkeit.
**Fünf Perspektiven an jedem Ort (30.11., gewünscht):** Was gelernt ist, soll bleiben. Darum übt jeder Ort dieselbe Sache aus möglichst allen fünf Perspektiven: sehen 👁️, mitmachen ✋, analysieren 🔍, prüfen ✅, anwenden 🔑.

| Ort | 👁️ Sehen | ✋ Mitmachen | 🔍 Analysieren | ✅ Prüfen | 🔑 Anwenden |
| --- | --- | --- | --- | --- | --- |
| Hölzer am Bach | Welcher Stock ist länger, höher? | Leg die Stöcke vom kurzen zum langen! | Reicht der Stock über den Bach? (vor dem Legen) | Dieser Stock ist länger. / Der Zaun geht vom kurzen zum langen. Stimmt das? | Welcher Stock reicht über den Bach? Welcher passt in die Lücke im Zaun? |
| Tierhaus | Wer sitzt unter dem Haus? | Setz den Hasen auf das Dach! | Hase und Maus tauschen gleich: Sitzt der Hase dann unter dem Haus? | Der Igel sitzt neben dem Haus. Stimmt das? | Gleich regnet es: Wo bleibt der Frosch trocken? (Rand: Wo sieht man die Katze nicht?) |
| Perlenkette | Welche Perle kommt als Nächstes? / Was kommt jetzt: klatschen oder stampfen? | Fädel noch drei Perlen auf! / Mach es nach! | Eine Perle ist zugedeckt: welche kommt danach? (auch beim Klatschen) | Die Eule hat eine Perle falsch aufgefädelt: welche? / Jetzt kommt stampfen. Stimmt das? | Eine Perle ist herausgefallen: welche fehlt? Rand: die Kette klatschen und stampfen |
| Eulenzimmer: Tageszeit | Ist es Morgen, Mittag, Abend oder Nacht? | Mach es Abend im Fenster! | Die Sonne wandert weiter: wie sieht der Himmel gleich aus? | Es ist Abend. Stimmt das? | Was macht die Eule jetzt? |
| Eulenzimmer: Tagesablauf | Was hat die Eule vorher gemacht? | Leg den Tag der Reihe nach! | Was macht die Eule als Nächstes? | Erst kommt das Baden, dann das Frühstück. Stimmt das? | Im Tagesplan fehlt ein Bild: welches? |
| Eulenzimmer: Dauer | Was dauert länger? | Leg vom kurzen zum langen! | Die Eule fängt beides zugleich an: was ist zuerst fertig? | Baden dauert länger als schlafen. Stimmt das? | Die Eule hat nur kurz Zeit: was kann sie noch machen? |
| Malbrett: genau | Welches kleine Bild ist genau gleich wie die Tafel der Eule? | Mal das Bild der Eule genau nach! | Die Eule malt ihr Bild ab: wo fehlt noch ein Punkt? | Ich habe genau gleich gemalt. Stimmt das? | Welches Bild ist gleich, nur in Blau? |
| Malbrett: vergleichen | Ein Feld ist anders. Tipp darauf! | Zwei Felder sind anders. Mach deine Tafel wieder gleich! | Wie viele Felder sind anders? | Hier ist es anders. Stimmt das? | Schau gut hin! Die Eule deckt ihre Tafel zu und ändert etwas: welches Feld ist jetzt anders? |
| Rampe | Tipp auf den Würfel! | Leg etwas auf die Rampe, das rollt! | Gleich lässt die Eule los: was rollt herunter? | Der Würfel rollt. Stimmt das? | Was sieht aus wie eine Rolle? (Ball, Dose, Paket) |
| Wippe | Was ist schwerer? (die Wippe ist gekippt) | Leg etwas auf die Wippe, das schwerer ist als der Apfel! | Gleich lässt die Eule los: was geht nach unten? | Der Kürbis ist leichter. Stimmt das? | Die Maus will hoch hinauf: wer setzt sich auf die andere Seite? (Bär, Vogel, Maus) |
| Bauklötze | Tipp auf das Dreieck! Wo ist noch eins? | Bau das Haus nach! | Gleich dreht die Eule den Stein. Ist er dann ein Dreieck? | Das ist ein Kreis. Stimmt das? | Welcher passt in die Lücke? |

**Hölzer am Bach (30.11.).** Fester Aufbau: Sand, ein Bach (3 bis 5 Steine breit), eine Reihe Steine. Die Eule bringt Stöcke; der längere wird die Brücke, ein zu kurzer fällt ins Wasser, auf den höheren von zwei aufgestellten Stöcken kommt die Fahne, drei der Reihe nach werden ein Zaun, einer liegt an den Steinen zum Messen. Fehlt die Brücke, legt die Eule sie selbst. Stöcke zum Vergleichen sind immer mindestens zwei Steine verschieden lang. Simuliertes Kind, fünf Läufe, bis `laenger` und `ordnen3` sicher sind (mit allen fünf Perspektiven): 95 % richtig etwa 52 Fragen (31–71), 90 % richtig etwa 64 Fragen (39–105), also etwa 9 bis 11 Minuten. Die zusätzlichen Perspektiven kosten keine Zeit: Sie ersetzen eine Frage derselben Fähigkeit. Eine Runde hat 1 bis 3 Fragen.

**Eulenzimmer (30.11.).** Fester Aufbau: ein Fenster mit Vorhang, ein Kalender für die Woche, ein Tagesplan mit fünf Bildern (Frühstück, Spielen, Mittagessen, Baden, Schlafen), ein Tisch. Was die Eule tut, bringt seine Tageszeit ins Fenster. Der Tagesablauf zählt für `vorher`, wie die wachsende Karotte im Garten. Die Dinge zum Vergleichen der Dauer liegen mindestens doppelt so weit auseinander (einmal klatschen, einen Keks essen, baden, schlafen). Simuliertes Kind, fünf Läufe, bis `tageszeit`, `vorher` und `dauer` sicher sind: 95 % richtig etwa 52 Fragen (27–80), 90 % richtig etwa 72 Fragen (27–138), also etwa 9 bis 12 Minuten; wer `vorher` aus dem Garten schon kann, braucht weniger. Rand danach: `gestern` und `woche`.

**Malbrett (30.11.).** Fester Aufbau: zwei Tafeln mit je neun Feldern (drei mal drei), links die der Eule, rechts die des Kindes, rote und blaue Kreide. Jede Frage beginnt mit sauberen Tafeln; ein Bild hat drei oder vier Punkte. Das Kind tippt die Felder selbst an, ein Tipp malt den Punkt (oder wischt ihn weg); was noch fehlt, malt die Eule. „Was ist anders?“ (früher das Spiegelbild in der Pfütze) kommt hier auf die zwei Tafeln; „Mal es nach!“ und die halbe Tafel mit dem Strich in der Mitte kommen aus der Werkstatt. Simuliertes Kind, fünf Läufe, bis `genau` und `vergleichen` sicher sind: 95 % richtig etwa 22 Fragen (16–41), 90 % richtig etwa 49 Fragen (20–88), also etwa 4 bis 9 Minuten. Rand danach: `symmetrie`, sicher nach etwa 36 bis 100 Fragen insgesamt.

**Rampe (30.11.).** Fester Aufbau: ein Brett von einem Kasten hinunter zu einem Korb, eine Kiste mit denselben vier Körpern (Kugel, Würfel, Rolle, Quader). Jede Frage beginnt mit allem in der Kiste. Was auf die Rampe kommt, rollt in den Korb oder bleibt oben liegen, sobald die Eule loslässt. Simuliertes Kind, fünf Läufe, bis `koerper` sicher ist: 95 % richtig etwa 10 Fragen (8–20), 90 % richtig etwa 17 Fragen (8–28), also etwa 2 bis 4 Minuten. Rand danach: `vonoben` („Die Eule schaut von oben auf den Würfel. Was sieht sie?“), sobald auch `formen` sicher ist; zusammen etwa 50 Fragen.

**Wippe (30.11.).** Fester Aufbau: eine Wippe auf der Wiese und ein Korb mit denselben fünf Dingen (Kürbis, Stein, Apfel, Kiesel, ein großer, leichter Ballon). Jede Frage beginnt mit leeren Sitzen. Die schwerere Seite geht nach unten; vor dem Raten hält die Eule die Wippe mit zwei Stützen gerade. Dinge zum Vergleichen liegen mindestens zwei Stufen auseinander (Kürbis und Stein kommen nie zusammen), der große Ballon trifft den kleinen Stein. Für 🔑 setzen sich Tiere auf die Wippe; zwei gleiche Tiere halten sie gerade. „leichter“ kommt nur in der ✅-Frage. Simuliertes Kind, fünf Läufe, bis `schwerer` sicher ist: 95 % richtig etwa 12 Fragen (10–22), 90 % richtig etwa 15 Fragen (10–22), also etwa 2 bis 4 Minuten.

**Hütte ergänzt (30.11.).** Nur was Automat, Leitern und Korb ohne Umbau tragen. Dazu kommen vier Varianten, die für eine schon vorhandene Fähigkeit zählen: „Welche Farbe kann jetzt nicht aus dem Automaten kommen?“ (🔑 für `moeglich`; genau eine Farbe fehlt, Gelb nur ab und zu, weil es oft fehlt), und drei Prüffragen der Eule: „Jetzt kommt sicher eine rote Kugel. Stimmt das?“ (✅ `gewiss`), „Rote Kugeln kommen öfter. Stimmt das?“ (✅ `eher`, Rand) und nach dem Rennen „Von Rot kamen die meisten Kugeln. Stimmt das?“ (✅ `saeulen`). Die Prüffragen kommen erst, wenn das Kind die Grundfrage einige Male beantwortet hat; jede ersetzt eine andere Frage im selben Moment des Rennens. Weggelassen, weil die Szene dafür ein neues Ding oder eine neue Fähigkeit bräuchte: Schätzen (ein Sack voller Kugeln, zu schnell zum Zählen; neue Fähigkeit `schaetzen`, laut Plan 12 bis 25 Fragen mehr) und die Strichliste (✋ `eintragen`, Rand; das Kind müsste nach jedem Zug zusätzlich tippen). Kosten, simuliertes Kind, zehn Läufe, bis `moeglich`, `gewiss` und `saeulen` sicher sind: 95 % richtig etwa 139 Fragen (68–290) statt 121 (65–188), 90 % richtig etwa 175 (74–352) statt 212 (76–392); der Unterschied liegt im Rauschen, keine Mehrkosten erkennbar.

**Perlenkette (30.11.).** Fester Aufbau: eine Schnur an der Wand, eine Schale mit Perlen in vier Farben (jede Farbe ein eigener Ton), ein Haken für fertige Ketten. Die Eule fädelt ein Muster zweimal, bevor gefragt wird; am Ende fädelt sie fertig und hängt die Kette auf. Danach klatscht und stampft sie einen Takt zweimal. Simuliertes Kind, fünf Läufe, bis `muster2`, `muster3` und `rhythmus` sicher sind: 95 % richtig etwa 55 Fragen (48–60), 90 % richtig etwa 78 Fragen (48–112), also etwa 9 bis 13 Minuten. Rand danach: `wachsend` und `uebertragen` mit zusammen etwa 30 bis 50 Fragen.

**Tierhaus (30.11.).** Fester Aufbau: ein Haus auf Stelzen, ein Baum, ein Weg. Drei Tiere kommen nacheinander (vier, wenn `lage2` offen ist); was das Kind nicht setzt, setzt die Eule. „Neben“ und „zwischen“ gibt es nie in derselben Runde, so passt zu jedem Platz genau ein Wort. Hinter dem Haus schauen nur die Ohren über das Dach. Simuliertes Kind, fünf Läufe, bis `lage1` sicher ist: 95 % und 90 % richtig etwa 11 Fragen (8–21), also etwa 2 bis 4 Minuten. `lage2` (Rand) braucht danach noch 9 bis 39 Fragen.

## Reihenfolge der Pull Requests

1. **Garten**: zurückgebaut am 30.11., nur links oder rechts und „Stimmt das?“ zur Reihenfolge.
2. **Baustelle**: größte Lücke überhaupt (25 Fragen). Ring der Karte wird 5 Orte (jeder Ort weiter mit genau zwei Nachbarn).
3. **Spielplatz**: Zahlenreihe vor, nach, dazwischen, zurück, Countdown.
4. **Picknick**: Gäste, Becher, Saft, Aufräumen, die Varianten 🔍 🔑 ✅.
5. **Hütte**: nie, Prüfen, Schätzen, Strichliste.

Jeder Pull Request: die Regeln 1 bis 4 oben für alle Schritte des Ortes, Fähigkeiten in `skills.js` (alte ids wieder), Welt und Fragen des Ortes, Texte in de, en, ne (Nepali-Ja/Nein mit „के“), `tal.js`, Elternseite, Checks erweitert (der simulierte Kind-Check misst Fragen bis „sicher“ und Richtige pro Runde), `docs/FRAGENKATALOG.md` (Stand „im Spiel“) und `docs/GRUNDKONZEPT.md` (Tabelle der Orte). Alle `tools/check-*.mjs` grün.

## Entschieden am 29.11. (die Offenen Punkte des Grundkonzepts)

1. **(Punkte 1 und 3) Wohin die alten Inhalte kommen:** wie oben (Picknick: Sortieren, Wasser; Spielplatz: Zahlenreihe; Baustelle: Lage, Formen, Größen, Bild). *Entschieden: so.*
2. **Neuer Ort Baustelle?** Alternative: ein zweites Spiel in der Hütte („die Hütte bauen“). *Entschieden: eigener Ort.* Die Hütte ist Zufall und Wettlauf; ein Bauspiel dort wäre ein zweites Spiel an einem Ort und mischt die Themen.
3. **(Punkt 2) Was ist wirklich Vorschule?** *Entschieden: die Spalte „Stand“ im Katalog gilt.* Uhr ist Schule und kommt nicht ins Kernspiel; Woche, gestern/morgen, Symmetrie, zwischen sind Rand.
4. **(Punkt 5) Schätzen:** *Entschieden: kein eigenes Spiel*, sondern dort, wo man nicht zählen kann (Kugelsack in der Hütte, Dose im Picknick, Kran auf der Baustelle). Spart ein ganzes Spiel. Alternative: eigenes Spiel, kostet einen Ort und seine Einführung.
5. **(Punkt 4) Spielplatz: offener Ausgang?** *Entschieden: ehrliche Würfel wie in der Hütte*, nur der Weg bleibt kurz (10 Felder), so kann jeder gewinnen. Kostet keine Fragen; die Erfolgsquote misst Antworten, nicht Siege.
6. **(Punkt 7) Inhalte über Vorschule und Rand:** *Entschieden: Sie öffnen erst, wenn ihre Grundlage sicher ist, und zählen nicht zum Ziel „alles gemeistert“* (Andenken, Urkunde). Sonst wächst der Weg zum Ziel um etwa 21 Fähigkeiten, 250 bis 525 Fragen, 40 bis 90 Minuten. Gilt auch für `eher` und `rest`.
7. **(Punkt 8) Zählt die zweite Chance für 3 von 4?** *Entschieden: nein*, wie im Code nur die erste Antwort. Alle Zahlen oben rechnen so.
8. **(Punkt 9) Memory:** *Entschieden: Zusatz, kein Ort im Sinn des Katalogs* (es führt keinen Lernstand). Deshalb bekommen Paare, Ziffer zur Menge und 11 bis 20 im Plan einen Ort. README „drei Tische“ wird auf vier korrigiert.
9. **(Punkt 10) Altersspanne:** *Entschieden: bis zur Einschulung (6).* Schul-Fragen bleiben draußen.
10. **(Punkt 6) „Noch nicht.“ im README:** *Entschieden: im ersten Pull Request auf „Falsch.“ nachziehen.*
11. **Optionale Zusammenlegungen** (`hoeher`→`laenger`, `nachmalen`→`genau`, `ablauf`→`vorher`): *Ja.* Spart 6 bis 12 Minuten pro Kind; der Fortschritt geht mit (`MERGED` in `skills.js`).
