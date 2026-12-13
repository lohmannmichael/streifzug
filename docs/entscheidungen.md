# Entscheidungen

## 13.12.2026: Autofahrten folgen der gefahrenen Strecke
- Michi (Bilder Freising–München): „Warum checkst du nicht, dass ich da einfach den Weg gefahren bin, kannst du das nicht bissl smarter machen?“ Stummel an Auffahrten, Brücken und Kreuzen, doppelte Linien auf der Autobahn, Schleife an der Münchner Straße (Unterhaching) voller Striche
- Ursache: Die Kuli-Linie setzte sich aus drei Quellen zusammen: Straßen nahe an jedem einzelnen Punkt, nachgezeichnete Lücken, die zusammenhängende Route. Brücken, Anfänge von Auffahrten und die Gegenfahrbahn lagen nah an Punkten
- Neu:
  - Wo die Route gefunden ist, zählt bei Autofahrten nur sie: andere Stücke bis 60 m neben der Route fallen weg (`abseitsDerRoute`). Ausnahme: Ein Straßenstück, das zwei Teile der Linie verbindet, bleibt (die Route nahm dort die Spur daneben; A9)
  - Die Route fährt kein Stück hin und sofort zurück (Abstecher zu einem Punkt nahe einer Auffahrt; `ohneUmkehr`)
  - Rad- und Gehwege zählen für Autos dreimal so lang: Die Route nimmt die Straße, nicht den Radweg daneben (Isarstraße; ganz ohne Wege riss die Route an Parkplätzen und Gleisübergängen ab)
  - Ein ausgeblendetes Stück (bis 60 m) zwischen dem Ende der Kuli-Linie und einer gelben Linie wird blau gezeichnet, auf welcher Fahrbahn auch immer (Moltkestraße)
- Messung „durchgehend“: Blaue Wegstücke zählen jetzt mit (ein Übergang, den das Auto nimmt, gehört zur Linie). Alter und neuer Stand mit derselben Messung: Köln (ohne lange Fahrt) 36 → 37 von 75; Fahrt 13.12. 35 → 12 Teile, Köln–Freising 86 → 48, Rückweg 82 → 40
- Prüffälle: 2 neue (Stummel und A995; Fahrt in höchstens 13 Teilen als Obergrenze)
- Abgleich-Version 30

## 12.12.2026: Eine Kuli-Linie je Straße (Freising)
- Michi: „Die Doppellinien sind doof“ (Bahnhofstraße, Landshuter Straße, Isarstraße), „der Gehweg da stört“ (Isarstraße). Innenstadt: Die Punkte hatte Overland noch nicht gesendet, kein Fehler
- Ursache: Autofahrten wurden auf beide Fahrbahnen und auf den Rad-/Gehweg daneben gelegt, alles blau
- Neu (`eineKuliLinie`, 4 Tests): Bei der Kuli-Linie bleibt von zwei Fahrbahnen nur die nördliche (westliche), und ein Weg direkt neben einer blauen Straße fällt weg. Ein solches Stück fällt nur als ganzes Stück weg und nur, wenn die Linie an seinem Ende nicht auf dieser Seite weitergeht (sonst entstand eine Lücke). Gelb bleibt auf beiden Fahrbahnen (Wunsch vom 29.11.)
- Der gelbe Gehweg an der Isarstraße kam von der Pausen-Brücke über den Gehweg; seit 11.12. zählt dort die Straße
- Prüffall „Doppellinien“ (scheiterte mit dem alten Stand), alle 31 bestehen, durchgehend 36 von 77 wie vorher
- Nur Zeichnen, keine neue Abgleich-Version

## 11.12.2026: Freising-Reise (Bilder vom 11.12.)
- Michi schickte Bilder ohne Text von der Fahrt nach Freising (10.12.) und aus Freising. Mit seinen Punkten nachgestellt (nur lesend):
  - **Alte Poststraße blau statt gelb** (zwischen Ferienwohnung und Wiesenthalstraße): Morgens wachte Overland erst gut 250 m nach dem Losgehen auf. Die Pausen-Brücke galt nur bis 3 Stunden Pause. Neu: über eine Nacht (2 Uhr liegt in der Pause) bis 20 Stunden, tagsüber weiter bis 3 Stunden (`BRUECKE_MAX_MS`; eine Brücke über jede lange Pause zeichnete in Köln einen Zipfel nach einem Bürotag, 3 Tests). Damit die Brücke den Weg findet: Sie sucht unter mehr Knoten am Startpunkt (der Abendpunkt lag im Hof), zieht Straßen leicht den Gehwegen vor, und ein Gehweg direkt neben der Straße gilt nicht als „zweiter möglicher Weg“. Läuft die Brücke doch auf dem Gehweg, zählt die Straße daneben (`strassenNebenGehwegen`, 3 Tests)
  - **Stummel in Grottenau und Moltkestraße** an der Wiesenthalstraße: Die Straßen laufen dort ein Stück neben der Wiesenthalstraße und galten als ihre zweite Fahrbahn. Neu (`fahrbahnenErgaenzen`, 1 Test): die zweite Fahrbahn nur, wenn sie gleich heißt (Namen aus der Karte; ohne Namen wie bisher)
  - **Fahrt nach Freising gestrichelt**: Mit seinen Punkten ist die Linie durchgehend. Wahrscheinliche Ursache: Bei 600 km lädt die App Hunderte Kartenkacheln; antwortete der Kartendienst mit einem Fehler (zum Beispiel „zu viele Anfragen“), galt die Kachel als „keine Straßen“ und das Ergebnis wurde so gespeichert. Neu: nur „gibt es nicht“ (404) ist leer, jeder andere Fehler lässt die Berechnung scheitern, sie wird später wiederholt
  - Alter Fall Moltkestraße (Köln, 01.12.) kam zurück: Die Autofahrt am 6.12. zeichnete die Kuli-Linie weiter, und ein Stummel, der an der Kuli-Linie endet, galt nicht mehr als Stummel (Regel vom 05.12., Egelspfad). Neu (2 Tests): Für eine von zwei Fahrbahnen gilt das nur, wenn die Kuli-Linie vom selben Weg stammt. Sonst wird das Stück blau statt gelb gezeichnet (mit der anderen Fahrbahn daneben), damit die Kuli-Linie bis zur Kreuzung reicht und keine Lücke bleibt
  - Neu: Ein einzelnes Stück Kuli-Linie unter 50 m, das an keinem Ende etwas Gezeichnetes berührt, wird nicht gezeichnet (Grottenau: die Fahrt auf der Wiesenthalstraße kurz auf die Parallelstraße gelegt, 2 Tests)
- Prüffall Gut Clarenhof geändert: Seit dem Spaziergang am 06.12. sind die Wege dort wirklich gelaufen. Geprüft wird jetzt nur noch: keine kurzen losen Schnipsel
- Prüffälle: 2 neue (scheiterten mit dem alten Stand), alle 30 bestehen. Wege durchgehend gezeichnet (ohne die lange Fahrt): 36 von 75, vorher 35
- Oberflächentest Zeitreise rechnete die Tage in UTC, die App in deutscher Zeit: scheiterte zwischen 0 und 1 Uhr. Rechnet jetzt im Browser
- Offen, bei Michi nachgefragt: Bild Innenstadt (Kreis ohne Linie), Isarstraße (gelber Gehweg neben der Isarstraße) und die blauen Stummel an Bahnhofstraße/Vöttinger Straße
- Abgleich-Version 29

## 05.12.2026: Belastungstest; Auto-Erkennung stabiler; Overland-Akku
- Michi: „So aufbauen, dass es in Zukunft richtig stabil läuft, sämtliche Tests machen, prüfen, ob der Ansatz der richtige ist“; Overland braucht zu viel Akku
- Neu: Belastungstest `apps/web/src/werkzeuge/robust.ts`. Er verschlechtert Michis echte Punkte absichtlich (weniger Punkte, fehlende Punkte, GPS-Rauschen, Funklöcher) und vergleicht mit dem vollen Stand: wie viel des Gelaufenen noch gefunden wird (Treffer), was neu und vielleicht falsch ist (Zusatz), wie viele Wege durchgehend sind
- Gefunden und behoben:
  - Absturz beim Zeichnen bei dünnen Punkten (`stummelWeg`, 1 Test)
  - Auto auch bei seltenen Punkten: das Tempo, das das iPhone selbst misst, zählt mit (3-mal und in 10 % der Punkte über 34 km/h) (2 Tests)
  - „Wer mit dem Auto wegfährt, kam mit dem Auto“: ein Grenz-Abschnitt (90 % des Tempos über 27 km/h) direkt vor oder nach einer Autofahrt (bis 150 m, bis 3 Stunden) ist Auto, auch über Weggrenzen (Funkloch teilt eine Fahrt) (4 Tests). Michis Korrekturen gehen immer vor
  - Die Art (Auto oder aktiv) wird am ganzen Weg entschieden, bevor die Punkte zu Hause wegfallen. Vorher fehlte ohne die Punkte vor der Haustür der schnelle Anfang einer Fahrt, der Rest sah nach Rad aus (1 Test)
- Ergebnis (Treffer / Zusatz): alle 20 s 99 % / 2,2 km, alle 30 s 97 % / 2,2 km, alle 15 s oder 25 m 98 % / 1,1 km, 20 % fehlende Punkte 99 % / 0,9 km (vorher 1,9 km), 40 % fehlend 98 % / 3,1 km, Funklöcher 94 % / 4,3 km, GPS ±10 m 82 %, alle 60 s nur 25 %. Der Zusatz bei dünnen Punkten sind fast nur zwei Stadtfahrten mit 29–36 km/h (26.11. abends, 4.12. Mittag): ohne genug Punkte nicht sicher von schnellem Rad zu unterscheiden; bewusst nicht weiter verschärft, sonst werden schnelle Radfahrten zu Autofahrten
- Mit vollen Punkten jetzt Auto: Stadtfahrt 26.11. abends (iPhone-Tempo bis 43 km/h) und die Fahrten am 4.12. ab 13:41 nach der Autofahrt. Alle 28 Prüffälle erfüllt, durchgehend 21 von 46 (unverändert)
- Overland (Michis Punkte): Seit 24.11. ist GPS nur noch 1–2 Stunden am Tag an, Takt etwa 11 s, Genauigkeit meist 13 m. Empfehlung: Sendeintervall und Paketgröße erhöhen, „Visit Tracking“ aus, Genauigkeit nicht über 10 m, Takt nicht über 15 s (siehe Test)
- Abgleich-Version 28

## 05.12.2026: Strecke nachfahren statt Punkt für Punkt, auch im Auto; Messgröße „durchgehend“
- Michi: „Nicht jeder einzelne Punkt, sondern dass man weiß, wo waren wir unterwegs, und dass dann alles geschlossen wird“; Autofahrt 2.12. (15:09) ist richtig blau, aber die Striche sind nicht durchgehend; auch wenn mal GPS fehlt. Rad bis 35 km/h bleibt so
- Ursachen und Neues:
  - Autofahrten liefen noch Punkt für Punkt (Punkte 70–100 m auseinander, Ecken fehlten). Jetzt auch mit der Routenerkennung (`routeAbgleich` mit `mitAutobahn`), kurze Lücken (bis 40 m) der Kuli-Linie werden geschlossen
  - Routenerkennung: ein Punkt ohne Straße in der Nähe (GPS-Sprung, Funkloch) bricht die Route nicht mehr ab, er wird übersprungen (2 Tests)
  - Zeichnen: ein gelbes Stück, das an die Kuli-Linie anschließt, ist kein Zipfel (Egelspfad); ein Querstück über die zweibahnige Straße, das an beiden Enden anschließt, wird gezeichnet (Frechener Weg über die Aachener Straße) (3 Tests)
  - Kreuzungen: ein Zwischenpunkt einer Linie, der auf einer anderen Straße liegt, schneidet diese (Mohnweg/Blumenallee; 1 Test). Gesamtlänge im Kölner Westen +11 m auf 559 km
- Prüffall „Autofahrt 2.12. durchgehend“ (scheiterte vorher mit 15 Teilen). Neu in `faelle.ts`: Messgröße „Wege durchgehend gezeichnet“ über alle Wege: vorher 17 von 46, jetzt 21 von 46. Übrig vor allem kurze Lücken an Überwegen der zweibahnigen Aachener Straße (Überwege werden auf Michis Wunsch nicht gezeichnet) und an Autobahnauffahrten. Die Zahl darf nicht sinken; sie wird in den nächsten Schritten weiter erhöht
- Abgleich-Version 27

## 01.12.2026: Kein Zipfel der zweiten Fahrbahn (Moltkestraße, Neustadt-Süd)
- Michi: „Den Zipfel hier habe ich nicht zu Fuß gemacht“ (Moltkestraße nördlich der Richard-Wagner-Straße)
- Ursache: Er ging auf dem nördlichen Gehweg der Richard-Wagner-Straße und bog in die Moltkestraße ab; zwei Punkte lagen auf dem ersten Stück nördlich der Kreuzung. Die Stummel-Regel blendete es auf der einen Fahrbahn aus, die Regel „beide Fahrbahnen zeichnen“ (29.11.) holte die andere Fahrbahn ungeprüft zurück (mein Fehler)
- Neu (`eineLinieJeStrasse`, 1 Test): Die zweite Fahrbahn wird nur gezeichnet, wo daneben die erste gezeichnet ist. Mit Michis Daten: der Zipfel weg, außerdem 6 kurze Zipfel an Kreuzungen der Aachener Straße (Frechener Weg, Bonnstraße, Goethestraße), keine Lücken. Zählen unverändert. Prüffall aufgenommen (jetzt 27, alle erfüllt)

## 01.12.2026: Kita-Weg bleibt gelb, Graphit bestätigt
- Michi: Der gelbe Weg nördlich der Ludwig-Jahn-Straße führt zur Kita (richtig gelb); „die graue Alternative“ war Graphit (dunkelgrauer Rahmen). Kita-Weg als Prüffall aufgenommen (`faelle.ts`, jetzt 26)

## 30.11.2026: Alle früheren Meldungen als Prüffälle, Erfahrungen als Regeln
- Michi: „Bitte auch alles, was zuvor gemacht wurde, auf Regeln überprüfen und wenn notwendig als Anpassung hinterlegen. Es soll in Zukunft immer gut laufen.“
- Alle Einträge seit 22.11. durchgesehen. Mit Punkten prüfbar und aufgenommen (`faelle.ts`, jetzt 25): Autobahn nie gelb, nichts gezeichnet ohne Grundlage, Ludwig-Jahn-/Hans-Willy-Mertens-Straße nach Karten-Update, Kuli Moltkestraße, Ecke Moltkestraße/Brauweilerstraße, Spaziergang Raabestraße/Schützenweg zu Fuß, Danziger Straße, Breslauer Straße/Diepenbeekallee/Am Clarenhof, Stadtfahrt 26.11. Auto, Lastenrad Rad. Nicht aufgenommen: Unbestätigtes (Braugasse/Am Heidstamm) und Stellen vor dem 21.11. (keine Overland-Punkte)
- Nicht mit Punkten prüfbare Lehren (Versionen auf dem iPhone, Messen nach Animationen, Uhrzeit in Tests, hell/dunkel-Bilder, Varianten zeigen, gespeicherte Wege nachziehen) als „Erfahrungen“ in CLAUDE.md

## 30.11.2026: Goldammerweg nicht mehr blau; jede Meldung wird ein Prüffall
- Michi: „Hier war ich nicht“ (Goldammerweg blau). „Alles, was ich hier reinschicke, soll so gebaut werden, dass es nicht mehr vorkommt“
- Ursache: Am 30.11. um 12:37 fuhr er die Auffahrt zur A1 hoch, 20–30 m neben dem Goldammerweg; der Punkt-Abgleich nimmt bei Autofahrten alles bis 20 m mit. Neu (`nebenAutobahn`, 2 Tests): Bei einer Autofahrt fällt eine Straße weg, die bis 50 m neben einer befahrenen Autobahn oder Auffahrt parallel läuft (nur Kuli-Linie, Zählen unverändert). Außerdem darf das Nachzeichnen von Lücken in Autofahrten die Autobahn benutzen (`mitAutobahn`, 2 Tests). Mit Michis Daten: Goldammerweg weg, dazu 6 Kuli-Stücke neben Autobahnen (Aachener, Venloer, Kurze Straße); gezählte Meter gleich. Abgleich-Version 26
- Verworfen: Wohnstraßen für Autofahrten „teurer“ machen und Fußwege ausschließen; half hier nicht und verlor Kuli-Linien in der Stadt
- Der gelbe Haken nördlich der Ludwig-Jahn-Straße ist echt: dort an fast jedem Tag 5–15 Minuten (Michi gefragt)
- Neu: Prüffälle `apps/web/src/werkzeuge/faelle.ts` (Rechnung wie die App: `planRechnen.ts`). Jede bisher gemeldete Stelle (15) mit Erwartung; laufen gegen Michis Punkte (nur lesend, nie im Repo). Gegenprobe: mit dem Stand vor dem Fix scheitert genau der Goldammerweg. Regel in CLAUDE.md: jede Meldung erst als Fall, vor jedem Push alle Fälle

## 30.11.2026: Schnelle Fahrten bleiben erhalten; Polaroid dunkel in Graphit
- Michi: „Auf der Autobahn mal 150 oder so, dann sind die Punkte ganz weit auseinander“ – berücksichtigt?
- Bis 160 km/h war es schon in Ordnung. Darüber trennte die neue Sprung-Regel den Weg, über 180 km/h warf eine ältere Regel die Punkte ganz weg (wie GPS-Ausreißer). Neu (`schnellBestaetigt`, 2 Tests): Ein Punkt über 50 m/s bleibt bis etwa 300 km/h (Autobahn, ICE), wenn der nächste Punkt das Tempo bestätigt und in dieselbe Richtung weitergeht (der letzte Punkt: wenn es davor schon schnell war). Ein alter Standort springt weg und zurück und fällt weiter heraus. Gilt beim Bereinigen und bei der Erkennung Auto/zu Fuß; ein Sprung trennt den Weg erst über 300 km/h. Mit Michis Daten: 4 genaue Punkte mehr, Straßen-Meter gleich
- Polaroid im Dunkelmodus: Michi wählt aus drei Varianten „Graphit“ (dunkelgrauer Rahmen mit feiner heller Kante, helle Schrift)

## 30.11.2026: Zuhause auf dem Plan markiert
- Michi: „Könntest du mein Zuhause markieren, das Haus, in dem ich wohne?“
- Neu (`karte/zuhause.ts`): Ab Straßen-Zoom wird das Gebäude am Zuhause (festgelegt oder erkannt) mit dem Textmarker ausgemalt, mit Tintenrand, darunter „Zuhause“, wie von Hand auf einem gedruckten Plan. Das Gebäude kommt aus der Karte selbst (Ebene „building“): das, in dem der Punkt liegt, sonst das nächste bis 25 m; die Kartendaten fassen oft viele Häuser zusammen, genommen wird nur das eine. Ohne Gebäude ein Punkt. Gesucht wird erst auf fertig geladenem Plan. Im Browser hell und dunkel geprüft

## 30.11.2026: Autofahrt bleibt ein Weg, im Rückblick als Zeitraffer; Polaroid nicht mehr grau
- Michi: Rückblick der Autofahrt: „beim Hinweg war ich sofort da, beim Rückweg ist es zwischendrin rumgesprungen“; ein Polaroid war ganz grau
- Rückweg (30.11., 13:47): drei ungenaue Punkte (35–46 m) fielen weg, dadurch ein Sprung von 800 m in 44 s. Jeder Sprung über 300 m trennte bisher den Weg; der zweite Teil (1 km durch Weiden) hatte allein kein Auto-Tempo und zählte als zu Fuß. Neu (`splitOutings`, 3 Tests): Ein Sprung über 300 m trennt nur, wenn er nicht zur Zeit passt (über 90 s oder über 45 m/s). Gespeicherte Overland-Wege, die so getrennt wurden, werden beim Laden wieder zusammengeführt (der frühere behält seine Kennung, alle Punkte bleiben; sie liegen auch auf dem Server). Mit Michis Daten: Rückweg ein Weg, 4,7 km Auto
- Polaroid (Drohne): Autofahrten hatten keine Zeit (die Kamera flog ans Ziel). Neu (`planeDrohne`, 1 Test): Zeitraffer, 2,5–5 s je Fahrt (unter 300 m Auto keine Zeit), die Kamera zeigt dabei die ganze Fahrt von oben und steht still; danach fliegt sie zurück zum Stift
- Grau: Das Bildfenster wurde 0,7 s nach dem Öffnen gemessen; auf dem nach dem Update stark beschäftigten iPhone flog das Polaroid da noch ein, der Weichzeichner lag über dem Bild. Jetzt gemessen, wenn das Einfliegen zu Ende ist (und bei Größenänderung)

## 29.11.2026: Kurze Wegschnipsel werden nicht gezeichnet
- Michi: „Warum sind da so kleine Linien?“ (Gut Clarenhof; Radweg an der Aachener Straße östlich der Bonnstraße)
- Ursache: Bei einem Besuch (Gut Clarenhof, 22.11., eine Stunde) wackelt das GPS, die Routenerkennung legt kurze Wegstücke; neben der Straße bleiben vom versteckten Radweg ein Bogen und ein kurzer Abzweig übrig
- Neu (Zeichnen, `eineLinieJeStrasse`, 3 Tests): Wegstücke (nie gezählt) werden nicht gezeichnet, wenn sie allein stehen und kürzer als 80 m sind oder nur an einer Stelle abzweigen und kürzer als 60 m sind (Straßen weiter 30 m). Mit Michis Wegen: rund 600 m Wegschnipsel weniger, Straßen unverändert; auch ein kurzer Abzweig im Stadtwald (22.11.) fällt weg
- Verworfen: Abbiegespuren an Kreuzungen (Bonnstraße) über „die zwei Straßen treffen sich ohnehin“ auszublenden; das traf auch echte kurze Straßenstücke (Bahnstraße, Hölderlinstraße). Besser später über die Kartendaten

## 29.11.2026: Kurze Sackgasse zählt auch, wenn an der Einmündung Fußwege abgehen
- Michi: Das Ende der Stichstraße östlich der Schulstraße (zwischen Am Clarenhof und Ostlandstraße) soll gelb sein
- Ursache: Die letzten 18 m galten nicht als Sackgasse, weil an ihrer Einmündung zwei Fußwege abgehen („geht weiter“)
- Neu (`sackgassenGesehen`, 2 Tests): Wege, die an der Einmündung (dort, wo die Sackgasse an Gelb anschließt) abgehen, zählen nicht als „geht weiter“; nur was am anderen Ende weiterführt. Mit Michis Wegen: genau dieses Stück kommt dazu, sonst nichts. Abgleich-Version 25

## 29.11.2026: Gespeicherte Wege mit den heutigen Regeln bereinigen (Bahnstraße blau)
- Michi: Auf der Bahnstraße (Raabestraße bis Schützenweg) war er mit dem Rad bzw. zu Fuß, sie ist blau
- Ursache: Der Weg vom 28.11. (16:13–16:19) war mit einzelnen GPS-Ausreißern (200–380 m weg und zurück, „70–370 km/h“) gespeichert, bevor der Ausreißer-Filter kam. Neue Punkte werden gefiltert, gespeicherte Wege nicht: ohne Filter wird das Stück eine Autofahrt
- Neu: Beim Laden werden alle gespeicherten Wege einmal mit den aktuellen Regeln bereinigt (`cleanFixes`); ändert sich ein Weg, wird er gespeichert und nur er neu gerechnet (seine Punktzahl gehört zum Schlüssel des gespeicherten Ergebnisses)
- Oberflächentest „Pass → Orte“ zählt nur Orte (abends wurde der Freising-Testweg zusätzlich als Reise gezeigt)

## 29.11.2026: Polaroid im Dunkelmodus, Gelb kommt mit dem Stift
- Michi: Im Dunkelmodus sieht das Polaroid nicht gut aus; beim Abspielen kommt Gelb erst im Nachhinein, Fehler vor dem Strich
- Dunkel: Das Polaroid bleibt helles Fotopapier (#f2f0ea) mit dunkler Schrift auf der stärker abgedunkelten Karte; nur die Karte im Fenster ist dunkel. Tintenlinie und Stiftspitze des Rückblicks (und die Live-Spur) sind im Dunkeln hell (#e6ebf5), vorher dunkelblau auf Schwarz
- Gelb: Bisher wurde ein Stück gelb, sobald ein Punkt des Wegs bis 30 m herankam. Beim Rad liegen Punkte bis 100 m auseinander: Stücke dazwischen und solche aus Brücken und Lückenschlüssen kamen erst am Ende, andere 30 m vor dem Stift. Neu (`freigabeZeiten`, 3 Tests): gemessen an der ganzen Linie des Stifts; ein Stück wird gelb, wenn der Stift an der Stelle ist, die seiner Mitte am nächsten liegt. Stücke abseits (bis 150 m) werden gelb, wo der Stift am nächsten vorbeikommt

## 29.11.2026: Wege neben der Route fallen weg (Parkplatz Bonnstraße)
- Michi: „Teile vom Parkplatz abgefahren, obwohl das gar nicht stimmt“ (P+R an der Aachener/Bonnstraße); im Süden (Kronstädter Straße) ein gelber Weg, den er nicht gefahren ist
- Ursache: Der Punkt-für-Punkt-Abgleich nimmt jeden Weg bis 20 m neben der Spur, der in die gleiche Richtung läuft (Parkplatzgasse 14 m neben dem Radweg, ein Weg, der flach abzweigt). Die Routenerkennung hatte beide richtig ausgelassen
- Neu (`nebenwegeOhneRoute`, 3 Tests): Ein Weg (keine Straße), den nur der Punkt-für-Punkt-Abgleich fand und der bis 25 m neben einem Stück der Route parallel läuft, fällt wieder weg. Straßen bleiben (auf dem Gehweg gehen zählt die Straße)
- Mit Michis Wegen: Parkplatzgasse und Weg im Süden weg; Straßen −17 m (versteckte Eckstückchen, die über diese Wege mitgezählt wurden). Bei Gut Clarenhof bleiben Wege gelb (dort am 22.11. eine Stunde unterwegs; Wege zählen nicht). Offen: kurze Abbiegespuren an der Kreuzung Aachener/Bonnstraße sind noch gelb. Abgleich-Version 24

## 29.11.2026: Straße vor dem Haus
- Michi: Die Ludwig-Jahn-Straße direkt beim Haus war weiß
- Ursache: Punkte bis 60 m ums Zuhause zählen nicht (Bewegung im Haus), also begann jeder Weg 60 m entfernt
- Neu (`hausBruecken`, 2 Tests): Beginnt ein Weg zu Hause, wird vom Zuhause bis zum ersten Punkt draußen über die Straßen nachgezeichnet (wie die Pausen-Brücke: nur bei eindeutigem Weg, das Zuhause darf bis 70 m neben der Straße liegen); ebenso vom letzten Punkt bis nach Hause. Nur zu Fuß und mit dem Rad, nicht nach Autofahrten
- Mit Michis Wegen: Ludwig-Jahn-Straße +41 m, durchgehend gelb. Abgleich-Version 23

## 29.11.2026: Beide Fahrbahnen gelb, Lücken zwischen Tagen geschlossen
- Michi: Straßen mit zwei Fahrbahnen (Aachener Straße, Goethestraße) in beide Richtungen markieren
- Neu (`eineLinieJeStrasse`, 2 Tests): Beide gelben Fahrbahnen werden gezeichnet (vorher nur die nördliche bzw. westliche). Stummel werden weiter mit einer Fahrbahn gesucht, damit Verbindungsstücke zur anderen Fahrbahn nicht als Kringel erscheinen. Zählen unverändert (jede Fahrbahn halb)
- Aachener Straße hatte auf beiden Fahrbahnen 25 m weiß: Die Nachbarstücke stammten von verschiedenen Tagen, Lücken wurden nur innerhalb eines Wegs geschlossen. Neu (`lueckenZwischenWegen`, 2 Tests): dieselbe Regel (bis 40 m, an beiden Enden gelb) über alle Wege, zählt ab dem späteren Tag. Mit Michis Wegen: 5 Stellen, zusammen 140 m (Aachener Straße, Lessingstraße)

## 29.11.2026: Stücke enden an Kreuzungen
- Michi (Screenshots 29.11.): Lücken an Ecken (Kronstädter/Bistritzer Straße, Am Kliepesch/Am Clarenhof, Frechener Weg/Gertrudisstraße) und ein Stummel, wo er nicht war (Ignystraße)
- Ursache: Straßen wurden in 25-m-Stücke geteilt, ohne auf Kreuzungen zu achten. Ein Eckstück reichte um die Ecke; halb befahren blieb es weiß (Lücke), gezählt ragte es in die Seitenstraße (Stummel)
- Neu (`piecesFromTile`, 4 Tests): Jede Linie wird zuerst an Kreuzungen geschnitten, dann in etwa 25-m-Stücke. Kreuzung = gemeinsamer Punkt zweier Linien; zusätzlich, wo zwei Linien sich ohne gemeinsamen Punkt kreuzen (nicht bei Brücken und Tunneln) oder ein Weg bis 2 m neben einer Straße endet (die Kartendaten lassen den Punkt manchmal weg). Reste unter 1 m werden nicht abgeschnitten
- Gesamtlänge im Kölner Westen: 559,0 → 559,2 km Straße (+0,03 %), die Orte müssen nicht neu berechnet werden
- Mit Michis Wegen (21.–29.11., nur lesend, Werkzeug `apps/web/src/werkzeuge/plan.ts`): alle vier Stellen richtig. Testwege: Weiden 9,9 → 9,7 %, weil Überstände hinter Abbiegungen wegfallen (Kapellenhofweg, Am Rapohl, Frechener Weg, Bonnstraße). Abgleich-Version 22

## 29.11.2026: Routenerkennung eingeschaltet (ergänzend)
- Michi bestätigt: Breslauer Straße, Diepenbeekallee, Am Clarenhof am 29.11. gegangen. Genau diese fand nur die Routenerkennung
- Neu im Abgleich: Für jeden Lauf zu Fuß/Rad ergänzt `routeAbgleich` die Stücke seiner wahrscheinlichsten Route; alles Bisherige (Punkt-für-Punkt, Lücken, Pausen-Brücken, Fahrbahnen, Stummel, Sackgassen) bleibt
- Mit Michis Daten (22.–29.11.): +385 m Straße, nichts weg (Emil-Schreiterer-Platz 96, Breslauer Straße 75, Diepenbeekallee 50, Am Clarenhof 48, Aachener Straße 44, Am Kliepesch 25, Frechener Weg 25, Hölderlinstraße 12, An der Alten Post 8). Testwege unverändert. Abgleich-Version 21

## 29.11.2026: Routenerkennung (Idee B) gebaut, noch nicht eingeschaltet; Messwerkzeug (Idee D)
- Michi: B „hört sich gut an“, alles umsetzen
- `routeAbgleich` (packages/core/src/routen.ts, 4 Tests): wahrscheinlichste zusammenhängende Route durchs Straßennetz für alle Punkte eines Wegs (Hidden-Markov-Modell, Viterbi). Kandidaten: Straßenknoten bis 30 m; Passung Punkt–Knoten nach Abstand (σ 10 m); Passung zweier Punkte nach |Weg über die Straßen − Luftlinie| (β 20 m). Wo keine Verbindung besteht, beginnt die Kette neu
- Messwerkzeug `apps/web/src/werkzeuge/vergleich.ts`: vergleicht für eine Datei mit Punkten (liegt nie im Repo) das heutige Verfahren mit der Routenerkennung, in Metern und nach Straßen
- Ergebnis mit Michis Woche (23.–29.11., nur lesend): heute 12,8 km Straße, Routenerkennung allein 11,2 km. Der Unterschied kommt vor allem von den Ergänzungen, die die Routenerkennung noch nicht hat (zweite Fahrbahn Aachener Straße 786 m, Pausen-Brücken, Lücken). Nur die Routenerkennung findet u. a. Breslauer Straße (75 m), Diepenbeekallee (50 m), Am Clarenhof (48 m): Michi prüft, ob er dort war
- Deshalb nicht umgeschaltet. Nächster Schritt: Routenerkennung statt des Punkt-für-Punkt-Abgleichs, die Ergänzungen bleiben; mit Michis Antworten zu den Straßen als Wahrheit messen; erst umschalten, wenn weniger fehlt und nichts Falsches dazukommt

## 29.11.2026: Ganz kurze Sackgassen zählen beim Vorbeigehen
- Michi: Ganz kurze Sackgassen dürfen beim Vorbeigehen zählen; längere muss man gehen
- Neu (`sackgassenGesehen`, 4 Tests): Eine Gruppe nicht gegangener Straßenstücke von zusammen höchstens 30 m, die an einer Stelle an Gelb anschließt und sonst nirgends hinführt (kein Fußweg, keine Straße am Ende), zählt, wenn ein Punkt zu Fuß/Rad höchstens 20 m an die Einmündung herankam. Das gilt auch für den kurzen Rest einer fast ganz gegangenen Sackgasse
- Mit Michis Daten der letzten Woche: keine Wirkung (kurze Stücke gehen dort fast immer in Fußwege über). Testwege: Ende des Kapellenhofwegs bis zum Wendehammer, Weiden 9,8 → 9,9 % in den Tests mit zurückverlegten Wegen. Abgleich-Version 20

## 29.11.2026: Auto ab Mitte 30, Lastenrad bleibt Rad
- Michi: Auto ab Mitte 30; langsame Autofahrten sind nicht schlimm (er fährt kaum Auto); er fährt ein Lastenrad mit E-Antrieb
- Neu (`splitLegs`): Ein Abschnitt ist Auto, wenn (a) 15 s und 150 m am Stück über 35 km/h, oder (b) mindestens dreimal und in 10 % der Zeit über 34 km/h von Punkt zu Punkt (Overland misst im Auto nur alle 11–30 s), oder (c) im Mittel ab 28 km/h. Das Lastenrad schafft höchstens etwa 25–27 km/h (Michis Fahrten). Das „Auto“ des iPhones allein zählt nicht mehr. Eine Fahrt (Stopps bis 5 min) mit einem Auto-Abschnitt wird ganz Auto, außer Fußstücken (bis 8 km/h)
- „Unsicher erkannt“ erst ab 30 km/h (vorher wurden viele Lastenradfahrten markiert)
- Ein einzelner Sprung (alter Standort am Anfang/Ende, z. B. „119 km/h“) macht kein Auto
- Mit Michis Daten (22.–29.11., nur lesend) verglichen: alle Autofahrten bleiben Auto (auch 26.11. abends, Stadtfahrt mit 38–39 km/h), alle Rad- und Fußwege bleiben aktiv. 6 neue/angepasste Tests. Abgleich-Version 19

## 29.11.2026: Ring neben der Prozentzahl, Feiermoment
- Michi: Viertel-Fortschritt als Ring „ganz cool“
- Im Blatt links neben der großen Zahl ein schmaler Ring (Textmarkerfarbe auf grauer Spur), füllt sich beim Hochzählen mit
- Überschreitet das Hochzählen nach einem Rückblick 25, 50, 75 oder 100 % (`meilenstein`, 2 Tests), pulsiert der Ring zweimal und unter dem Namen steht 5 s lang „50 % von Weiden geschafft“ bzw. „Weiden komplett!“. Bei „Bewegung reduzieren“ ohne Pulsieren

## 29.11.2026: Zuhause in den Einstellungen
- Michi: Zuhause soll man in der App hinterlegen können
- Einstellungen → Zuhause: zeigt, was gilt („Bei der …straße, automatisch erkannt“ oder „von dir festgelegt“), Knopf „Hier ist mein Zuhause“ (aktueller Standort), „Wieder automatisch erkennen“. Erklärung: rund 60 m zählt nichts, kein Rückblick
- Festgelegt wird es in den Einstellungen (gehen mit dem Konto mit, Zeilenschutz). Ein festgelegtes Zuhause ist Teil des Schlüssels der gespeicherten Ergebnisse: ändert es sich, wird einmal alles neu gerechnet
- Oberflächentest „Zuhause“

## 29.11.2026: Größere Lücken nachzeichnen, mit Zeitcheck
- Michi: größere Lücken im Weg schließen, wenn der Weg eindeutig ist; Zeit-Plausibilität ja. (Overland-Einstellungen bleiben, „Heute noch offen“ und Familienmodus nicht gewünscht)
- Zu Fuß/Rad: Lücken bis 300 m statt 150 m, weiterhin nur bei eindeutigem Weg. Neu: Zeitcheck (`maxTempoMs`): Der Weg über die Straßen muss in der Zeit zwischen den beiden Punkten mit höchstens 25 km/h machbar sein; gilt auch für die Pausen-Brücke. Autofahrten (nur Kuli-Linie) mit 200 km/h. 2 Tests
- Mit Michis Daten: +273 m (Braugasse, Moltkestraße). Testwege unverändert. Abgleich-Version 18
- Fußwege (Park, Wald, Radwege abseits, Treppen) bleiben, wie sie sind: gelb gezeichnet, zählen nicht; „neu gesehen“ zählt sie mit

## 29.11.2026: Autobahn zählt nicht, das Schild sagt es
- Michi: Zählt die Autobahnauffahrt (Weiden-Ost) zu den Prozenten? Sie soll auf der Karte sein, aber nicht zählen, und man soll sehen, ob eine Straße zählt
- Antwort: Autobahnen, ihre Auf- und Abfahrten und Kraftfahrstraßen zählen schon jetzt nicht (sind keine Stücke) und stehen auf der Grundkarte
- Neu: Tipp auf so eine Straße (ab Zoom 14) zeigt das Schild „Autobahnauffahrt / zählt nicht zu den Prozenten“ (bzw. Autobahn, Kraftfahrstraße). Erkannt über die Grundkarte (OpenMapTiles: class motorway, ramp; trunk mit expressway). Wege ohne Namen (z. B. Feldweg) haben jetzt die Art als Überschrift statt „ohne Namen“
- Zählende Straßen zeigen beim Antippen wie bisher „gegangen am …“ bzw. „noch offen“

## 29.11.2026: Zuhause erkennen, Bewegung im Haus ignorieren
- Michi: Die Heimatadresse soll erkannt werden; dort keine Aufzeichnung, kein Rückblick für Bewegung im Haus (die Straßen drumherum sind ohnehin gegangen)
- Zuhause = der Ort, an dem die meisten Wege der letzten 60 Tage beginnen und enden (mindestens 6 Enden und ein Viertel aller innerhalb von 80 m; `zuhauseAus`, 4 Tests mit `ohneZuhause`). Mit Michis Daten: in Weiden, wo fast alle Wege enden
- Punkte bis 60 m ums Zuhause zählen nicht mehr (Abgleich) und werden im Rückblick/Polaroid nicht gezeigt; bleibt von einem Weg weniger als 50 m übrig, erscheint er gar nicht (z. B. 28.11. 18:35, vier Punkte im Haus). Die Pausen-Brücke darf vom Zuhause aus nachzeichnen (die Straße vor dem Haus)
- Overland zeichnet weiter auf (die App kann Overland nicht steuern); die Punkte werden nur ignoriert. Die Geofence-Einstellung in Overland bleibt die beste Akku-Hilfe
- Abgleich-Version 17

## 29.11.2026: GPS-Zacken raus, Pausen-Brücke (Danziger Straße)
- Michi: Ein kurzes Stück zu Fuß war blau (Raabestraße/Schützenweg, 28.11.); die Danziger Straße fehlte („wo ich hingehe, muss ich auch wieder wegkommen“). Mit Michis Punkten der letzten 6 Tage geprüft (nur lesend)
- Blau: Am 28.11. um 16:14:02 kam ein einzelner Punkt 200 m weit weg und sofort zurück (unter 50 m/s, daher nicht gefiltert); das sah wie 18 m/s aus und machte 847 m zu einer Fahrt. Neu in `cleanFixes`: Ein Punkt, der über 60 m von beiden Nachbarn liegt, während diese nah beieinander liegen, fällt weg (2 Tests). Die Strecke ist jetzt zu Fuß, die Kilometer stimmen besser
- Danziger Straße: Overland pausierte während eines Besuchs (15:22–15:57) und wachte erst gut 250 m später wieder auf. Neu: Pausen-Brücke (`pausenBruecke`, 3 Tests). Beginnt ein Weg höchstens 3 Stunden nach dem vorigen und höchstens 500 m entfernt, und beginnt er zu Fuß oder mit dem Rad, wird vom letzten Punkt davor über die Straßen nachgezeichnet, nur wenn der Weg eindeutig ist (bis 650 m, Umweg höchstens 1,4-fach). Der Punkt, an dem man stand, darf bis 70 m von der Straße liegen (Garten, Spielplatz, Innenhof)
- Mit Michis Daten: 28.11. +200 m Danziger Straße; 21.11. +274 m Braugasse/Am Heidstamm (Michi prüft). Sonst nichts. Testwege: Weiden 9,8 → 10 % (Brücke über Feldweg und Stichstraße zwischen zwei Testwegen)
- Abgleich-Version 16

## 27.11.2026: Monatsrückblick ohne Schraffur, näher dran, Zahl in einer Zeile
- Michi: Beim Monatsrückblick keine Schraffur, näher heranzoomen (man sah nichts), die gelb markierte Kilometerzahl stimmte nicht
- Schraffur und Feinschraffur der Viertel sind ausgeblendet, solange ein Zeitraum läuft und seine Zahlen stehen; nach „Fertig“ wieder da
- Ausschnitt: die mittleren 90 % aller Punkte statt aller (eine lange Fahrt in die Stadt zoomt nicht mehr den ganzen Monat heraus)
- Zahl: „26,1 km“ brach um, die Markierung saß falsch. Jetzt eine Zeile, Schrift passt sich der Breite an
- Offen: „neu gesehen“ zählt Straßen (Doppelfahrbahnen halb) und Fußwege voll; die Prozente zählen nur Straßen. Falls Michi das meinte: auf nur Straßen umstellen

## 27.11.2026: Polaroid größer, Hintergrund verschwommen, „Fertig“, Punkt bleibt im Bild, Linie gerade
- Michi: Polaroid größer, Hintergrund mehr verschwimmen, klare Möglichkeit zum Schließen; beim Rad lief der Punkt aus dem Bild; die Linie wackelt, lieber „lang gezogen“
- Polaroid bis 460 px breit (94 % der Breite). Um das Bildfenster herum vier Flächen mit Weichzeichner und leichter Abdunklung (das Fenster selbst bleibt scharf). Die Kartenknöpfe sind ausgeblendet, solange es offen ist (man sah sie durchs Fenster)
- Schließen: Nach dem letzten Bild erscheint unten ein großer Knopf „Fertig“ (Platz ist immer reserviert, das Bild springt nicht). Weiterhin X oben und Tipp neben das Bild. Kein automatisches Schließen, damit man das Ergebnis in Ruhe ansehen kann
- Punkt im Bild: Die Kamera folgt sofort, wenn der Punkt näher als 40 px an den Rand kommt
- Linie: nach Glätten und Einrasten werden Punkte weggelassen, die weniger als 3 m neben einer Geraden liegen (Douglas–Peucker, `vereinfachen`, 3 Tests); Stellen, an denen „gefahren“ wechselt, bleiben
- Zeitreise-Test war wieder von der Uhrzeit abhängig (erster Weg um Mitternacht); er nimmt jetzt den ersten Tag aus der App

## 26.11.2026: Überwege nicht mehr zeichnen
- Michi: Ja zum Vorschlag, Fußgänger-Überwege nicht mehr gelb zu zeichnen
- OpenMapTiles kennzeichnet footway=crossing nicht; erkannt wird ein Überweg an der Form: ein Fußweg von höchstens 50 m (breite Überwege queren zwei Fahrbahnen und Gleise), der eine Straße kreuzt. Seine Linie bleibt intern in der Liste (alle anderen Stück-Kennungen bleiben gleich), nur seine Stücke entfallen. Zählt ohnehin nicht (Fußwege zählen nicht), es geht nur ums Bild
- Mit Michis Daten (nur lesend): 10 Stücke weniger, u. a. der lange Überweg an der Haltestelle Bahnstraße/Aachener Straße. Die kurzen Wege auf dem Bahnsteig bleiben. 3 Tests. Abgleich-Version 15

## 26.11.2026: Stummel-Regel nachgebessert (Ecken waren weg)
- Michi schickte Bilder: Lücken an den Ecken Moltkestraße/Brauweilerstraße (Lövenich), Zickzack an der Aachener Straße (Haltestelle Bahnstraße), Feldstücke in Frechen
- Ursache der Lücken (mein Fehler vom 25.11.): Straßen sind in Stücke von etwa 25 m geteilt, die nicht an Kreuzungen enden. Biegt man ab, ragt das Eckstück ein paar Meter über die Kreuzung; die Stummel-Regel nahm es heraus, wenn das GPS die Ecke abkürzte. Mit Michis Daten (nur lesend, Stand 24.11.) waren das gut 60 Stücke, viele echt
- Neu: Ein Stück, das an einem Ende gerade (unter 35°) in ein gelbes Stück übergeht, ist nie ein Stummel (Eckstücke, letztes Stück eines Wegs). Mit Michis Daten: nur noch 19 Stücke raus (fast alles einzelne Fußwegstücke abseits), 46 Stücke wieder gelb. 2 Tests dazu. Abgleich-Version 14
- Zickzack an der Aachener Straße und Feldstücke in Frechen: dort lag das GPS wirklich (3–9 m), es sind sehr kurze Stücke von Überwegen und Kreuzungsteilen. Bleiben vorerst; Idee: Überwege (footway=crossing) gar nicht zeichnen
- Testwege wieder 9,8 % (die Schleife über der Aachener Straße bleibt: ihre Stücke gehen gerade ineinander über)

## 26.11.2026: Polaroid noch schneller
- Michi: „Der Rückblick kann noch bissl schneller.“ Polaroid jetzt dreifach statt doppelt (neue Straßen 270 m/s, 1 km in knapp 4 s), höchstens 15 s je Bild, Blick von oben 0,3 s, Flüge etwas kürzer, Pause zwischen Bildern 1 s

## 25.11.2026: Stummel an Kreuzungen raus
- Michi schickte Bilder mit kleinen gelben Kreuzen, Stummeln und Zickzack-Stücken an Kreuzungen (Rudolf-Harbig-Weg, Kantstraße, Aachener Straße/Bunzlauer Straße, Schützenweg, Frechen, Stadtwald)
- Ursache: Die Regeln, die nach dem Abgleich Ecken, kurze Lücken und die zweite Fahrbahn auffüllen, nehmen an Kreuzungen manchmal ein paar Meter der Querstraße mit
- Neu als letzter Schritt (`stummelEntfernen`): Ein gelbes Stück bis 30 m, dessen eines Ende an kein anderes gelbes Stück anschließt (3 m), zählt nur, wenn ein GPS-Punkt (zu Fuß/Rad) höchstens 15 m an dieses Ende herankam. 5 Tests
- Geprüft an den Testwegen (Bilder vorher/nachher): herausgenommen wurden nur Stummel (Schleife über der Aachener Straße, Zipfel über Kreuzungen hinaus); Weiden dort 9,8 → 9,5 %. Abgleich-Version 13: das iPhone rechnet einmal neu (etwa 2–3 Minuten)
- Nicht erfasst: längere Stücke der zweiten Fahrbahn neben großen Straßen (über 30 m), z. B. in Frechen

## 25.11.2026: Wege schöner zeichnen (A: glätten, C: einrasten)
- Michi: Wege smoother und „mehr vorhersagend“ zeichnen, nicht 100 % auf GPS verlassen. Vier Wege vorgeschlagen (A glätten, B einrasten, C Mischung, D fremder Dienst); Michi wählte A und C. D (z. B. Mapbox) abgelehnt: Standorte an Dritte, Kosten, Abgleich soll auf dem Gerät laufen
- Gilt nur fürs Zeichnen (Stiftlinie im Rückblick, Polaroid, Zeitraum, Live-Spur), am Zählen ändert sich nichts
- A (`glaetten`): einzelne GPS-Sprünge hin und zurück raus, dann gewichtetes Mittel der Nachbarn innerhalb von etwa 9 m entlang des Wegs (Gauß); Anfang und Ende bleiben, Punktzahl bleibt (damit „gefahren“ je Punkt weiter passt). 5 Tests
- C1 (`aufStrassen`, `einraster`): Liegt der Weg in Richtung einer gesehenen Straße (höchstens 35° Winkel) und näher als 10 m, wird er auf die Straßenmitte gezogen; bis 20 m anteilig, weiter weg (Park, Platz, Feld) und bei Autofahrten nicht. Ein- und Ausblenden über zwei Punkte, damit nichts springt. Straßen einmal in ein Raster sortiert (schnell auch mit einem Jahr Daten). 5 Tests
- C2 (saubere Ecken): Wechselt der Weg von einer Straße auf eine andere (nicht parallel, Kreuzung höchstens 30 m entfernt, höchstens 4 Punkte dazwischen), läuft die Linie genau über den Kreuzungspunkt statt die Ecke abzuschneiden. Die Richtung wird dafür getrennt für das Stück davor und danach geprüft. Punktzahl bleibt. 2 Tests
- Bewusst nicht gebaut: Lücken über noch nie gegangene Straßen „routen“ (bräuchte das ganze Straßennetz auf dem Gerät und könnte Wege erfinden)

## 25.11.2026: Logo beim Öffnen länger
- Michi: „Beim Öffnen bitte bissl länger das Logo zeigen.“ Das Startbild (Symbol und Schriftzug) lag bisher in der App-Fläche und verschwand, sobald die App startete. Jetzt liegt es darüber, bleibt mindestens 1,6 s ab Start und blendet in 0,35 s aus; die Karte lädt darunter schon (keine verlorene Zeit). Oberflächentest dazu

## 25.11.2026: Polaroid schneller
- Michi: „Sieht cool aus, könnte aber schneller sein.“ Im Polaroid jetzt doppelt so schnell (neue Straßen 180 m/s, 1 km in gut 5 s), etwas höher (Zoom 14,4), höchstens 20 s je Bild, Blick von oben 0,5 s, Flüge 40 % kürzer, Pause zwischen Bildern 1,5 s statt 2,5 s. Die große Drohne bleibt unverändert
- Kern: `planeDrohne` mit `tempoFaktor`, 8 Tests

## 25.11.2026: Polaroid auch unter Rückblicke, Meter insgesamt und neu
- Michi: Das Polaroid auch im Menüpunkt Rückblicke, und überall zeigen, wie viel insgesamt und wie viel neu
- Tipp auf einen Tag unter Rückblicke öffnet jetzt das Polaroid (ein Bild je Weg; neu nur bis Mitternacht des Tages). Mit Schalter „Rückblick als Polaroid“ aus läuft der Tag wie bisher auf der großen Karte
- Polaroid-Rand: Datum, darunter „8:10 · Rad“ (bei Tagen „3 Wege“), darunter groß „1,3 km unterwegs“ und „+823 m neu“ (zählt beim Zeichnen hoch)
- Tageszeile unter Rückblicke: „5 Wege · 9,9 km · 8,5 km neu“ (vorher ohne Gesamtstrecke)

## 25.11.2026: Rückblick als Polaroid beim Öffnen
- Michi: Beim Öffnen soll ein Polaroid aufpoppen, in dem die Wege abgefahren werden, darunter das Datum; durch mehrere Tage oder die Stationen eines Tages skippen
- Fünf Fragen geklärt: Rahmen fliegt auf die Karte, darin läuft der Rückblick; mehrere Tage = ein Bild je Tag, ältester zuerst, automatisch weiter (2,5 s Pause); ein Tag = ein Bild je Weg; ersetzt den bisherigen Rückblick beim Öffnen (Schalter in Einstellungen → Stifte, aus = wie bisher auf der großen Karte); unten Datum, darunter „8:10 Rad · 3,2 km · +340 m neu“ (bei Tagen „3 Wege · 12,4 km · …“)
- Technisch: kein zweiter Kartenausschnitt (wäre auf dem iPhone schwer), sondern ein Rahmen über der großen Karte, außen abgedunkelt; die schwebende Drohne spielt nur im Bildfeld (Zoom 14,6). Am Ende eines Bildes bleiben Weg und Gelb stehen, ganz im Bild. Neu ist, was zwischen Beginn dieses Bildes und Beginn des nächsten zuerst gegangen wurde. Bewegung reduziert: gleich das fertige Bild
- Art des Wegs: mehr als die Hälfte gefahren = Auto, über 9 km/h = Rad, sonst zu Fuß
- Behoben: Die Karte merkte sich einen Rand unten (Blatt); dadurch saß der Stift bei der Drohne zu hoch. Die Drohne setzt den Rand zu Beginn auf null
- Kern: `polaroidStationen`, `wegArt`, 4 Tests; Oberflächentest „Polaroid beim Öffnen“

## 25.11.2026: Drohne neu gedacht: ruhig schweben statt verfolgen
- Michi: „Die Drohne fliegt viel zu schnell, man kommt nicht hinterher, viel zu hektisch. Lieber ganz normal drüber schweben, etwas weiter raus, Straßen noch gut lesbar, gute Übersicht, wo man überall war.“
- Ursache der Hektik war weniger der Stift als die Kamera: Sie klebte am Stift, zoomte ständig zwischen 13,5 und 16,5 und schnitt hart
- Neu: eine feste Höhe (Zoom 15, iPhone-Breite rund 600 m, Straßennamen lesbar). Die Kamera steht still, solange der Stift in einer ruhigen Zone in der Bildmitte ist (20 % der freien Fläche), und gleitet erst dann sanft nach (Zeitkonstante 0,9 s). Keine Zoomwechsel mehr während des Zeichnens
- Tempo: neue Straßen 90 m/s (rund 60 Pixel/s, 1 km in 11 s), bekannte 140 m/s. Autofahrten, ausgelassene Stücke und der Weg zum nächsten Weg sind ein ruhiger Flug (1 bis 2,4 s), der Stift wartet so lange
- Obergrenze 40 s (ohne Flüge): bekannte Strecken höchstens doppelt so schnell, sonst weggelassen; erst dann wird Neues schneller, dafür geht die Kamera etwas höher (bis Zoom 14,2), damit das Tempo auf dem Bildschirm ruhig bleibt
- Kern: `planeDrohne` angepasst, 7 Tests

## 25.11.2026: Drohnenflug langsamer (Tempo nach Bildschirm)
- Michi: „Drohnenflug viel zu schnell.“ Nachgerechnet mit seinen Tagen (nur lesend): 22.11. 14,8 km zu Fuß/Rad (8,0 neu), 23.11. 7,2 km (1,0 neu), 24.11. 1,0 km und 13,4 km Auto. Bisher wurde alles in höchstens 15 s gepresst, am 23.11. fast 1 km pro Sekunde
- Neu: festes Tempo je Art, auf den Bildschirm bezogen: neue Straße bei Zoom 16,5 rund 150 Pixel/s (80 m/s, 1 km in gut 12 s), bekannte Strecke bei Zoom 15 rund 400 Pixel/s (600 m/s), Autofahrt bei Zoom 13,5 rund 500 Pixel/s (2,1 km/s). Kurze Tage bleiben kurz (kein Strecken mehr)
- Obergrenze 30 s: Zuerst werden bekannte Strecken und Autofahrten schneller (höchstens dreifach), reicht das nicht, werden sie weggelassen (harter Schnitt, Wege ohne Neues fallen weg); erst danach wird auch Neues schneller (Tage mit sehr viel Neuem wie der 22.11.)
- Behoben, gefunden durch die Oberflächentests: Der Tipp zum Überspringen wählte zusätzlich das Viertel unter dem Finger. Während des Rückblicks und 0,7 s danach nimmt die Karte keine Tipps an (`karte/tippSperre.ts`). Zeitreise-Test war von der Uhrzeit abhängig (vor 10 Uhr ein Tag mehr), jetzt nicht mehr
- Kern: `planeDrohne` neu, 7 Tests
- Panne: Die Version wurde veröffentlicht, obwohl nach einer letzten kleinen Änderung ein Oberflächentest rot war (der Befehl hatte das Testergebnis nicht ausgewertet); die GitHub-Prüfung schlug fehl. Ursache: Die Zeitgrenze im Test stammte noch aus F1 (20 s), die Drohne darf bis zu 30 s plus Überblick und Flüge brauchen. Test angepasst, volle Prüfung grün, neu veröffentlicht

## 24.11.2026: Rückblick als Drohnenflug (zweite Variante) mit Anzeige oben
- Michi: Der Rückblick beim Öffnen fährt teils langsam hinterher und ist teils zu weit herausgezoomt; lieber näher und je nach Strecke schneller. Drei Vorschläge gemacht (A immer nah, B nur das Neue, C Drohne); Michi wählte C zum Ausprobieren, dazu Ideen 1 (Straßenname), 2 (Zähler), 5 (komplette Straße)
- Drohne (`karte/drohne.ts`, Kern `drohne.ts` mit 5 Tests): je Gegend (Wege innerhalb etwa 40 km) zuerst ein Überblick über alle ihre Wege des Tages (höchstens Zoom 14), dann gleitet die Kamera hinunter. Zoom nach Art des Stücks an der Stiftspitze: neue Straße 17, bekannte 15,6, Autofahrt 13,6, Flug zum nächsten Weg 14,8; der Zoom gleitet (0,65 s), die Position folgt eng (0,22 s), Spitze leicht vor der Mitte. Tempo: Neues 90 m/s, Bekanntes sechsfach, Auto 25-fach, alles zusammen auf 5 s plus 3 s je neuem km gebracht (höchstens 15 s). Neue Gegend (Köln, dann Freising): harter Schnitt zum Überblick. Tipp überspringt, Gedrückthalten dreifach. „Bewegung reduzieren“: die ruhige Variante
- Einstellungen → Stifte: Schalter „Rückblick als Drohnenflug“ (zum Ausprobieren an); aus = die ruhige Variante aus F1
- Oben während des Rückblicks: „+340 m neu“ zählt mit; darunter kurz „Neu: Straßenname“ beim Gelbwerden, „Komplett: Straßenname“ (Textmarker) wenn das letzte fehlende Stück einer Straße dazukommt. Namen liefert der Hintergrund (`namen`). Gilt für beide Varianten
- Nicht umgesetzt aus Idee 2: Die Prozentzahl im Blatt steigt weiter erst am Ende (wie bisher)

## 24.11.2026: Gespeicherte Ergebnisse passen nach einem Karten-Update nicht mehr (behoben)
- Michi (Bilder Ludwig-Jahn-Straße, Hans-Willy-Mertens-Straße, Aachener Straße): Wo er war, fehlte Gelb; dafür kurze gelbe Bruchstücke. Mit seinen Punkten nachgerechnet (nur lesend) wurden beide Straßen vollständig gelb, auch mit älteren Ständen der App
- Ursache: Die App speichert je Weg nur Kennungen („Kachel:Linie:Stück“). Sie gelten nur für eine Version der Kartendaten. OpenFreeMap hat am 22.11. neue Daten veröffentlicht (`20261122_124456_pt`, vorher `20261115_080022_pt`); in der Kachel um Weiden bezeichnen danach 1.051 von 2.274 Kennungen eine andere Straße (Beispiel: `417:4` war ein Stück der Römerstraße, ist jetzt eines der Hans-Willy-Mertens-Straße). Gespeicherte Ergebnisse zeigten so auf falsche Stücke. Das passiert bei jedem Update (etwa wöchentlich)
- Behoben: Der Gültigkeits-Schlüssel jedes gespeicherten Ergebnisses enthält die Version der Kartendaten (aus der Kachel-Adresse). Nach einem Update rechnet der Hintergrund alle Wege einmal neu (mit einem Jahr Daten rund 2,5 Minuten im Hintergrund, die App bleibt bedienbar). Eigene Aufnahmen: Der Hintergrund prüft den Schlüssel selbst; passt er nicht, schickt die Seite die Punkte nach
- Ausnahmen („Hier komme ich nicht hin“) werden ab jetzt mit der Mitte ihres Stücks gespeichert und nach einem Update am Ort wiedergefunden (bis 3 m). Michis Konto hatte keine Ausnahmen, es ging nichts verloren
- Kern: `kartenstand.ts` (5 Tests). Oberflächentest `e2e/kartenstand.spec.ts` (neue Server-Option `kartenStand` spielt ein Karten-Update nach)

## 24.11.2026: Lücken in Autofahrten und nach Pausen nachzeichnen
- Michi (Bild Moltkestraße/Aachener Straße): „Hier war ich mit dem Auto unterwegs“, die blaue Kuli-Linie hatte eine Lücke. Mit seinen Punkten nachgestellt (nur lesend): 17:44 Uhr am Parkplatz, danach 4,5 Minuten keine Punkte (Overland „Pause + Geofence 100 m“), 17:48 Uhr 210 m weiter. Außerdem liegen im Auto die Punkte oft 150–300 m auseinander, Lücken füllte die App bisher nur für Gehen und Rad
- Neu, nur für die Kuli-Linie (zählt nie): Lücken in Fahrten werden bis 400 m entlang des kürzesten Wegs nachgezeichnet; zwei Fahrbahnen nebeneinander lassen die Lücke nicht mehr offen, und es werden alle Straßenpunkte bis 25 m um beide Punkte probiert (die Fahrbahnen der Moltkestraße sind in den Kartendaten nicht verbunden)
- Neu für alle Abschnitte: Ein Abschnitt beginnt beim letzten Punkt vor einer Pause (höchstens 10 Minuten davor), damit das Stück bis zum Aufwachen des GPS nachgezeichnet werden kann. Für Gehen und Rad gelten weiter die strengen Regeln (bis 150 m, nur eindeutig)
- Mit Michis letzten fünf Tagen: Kuli-Linie 12,1 → 14,4 km (Aachener Straße +2,1 km, Moltkestraße unter der Bahnbrücke +143 m), gelbe Straße 14.641 → 14.666 m (+25 m vom Losgehen nach einer Pause)
- Am selben Tag geklärt: Die blauen Linien sind Michis Kuli (in den Einstellungen auf Blau), also Autofahrten; richtig erkannt (bis 61 km/h, iPhone meldet „Auto“). Seine Radfahrt am Morgen über die Ludwig-Jahn-Straße wird beim Nachrechnen gelb; auf dem iPhone fehlte sie, Ursache offen (Bitte an Michi: App neu öffnen, sonst Bild der Abschnitte des Wegs von 7:56 Uhr)
- `ABGLEICH_VERSION` 12. Kern: `folgenDerArt`, Option `alleNahen` in `nachzeichnen` (Tests)

## 23.11.2026: Zeitreise auch herausgezoomt
- Michi wählte aus den Verbesserungen Punkt 4: Herausgezoomt zeigten Schraffur und Prozente unter den Viertelnamen während der Zeitreise den heutigen Stand
- Neu: Beim Öffnen der Zeitreise rechnet der Hintergrund einmal je Gebiet (alle Ebenen), welche Straßenmeter wann zum ersten Mal gegangen wurden (`zeitleisten`). Beim Ziehen liest die Seite daraus die Prozente aller Gebiete für den gewählten Tag ab, ohne neu zu rechnen; Schraffur-Stufe und Zahl unter dem Namen folgen dem Schieber
- Oberflächentest `zeitreise.spec.ts` erweitert: am ersten Tag steht unter „Weiden“ nicht 9,8 %, am letzten wieder 9,8 %

## 23.11.2026: Öffnen am letzten Standort
- Michi: Beim Öffnen sprang die App zu einem anderen Ort (dem zuletzt gewählten), statt dort anzufangen, wo er zuletzt war
- Neu: Die App merkt sich den zuletzt bekannten eigenen Standort (`localStorage streifzug.letzterOrt`): den neuesten Overland-Punkt (beim Abfragen des Overland-Zustands) und den Standort-Knopf. Beim Öffnen startet die Karte dort (Zoom 15, über dem halben Blatt), das Blatt zeigt das Viertel an diesem Punkt; kein Sprung zum zuletzt gewählten Ort
- Kommt in den ersten 15 s nach dem Öffnen ein neuerer Overland-Punkt woanders an, rückt die Karte einmal dorthin (ohne Animation), solange Michi noch nichts selbst gewählt hat
- Liegt der letzte Standort in keinem Ort, gilt wie bisher das zuletzt gewählte Viertel (ohne Sprung)
- Oberflächentest `e2e/start-ort.spec.ts`: zuletzt gewählt Lerchenfeld (Freising), zuletzt in Weiden → App öffnet in Weiden

## 23.11.2026: GPS-Zappeln im Haus ist ein Halt
- Michi: Am Anfang und wenn er in ein Haus geht, zeichnet der Rückblick „zack, zack, zack“ viele kleine Linien; im Haus braucht er keine Daten. Statt der alten Zuhause-Zone (löschte Punkte auf dem Server, am 22.11. abgeschafft) eine Regel für jedes Haus, ohne Löschen: Bleiben alle Punkte 2,5 Minuten lang in einer Box von 100 m, ist das ein Halt. Darin zählen nur Punkte, die hin und her springen (gerade Strecke über fünf Punkte < 60 % des Wegs); Ankommen und Losgehen laufen in eine Richtung und bleiben Weg, damit die eigene Straße vor der Haustür gelb werden kann
- Halte werden im Rückblick (auch Zeitraum und Tag) nicht gezeichnet und machen keine Straße gelb. Rohdaten bleiben unverändert
- Geprüft mit Michis Overland-Punkten der letzten drei Tage (nur lesend): Punkte in Bewegung 1.983 → 1.101, gezählte Straße 11.777 → 11.552 m (−225 m, sehr wahrscheinlich falsches Gelb durch Zappeln rund ums Haus), Wege unverändert 8.103 m
- Grenze: Sehr langsames Gehen unter etwa 0,7 m/s über mehr als 2,5 Minuten auf engem Raum (Spielplatz) kann als Halt gelten
- `ABGLEICH_VERSION` 11: alle Wege werden einmal neu eingerechnet. Kern: Tests in `legs.test.ts` und `nachfahren.test.ts`
- Aufgeräumt: `apps/web/src/zz-tmp.ts` (Prüfskript aus F4) war versehentlich im Repo, entfernt

## 23.11.2026: Umkreis 20 km um Weiden aufgenommen (Stufe 2)
- Michi: „Umkreis 20 km um mein Zuhause.“ 18 neue Orte, alle Gemeinden ganz oder teilweise im Umkreis: Frechen, Pulheim, Hürth, Kerpen, Bergheim, Brühl, Erftstadt, Wesseling, Leverkusen, Dormagen, Rommerskirchen, Elsdorf, Bedburg, Monheim am Rhein, Langenfeld (Rheinland), Bergisch Gladbach, Niederkassel, Weilerswist. Zusammen 23 Orte
- Straßen-km plausibel (2,5–5 km je 1.000 Einwohner:innen), z. B. Frechen 199,6 km, Hürth 219,1 km, Leverkusen 482,5 km, Bergisch Gladbach 410,9 km
- Viertel: Leverkusen 3 Stadtbezirke und 13 Stadtteile (wie offiziell); Hürth 9, Erftstadt 10, Dormagen 15, Pulheim 3, Kerpen 4, Wesseling 4+4, Niederkassel 6, Weilerswist 4, Rommerskirchen 5. Ohne Viertel (OpenStreetMap kennt keine Grenzen, der Ort zählt als Ganzes): Frechen, Bergheim, Elsdorf, Bedburg, Monheim, Langenfeld; Brühl und Bergisch Gladbach nur ein Teilgebiet
- Korrigiert: „Langenfeld“ traf zuerst das bayerische Dorf (1.026 Einwohner:innen), ersetzt durch Langenfeld (Rheinland); Leverkusen als Gemeinde nicht gefunden, als kreisfreie Stadt aufgenommen (`--ebene county`)
- Dank E4 lädt die App nur Orte, die im Blick sind oder wo Wege liegen. Oberflächentests angepasst (Frechen ist Nachbar von Weiden und kommt beim Start mit; ein Testweg quert die Grenze nach Frechen; Hürth ist jetzt vorhanden)

## 23.11.2026: Ort hinzufügen (vorab vormerken)
- Michi: Im Menü einen Ort schon vorab anlegen können. Neu am Ende von Pass → Orte: „Ort hinzufügen“ mit Suchfeld; beim Tippen Vorschläge (nur Städte, Gemeinden, Dörfer, mit Bundesland und Land). Tipp auf einen Vorschlag merkt ihn in `region_wishes` vor (gleiche Liste wie die gegangenen Orte ohne Daten); er steht dann unter „Wird vorbereitet · vorgemerkt“. Ist der Ort schon da, öffnet er sich stattdessen
- Suche: Photon von komoot (`photon.komoot.io`, OpenStreetMap-Daten, kostenlos), direkt vom iPhone. Dafür in `_headers` (Sicherheitsregel) freigegeben. Geschickt wird nur der getippte Ortsname. Aus der Claude-Umgebung ist der Dienst gesperrt; im Oberflächentest wird er ersetzt
- Aufgenommen wird ein vorgemerkter Ort weiter in einer Claude-Sitzung (`npm run region`, zu Beginn jeder Sitzung die Wunschliste prüfen). Ohne Claude ginge es nur mit einem automatischen Lauf auf GitHub (Vorschlag an Michi, noch nicht gebaut)
- Oberflächentest `e2e/ort-hinzufuegen.spec.ts`: suchen (Straßen werden ausgefiltert), vormerken, vorhandener Ort öffnet sich

## 23.11.2026: Reisen ab 50 km
- Michi: „Wenn es 50 Kilometer von zu Hause ist, dann mindestens eine Nacht weg.“ Schwelle von 100 auf 50 km gesenkt, eine Nacht bleibt (`REISE_RADIUS_KM`). Test: Aachen über eine Nacht ist eine Reise, Bonn nicht

## 22.11.2026: Tempo nach Etappe F (Messung mit einem Jahr Daten)
- Gleiche Messung wie E3 (`MESSEN=1 npx playwright test e2e/tempo.spec.ts`, 1.088 Wege, 384.818 Punkte, CPU vierfach gebremst), jetzt mit kompletten Straßen, feinen Übersichtslinien, Reisen und `ABGLEICH_VERSION` 10
- Öffnen: Zahl nach 0,07 s, Plan nach 0,7 s (E3: 0,9 s), Gelb nach 1,5 s (E3: unter 1 s), alles fertig nach 3,1 s. Ziel „Plan mit letztem Stand unter 2 s“ erreicht
- Neuer Tag (3 Wege) eingerechnet 0,9 s nach dem Öffnen (E3: 1,0–1,2 s)
- Komplette Straßen kommen 4,1 s nach dem Ergebnis (59 Straßen), der Plan wartet nicht darauf
- Alles neu rechnen (erster Start, neue `ABGLEICH_VERSION`): 153 s (E3: 105 s), mehr Stücke durch Wirtschaftswege und Zufahrten; läuft im Hintergrund mit Fortschritt
- Speicher der Seite 49 MB (E3: 17–34 MB), gespeicherter Stand 1,1 Mio. Zeichen, Lesen 0,7 s. Für später, falls es eng wird: Übersichtslinien und Stück-Kennungen der kompletten Straßen kleiner speichern

## 22.11.2026: F6 Reisen
- Regel (Vorschlag aus dem Plan, **[ANNAHME]**, Michi legt die Schwellen fest; Werte in `packages/core/src/reisen.ts`): Eine Reise sind aufeinanderfolgende Wege mehr als 100 km von Zuhause, zwischen erstem und letztem liegt mindestens eine Nacht (anderer Kalendertag). Sie endet mit dem ersten Weg zurück im Umkreis; eine laufende Reise zählt schon. Zuhause = der Ort mit den meisten Metern (Mitte seiner Box). Je Weg zählt sein mittlerer Punkt
- Name: ein Ort → sein Name; zwei → „A und B“; mehr in einem Land → das Land; sonst „A, B und weitere“. Orte: Ort mit Daten (Box) oder der nächste „wird vorbereitet“-Ort bis 25 km. Umbenennen im Blatt („Umbenennen“, einfache Eingabe), gespeichert auf dem Gerät (`streifzug.reisen-namen`, noch nicht im Konto)
- Orte-Seite: Gruppe „Reisen“ nach „Weitere Orte“: Name, Zeitraum, Anzahl Orte, km. Tipp: Pass zu, Plan zeigt alle Wege der Reise; im Blatt (auch klein sichtbar) „Umbenennen“ und „Rückblick dieser Reise“ (spielt den Zeitraum wie F2 ab, mit dem Reisenamen als Titel)
- Der Kopf des Blatts zeigt dabei weiter das gewählte Viertel (eine Reise ist kein Gebiet)
- Reisen vor dem 19.11.2026 gibt es nur über importierte Wege (wie im Plan)
- Kern: `reisen.ts` (6 Tests). Oberflächentest `e2e/reisen.spec.ts` mit neuer Server-Option `kopien` (Freising gestern und heute)

## 22.11.2026: F5 Deutschland-Blick
- Weit herausgezoomt (unter Zoom 8,5) keine Viertel-Flächen, Grenzen und Schraffur mehr; stattdessen alle Wege als feine Linien (Gelb zu Fuß und Rad, Rot gefahren) und je Ort mit Wegen ein Punkt mit Namen (Mitte seiner Box). Tipp auf den Punkt öffnet den Ort (wie in Orte)
- Abweichung: Grenze 8,5 statt 9, weil ganz Köln über dem halben Blatt auf dem iPhone bei Zoom 8,8 steht und sonst ohne Viertel wäre (ein Oberflächentest hat das gefunden)
- Die feinen Linien entstehen einmal je Rechnung im Hintergrund aus den gesehenen Stücken: Enden auf ein Raster von etwa 100 m gerundet, jede Strecke einmal (Kern `ueberblick.ts`, 3 Tests); sie werden mit dem Stand auf dem Gerät gespeichert
- Für Oberflächentests ist die Karte im automatisierten Test-Browser als `window.__karte` erreichbar (nur wenn `navigator.webdriver` gesetzt ist)
- Oberflächentest `e2e/ueberblick.spec.ts`: Zoom 8 über Köln zeigt die feinen Linien, keine Viertel-Ebene; Tipp auf den Punkt öffnet Köln

## 22.11.2026: F4 Straße komplett
- Regel: Eine benannte Straße ist in einem Ort komplett, wenn alle ihre zählenden Stücke dort gegangen sind; Stücke mit „Hier komme ich nicht hin“ fallen heraus. Gleicher Name in zwei Orten = zwei Straßen. Datum: der Tag, an dem das letzte fehlende Stück dazukam. Name je Stück: nächste benannte Linie der Karte (bis 15 m), Ort: das Stück liegt in der Grenze des Ortes. Nur zählende Straßen; Zufahrten und Wege gehören nicht dazu (Beispiel Testdaten: Erkelenzhofweg, benannter Teil rund 150 m)
- Geht eine Straße in Kacheln weiter, die noch nicht geladen sind, lädt der Hintergrund sie nach (höchstens 60 je Rechnung); bleibt sie unklar, zählt sie nicht als komplett. Name und Ort je Stück bleiben im Hintergrund gespeichert
- Die Rechnung läuft nach dem Ergebnis und kommt als eigene Nachricht, der Plan wartet nicht darauf
- Plan: Name der kompletten Straße mit Textmarker unterlegt (ab Zoom 14); lange Straßen (ab 250 m) entlang der Linie, kurze waagerecht in ihrer Mitte; der normale Kartenname derselben Straße wird ausgeblendet
- Viertel bei 100 %: feine Schraffur, auch nah dran (ab Zoom 12)
- Etikett: „komplett seit 22. Nov. 2026“
- Damit zählt jetzt auch der Stempel „Straßen komplett“ (10, 50, 100, 250, 500) und der Zeitraum-Rückblick zeigt die dritte Zahl „komplette Straßen“ (F2 nachgetragen)
- Kern: `komplett.ts` (kompletteStrassen, randNachbarn, linienVerbinden; 10 Tests). Oberflächentest `e2e/komplett.spec.ts`: Tipp auf den Erkelenzhofweg zeigt „komplett seit“

## 22.11.2026: F2 „Dein November“ und die Kacheln
- Rückblicke: oben drei Kacheln (Diese Woche ab Montag, laufender Monat, laufendes Jahr) mit den neuen Kilometern; vergangene Monate mit Neuem als Zeilen zwischen den Tagen („Oktober 2026 · 2,4 km neu“), jeweils vor ihren Tagen, ältere Monate am Ende
- Tipp spielt den Zeitraum ab: Blatt weg, oben läuft das Datum des Wegs mit; je Gegend (Wege über etwa 40 km auseinander) ein eigener Abschnitt mit allen Wegen der Gegend im Bild (höchstens Zoom 15); darin alle Wege in zeitlicher Reihenfolge mit schmalem Textmarker-Strich; Neues des Zeitraums wird im selben Takt gelb. Etwa 10 s: die Zeit wird nach Länge verteilt, kurze Zeiträume werden auf 10 s gestreckt. Tipp auf den Plan beendet
- Am Ende: alles Neue des Zeitraums gelb, Bild auf die Gegend mit den meisten Wegen, darunter „neu gesehen“ (km) und „neue Stempel“ (im Zeitraum gestempelt), „Fertig“
- Abweichung: Die dritte Zahl „komplette Straßen“ fehlt noch, die App zählt komplette Straßen erst mit F4; sie kommt dort dazu
- Erste 7 Tage eines Monats: Im Blatt steht „Dein Oktober ist fertig · Abspielen“, wenn der Vormonat Neues hat; nach dem Abspielen nicht mehr (`localStorage streifzug.monat-gesehen`). Kein automatischer Start, kein Video
- Kern: `zeitraum.ts` (Woche, Monat, Jahr, Vormonat, Monate zurück; 5 Tests), `planeNachfahren` mit wählbaren Mindestzeiten
- Oberflächentest `e2e/zeitraum.spec.ts`: drei Kacheln, Monatszeile, Jahr abspielen, Zahlen, „Fertig“. Die Zeile im Blatt hängt vom Datum ab und ist nicht im Oberflächentest

## 22.11.2026: F1 Rückblick näher heran, nachfahren
- Jeder Weg einzeln, in zeitlicher Reihenfolge, alle Wege seit dem letzten Besuch (auch ohne Neues), harter Schnitt dazwischen
- Bildausschnitt: Passt der Weg bei Zoom 15,5 über dem Blatt aufs Bild, steht die Karte still (eingepasst, höchstens Zoom 17). Sonst fährt sie mit: Zoom 16, Norden oben, Strichspitze bei 40 % vom hinteren Rand; Richtung aus 40 m hinter bis 80 m vor der Spitze, Bewegung geglättet (keine Rucke an Ecken)
- Strich: dünne Tintenlinie (2 px) wächst mit der Spitze und läuft sichtbar über schon gelbe Straßen; Neues wird im selben Takt gelb. Autofahrten: rote Kuli-Linie, achtfach so schnell, Karte auf die ganze Fahrt herausgezoomt, kein Mitfahren. Welche Punkte gefahren sind, kommt aus der Abschnitt-Erkennung (mit Michis Korrekturen)
- Tempo gleichmäßig (150 m/s, etwa 200 Pixel je Sekunde bei Zoom 16), höchstens 20 s zusammen; mindestens 2 s je Weg mit Neuem, 1 s ohne. Passen nicht einmal die Mindestzeiten in 20 s (über 10 Wege), werden sie anteilig gekürzt (Kern `nachfahren.ts`, 9 Tests)
- Bedienung: Tipp überspringt alles, Gedrückthalten spielt dreifach schnell. Die Karte lässt sich währenddessen nicht verschieben
- „Bewegung reduzieren“: kein Mitfahren, kein Wachsen, je Weg eine Sekunde der Endstand
- Abweichung: Am Ende zoomt die Karte auf das gewählte Viertel (dessen Zahl hochzählt), nicht auf das Viertel mit dem meisten Neuen
- Die alte gelbe Leuchtspur ist entfernt
- Oberflächentest: Rückblick läuft ohne Tipp durch und endet mit dem normalen Stand (9,8 %)

## 22.11.2026: F3 Zeitreise
- Rückblicke hat oben die Zeile „Zeitreise“. Ein Tipp schließt den Pass; statt des Blatts steht unten eine Leiste: Viertel, Datum, Prozent, Schieber vom ersten Tag mit Gelb bis heute, „Fertig“
- Der Plan zeigt nur Gelb, das bis zum Ende des gewählten Tages zum ersten Mal gegangen wurde (gespeichertes erstes Datum je Stück). Die rote Kuli-Linie ist während der Zeitreise ausgeblendet (für sie gibt es kein Datum je Stück)
- Prozent des gewählten Viertels läuft mit: Straßenmeter im Viertel nach Datum sortiert und aufsummiert (Kern `zeitreise.ts`, 7 Tests), dadurch beim Ziehen ohne Rechenpause. Ausnahmen („Hier komme ich nicht hin“) gelten mit heutigem Stand
- Schieber in Tagen; im Umkreis von 2 Tagen um einen Monatsanfang rastet er dort ein, Monatsanfänge sind unter dem Schieber markiert
- Nicht angepasst: Schraffur und Prozente der Viertel beim Herauszoomen zeigen weiter den heutigen Stand
- Oberflächentest `e2e/zeitreise.spec.ts` (Testwege 40 und 10 Tage zurückverlegt, neue Server-Option `tageZurueck`): Schieber auf den ersten Tag → weniger Gelb, kleinere Zahl; „Fertig“ → wieder heute

## 22.11.2026: Wirtschafts- und lange Zufahrtswege werden gezeichnet
- Michi (Bild Müngersdorf, 21:29): „Den Weg, den ich nachgezeichnet hab, ist nicht drin.“ Mit seinem OK die Overland-Punkte der Fahrt (9:26–9:31) nur lesend geholt: angekommen, als Rad erkannt, 0–4 m neben den Wegen der Karte. Die Strecke lief über einen Fußweg (schmal gelb), dann einen Wirtschaftsweg (`track`) und einen Zufahrtsweg (`service`). Die letzten beiden beachtete die App gar nicht (Regel aus Fassung 2: zählen nie)
- Michi: „Ja, so bauen“. Neu: Wirtschaftswege werden wie Parkwege schmal gelb gezeichnet; Zufahrtswege nur, wenn die Linie mindestens 100 m lang ist (Hofeinfahrten und Parkplatzgassen bleiben weg). Gesperrte (privat, kein Zugang) nicht. Beide zählen weiter nicht, Prozente und Stempel unverändert
- Die neuen Linien werden je Kachel hinten angehängt, die Kennungen aller anderen Stücke bleiben gleich (gespeicherte Ergebnisse, „Hier komme ich nicht hin“). Test dafür in `pieces.test.ts`
- `ABGLEICH_VERSION` 10: alle Wege werden einmal im Hintergrund neu eingerechnet
- Geprüft mit Michis Fahrt: im Park 845 m gelb statt 205 m, gezählte Straßenmeter gleich (2.202 m)

## 22.11.2026: F7 Stempel für Orte und Länder
- Neu: Jeder Ort mit gegangenen Metern bekommt einen Stempel „betreten“ (Rechteck mit doppeltem Rahmen, damit er sich vom Viertel-Stempel unterscheidet), auch Orte ohne Daten („Wird vorbereitet“). Jedes Land bekommt einen Einreise-Stempel (abgerundetes Rechteck, „EINREISE“, Länderkürzel, blau)
- Datum auf beiden: der Tag des ersten Wegs dort, nicht der Tag des Stempelns. Dafür rechnet der Hintergrund je Gebiet das erste Datum mit (`seit`)
- Der auf dem Gerät gespeicherte Stand aus der Zeit vor F7 kennt dieses Datum nicht: Bis die App einmal neu gerechnet hat, gibt es keinen Ort-Stempel (sonst stünde dauerhaft das heutige Datum darauf)
- Platz im Stempelpass: Ort-Stempel auf der Seite des Ortes, Länder und Orte ohne Daten auf der ersten Seite („Sonderstempel“). Die Stufen (5, 10, 25, 50 Orte; 2, 3, 5, 10 Länder) gibt es schon seit D3
- Grenzen: Orte ohne Daten haben noch kein bekanntes Land, zählen also erst für ein Land, wenn der Ort aufgenommen ist. Wird ein solcher Ort später aufgenommen, kann er zwei Ort-Stempel haben (einen nach Name, einen nach Ort); Stempel werden nie weggenommen
- Kern: `stamps.ts` (Arten „ort“ und „land“, 4 neue Tests); Oberflächentest: Pass → Stempel zeigt „Köln betreten“, „Freising betreten“, „Einreise Deutschland“

## 22.11.2026: E4 Orte nur bei Bedarf laden
- Bisher: Beim Start holte die App alle 5 Orte komplett (Summen, Grenzen, Namen), und der Service Worker legte alle Orte-Dateien schon bei der Installation aufs Gerät. Bei 50+ Orten zu viel
- Neu: Vorab auf dem Gerät liegt nur noch `regionen/index.json` (Name, Box, Land je Ort). Ein Ort wird geladen,
  - beim Start: Köln (Startort Weiden) und der Ort des zuletzt gewählten Gebiets (neu gemerkt in `localStorage streifzug.gebietOrt`)
  - wenn dort Wege liegen (Meter im Ort)
  - wenn der Plan in seine Box schaut, ab Zoom 8 (weiter heraus lädt der Plan nichts von selbst)
  - wenn er in Pass → Orte geöffnet wird, und wenn der Standort in ihm liegt
- Der Hintergrund-Rechner lädt Grenzen nur für Orte, in denen gesehene Stücke liegen (`orteMitPunkten`, Kern `bedarf.ts`, 8 Tests)
- Zwischenspeicher „orte“ (Service Worker, zuerst vom Gerät, höchstens 300 Dateien ≈ 100 Orte, 1 Jahr). Die Adresse trägt das Datum der Daten (`?v=2026-11-19`), ein neu berechneter Ort wird also neu geholt, nie ein veralteter gezeigt
- Mittelpunkt im Index: weggelassen. Die Box (schon im Index) reicht für Pass, Orte-Liste und Laden; die Mitte lässt sich aus ihr ableiten
- Neue Oberflächentests (`e2e/orte.spec.ts`): frischer Start ohne Wege holt nur Köln; mit Testwegen nur Köln und Freising; der zuletzt gewählte Ort (Lerchenfeld in Freising) wird beim Öffnen geladen. Gegenprobe mit dem alten Stand: alle drei rot
- Geprüft ohne Netz mit echtem Service Worker: Plan, Weiden und 0 % erscheinen aus dem Zwischenspeicher
- Beim ersten Öffnen nach dem Update werden die Köln-Dateien einmal neu geholt (neue Adresse), danach liegen sie wieder auf dem Gerät

## 22.11.2026: E3 Tempo mit einem Jahr Daten
- Frage 1 (Plan): Die App rechnet beim Öffnen nur neue Wege, das Ergebnis je Weg liegt auf dem Gerät (`stueckIds` mit Schlüssel aus `ABGLEICH_VERSION`, Punktzahl, Korrekturen). Bei einer neuen `ABGLEICH_VERSION` wird jeder Weg einmal neu gerechnet, im Hintergrund mit „N neue Wege werden eingerechnet …“, die App bleibt bedienbar
- Datensatz: `e2e/werkzeuge/jahr-erzeugen.ts`, 365 Tage × 3 Wege auf echten Straßen zwischen Lövenich und Lindenthal (15 Kacheln), 1.088 Wege, 384.818 Punkte (Datei 30 MB, nicht im Repo). Messung: `MESSEN=1 npx playwright test e2e/tempo.spec.ts`, Chrome mit vierfach gebremster CPU, Weiden kommt auf 55 %
- Vorher: Öffnen bis zur richtigen Zahl 4,1–4,7 s (Ziel 2 s verfehlt). Ursache: Angezeigt wurde erst, wenn der Hintergrund alle Wege des Jahres aus dem Speicher geladen und zusammengezählt hatte
- Neu (Plan-Punkt 5, Ergebnis zwischenspeichern): Der letzte berechnete Stand (gelbe und rote Stücke mit erstem Datum, Meter je Gebiet) liegt in einer eigenen Gerätedatenbank `streifzug-stand`, je Konto. Beim Öffnen erscheint er sofort, der Hintergrund rechnet danach nur Neues dazu. Gesichert sofort, höchstens alle 5 s, und beim Wechsel in den Hintergrund. Der Rückblick wartet auf das echte Ergebnis. Abmelden löscht den Stand
- Nachher (gebremst): Plan 0,9 s, richtige Zahl 0,9 s, Gelb nach spätestens 1 s, ein neuer Tag (3 Wege) 1,0–1,2 s nach dem Öffnen eingerechnet, Hintergrund fertig nach rund 5,5 s (blockiert nichts). Alles neu rechnen: rund 105 s. Speicher der Seite 17–34 MB. Ziele erreicht
- Neuer Oberflächentest: Nach dem Neuladen steht der letzte Stand auch dann da, wenn die Straßendaten nicht kommen
- Für später: Der Hintergrund lädt beim Öffnen weiterhin alle Punkte aller Wege in den Speicher (rund 5 s gebremst). Erst nötig, wenn Jahre zusammenkommen

## 22.11.2026: Reihenfolge nach E2 (Michi: „so wie du denkst“)
- Erst Flug-Korrektur, dann E3, E4, danach F7 und F3 (klein, sichtbar), dann F1, F2, zuletzt F4, F5, F6. Weicht von der Reihenfolge in Fassung 3 ab (F1 zuerst)
- Aufwand grob: Etappe E mit Flug-Korrektur 5–6 Std., Etappe F 15–20 Std.
- Michi: Arbeit bei 95 % Nutzung beenden. Claude sieht den Verbrauch nicht direkt, arbeitet deshalb in abgeschlossenen Schritten und hört an einem sauberen Punkt auf

## 22.11.2026: Nach einem Flug gehen keine Punkte mehr verloren
- Bisher: `cleanFixes` verwarf jeden Punkt, der vom letzten behaltenen Punkt aus nur mit über 50 m/s erreichbar wäre. Kamen Punkte vom Morgen in Köln und vom Nachmittag am Zielort in einem Rutsch an, fehlten dort die ersten Stunden (Köln → Lissabon rund 10 Stunden)
- Neu: Nach mindestens 10 Minuten Pause gilt ein weiter Sprung als neuer Anfang, wenn der nächste Punkt dazu passt. Ein einzelner Ausreißer (auch nach einer Pause) wird weiter verworfen. Tests in `import.test.ts`
- Schon gespeicherte Wege ändern sich nicht (bisher kein Flug in den Daten)

## 22.11.2026: Eine Linie je Straße, Nachbesserung (Stummel und Schlaufen)
- Michi (Bilder Aachener Straße, 18:43): „Hier ist es immer noch komisch.“ Mit Michis OK seine Wege (Overland-Punkte und die 7 gespeicherten eigenen Wege) nur lesend geholt und im Test-Browser mit den echten Karten nachgestellt: Weiden 17 %, wie auf dem iPhone
- Ergebnis: Die aktuelle Version zeichnet an der Aachener Straße schon eine Linie. Michis Bild 1 zeigt noch beide Fahrbahnen und den Gehweg, also lief auf dem iPhone sehr wahrscheinlich eine ältere Version (Web-App ganz schließen und neu öffnen, Stand unter Einstellungen → Über → Zustand)
- Übrig blieben Kritzeleien an Kreuzungen. Neu im Kern `linien.ts` (`stummelWeg`, 8 neue Tests), nur beim Zeichnen:
  - kurze Stummel unter 30 m, die an einer Kreuzung hängen und lose enden (Ende eines Querwegs, Gehweg-Rest, Abbieger)
  - Verbindungen hinüber zur ausgeblendeten Gegenfahrbahn oder zum Gehweg bis 60 m (Wendefahrbahn, „Haken“)
  - Schlaufen, die die Linie verlassen und nach höchstens 30 m Luftlinie zurückkommen, bis 60 m lang (das „V“ an Am Rapohl)
  - Enden unter 2 m Abstand gelten als ein Punkt (Kachelränder); ein Ende, das mitten auf einem gezeichneten Stück liegt, gilt als angebunden
  - Gehweg neben der Straße: Die Richtung kommt jetzt vom längsten Teilstück, ein kleiner Knick (Einfahrt) verhindert das Ausblenden nicht mehr
- Bleiben: kurze Wege für sich allein (Park), kurze gerade Verbindungen zwischen zwei Straßen, längere Seitenstraßen. Zählung, Prozente und Stempel unverändert
- Geprüft an 8 Stellen mit Michis Daten (Aachener Straße, Bonnstraße, Müngersdorf, Stadtwald): Aachener Straße überall eine Linie; zwei echte kurze Straßenstücke an Kreuzungen (Hölderlinstraße, Rudolf-Harbig-Weg) bleiben bewusst

## 22.11.2026: E2 Karte aufgeteilt
- `karte/Karte.tsx` (775 Zeilen) in Teile mit je einer Aufgabe, Code dabei nur verschoben:
  - `aufbau.ts`: Karte bauen, Stil laden, graue Fläche bei Ausfall (47 Zeilen)
  - `ebenen.ts`: eigene Ebenen (Gelb, Rot, Rückblick-Spur, Standort), Stifte, Schraffur-Bilder (126)
  - `gebiete.ts`: Gebietsgrenzen, Namen, Schraffur nach Prozent (186)
  - `tippen.ts` und `Schild.tsx`: Tippen auf Viertel und Straße, das Straßenschild (40 und 64)
  - `kamera.ts`: zum Gebiet fahren, Box einpassen, „Bewegung reduzieren“ (50)
  - `zeichenMoment.ts`: Textmarker-Strich bei neuen Straßen, „+25 m“ (89); `rueckblick.ts` unverändert
  - `Karte.tsx` verbindet die Teile mit dem Zustand der App (260 Zeilen, Plan: „etwa 250“)
- Neue Oberflächentests für das Tippen: herausgezoomt ein Viertel wählen; nah dran auf eine gelbe Straße tippen, Schild erscheint, Ziehen schließt es. Zuerst gegen den alten Stand laufen lassen
- Dabei gefunden: Das Straßenschild erschien im alten Stand nach dem Tippen oft nicht, sondern erst, wenn sich in der App zufällig etwas anderes änderte (das Schild-Element entstand erst nach dem Zeichnen, ohne neues Zeichnen danach). Mit dem eigenen Teil `Schild.tsx` erscheint es sofort
- Tests robuster: Gelb wird erst nach „Zu meinem Standort“ gezählt, weil der Startausschnitt davon abhängt, ob Ortsdaten oder Kartenstil zuerst ankommen (einmal in 42 Läufen stand die Karte im Osten von Weiden ohne Testwege). Bei Fehlern speichert der Test ein Bildschirmfoto
- Geprüft: 14 Oberflächentests, 3 × alle hintereinander grün; Gegenprobe „Gelb aus“ wieder rot

## 22.11.2026: E1 Oberflächentests
- Playwright (`apps/web/e2e/`, Version 1.63 wie der Browser in der Claude-Umgebung), iPhone-13-Größe mit Touch, gebaute App (`vite preview`), Service Worker im Test aus
- Kein echtes Konto, kein Netz: `e2e/server.ts` ersetzt Supabase (Anmeldung, Tabellen, Storage) durch einen kleinen Nachbau im Speicher und liefert die Testwege als Overland-Punkte, also über denselben Weg wie im Alltag. Kartenstil, Kacheln und Schriften kommen aus `e2e/daten/openfreemap/` (aufgenommen, 1,9 MB); Kacheln unter Zoom 12 werden nicht aufgenommen (je mehrere 100 kB), dort bleibt der Plan papierweiß, Gelb, Schraffur und Grenzen werden trotzdem gezeichnet
- Testdatensatz `e2e/daten/wege.json`, einmal aus echten Straßen erzeugt (`e2e/werkzeuge/wege-erzeugen.ts`): zwei Wege zu Fuß und einer mit dem Rad in Weiden, eine Autofahrt (50 km/h), ein Weg in Freising. Weiden ergibt damit 9,8 %
- 12 Abläufe: erster Start leer; Start mit Wegen (Gelb sichtbar, 9,8 %); Karte lädt 6 s verzögert; Blatt tippen, schnell wischen, langsam ziehen, aus dem Inhalt herunterziehen; Pass → Orte → Freising; Rückblick mit Überspringen und Endstand; Netz aus; Kartendienst aus mit „Nochmal“; Einrechnen schlägt fehl mit „Nochmal versuchen“. Gelb wird am Bildschirmfoto gezählt (Pixel in Textmarker-Farbe über dem Blatt)
- In `npm run check` und in der GitHub-Prüfung; schlägt sie fehl, liegt der Bericht als Anhang „oberflaechentests“ am Lauf
- Probe: Gelb absichtlich mit Breite 0 gezeichnet → 3 Tests rot. 36 Läufe hintereinander (3 × alle) grün
- Gefundene und behobene Fehler in der App:
  - „Nochmal“ bei „Der Plan lädt gerade nicht“ tat nichts: MapLibre wartet mit unserem Stil-Umbau (`transformStyle`) auf den alten, gescheiterten Stil und fragte nie neu an. Jetzt baut „Nochmal“ die Karte neu auf
  - Gebietsgrenzen und Schraffur fehlten manchmal ganz: Kamen die Ortsdaten an, während noch Kacheln luden, hielt die App die Karte für „nicht fertig“ (`isStyleLoaded()` ist auch dann falsch) und zeichnete sie nie. Jetzt zählt nur, ob der Stil da ist. Dasselbe galt für die graue Fläche: Eine einzelne fehlende Kachel während des Ladens (Funkloch) konnte sie fälschlich zeigen
  - Blatt: Das Tempo eines Wischs wurde gemessen, wann die Seite die Bewegung verarbeitet hat, nicht wann der Finger sie gemacht hat. Rechnet die Karte gerade, sah ein schneller Wisch langsam aus. Jetzt zählt die Zeit der Berührung selbst (`event.timeStamp`)
- Beobachtung, nicht geändert: Punkte, die vom letzten Punkt aus schneller als 50 m/s erreicht wären, verwirft die App (`cleanFixes`). Kommen Punkte vom Morgen in Köln und vom Nachmittag nach einem Flug in einem Rutsch an, können die ersten Stunden am Zielort verloren gehen (Köln → Lissabon: rund 10 Stunden). Frage an Michi in `docs/STAND.md`

## 22.11.2026: Zwei Fahrbahnen zählen ganz, wenn eine gegangen ist
- Michi: „Bei größeren Straßen, wenn ich sie in eine Richtung gefahren bin, dann zählt es.“ Auf welcher Seite der Strich liegt, ist egal
- Bisher: jede Fahrbahn zählt halb, die andere nur, wenn sie innerhalb der 20 m Abgleich-Abstand lag (an der Aachener Straße mit Straßenbahn dazwischen oft nicht)
- Neu: `fahrbahnenErgaenzen` (Kern `linien.ts`, mit Tests) nimmt jedes ungesehene Fahrbahn-Stück dazu, das bis 35 m neben einem gegangenen Fahrbahn-Stück parallel liegt; nur seitlich daneben, nicht weiter die Straße entlang. Gezeichnet wird weiter ein Strich (nördliche bzw. westliche Fahrbahn). `ABGLEICH_VERSION` 9, alle Wege werden einmal neu gerechnet
- Wirkung mit Michis Wegen seit 15.11.: Gelb 16,6 → 16,8 km, Prozente unverändert auf eine Stelle

## 22.11.2026: Eine Linie je Straße
- Michi: „Jede Straße soll am Ende einmal sauber abgezeichnet sein“, er sah mehrere gelbe Striche nebeneinander
- Ursache: Gezählt wurde schon jede Straße nur einmal (zwei Fahrbahnen je halb, Wege nie), gezeichnet aber alles: Gehwege und Radwege neben der Straße (eigene Wege in OpenStreetMap), beide Fahrbahnen, der rote Kuli-Strich direkt neben Gelb
- Neu im Kern `linien.ts` (`eineLinieJeStrasse`, 10 Tests): Nur beim Zeichnen entfallen Wege, die bis 18 m neben einer gelben Straße parallel laufen; von zwei gelben Fahrbahnen bleibt immer dieselbe Seite (Ost-West-Straßen die nördliche, Nord-Süd-Straßen die westliche), damit die Linie nicht springt; Rot entfällt bis 20 m neben Gelb. Parkwege, Schleichwege und Querwege bleiben. Zählung, Prozente, Stempel und gespeicherte Ergebnisse ändern sich nicht
- Gemessen mit Michis Wegen der letzten Woche: 698 gelbe Stücke, davon 163 nicht mehr gezeichnet (145 Geh-/Radwege, 18 zweite Fahrbahnen). Aachener Straße vorher bis zu vier Streifen, jetzt einer
- Grenze: Ein kurzer Querweg, der nur zum (jetzt ausgeblendeten) Gehweg führte, bleibt als kleiner Stummel stehen

## 22.11.2026: D8 Altes entfernt (Michi: „Alles bei D“, mit den Empfehlungen aus der Tabelle)
- Texte der alten Reiter „Gebiete“ und „Streifzüge“ und rund 30 weitere ungenutzte Texte (`texte/de.ts`) entfernt; der Text „Im Hintergrund zeichnet erst die iPhone-App auf“ war schon weg
- „Noch offen“ samt Berechnung im Hintergrund (`offeneStrassen`), Karten-Ebene und Blatt-Anschluss entfernt; „Weißer Fleck“ (`nearestUnseen`) und die alten Logbuch-Helfer (`milestoneReached`, `newPerOuting`) aus `ziele.ts` samt Tests. `ziele.ts` bleibt für `nameNear` und `distanceToLineM`. „Als Nächstes“ (`naechsteStempel`, `fehlendeMeter`) samt Tests entfernt
- „Losziehen“: wie empfohlen behalten, nur noch unter Einstellungen → Aufzeichnung als „Jetzt mit offener App aufzeichnen“ (Ersatz, falls Overland ausfällt)
- Nebel: keine Reste mehr (nur die Papierfarbe heißt noch `--nebel`)
- Zuhause-Zone: Tabelle `privacy_zones` und ihre zwei Funktionen gelöscht (Migration `20261122200000_zuhause_zone_weg.sql`); vorher geprüft: leer, keine Spalte verweist darauf. Sicherheits-Check ohne neue Hinweise
- Ungenutzter Code: Das Prüfwerkzeug `knip` durfte in dieser Umgebung nicht ungeprüft geladen werden. Stattdessen: TypeScript mit `--noUnusedLocals --noUnusedParameters` (ohne Befund) und ein eigenes Skript, das jeden Export auf Verwendung in anderen Dateien prüft. Ergebnis: sechs ungenutzte Funktionen gelöscht, 23 Exporte, die nur in ihrer eigenen Datei gebraucht werden, ohne `export`. Im Kern bleiben öffentliche Funktionen, die nur Tests nutzen
- Geprüft: Pass, Orte, Stempel, Rückblicke, Einstellungen im Browser durchgeklickt; 184 Tests (vorher 195, die Tests der entfernten Funktionen sind mit weg)

## 22.11.2026: D7 Wörter
- `regionen/koeln.json` hat `wortViertel` („Veedel“), `region.ts` reicht es in `index.json` durch; fehlt es, gilt „Viertel“. Hilfsfunktion `viertelWort(daten, gebietId)` in `daten/regionen.ts`
- Texte innerhalb eines Orts bekommen das Wort als Parameter (Orte-Zeile, „N Veedel betreten“ im Blatt, Stempel-Kurztext, Achteck-Stempel in Großbuchstaben), alle anderen sagen „Viertel“
- Alte Texte ohne Verwendung entfernt (Reiter „Städte · Stempelpass“, „Deine Städte und Veedel“); Kommentare im Code sagen „quarter“
- Geprüft: Suche nach „Veedel“ in `apps/web/src` findet nichts; Orte zeigt „Köln 6 Veedel“ und „Freising 1 Viertel“, Blatt Freising „1 Viertel betreten“

## 22.11.2026: D6 Quellenhinweis
- Das „i“ oben links (MapLibre-Quellenangabe) ist weg. Stattdessen eine kleine graue Zeile direkt über dem Blatt, die mit ihm wandert (in beiden Höhen sichtbar), Tippfläche 44 px hoch; ein Tipp öffnet Einstellungen → Über mit allen Quellen
- Text „© OpenStreetMap · OpenMapTiles“ statt nur „© OpenStreetMap“: Die Kacheln von OpenFreeMap folgen dem OpenMapTiles-Schema, dessen Lizenz die Nennung verlangt. Volle Angaben (OpenFreeMap, Overture) unter Über
- Geprüft: Zeile endet genau an der Blattkante (klein und halb), Tipp öffnet „Über“

## 22.11.2026: D5 Einstellungen
- `seiten/Einstellungen.tsx` statt der langen Profilseite: Startseite mit vier Zeilen (Stifte, Aufzeichnung, Konto, Über), je eine Unterseite mit „‹ Einstellungen“ zurück, Wischen vom linken Rand geht auch
- Aufzeichnung: Overland-Status, Anleitung, Verbindung trennen; darunter „Jetzt mit offener App aufzeichnen“ (Empfehlung D8: „Losziehen“ bleibt als Ersatz, falls Overland ausfällt, nur noch hier). Die Statuszeile im Blatt führt direkt hierher
- Konto: Konto, Export, darunter unauffällig „Alte Wege importieren (GPX)“ als eigene kleine Seite
- Über: Kartendaten, Lizenzen (MapLibre BSD-3, React, supabase-js, Vite MIT, Schrift Archivo OFL 1.1), Zustand (früher „Zustand (für Claude)“)
- Prüfliste Overland: „Min Time Between Points“ jetzt 10 s (Messung Nachzeichnen 22.11.)

## 22.11.2026: D4 Rückblicke als Liste
- Seite `seiten/Rueckblicke.tsx` (früher `Wege.tsx`): Tage der letzten 30 Tage mit Wegen, neueste zuerst; je Zeile Datum, Zahl der Wege, „N km neu“ (Stücke, deren erster Weg an dem Tag begann)
- Tipp auf einen Tag: Pass schließt, der bestehende Rückblick spielt nur diesen Tag (`bis` im Rückblick: nur was an dem Tag neu war wird gelb, später Entdecktes wartet), danach wieder der aktuelle Stand. Kein Zoom zum gewählten Veedel und kein Hochzählen am Ende. Liegen die Wege eines Tages weit auseinander, zeigt er die Gegend mit den meisten
- Pfeil rechts oder langer Tipp: der Tag mit seinen Wegen und Abschnitten (zu Fuß · Rad · gefahren aus C2)
- Weg: Menü „Wege“ (schon mit D1) und die alten Blatt-Daten für „Zuletzt“ (`eigeneWege`, `abspielen`)
- Geprüft: zwei Tage (Overland-Daten Köln, Testweg Freising); beide abspielbar, danach Prozent wie vorher; Tag öffnen zeigt seine Wege. Testkonten aus D1–D4 gelöscht

## 22.11.2026: D3 Stempelpass: nur die besten
- Kern (`stamps.ts`, mit Tests): `besteStempel` zeigt je Veedel nur den höchsten Prozent-Stempel, „betreten“ nur, solange kein Prozent-Stempel erreicht ist. Gespeichert bleiben alle
- Neue Reihen: `ORTE_ANZAHL` 5, 10, 25, 50 (Orte mit gelbem Meter, auch „wird vorbereitet“), `LAENDER_ANZAHL` 2, 3, 5, 10. Veedel-Anzahl gilt jetzt je Ort: 5, 10, 25, 50 und als letzte Stufe „alle“ (alle Veedel dieses Orts, also auch in Freising mit 9). „Stadt rundum“ entfällt, weil es dasselbe ist wie „alle“; „Bezirk rundum“ bleibt
- Alte Stempel `veedel-anzahl:<n>` gehören jetzt zum Ort Köln (`stempelUmstellen`; 86 wird „alle“). Umgestellt beim Lesen auf dem Gerät, ins Konto beim nächsten Hochladen; bei doppeltem Schlüssel gewinnt das frühere Datum. Nichts wird gelöscht
- Seite `seiten/Stempel.tsx`: Reiter „Sonderstempel“, dann je Ort eine Seite (Reihenfolge wie bei Orte), seitlich wischbar; Stempel leicht gedreht und versetzt. „Als Nächstes“ entfällt
- Neue Stempelformen: Achteck mit Zahl und „ORTE“ (rot) bzw. „LÄNDER“ (blau); bei „alle“ steht „ALLE“ statt der Zahl. Lange Namen im Rechteck-Stempel („JUNKERSDORF“) werden gestaucht statt abgeschnitten
- Geprüft: alter Stempel „5 Veedel“ im Speicher → genau einmal `veedel-anzahl:<Köln>:5`; Seiten Sonderstempel, Köln, Freising

## 22.11.2026: D2 Orte
- Seite `seiten/Orte.tsx` nach `Orte.png` ohne „Reisen“: „Zuhause“ = Ort mit den meisten gelben Metern, dann „Weitere Orte“, am Ende „Wird vorbereitet“. Je Ort Mini-Plan (SVG ohne Kartenkacheln, das Gelb und Rot des Orts eingepasst), Name, „N Veedel · zuletzt neu …“ (Datum des zuletzt neu gelb gewordenen Stücks; wann man zuletzt dort war, weiß die App je Ort nicht), Prozent
- Tipp auf einen Ort: Pass schließt, der Plan zeigt den ganzen Ort über dem Blatt (`fitBounds` auf die Ortsgrenze), das Blatt zeigt den Ort. Gilt auch für Bezirke
- Blatt für einen Ort oder Bezirk: Name, Prozent, Kilometer, darunter „N Veedel betreten“ zum Aufklappen, nach Bezirken gruppiert; Tipp auf ein Veedel wählt es. Der alte Städte-Baum ist weg
- Pass-Seiten liegen jetzt über dem Plan, statt ihn abzubauen. Vorher baute jede Seite (auch Einstellungen) beim Schließen die Karte neu auf; der Plan sprang dabei zurück auf den Start
- Fehler behoben: MapLibre rechnet beim Einpassen (`fitBounds`) den Abstand vom letzten Sprung zusätzlich ein. Dann „passte“ das Gebiet nicht und die Karte blieb ohne Meldung stehen. Betraf auch Rückblick-Ende und „offene Straße“. Jetzt überall `zeigeBox` (`karte/kamera.ts`), das nur den fehlenden Abstand übergibt
- Geprüft: Testweg in Freising plus Overland-Daten in Köln → beide Orte, Köln als Zuhause; Tipp auf Freising fährt von Köln nach Freising, Veedel-Liste aufklappen, Neustift gewählt

## 22.11.2026: D1 Pass mit vier Bereichen
- Oben rechts statt „…“ ein Knopf mit kleinem Heft (eigenes Zeichen, nicht entworfen). Er öffnet „Dein Pass“ (`seiten/Pass.tsx`) nach `Pass-kurz.png`: Schließen, drei Zahlen, vier Zeilen mit kleinem Bild
- Zahlen: Kilometer in Gelb = alle gelben Stücke (Straßen gewichtet, Wege, auch außerhalb der Orte mit Daten); Orte = Orte mit mindestens einem Meter plus Orte „wird vorbereitet“; Länder = Länderkürzel der Orte. Dafür hat jede Region jetzt `land` (`regionen/<id>.json`, `index.json`; `finden.py` schreibt es, `region.ts` reicht es durch, fehlt es, gilt DE)
- Zeilen: Orte (die drei größten), Stempel (Anzahl, der letzte als Bild), Rückblicke (letzter Tag mit Wegen), Einstellungen (Zustand der Aufzeichnung, Bild mit den eigenen Stiftfarben)
- Navigation: Pass → Unterseite → „‹ Pass“ zurück, Wischen vom linken Rand geht ebenfalls zurück, Schließen am Pass führt immer zum Plan. Menü „…“ und die Reiter „Städte · Stempelpass“ sind weg
- Bis D2–D4 zeigen die Unterseiten noch den alten Inhalt (Städte-Baum, alle Stempel, Wege aus C2)
- Bewusst geblieben: Die Statuszeilen im Blatt („Aufzeichnung prüfen“) springen direkt zu Overland in den Einstellungen; das ist ein Hinweis mit Handlung, kein zweiter Weg im Sinn der Navigation

## 22.11.2026: C4 Zuhause-Zone entfernt
- Vorher geprüft: In der Datenbank war keine Zone gesetzt (auch nicht für Michi), es ist also kein Punkt verloren gegangen
- Verworfen wurde nicht in der Edge Function `overland`, sondern über den Datenbank-Trigger `received_points_privacy_zone`; dazu löschte `privacy_zones_purge_points` beim Anlegen einer Zone schon gespeicherte Punkte. Beide Trigger entfernt (Migration `20261122180000_zuhause_zone_aus.sql`), Sicherheits-Check ohne neue Hinweise
- Oberfläche: `seiten/Zuhause.tsx`, der Eintrag in den Einstellungen und die Texte sind weg
- Tabelle `privacy_zones` und die Funktionen `drop_points_in_privacy_zone`, `purge_points_in_new_zone` bleiben vorerst (Regel 7), Entfernen in D8 nach Michis Ja
- Geprüft: Testkonto mit Zone (200 m), Punkt mitten in der Zone über die echte Overland-Adresse geschickt → `{"result":"ok"}`, Punkt gespeichert. Testkonto gelöscht

## 22.11.2026: C3 Fehler und Wartezustände
- Einrechnen schlägt fehl: Kopfzeile „Neue Wege ließen sich gerade nicht einrechnen. Deine Wege sind sicher.“ mit „Nochmal versuchen“, die technische Meldung klein im Blatt und unter Einstellungen → Zustand (Titel ohne „für Claude“). Kommt das Netz zurück, rechnet die App von selbst nochmal
- Wichtig dabei: Kam eine Straßenkachel nicht an (Funkloch), wurde sie bisher still als „keine Straßen“ gezählt und das leere Ergebnis des Wegs gespeichert. Jetzt ist das ein Fehler: nichts wird gespeichert, der Weg wird beim nächsten Versuch neu gerechnet (`strassen.ts`, Worker meldet `uebersprungen`)
- Öffnen: Plan und letzter Stand sofort, dann „N neue Wege werden eingerechnet …“ (jetzt schon ab einem Weg). Der Rückblick startet nur von selbst, wenn das Einrechnen innerhalb von 8 Sekunden nach dem Öffnen fertig ist; sonst Knopf „Rückblick ansehen“ im Blatt. Nach einem Fehler startet er nicht mit altem Stand
- Kartendienst nicht erreichbar (Stil kommt nicht oder nicht innerhalb von 12 s): graue Fläche „Der Plan lädt gerade nicht. Deine Wege sind sicher.“ mit „Nochmal“
- Ohne Netz: Kopfzeile „Offline. Neue Wege kommen, sobald Netz da ist.“, Overland-Hinweise ausgeblendet (wären ohne Netz falsch). Die App speichert jetzt Kartenstil und schon gesehene Kartenkacheln (höchstens 1.500, 60 Tage) und das Kartenprogramm (`.mjs` fehlte im Speicher), damit der Plan auch ohne Netz erscheint
- Geprüft im Browser: Karte aus → graue Fläche → „Nochmal“ → Plan; Netz aus/an; Straßendaten gesperrt → Fehlerzeile → „Nochmal versuchen“ → eingerechnet; Straßendaten 9 s verzögert → „1 neuer Weg wird eingerechnet …“, danach „Rückblick ansehen“; schnell → Rückblick startet selbst; Start ganz ohne Netz → Plan mit Straßen und Offline-Zeile. Testkonten gelöscht

## 22.11.2026: C2 Abschnitt umstellen
- Menü → „Wege“: die Wege der letzten 30 Tage nach Tagen (wird in D4 zur Rückblicke-Liste). Tipp auf einen Weg zeigt seine Abschnitte (Uhrzeit, Strecke, Dauer, „unsicher erkannt“) mit „zu Fuß · Rad · gefahren“; „wie erkannt“ nimmt die Korrektur zurück
- Kern: `splitLegs`, `seenByLegs`, `aktiveFolgen` nehmen Korrekturen (`{von, bis, art}` je Weg); ein Abschnitt, dessen Mitte im korrigierten Zeitraum liegt, bekommt die Art, die Korrektur gewinnt immer (Tests in `legs.test.ts`). Rohdaten bleiben unverändert
- Speicher: `localStorage streifzug.korrekturen` und Spalte `user_state.korrekturen` (Migration `20261122150000`), beim Start zusammengeführt
- Neu eingerechnet wird nur der korrigierte Weg: Der Schlüssel eines gespeicherten Ergebnisses enthält einen Fingerabdruck seiner Korrekturen (`gueltigFuer(n, hash)`); Wege ohne Korrektur behalten ihre Ergebnisse. Stempel werden nie zurückgenommen
- Geprüft: Testfahrt mit 44 km/h und „driving“ (gefahren, 0 %) auf „Rad“ gestellt → sofort 0,8 %, nach Neustart 0,8 %, Korrektur im Konto, zweites Gerät nach Anmeldung 0,8 %. Testkonten und Dateien gelöscht

## 22.11.2026: Lücken über die Straßen nachzeichnen (vorgezogen, Wunsch Michi)
- `packages/core/src/nachzeichnen.ts` (mit Tests): Zwischen zwei aufeinanderfolgenden Punkten eines Fuß-/Radwegs (15–150 m Luftlinie) sucht die App den kürzesten Weg über das Straßennetz (Dijkstra auf den Stücken). Er wird nur eingetragen, wenn er höchstens 1,3 × Luftlinie + 20 m lang ist und kein zweiter Weg, der den ersten meidet, weniger als 25 % länger ist. Ein Stück wird gelb, wenn die nachgezeichneten Wege 60 % davon abdecken. Nie über eine Autofahrt hinweg
- Messung mit Michis Weg vom 22.11. (ausgedünnt): 10 s → 99 % (vorher 97 %), kein falsches Gelb; 15 s → 98 % (vorher 94 %), 29 m zusätzlich; 30 s → 96 %, aber rund 300 m Gelb, das es im genauen Ergebnis nicht gibt (die Linien zwischen weit entfernten Punkten schneiden Blöcke ab)
- Empfehlung an Michi: Overland „Min Time Between Points“ 10 s. `ABGLEICH_VERSION` 8

## 22.11.2026: Seltener Punkte von Overland – Messung
- Michis Weg vom 22.11. (9:20–11:35 Uhr, ca. 6 s Takt) künstlich ausgedünnt, gleiche Regeln: 10 s → 97 % der gelben Straßen, 15 s → 94 %, 30 s → 92 %. Die App füllt Lücken also schon weitgehend selbst (Verbindungslinie zwischen den Punkten, Ecken- und Lückenregel). Ein echtes Nachzeichnen über das Straßennetz (Ideenliste) würde den Rest holen

## 22.11.2026: C1 Statuszeile der Aufzeichnung
- Die App fragt beim Öffnen, beim Zurückkommen und alle 5 Minuten den Server nach dem neuesten Punkt (`received_points`, nicht mehr den Gerätespeicher)
- Overland nicht verbunden: Zeile „Automatisch aufzeichnen einrichten“. Letzter Punkt älter als **3 Stunden** (Michi, statt 24 im Plan): Zeile „Seit 13:49 keine Punkte von Overland · Prüfen ›“, führt zu Einstellungen → Overland. Sonst keine Zeile
- Einstellungen → Overland: „Läuft · letzter Punkt vor 12 Min.“ bzw. „Seit … sind keine Punkte angekommen“, darunter die Prüfliste (klappt bei Stillstand von selbst auf): Overland öffnen bzw. Meldung antippen; Both, Pause No, Min Time 5 s; Ort Immer, Genauer Standort, Hintergrundaktualisierung; Stromsparmodus aus; nicht wegwischen
- Nachts zählt nicht (Michi): Für die 3 Stunden zählt nur die Zeit von 7 bis 22 Uhr (`wachZeitSeit`). Letzter Punkt um 22 Uhr → morgens um 8 keine Zeile, erst ab 10 Uhr
- Geprüft: Testkonto mit 30 h altem Punkt zeigt die Zeile, nach einem neuen Punkt verschwindet sie. Testkonto gelöscht

## 22.11.2026: Etappe B (Blatt) umgesetzt
- B1: Halbes Blatt nur noch Kilometer, Stempelkarte und bei Bedarf eine Statuszeile („Automatisch aufzeichnen einrichten“, solange Overland nicht verbunden ist; Overland still; neuer Ort). „Zuletzt“, „Noch offen“, „Jetzt mit offener App aufzeichnen“ und die Zeile „Deine Städte und Veedel“ sind raus; „Noch offen“ wird nicht mehr berechnet (Code bleibt bis D8). Stempelkarte als Reihe aus sechs Kreisen (Bild `Viertel.png`): erreicht = Stempel, offen = leerer Kreis, kein „noch x km“. Menüpunkt „Letzte Wege“ entfällt bis D4 (Rückblicke)
- B2: Zwei Höhen. Das Blatt ist aufgezogen 75 % hoch (Michi: „etwas höher, aber nicht ganz“; vorher 64 %) und wird für „klein“ nach unten geschoben; beim Ziehen folgt es dem Finger, beim Loslassen rastet es auf der näheren Höhe ein (200 ms). Ein Wisch über 0,5 px/ms entscheidet nach Richtung (bei kurzen Bewegungen unter 0,3 s zählt die Geschwindigkeit der ganzen Bewegung). Der ganze Kopf ist Griff, Tippen auf den Kopf wechselt die Höhe, der Griff-Knopf bleibt für VoiceOver
- B3: Im Inhalt zieht eine Bewegung nach unten das Blatt, wenn der Inhalt oben steht. Ein Tipp auf das schon gewählte Veedel setzt das Blatt auf klein
- Nachbesserung (Michi: „oben am Rand geht es nicht gut“): Griff unsichtbar 28 pt hoch über die ganze Breite, und ein 18 pt breiter Streifen über der Blattkante gehört schon zum Blatt
- Städte und Stempelpass liegen bis D1 als eigene Seite hinter dem Menü
- Geprüft mit Touch-Gesten im iPhone-Format (CDP): schnell hoch, schnell runter (60 px in 50 ms), langsames Ziehen folgt dem Finger, Herunterziehen aus dem Inhalt, halbes Blatt passt ohne Scrollen (390 × 844)

## 22.11.2026: A3 Alles exportieren
- Einstellungen → Deine Daten → „Export vorbereiten“: der Hintergrund-Worker packt alle Wege (eigene, Overland, GPX) als GPX-Dateien (`wege/JJJJ-MM-TT_HHMM_<Herkunft>.gpx`), dazu `unterwegs.json` (Einstellungen, Ausnahmen, Stempel mit Datum) und `LIESMICH.txt` in eine Zip-Datei. Danach öffnet „Sichern oder teilen“ den Teilen-Dialog (iOS verlangt dafür einen eigenen Tipp), ohne ihn wird die Datei geladen
- Ohne Bibliothek: GPX-Schreiber und Zip-Packer in `packages/core/src/export.ts` (mit Tests), Komprimierung über `CompressionStream`. GPX enthält Genauigkeit, Bewegungsart und Tempo als Erweiterung; der GPX-Import liest sie wieder, damit dieselben Abschnitte (Rad/Auto) erkannt werden
- Geprüft mit Michis echten Overland-Punkten (simuliert): 6 Wege exportiert, in ein leeres Testkonto importiert, vorher und nachher 320 gelbe Stücke. Testkonten gelöscht

## 22.11.2026: A2 Konto mit Mail und Passwort (statt Mail-Code)
- Michi: einfacher Login ohne zusätzlichen Dienst. Ablauf: Mail-Adresse eintragen → eine Bestätigungs-Mail mit Link (öffnet Safari, das ist in Ordnung, der Link bestätigt nur) → zurück in der App ein Passwort festlegen. Das anonyme Konto bekommt die Adresse, Nutzer-ID und alle Daten bleiben. Auf neuen Geräten: Mail + Passwort, keine Mail nötig; das iPhone füllt das Passwort per Face ID aus. Mail-Bestätigung in Supabase bleibt eingeschaltet (keine Sicherheits-Einstellung geändert)
- Anmelden auf einem Gerät mit eigenen Wegen: Frage „übernehmen?“ (ja: werden ins Konto hochgeladen; nein: nur vom Gerät entfernt). Overland-Wege des vorigen Kontos werden vom Gerät entfernt und kommen vom Konto neu
- Abmelden mit Rückfrage, nur wenn kein Weg mehr ungesichert ist; im Konto bleibt alles
- Neu: Tabelle `user_state` (Stempel, Ausnahmen, Stiftfarben je Konto, RLS), beim Start zusammengeführt (nichts geht verloren), Änderungen gehen nach 2 s hoch (Migration `20261122120000_user_state.sql`)
- Hochladen eigener Wege läuft jetzt auch 4 s nach dem Start (vorher erst nach einer Minute, wenn die Anmeldung beim ersten Versuch noch nicht fertig war)
- Geprüft mit zwei Browser-Profilen (der Mail-Versand im Test simuliert): ID unverändert, zweites Profil sieht Weg, Ausnahmen und Prozent; falsches Passwort zeigt deutschen Satz. Testkonten und Testdatei gezielt gelöscht

## 22.11.2026: Antworten zu Fassung 3
- Rückblick (F1): nur Gelb, keine Tintenlinie, kein Stift. Je Weg einzeln und näher heran bleibt
- Nie dunkler bei oft Gegangenem; „Trampelpfade“ im Backlog ist damit verworfen
- Konto (A2): einfacher Login ohne Mail-Dienst gewünscht → Mail-Adresse + Passwort, ohne Bestätigungs-Mail (noch nicht umgesetzt)
- Zielbilder liegen in `docs/design/` (Plan, Viertel, Stempelpass, Pass-kurz, Orte, Logo-Blatt). Hinweis: „Viertel.png“ und „Stempelpass.png“ zeigen noch „Zuletzt“, „Noch offen“, „Als Nächstes“ und die Reiter, die laut Fassung 3 entfallen; es gilt der Text

## 22.11.2026: Bauplan Fassung 3 (Umbauplan) gilt
- `docs/PLAN-3.md`: erst verlässlich, dann ruhig, dann neu (Etappen A–F). Fassung 2 gilt weiter, wo Fassung 3 nichts anderes sagt. Kein Apple-Entwicklerkonto, keine native App, Overland bleibt
- A1: Skills für native Apps (expo-*, eas-*, react-native-*) und ihre Lizenzdateien entfernt, alter Stand nach `docs/archiv/`, `CLAUDE.md` auf Fassung 3 umgestellt
- Abweichungen vom Plan, mit Michi zu klären: Mail-Code braucht eigenen Mail-Versand (A2); Stempel und Ausnahmen müssen mit ins Konto (A2); Zuhause-Zone läuft über eine Datenbank-Regel, nicht die Edge Function (C4, keine Zone gesetzt); Overland-Einstellung heißt „Continuous Tracking Mode: Both“ (C1); „Trampelpfade dunkler“ widerspricht Michis Entscheidung vom 22.11.

## 22.11.2026: Textmarker deckend, ohne Verdunkelung (Abweichung vom Bauplan 4.5)
- Michi: durchgezogene Linie, keine Punkte, und oft gegangene Straßen werden **nicht** dunkler. Das Gelb ist deckend (Deckkraft 1), Straßen und Wege gleich. Der Bauplan wollte Überlagerung dunkler – gilt nicht mehr

## 22.11.2026: Autofahrt = einmal schneller als 40 km/h
- Eine Fahrt sind Abschnitte mit höchstens 5 Minuten Halt dazwischen. War man darin einmal über 40 km/h (98-%-Wert), werden auch ihre langsamen Abschnitte gefahren (rot), wenn das iPhone dort „Auto“ meldet oder ohne Angabe Radtempo hatte. Gehen nach dem Parken (iPhone meldet „walking“) bleibt gelb. Lastenrad (um 25 km/h, nie über 40) bleibt gelb. Tests dazu. `ABGLEICH_VERSION` 7

## 22.11.2026: Lastenrad – „Auto“ vom iPhone nur glauben, wenn das Tempo passt
- Michi fährt ein Lastenrad (um 25 km/h); das iPhone meldet dabei oft „driving“. Regel jetzt: Meldet das iPhone Auto, gilt der Abschnitt nur dann als gefahren, wenn er meist über 30 km/h (90 %) oder zeitweise über 40 km/h (98 %) liegt, oder sehr langsam ist (unter 12 km/h, Stau). Dazwischen ist es Rad (gelb, als „unsicher“ markiert). Ohne iOS-Angabe wie bisher: über 30 km/h gefahren
- Michis Fahrt am 22.11. 11:03–11:09 Uhr ist damit wieder gelb. `ABGLEICH_VERSION` 6

## 22.11.2026: Overland meldet Autofahrten als „driving“
- iOS nennt es „automotive“, Overland schickt aber „driving“. Das wurde nicht erkannt; Autofahrten in Wohnstraßen (25–30 km/h) galten nach dem Tempo als Rad und wurden gelb. Jetzt zählt „driving“ wie „automotive“ als gefahren (Test dazu). Bei Michis Daten bis 22.11.: 7,9 → 5,1 km gelb, der Rest wird rot
- `ABGLEICH_VERSION` 5

## 22.11.2026: Wege werden gezeichnet (zählen nicht), Ecken und Lücken werden geschlossen
- Fuß- und Radwege, Parkwege (Stadtwald, Tierpark) werden beim Gehen erkannt und schmaler gelb gezeichnet. Sie zählen nie zu Prozent, Stempeln oder km (nur Straßen)
- Ecken (`eckenSchliessen`): kurzes Straßenstück (bis 40 m) neben Gelb, mit einem genauen Punkt (bis 15 m Ungenauigkeit) höchstens 10 m neben seiner Mitte, wird gelb. Grund: bei Punkten im Abstand von 25 m schneidet die Linie die Kreuzung ab. Mit Michis Weg vom 22.11.: 6 von 11 weißen Eckstücken gefunden, kein falsches
- Lücken (`lueckenSchliessen`): zusammenhängende ungegangene Stücke von höchstens 40 m, die an zwei Stellen an Gelb grenzen, werden gelb. Nie Autobahnen
- `ABGLEICH_VERSION` 4

## 21.11.2026: Konto ging verloren, wiederhergestellt und abgesichert
- Am 21.11. um 17:26 Uhr hat Michis iPhone die gespeicherten Daten der App verloren; die App legte ein neues anonymes Konto an (`50e0c8bc…`). Overland schickte weiter an das alte Konto (`a268989b…`), die App war leer
- Wiederhergestellt auf dem Server: `received_points`, `receive_tokens`, `user_settings`, `tracks` auf das neue Konto umgehängt; die 7 Dateien in `spuren` kopiert (Originale im alten Ordner bleiben als Sicherung, das alte Konto wurde nicht gelöscht)
- Abgesichert in der App: ein neues Konto nur, wenn der Server sagt, dass das alte nicht mehr existiert (`kontoWeg`), nicht bei anderen Fehlern; Overland gilt als verbunden, wenn der Server einen Schlüssel kennt (auch wenn das Gerät es vergessen hat); eigene Wege, die nur auf dem Server liegen, werden zurückgeholt (`zurueckholen`); `navigator.storage.persist()` bittet das iPhone, die Daten zu behalten
- Offen: ein richtiges Konto (Mail/Apple), damit so ein Verlust gar nicht mehr passieren kann

## 21.11.2026: Rückblick nach Empfangszeit, Abholen wartet auf die Anmeldung
- Overland schickt mit Verspätung. Der Rückblick nimmt jetzt Wege, deren Punkte seit dem letzten Besuch **angekommen** sind (`empfangenAm` je Weg), nicht die seitdem **aufgezeichnet** wurden. Neu sind Straßen, die auf einem dieser Wege zuerst gegangen wurden
- Beim Öffnen wartet das Abholen bis zu 10 s auf die Anmeldung, statt still auszufallen (dann kam erst nach 5 Minuten etwas)
- Menü: „Letzte Wege“ (öffnet das Blatt bei „Zuletzt“)

## 21.11.2026: Menü oben rechts (Abweichung vom Bauplan, Wunsch Michi)
- Runder „…“-Knopf über dem Standort-Knopf, klappt ein Menü auf: „Deine Städte und Veedel“, „Stempelpass“, „Einstellungen“. Zusätzlich die Zeile „Deine Städte und Veedel“ im Veedel-Blatt. „Automatisch aufzeichnen“ steht bewusst nicht im Menü (läuft ohnehin), Overland bleibt in den Einstellungen

## 21.11.2026: Rückblick ohne Stift, Lücken bei Overland geschlossen
- Michi: beim Öffnen kein Stift, nur das Gelb. Der Plan zeigt alle neuen Wege auf einmal, die neuen Straßen werden in Gehreihenfolge gelb (3–7 s), danach Zoom aufs Veedel und Hochzählen. Antippen überspringt
- Overland schickt nur etwa alle 31 s einen Punkt. Das Tempo wurde aus ±5 s berechnet, ein einzelner Punkt galt dann als Stillstand. Jetzt reicht das Fenster immer bis zu den Nachbarpunkten; Halt erst unter 0,4 m/s (langsam gehen mit Kindern zählt); aufeinanderfolgende aktive Abschnitte werden mit den Punkten der Pause dazwischen gemeinsam abgeglichen. Mit Michis Weg vom 21.11. (Lövenich): 1,30 → 1,50 km erkannte Straßen. `ABGLEICH_VERSION` 3 (alles wird einmal neu gerechnet)

## 21.11.2026: Rückblick „Stift von oben“ beim Öffnen (Bauplan 5.1, vorgezogen aus Phase 3)
- `packages/core/src/replay.ts` (mit Tests): Abschnitte je Weg als neu / bekannt / gefahren, Tempo 120 / 600 / 1200 m/s, Budget 20 s (erst schneller über Bekanntem, dann Wege ohne Neues weglassen, dann die drei Wege mit dem meisten Neuen, zuletzt alles schneller); `freigabeZeiten`: wann jedes neue Stück gelb wird
- Ablauf: Schnitt an den Anfang des ältesten neuen Wegs (Zoom 16,5), Markerspitze als HTML-Element, neue Straßen werden gelb, wenn die Spitze vorbeikommt; über Bekanntem hebt sie ab, Gefahrenes als Kuli bei Zoom 14. Antippen überspringt, Halten spult dreifach vor, „Überspringen“ im Blatt. Danach Zoom auf das ganze Veedel (1,2 s) und die Prozentzahl zählt vom alten Stand hoch, der Marker-Wisch wird neu gezogen
- „Neu“ = erstmals gegangen nach dem letzten Besuch (der Worker liefert dafür je Stück die erste Zeit). Antippen unter „Zuletzt“ spielt einen Weg genauso ab
- Noch nicht: Straßen-Schilder während des Rückblicks (Nr. 3), Selbst-Stempeln danach (Nr. 7)

## 21.11.2026: Orte ohne Region werden behalten (Option C)
- Overland- und GPX-Punkte werden nicht mehr außerhalb der Regionen verworfen. Der Abgleich hängt nicht von den Regionen ab: Wege dort sind sofort gelb (bzw. rot), Prozente und Stempel kommen automatisch, sobald die Region aufgenommen ist (kein Neurechnen nötig)
- Orte mit mindestens 200 m aktiv außerhalb aller Regionen (Raster ca. 5 km) bekommen einen Namen aus der Grundkarte (Ebene „place“, Stadt vor Ort vor Dorf) und stehen in der Sammlung unter „Wird vorbereitet“; neue (letzte 7 Tage) auch als Zeile im Blatt
- Jeder Ort wird als Wunsch in `region_wishes` gemeldet (Migration `20261121160000_region_wishes.sql`, RLS nur eigene Zeilen). Claude liest die Wünsche über die Verwaltungs-API und nimmt die Orte mit `npm run region` auf

## 21.11.2026: Phase 2 „Neues Aussehen“ umgesetzt
- Ein Bildschirm: Plan mit einem Knopf (Standort) und Blatt in drei Höhen. Ziehen am Kopf oder Griff wechselt die Höhe, Antippen des Kopfs öffnet Höhe 2. Einstellungen hinter „…“ in der Sammlung (Stifte, Overland, Zuhause-Zone, GPX)
- Statuszeile im Blatt statt Bannern: „rechnet N Wege ein …“, „Seit Dienstag · 2 Wege · 3,6 km“ (mit „Überspringen“), unterwegs „+274 m · 3 Straßen“
- „Zuletzt“ zeigt Datum und Strecke je Weg (noch nicht „+947 m neu“), Antippen spielt den Weg ab. „Noch offen“: benannte Straßen im Veedel mit offenen Metern, nächste zuerst (vom Standort, sonst Veedel-Mitte), Antippen zeigt sie gestrichelt
- Stempel werden aus dem Fortschritt berechnet (`stamps.ts`) und mit fester Lage und Drehung auf dem Gerät gemerkt, nie wieder entfernt. Tinte per SVG-Filter
- Etikett erst ab Zoom 14 (sonst wählt ein Tipp das Veedel). „Hier komme ich nicht hin“ gilt je Straßenstück, nimmt es aus Zähler und Gesamtlänge und aus dem Gelb; „Zählt doch wieder“ nimmt es zurück
- Herausgezoomt (unter Zoom 12,5) Schraffur in der aktuellen Markerfarbe, Prozent unter dem Veedel-Namen. Mit „Jedes Jahr eine Farbe“ trägt jedes Stück die Farbe des Jahres, in dem es zuerst aktiv gesehen wurde (2026 gelb, 2027 grün …, frühere Jahre rückwärts)
- Ortsnamen der Grundkarte auf Deutsch (`name:de`)

## 21.11.2026: Phase 1 „Aufzeichnung, die läuft“ umgesetzt (Teil 1)
- `packages/core/src/legs.ts` (mit Tests): Säubern (über 50 m Ungenauigkeit, Sprünge über 50 m/s), Tempo über ±5 s geglättet, Trennen bei Halt (unter 1 m/s für 30 s), Lücke über 60 s und dauerhaftem `motion`-Wechsel (20 s); Einstufen mit `motion` (automotive ≥ 50 % gefahren, aktiv ≥ 60 %), sonst 90-%-Tempo (über 38 km/h gefahren, 30–38 km/h gefahren „unsicher“); kurze Abschnitte zwischen zwei gleichen Nachbarn übernehmen deren Art. `seenByLegs`: aktiv nur Straßen mit Punkten bis 25 m, gefahren Straßen und Autobahnen mit 30 m seitlich
- Autobahnen und Kraftfahrstraßen sind als Art „drive“ in den Stücken (nur auf dem Gerät, nicht in den Gebiets-Summen) und werden gefahren rot gezeichnet
- `ABGLEICH_VERSION` 2: je Weg `stueckIds` (aktiv) und `stueckIdsGefahren`; alles wird einmal neu gerechnet. Zustand je Stück: aktiv schlägt gefahren
- Karte: Kuli-Linie `#D92B20` unter dem Gelb. Entfernt: Nebel, Weißer Fleck, Schalter „Fuß- und Radwege“ und „Autofahrten“ (beides zählt nie mehr)
- Overland: Abholen mit `motion` und `speed`; Einstellungen zeigen „Letzter Punkt“; im Blatt eine Zeile, wenn 48 Stunden nichts kam
- Zuhause-Zone: Tabelle `privacy_zones`, Datenbank-Regel verwirft Punkte in der Zone beim Empfang und löscht beim Anlegen schon gespeicherte (Migration `20261121140000_zuhause_zone.sql`); Einstellung in der App mit Umkreis 100/200/300 m
- Getestet: 11 neue Tests (zu Fuß, Rad, Auto, Fuß–Bahn–Fuß, Ampel, Stau, Rennrad mit/ohne motion, Glättung, Lücken, Abgleich je Art); Browser: Fuß–Bahn–Fuß auf echten Straßen ergibt aktiv/gefahren/aktiv, 84 gelbe und 39 rote Stücke; Zuhause-Zone mit Testkonto (gelöscht)

## 21.11.2026: Bauplan Fassung 2 (aus der Zweitmeinung mit Claude Fable) gilt
- `docs/PLAN.md` ist jetzt der Bauplan Fassung 2; der alte Plan liegt in `docs/archiv/PLAN-fassung-1.md`. Logo und App-Symbol in `docs/design/`
- Entscheidungen aus dem Sparring (Bauplan Abschnitt 0): kein Apple-Entwicklerkonto, Unterwegs bleibt Web-App auf dem Homescreen; Overland bleibt die Brücke; Michi öffnet abends, der **Rückblick** („Stift von oben“, höchstens 20 s, ein Tipp überspringt) ist der wichtigste Moment; neue Stempel **selbst stempeln** (Tipp, „Tock“, abschaltbar); Mitteilungen nur bei neuem Stempel, erst Phase 6; Stempel je Veedel (betreten, 10, 25, 50, 75, 100 %) und „Erkunden“; „Noch offen“-Liste statt Weißer Fleck; kein Familien-Pass, kein Teilen; herausgezoomt Veedel als gelb schraffierte Flächen; Straße antippen → Etikett mit „Hier komme ich nicht hin“; Gefahrenes immer sichtbar, rot unter dem Gelb; keine Logbuch-Seite, letzte fünf Wege im Veedel-Blatt; knappe Sprache, in Köln „Veedel“; Stiftfarben als feste Auswahl plus „Jedes Jahr eine Farbe“; Logo: U-förmige Straße mit Textmarker, Wortmarke Unter**weg**s; zuerst die Aufzeichnung
- Gestrichen: Nebel, Weißer Fleck, Zähl-Schalter, Logbuch-Seite, Meilensteine 1 % und 5 %, native App
- Zwei Klassen: **aktiv** (zu Fuß, Rad; Textmarker, zählt) und **gefahren** (Auto, Bus, Bahn; Kuli-Linie, zählt nie), eingestuft pro Abschnitt zwischen zwei Halten, mit iOS-Bewegungsart von Overland
- Datenbasis ab Phase 4: eigene Aufbereitung aus OSM-Rohdaten (Geofabrik) zu `netz.pmtiles` auf R2, Gebiete aus OSM-Verwaltungsgrenzen, Hofweg-Regel für namenlose Stiche
- Stand bei Übernahme: Overland liefert seit 21.11.2026, 11 Uhr (727 Punkte bis 13:25). Die Empfangsstelle speichert seit 21.11. auch `motion` und `speed` (Migration `20261121130000_received_points_motion.sql`) und antwortet exakt `{"result":"ok"}`

## 21.11.2026: Neuer Name „Unterwegs“
- Michi hat sich für „Unterwegs“ entschieden. Sichtbar umbenannt: App-Titel, Homescreen-Name (PWA-Manifest, `apple-mobile-web-app-title`), Texte, Doku-Überschriften
- Technische Namen bleiben „streifzug“ (Repo, Cloudflare-Projekt/Adresse, Supabase, IndexedDB, localStorage), sonst gingen Daten auf dem Gerät verloren. Der Reiter „Streifzüge“ (= die Runden) bleibt als Begriff
- Hinweis aus der Prüfung (21.11.2026): „Unterwegs“ allein ist als Marke kaum schützbar (beschreibend), im App Store gibt es u. a. ASFINAG „UNTERWEGS“ (AT, Verkehr) und „Mein HALLE Unterwegs“. Vor einem App-Store-Start mit unterscheidendem Zusatz oder Untertitel arbeiten

## 21.11.2026: Rückblick beim Öffnen
- Michi: Beim Öffnen soll die App einmal nachfahren, was dazugekommen ist. Umsetzung: Nach dem Abholen der Overland-Punkte (beim Öffnen und beim Zurückkehren, nicht beim 5-Minuten-Takt) sucht die App Wege, die seit dem letzten Besuch endeten (`localStorage` `streifzug.rueckblick-bis`; beim allerersten Mal die letzten 12 Stunden). Eigene Runden, die live verfolgt wurden, zählen als gesehen
- Karte: Ausschnitt auf alle neuen Wege, dann läuft ein Tinten-Punkt mit Textmarker-Spur und Glanz die Wege der Reihe nach ab (3–8 s je nach Länge), blendet aus. Banner „Seit deinem letzten Besuch: 2 Wege · 3,6 km“ mit „Überspringen“; Antippen der Karte überspringt auch. Bei „Bewegung reduzieren“ nur Ausschnitt und Spur ohne Fahrt
- Worker liefert die Wege dafür gekürzt (höchstens ~400 Punkte je Weg)

## 21.11.2026: Google-Import ausgebaut, Overland oben im Profil
- Auf Michis Wunsch ist der Google-Import ganz entfernt (Leser in `packages/core`, Worker, Oberfläche, Schalter). Bleibt: einmaliges Löschen alter Google-Einträge beim Start (`main.tsx`) und `?notfall`
- Overland war zu versteckt (unten im Profil unter „Importieren“). Jetzt ganz oben im Profil unter „Automatisch aufzeichnen“; im Reiter Streifzüge zwei Knöpfe: „Automatisch aufzeichnen (ohne Losziehen)“ und „Alte Wege importieren (Apple Health, GPX)“

## 21.11.2026: Start nicht mehr blockieren
- Michi konnte in der App nichts drücken. Wahrscheinliche Ursache: Die App wartete beim Start auf das Löschen der Google-Importe (bei großer Zeitachse auf dem iPhone langsam; beim Schließen bricht es ab und beginnt neu). Jetzt startet die App sofort, gelöscht wird im Hintergrund; der Worker lädt Google-Importe gar nicht mehr. Test: 2.000 Google-Wege à 500 Punkte, CPU 4-fach gedrosselt, bedienbar nach 0,5 s

## 21.11.2026: Automatisch im Hintergrund über Overland; Importe nur noch im Worker
- Michi will nicht für jede Runde „Losziehen“ drücken. Bis zur eigenen iPhone-App (Phase 3) übernimmt die kostenlose App **Overland** (quelloffen, App Store) die Hintergrund-Aufzeichnung und schickt Punkte an unsere Empfangsstelle
- Supabase: Tabellen `receive_tokens` (nur SHA-256 des Schlüssels) und `received_points` (Punkte je Nutzer:in, doppelte Zeit wird ignoriert), Zeilenschutz: lesen und löschen nur eigene, einfügen nur über die Edge Function `overland` (`supabase/functions/overland`, `verify_jwt=false`, Schlüssel per Bearer oder `?token=`; Antwort `{"result":"ok"}`). Deploy über die Verwaltungs-API (`POST /v1/projects/<ref>/functions/deploy?slug=overland`)
- App: Profil → „Automatisch aufzeichnen (Overland)“: Schlüssel erzeugen (nur Prüfsumme geht zum Server), Einrichtungs-Link `overland://setup?url=…&token=…`, Abholen beim Start, beim Zurückkehren und alle 5 Minuten, Schalter „Einrechnen“, Trennen, Löschen. Der Server behält alle Punkte (Sicherung, später weitere Geräte); auf dem Gerät werden nur Punkte in gebauten Regionen zu Wegen
- Grundsatz neu: Die Oberfläche lädt nur eigene Runden (IndexedDB-Schlüssel unter „g“). Importe (`gpx:`, `google:`) und Overland (`overland:`) liest, verarbeitet und speichert nur der Worker (`daten/abgleich.worker.ts`): Datei einlesen, Vorschau, Übernehmen, Löschen, Abholen, Abgleich mit Fortschrittsanzeige, Ergebnis je Weg speichern, Übersicht je Quelle, Logbuch-Blöcke je Zeitraum
- Fehler gefunden: `push(...liste)` und `Math.min(...liste)` sprengen bei zehntausenden Punkten den Stapelspeicher; überall durch Schleifen ersetzt
- Getestet: Ende-zu-Ende mit Testkonten (Punkte senden wie Overland, abholen, Gelb, zwei Pakete werden ein Weg, falscher Schlüssel abgelehnt, ohne Anmeldung nichts lesbar); Testkonten danach gezielt gelöscht. Lasttest GPX mit 1.669 Wegen bei 4-fach gedrosselter CPU: längste Blockade 0,6 s

## 21.11.2026: Google-Importe entfernt, Google-Import pausiert
- Die App hing bei Michi weiterhin nach dem Google-Import. Auf Michis Wunsch werden alle Google-Importe beim nächsten Start einmal gelöscht (`main.tsx`, vor dem ersten Laden, per Schlüsselbereich „google:…“, ohne die Daten zu laden). Merker `streifzug.google-importe-entfernt-1`
- Notausgang: `https://streifzug.pages.dev/?notfall` löscht alle Importe (Google und GPX); eigene Runden bleiben
- Der Google-Import ist ausgeblendet, bis Einlesen, Speichern und Abgleich vollständig im Hintergrund-Worker laufen und die Oberfläche importierte Wege nie lädt (Plan: eigene Runden und Importe getrennt laden, Worker liest Importe selbst aus IndexedDB). GPX bleibt

## 20.11.2026: App fror nach großem Import ein (Fix)
- Michi: „Grad geht gar nichts mehr“ nach dem Import. Nachgestellt mit 1.668 importierten Wegen bei 4-fach gedrosselter CPU (etwa iPhone): bis 9,5 s am Stück blockiert, 127 s Blockade insgesamt, bei jedem Start erneut
- Ursachen: Abgleich aller Wege bei jedem Start auf dem Oberflächen-Strang; Nebel zeichnete bei jedem Bild der Kartenbewegung alle Linien neu; Logbuch rechnete jeden Import einzeln
- Lösung: Abgleich und Summen je Gebiet im Hintergrund-Worker (`daten/abgleich.worker.ts`, reine Logik in `daten/rechnen.ts`), Hinweis „Wege werden eingerechnet … %“; Ergebnis je Weg auf dem Gerät gespeichert (`stueckIds`, gültig für `ABGLEICH_VERSION` und Punktzahl), beim nächsten Start kein Abgleich mehr. Nebel wird beim Verschieben nur mitbewegt (CSS-Transform, Rand 35 %, Auflösung max. 1,5) und am Ende neu gezeichnet. Logbuch holt Importe zwischen zwei eigenen Runden gebündelt vom Worker
- Ergebnis im selben Test: längste Blockade 0,45 s, insgesamt 2,4 s; nach Neustart 0,38 s. Ändern sich die Abgleich-Regeln, `ABGLEICH_VERSION` hochzählen

## 20.11.2026: Import Google-Zeitachse und GPX (Phase 2 vorgezogen)
- Kein Abruf per Google-Anmeldung: Google speichert die Zeitachse seit 2024/25 nur noch auf dem Handy, es gibt keine öffentliche Schnittstelle (die Data Portability API braucht eine aufwendige App-Prüfung, Zeitachse dort nicht bestätigt). Stattdessen Import der Exportdatei
- Leser in `packages/core/src/import.ts` mit Tests: iPhone-Export (`location-history.json`, `geo:`-Punkte mit Minuten-Versatz), Android-Export (`semanticSegments`/`timelinePath`, `rawSignals`), alte Takeout `Records.json` und alte Monatsdateien (`simplifiedRawPath`); GPX (Apple-Health-Workouts, Strava, Komoot). Besuche und Aktivitäten nur mit Start/Ende haben keinen Weg und werden übersprungen
- Ehrlich statt geraten: Punkte über 25 m Ungenauigkeit und Sprünge über 50 m/s fallen weg; Wege werden bei 10 min Pause oder 300 m Sprung geteilt. Beim Abgleich dürfen importierte Punkte zeitlich weiter auseinander liegen, wenn sie höchstens 60 m entfernt sind (`maxGapM`), sonst wird nichts verbunden. Vorschau zeigt Punktdichte (gut/mittel/grob)
- Nur Punkte in und um gebaute Regionen werden übernommen. Gespeichert auf dem Gerät (IndexedDB, Status „importiert“, Kennung je Weg, erneuter Import verdoppelt nichts), nicht hochgeladen. Schalter je Quelle im Profil („Einrechnen“), Löschen je Quelle
- Fortschritt rechnet jetzt je Weg nur gegen dessen eigene Kacheln und merkt sich das Ergebnis je Weg (`gesehenVon`), damit Hunderte importierte Wege die App nicht bremsen
- Logbuch zeigt importierte Wege als Sammelzeile, sie zählen aber für „neu entdeckt“ der eigenen Runden mit

## 20.11.2026: Gelb nur für das, was zählt
- Michi: „Nicht jede Hofeinfahrt soll zählen, nur Straßen.“ Befund (Kachel Weiden): Einfahrten, Parkplatzgassen und Zufahrten (`highway=service`) zählten schon nie. Gelb gezeichnet wurden aber alle gegangenen Fuß- und Feldwege (`footway`, `path`; in Weiden rund 140 kurze Stücke unter 60 m, oft in Höfe), obwohl sie ohne den Schalter „Fuß- und Radwege mitzählen“ nicht in die Prozente eingehen
- Jetzt gilt überall: gelb wird nur, was zählt (Straßen; Wege nur mit Schalter). Gilt für Karte, Nebel, Zeichen-Moment, Zähler unterwegs und Logbuch

## 20.11.2026: Verorten und Gebiete-Seite nach Michis Wunsch
- Standort-Knopf: Karte zum Standort, Blatt zeigt das Viertel an dieser Stelle (`gebietAn` in `daten/fortschritt.ts`, Punkt-im-Polygon auf der kleinsten Ebene). Die Karte springt dabei nicht zur Viertel-Mitte. Ist der Standort schon erlaubt (Permissions-API), passiert das beim Öffnen von selbst, ohne Nachfrage
- Gebiete: nur Städte, Bezirke und Viertel mit Entdecktem, als aufklappbare Listen (`details`/`summary`, nativ und barrierearm), je Ebene meiste Prozent zuerst; das gewählte Viertel und seine Eltern sind aufgeklappt. Die Sortierungen aus Design-Paket 2 entfallen, weil nur noch Freigeschaltetes erscheint

## 20.11.2026: Design-Paket 4 und neue Reihenfolge
- Michi will die App erst selbst richtig nutzen; Freund:innen-Test (erster Start, Icon, Teilen-Bild) kommt später. Phase 3 (Hintergrund-Aufzeichnung) wird vor Phase 2 (Import) gezogen, weil eine App, die man jedes Mal starten muss, im Alltag kaum genutzt wird
- Kartenstil „Stadtplan“ (`apps/web/src/karte/stil.ts`): Grundlage ist OpenFreeMap Positron für hell und dunkel (gleiche Ebenen, nur andere Farben, per `transformStyle` beim Laden umgefärbt). Weiße Straßen auf Nebelgrau, Schrift in Tinte, keine Straßenschilder. Vorteil: Ebenen-Reihenfolge und Namen sind in beiden Modi gleich (vorher lag im dunklen Stil das Viertel-Leuchten über den gelben Straßen). Im Dunkeln Nebel und Viertel-Leuchten schwächer
- Unterwegs-Modus: Blatt klappt beim Losziehen ein und nach „Beenden“ wieder auf (Belohnung, Stempel). Zähler oben zählt neu entdeckte Meter dieser Runde (alle Gebiete) und verschiedene Straßennamen

## 20.11.2026: Design-Paket 3 (Logbuch, Weißer Fleck, Stempel, Straßennamen)
- Logik in `packages/core/src/ziele.ts` mit Tests: `milestoneReached` (Stufen 1, 5, 10, 25, 50, 75, 100 %), `nearestUnseen` (nächste ungesehene Straße bis 1,5 km, Wege nur mit Schalter), `nameNear` (Straßenname bis 15 m), `newPerOuting` (jedes Stück zählt für die erste Runde, die es gesehen hat)
- Straßennamen aus der Kachel-Ebene `transportation_name` (OpenMapTiles; die Ebene `transportation` hat keine Namen). Kachel wird einmal geladen und für Stücke und Namen genutzt
- Logbuch (`daten/logbuch.ts`) rechnet alle Runden von der ältesten an durch, mit derselben Gebietszuordnung wie die Prozente (`meterJeGebiet`). Mini-Stadtplan als SVG ohne Kartenkacheln (graue Straßen, Gelb, Spur in Tinte): leicht, viele Karten gleichzeitig möglich, passt zum Textmarker-Look
- Weißer Fleck: vom Standort (wenn bekannt), sonst von der Mitte des gewählten Gebiets; „Zeigen“ markiert den ganzen ungesehenen Straßenzug gestrichelt in Tinte. Erscheint im Blatt statt des Leertexts, nicht direkt nach einer Runde (dann steht dort die Belohnung)
- Stempel: im Blatt nach einer Runde (mit Stempel-Bewegung, ruhig bei „Bewegung reduzieren“) und im Logbuch oben rechts auf dem Mini-Plan
- „Nächstes Ziel im Blatt“ verworfen (Michi)

## 20.11.2026: Design-Paket 2 und Fix „gelbe Straßen fehlen“
- Fehler (gemeldet von Michi nach der Kita-Fahrt): Prozent stimmte, Straßen waren nicht gelb. Ursache: War der Fortschritt fertig, bevor der Kartenstil geladen war, gingen die gelben Straßen (und die Flächenfarben) verloren. Jetzt merkt sich die Karte den letzten Stand und zeichnet ihn bei jedem Laden des Stils neu (auch beim Wechsel hell/dunkel). Nachgestellt mit absichtlich verzögertem Kartenstil, danach behoben
- Flächen der Gebiete liegen immer unter den gelben Straßen (im dunklen Stil lagen sie darüber)
- Nebel: eigene Zeichenfläche (Canvas) über der Karte, Korridore rund um gesehene Straßen, Spur und Standort werden ausgeschnitten (ca. 28 m je Seite, weicher Rand). Blendet unter Zoom 12–13 aus, dort leuchten die Flächen. Schalter im Profil (Standard an, nur auf dem Gerät). Grund für Canvas: MapLibre kann Flächen nicht „ausradieren“, Pufferpolygone wären teuer
- Zeichen-Moment nur beim Aufzeichnen: neue Stücke laufen als Textmarker-Strich entlang (line-gradient, 0,7 s), kurzer Glanz, „+N m“ steigt über dem Standort auf (zählt wie die Prozente, Wege nur mit Schalter). Bei „Bewegung reduzieren“ ohne Bewegung
- Gebiete-Liste: Sortierung In deiner Nähe (Standort, sonst gewähltes Gebiet; Abstand zum Namenspunkt), Am meisten entdeckt, A–Z (wie bisher, mit Stadt-Prozent). Je Zeile Mini-Balken, Prozent auf Textmarker, sobald etwas entdeckt ist. Wahl bleibt gemerkt

## 19.11.2026: Schritt 1d Abgleich Spur → Straßen, gelb und Prozent
- Gemeinsame Funktion `piecesFromTile` (packages/core/src/pieces.ts) für Gesamt-km (Regionen-Skript) und Gesehenes (Gerät): beide zählen garantiert gleich. Köln nach Umbau unverändert 2.273,9 km
- Abgleich `seenPieceIds` (match.ts): Stück gilt als gesehen, wenn ≥ 60 % seiner Länge höchstens 20 m seitlich neben der Spur liegen und die Spur in Straßenrichtung verläuft (±45°). Die 20 m wirken nur seitlich, nicht über das Ende der Spur hinaus (sonst zählt „8 m hineingehen und umdrehen“ als ganze Straße). Lücken über 60 s werden nicht überbrückt. Querende Seitenstraßen zählen nicht
- Auf dem Gerät: Kacheln rund um alle Spuren von OpenFreeMap laden, abgleichen, gesehene Meter je Gebiet (alle Ebenen) summieren; Prozent = gesehen / gesamt. Autofahrten zählen nur mit Schalter. Live während des Aufzeichnens (alle 10 neuen Punkte)
- Karte: Gesehenes als gelber Textmarker-Strich, Spur als gestrichelte Tintenlinie; beim Aufzeichnen Zoom auf Straßenebene
- Fortschritt wird aus den Rohdaten auf dem Gerät berechnet (alle Runden); Speicherung als Abdeckung in der Datenbank (für mehrere Geräte, Ranglisten) folgt später
- Getestet mit simuliertem Spaziergang auf echter Straße (Wupperstraße, Lövenich): 148 m gelaufen, 0,2 km entdeckt, Gebiet automatisch gewechselt

## 19.11.2026: Schritt 1b/1c Standort und Aufzeichnen (Web-App)
- „Losziehen“: GPS mit hoher Genauigkeit, solange die App offen ist; Bildschirm bleibt an (Wake Lock). Hintergrund-Aufzeichnung erst mit der iPhone-App (Phase 3), die App sagt das beim Aufzeichnen
- GPS-Punkte mit Ungenauigkeit über 25 m, ohne Zeitfortschritt oder mit Sprüngen über 50 m/s werden aussortiert; Lücken über 60 s werden nicht überbrückt; Fortbewegung nach Median-Tempo (bis 7,2 km/h zu Fuß, bis 30 km/h Rad, darüber Auto) – `packages/core/src/track.ts`
- Gespeichert alle 10 s auf dem Gerät (IndexedDB); bricht die App ab, wird die Runde beim nächsten Öffnen am letzten Punkt beendet. Nach „Beenden“ und bei Netz: Rohdatei komprimiert nach Supabase Storage, Zusammenfassung in `tracks`
- Karte folgt der Position, zeigt die Spur gelb und wählt automatisch das Gebiet, in dem man gerade ist
- Getestet mit simuliertem Spaziergang (Playwright): 35 m, zu Fuß, gesichert, Datei 96 Byte. Echter Test draußen steht aus

## 19.11.2026: Orte per Name hinzufügen; Hameln, Emmerthal, New York City
- `npm run region -- "<Name>"` sucht den Ort in Overture (Stadt/Gemeinde bevorzugt, dann Einwohnerzahl, ähnliche Schreibweisen), schreibt die Konfiguration und baut; Tiefe automatisch (bis 2 Ebenen)
- Gleiche Ebene darf sich nicht überlappen: liegt ein Gebiet in einem anderen (in beide Richtungen geprüft), bleibt das größere. Köln dadurch exakt 86 Stadtteile (vorher 87 mit Grenzort Horbell)
- Hameln: Kernstadt + 10 Ortsteile, 12 Viertel darunter, 332,7 km Straßen
- Emmerthal (Eingabe „Emmertal“ automatisch korrigiert): 163,7 km, nur 2 Ortsteile mit Grenzen in OSM (Grohnde, Latferde)
- New York City: 5 Boroughs, 9.614,7 km Straßen (Stadt nennt ca. 6.000–6.300 Meilen ≈ 9.700–10.100 km). Viertel-Ebene bewusst weggelassen (OSM/Overture dort Mischmasch aus Community Boards und Historic Districts); später offizielle Neighborhood Tabulation Areas

## 19.11.2026: Rohdaten vorerst in Supabase Storage statt R2
- R2 ließ sich im richtigen Cloudflare-Konto nicht einfach einschalten (Michi hat zwei Konten; R2 wurde im leeren Zweitkonto aktiviert, das Einschalten geht nur im Dashboard). Statt dieser Hürde: privater Bucket `spuren` in Supabase Storage (EU, Irland), Ordner je Nutzer:in `spuren/<user_id>/<track_id>.json.gz`
- Zugriff nur auf den eigenen Ordner (Policies in `supabase/migrations/20261119210000_storage_spuren.sql`), mit zwei Testkonten geprüft. Vorteil: die App lädt direkt hoch, kein eigener Server-Code nötig
- Kosten: 1 GB frei, Pro-Tarif 100 GB. Bei vielen Nutzer:innen später Umzug nach R2 (keine Traffic-Gebühren); Dateien und Ordnerstruktur bleiben gleich
- Supabase-Sicherheits-Check meldet „anonyme Anmeldung“ als Hinweis; das ist gewollt (Start ohne Konto)
- Offen bei Cloudflare: im Zweitkonto liegt ein leerer Bucket `streifzug-daten`, kann gelöscht werden

## 19.11.2026: Regionen per Befehl, weltweit gleiche Quellen
- Wunsch Michi: neue Städte, Dörfer, Bundesländer, Länder ohne großen Aufwand. Lösung: eine Konfigurationsdatei je Region (`regionen/<id>.json`) und ein Befehl `npm run region -- <id>`; Anleitung als Skill `region-hinzufuegen`
- Gebietsgrenzen jetzt aus Overture Maps „divisions“ (aus OpenStreetMap, ODbL), über den Eltern-Stammbaum (`parent_division_id`), weil die Ebenen-Namen je Ort schwanken (Kölner Stadtteile mal „macrohood“, mal „neighborhood“). Überlappende Gebiete gleicher Tiefe werden ausgesiebt
- Köln mit Overture: 9 Bezirke, 87 Gebiete (86 Stadtteile + Grenzort Horbell), 2.273,9 km; Weiden unverändert 28,3 km. Die Kölner Sonderdaten (Stadt Köln, CC BY) sind ersetzt
- Zweite Region: Freising (Wurzel locality, Tiefe 1): 9 Stadtteile, 281,8 km Straßen; Stadtteile decken nur ca. 114 km ab, weil OSM dort nicht die ganze Stadt in Viertel teilt
- Straßen-Kacheln liegen nicht mehr im Repo; die App wird sie in 1c/1d direkt von OpenFreeMap laden und mit `packages/core` auf dem Gerät auswerten. Im Repo nur Grenzen und km-Summen (klein)
- Grenzen der Methode: Bundesländer/Länder bis auf Stadtteil-Ebene brauchen die eigene Verarbeitung (Job, R2, Laden nach Sichtbereich)

## 19.11.2026: Schritt 1a Straßendaten
- Quelle: OpenStreetMap über die OpenFreeMap-Vektorkacheln (OpenMapTiles-Schema, Zoom 14) statt Overpass oder Geofabrik (beide sperren Rechenzentren). Vorteil: dieselbe Quelle funktioniert weltweit und später auch direkt auf dem Gerät
- Zählregeln aus `packages/core/src/rules.ts` gelten unverändert; `omt.ts` übersetzt die Kachel-Felder. Einschränkung: Gehwege neben Straßen sind in den Kacheln nicht gekennzeichnet und zählen bei eingeschaltetem Schalter „Fuß- und Radwege“ mit
- Kachelränder werden abgeschnitten (`clip.ts`), damit nichts doppelt zählt
- Jede Straße zählt genau einmal, auch mit zwei Fahrbahnen (Wunsch Michi): parallele Linien derselben Straßenart zählen je zur Hälfte (`parallel.ts`). Hauptstraßen bis 35 m Abstand (Mittelstreifen, Bahn), Wohnstraßen bis 22 m (damit zwei getrennte Straßen mit Häusern dazwischen nie verschmelzen). Ein Partner zählt nur, wenn er seitlich daneben liegt; das nächste Teilstück derselben Straße ist keine zweite Fahrbahn (Fehler gefunden und mit Test abgesichert). Das Einbahn-Feld der Kacheln ist dafür unbrauchbar
- Ergebnis Stand 19.11.2026 (nach Korrektur): Köln 2.274 km Straßen, Weiden 28,3 km. Vorher: Köln 2.255 km (Stadt Köln nennt ca. 2.600–2.800 km inkl. Wirtschafts- und Zufahrtswege), Weiden 28,0 km. Gegenprobe Weiden: Ostlandstraße ca. 1,0 km, Goethestraße ca. 0,6 km, Moltkestraße ca. 0,45 km, Aachener Straße vorher doppelt (4,6 km), jetzt einfach gezählt
- Ausgabe: `apps/web/public/strassen/14/<x>/<y>.json` (358 Kacheln, 7,4 MB, werden bei Bedarf geladen und auf dem Gerät gehalten) und `apps/web/public/gebiete/koeln-summen.json`; neu erzeugen mit `npm run strassen:koeln`

## 19.11.2026: Köln-Viertel auf der Karte
- Offizielle Grenzen der 86 Stadtteile und 9 Stadtbezirke (Stadt Köln, Offene Daten, CC BY; Kopie aus github.com/KoelnAPI/data, Stand 2013, seit 2007 unverändert eingeteilt). Aufbereitet mit `scripts/gebiete-koeln.mjs` (mapshaper, gemeinsame Grenzen bleiben deckungsgleich), liegen in `apps/web/public/gebiete/`
- Karte zeigt Grenzen und Namen beim Herauszoomen, Antippen wählt einen Stadtteil fürs Blatt. Namensnennung „Stadtteilgrenzen: Stadt Köln“
- Für andere Städte später OSM-Grenzen (admin_level 9/10) über die eigene Verarbeitung; die Kölner Server und Overpass sperren Rechenzentren, darum hier die GitHub-Kopie

## 19.11.2026: UX und Anmeldung
- UX laut `docs/ux/UX-KONZEPT.md`: Reiter Karte · Gebiete · Streifzüge, Profil als Knopf oben rechts auf der Karte
- Start ohne Konto: anonyme Supabase-Sitzung beim ersten Öffnen; Konto (Mail-Link, Apple) wird später verknüpft
- Vor dem öffentlichen Start: Schutz gegen massenhaft angelegte anonyme Konten (CAPTCHA, z. B. Cloudflare Turnstile) und Aufräumen verwaister anonymer Konten
- Datenbank-Schema `supabase/migrations/20261119180000_init.sql`: areas, user_settings, tracks, user_tile_coverage, user_area_progress, privacy_zones; Zeilenschutz je Nutzer:in, Sicherheits-Check von Supabase ohne Befund

## 19.11.2026: Phase 0 begonnen
- Cloudflare-Pages-Projekt `streifzug` per API angelegt und mit GitHub verbunden: https://streifzug.pages.dev
- Supabase: Site-URL und erlaubte Weiterleitungen auf streifzug.pages.dev und localhost gesetzt
- Design „Textmarker auf dem Stadtplan“ statt Papier-Creme mit Orange (siehe PLAN Abschnitt 6)
- Supabase-Projekt liegt in Irland (eu-west-1) statt Frankfurt: EU und DSGVO-konform, Unterschied in der Antwortzeit spielt durch „offline zuerst“ keine Rolle
- Code und Kommentare auf Englisch (für spätere Entwickler:innen), Oberfläche auf Deutsch
- Overpass sperrt Server aus Rechenzentren (auch die Claude-Umgebung). Die App lädt Straßendaten direkt vom Gerät; zum Testen hier brauchen wir Beispieldaten
- MapLibre 6: Worker-Datei wird über `setWorkerUrl` eingebunden, sonst lädt die Karte im Build nicht

## 19.11.2026: Skalierungs-Check vor dem Anlegen
- Fortschritt hängt nicht an OSM-Straßen-IDs: Wahrheit = Rohdaten (R2) + Abdeckung im H3-Raster; Prozente sind Zwischenspeicher und neu berechenbar
- Speicherung je Nutzer:in und Kachel als kompakter Block statt einer Zeile je Straßenstück
- Straßendaten als Kacheln (Zoom 14) statt Stadtpakete; große Dateien auf Cloudflare R2 (keine Traffic-Gebühren)
- Offline zuerst, IDs vom Gerät, Uploads dürfen doppelt ankommen, Abdeckung wird vereinigt (konfliktfrei)
- Anmeldung ohne Passwörter, neutrale Bundle-ID, alles einer Person unter ihrer ID (vollständig löschbar)

## 19.11.2026: Start
- Eigene App „Streifzug“ (Arbeitstitel), nicht Teil von Lohmis
- Erst Web-App zum Ausprobieren, dann iPhone-App (Expo) mit Hintergrund-Aufzeichnung
- Zählregeln, Messgröße, Rohdaten dauerhaft, Teilen früh: siehe `PLAN.md` Abschnitt 1
- Stack: TypeScript-Monorepo, React + MapLibre, Supabase (Frankfurt), Cloudflare Pages
- Geld ist eine Option mit Entscheidungs-Toren, siehe `BUSINESSPLAN.md`
