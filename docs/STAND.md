# Stand (22.11.2026)

Live: https://streifzug.pages.dev · Repo: lohmannmichael/streifzug · Umgebung „Michis Apps“ (Supabase- und Cloudflare-Token)

**Geltender Plan: `docs/PLAN-3.md` (Bauplan Fassung 3, Umbauplan).** Fassung 2 (`docs/PLAN.md`) gilt weiter für Zählregeln, Datenbasis und Design-System. Ältere Notizen: `docs/archiv/STAND-bis-2026-11-22.md`.

## Was läuft
- Autofahrten folgen der Route (13.12., Abgleich-Version 30): keine Stummel an Auffahrten und Brücken, kein Radweg statt Straße, Kuli-Linie bis zur Kreuzung
- Eine Kuli-Linie je Straße (12.12.): blau nur eine Fahrbahn, kein Radweg neben blauer Straße
- Freising-Reise (11.12., Abgleich-Version 29): Pausen-Brücke über Nacht (bis 20 h), zweite Fahrbahn nur bei gleichem Straßennamen, Zipfel einer Fahrbahn an fremder Kuli-Linie blau statt gelb, einzelne Kuli-Schnipsel unter 50 m weg, Kartenkachel-Fehler werden nicht mehr als „leer“ gespeichert. 30 Prüffälle bestehen, durchgehend 36 von 75 (ohne die lange Fahrt). Details: `docs/entscheidungen.md`
- Belastungstest (05.12.): `apps/web/src/werkzeuge/robust.ts` verschlechtert Michis Punkte (seltener, Lücken, Rauschen, Funklöcher) und misst Treffer, Zusatz und „durchgehend“. Nach Änderungen am Abgleich laufen lassen; Treffer bei „alle 20 s“ und „20 % fehlen“ sollen nicht unter 97 % fallen
- Messgröße „Wege durchgehend gezeichnet“ (`faelle.ts`, 05.12.): 21 von 46. Nächste Schritte: Überwege über zweibahnige Straßen als Verbindung zeichnen (nur die Linie, kein Gelb daneben)? Autobahnauffahrten verbinden; die Zahl darf nie sinken
- Prüffälle (30.11.): `apps/web/src/werkzeuge/faelle.ts`, 25 Fälle (2 feste Regeln, alle Meldungen seit 24.11.) gegen Michis Punkte, alle erfüllt. Jede neue Meldung wird ein Fall; vor jedem Push am Abgleich/Zeichnen/Rückblick müssen alle bestehen (CLAUDE.md)
- Plan genauer (29.11., Abgleich-Version 24): Stücke enden an Kreuzungen (keine Lücken an Ecken, keine Stummel), beide Fahrbahnen gelb, kurze Lücken zwischen Wegen verschiedener Tage geschlossen, Straße vor dem Haus über eine Brücke vom Zuhause, Wege neben der Route (Parkplatzgassen) fallen weg. Prüfwerkzeug: `apps/web/src/werkzeuge/plan.ts` (rechnet den Plan aus einer Punkte-Datei wie die App)
- Rückblick beim Öffnen und unter Rückblicke (Tipp auf einen Tag) als Polaroid (25.11.: Bild je Tag oder je Weg, blättern, km unterwegs und neu, Schalter in Stifte), darin bzw. sonst als ruhig schwebende Drohne (feste Höhe Zoom 15, Kamera gleitet nur nach, Autofahrten als Flug, höchstens 40 s; Schalter in Einstellungen → Stifte, aus = ruhig), oben „+340 m neu“ und „Neu/Komplett: Straße“
- 23 Orte: Köln, Umkreis 20 km um Weiden (18 Gemeinden), Freising, Hameln, Emmerthal, New York
- GPS-Zappeln im Haus gilt als Halt (nicht gezeichnet, macht nichts gelb)
- Gespeicherte Ergebnisse gelten nur für eine Version der Kartendaten; nach einem OpenFreeMap-Update wird einmal alles neu gerechnet
- Lücken in Autofahrten (bis 400 m) und nach Overland-Pausen werden nachgezeichnet, `ABGLEICH_VERSION` 12
- Öffnen am letzten Standort (letzter Overland-Punkt oder Standort-Knopf), nicht am zuletzt gewählten Ort
- Ort hinzufügen: Pass → Orte → Suche, Ort wird vorgemerkt und beim nächsten Mal aufgenommen
- Plan im Druck-Stil, Textmarker (deckend) für zu Fuß und Rad, rote Kuli-Linie für gefahren, Parkwege schmal gelb (zählen nicht)
- Blatt mit zwei Höhen, Pass oben rechts (Orte, Stempel, Rückblicke, Einstellungen), Stempel mit Tinten-Filter
- Aufzeichnung über Overland, Abholen beim Öffnen und alle 5 Minuten, Rückblick beim Öffnen (F1: jeder Weg einzeln nachgefahren, dünne Tintenlinie, Gelb im selben Takt, Auto rot und schnell)
- Nach einem Flug: weiter Sprung nach mindestens 10 Min. Pause gilt als neuer Anfang, nicht als Ausreißer
- Erkennung: Abschnitte je Halt, Auto nur bei passendem Tempo, eine Fahrt mit einmal über 40 km/h ist Auto, Ecken und kurze Lücken werden geschlossen, Lücken entlang der Straße nachgezeichnet, Gegenfahrbahn zählt mit, Wirtschaftswege und Zufahrten ab 100 m schmal gelb
- Oberflächentests (E1): 28 Abläufe im iPhone-Format, laufen bei jedem Push auf GitHub (`npm run e2e`)
- Karte in Teile mit je einer Aufgabe zerlegt (E2, `karte/`)
- Öffnen zeigt sofort den letzten Stand (E3, Gerätedatenbank `streifzug-stand`); Messung mit einem Jahr Daten: `MESSEN=1 npx playwright test e2e/tempo.spec.ts`
- Orte bei Bedarf (E4): vorab nur die Orte-Liste; ein Ort wird geladen, wenn der Plan hinschaut, dort Wege liegen oder er geöffnet wird; danach bleibt er auf dem Gerät (Zwischenspeicher „orte“, bis etwa 100 Orte)
- Stempel für Orte und Länder (F7): „Köln betreten“, „Einreise DE“, datiert mit dem ersten Weg dort
- Rückblicke mit Kacheln (F2): Diese Woche, Monat, Jahr, vergangene Monate; Abspielen eines Zeitraums mit Datum oben und Zahlen am Ende; „Dein Oktober ist fertig“ im Blatt
- Straße komplett (F4): Name mit Textmarker unterlegt, Etikett „komplett seit“, Viertel bei 100 % fein schraffiert, Stempel „Straßen komplett“ zählt
- Deutschland-Blick (F5): unter Zoom 8,5 feine Linien aller Wege und ein Punkt je Ort, Tipp öffnet den Ort
- Reisen (F6): Orte → Reisen (über 50 km von Zuhause, mindestens eine Nacht), Rückblick je Reise, umbenennbar
- Zeitreise (F3): Rückblicke → Zeitreise, Schieber vom ersten Tag bis heute, Plan, Prozent und (herausgezoomt) Schraffur und Zahlen aller Viertel laufen mit
- Plan: eine Linie je Straße (Gehwege neben Straßen, zweite Fahrbahn, Rot neben Gelb, kurze Stummel und Schlaufen an Kreuzungen werden nicht gezeichnet)
- Orte ohne Region: behalten, „Wird vorbereitet“, Wünsche in `region_wishes`
- Konto: anonym; neues Konto nur, wenn das alte wirklich gelöscht ist; Overland-Verbindung und eigene Wege werden vom Server zurückgeholt

## Etappen (Fassung 3)
| Etappe | Schritte | Stand |
|---|---|---|
| A Sichern | A1 Repo bereinigen · A2 Konto (Mail + Passwort) · A3 Exportieren | erledigt und von Michi geprüft (22.11.) |
| B Blatt | B1 Inhalt kürzen · B2 zwei Höhen, folgt dem Finger · B3 Herunterziehen aus dem Inhalt | erledigt (22.11., Höhe 75 % nach Michis Wunsch) |
| C Vertrauen | C1 Statuszeile Aufzeichnung · C2 Abschnitt umstellen · C3 Fehler und Wartezustände · C4 Zuhause-Zone entfernen | fertig (22.11.) |
| D Aufbau | D1 Pass · D2 Orte · D3 Stempel · D4 Rückblicke · D5 Einstellungen · D6 Quellenhinweis · D7 Wörter · D8 Altes entfernen | fertig (22.11.), Michi prüft eine Woche |
| E Robust | E1 Oberflächentests · E2 Karte aufteilen · E3 Tempo · E4 Orte bei Bedarf laden | erledigt (22.11.) |
| F Neues | F1–F7 | alle erledigt (22.11.), Michi prüft am iPhone |

## Offene Fragen an Michi
- 13.12.: Nach dem Neuöffnen die Fahrt Freising–München prüfen (Kreuz München-Süd, Schleife Unterhaching, Neustift)
- 12.12.: Nach dem Neuöffnen prüfen: Freising nur eine blaue Linie je Straße, Isarstraße ohne gelben Gehweg, Innenstadt nach dem Senden
- Abbiegespuren an der Kreuzung Aachener/Bonnstraße noch gelb: über die Kartendaten erkennen?
- 29.11.: Polaroid im Dunkelmodus (helles Fotopapier) und Gelb, das mit dem Stift kommt, am iPhone prüfen
- 29.11.: Nach dem Neuöffnen am iPhone prüfen: Kronstädter/Bistritzer, Am Kliepesch, Frechener Weg/Gertrudisstraße, Ignystraße (kein Stummel), Ludwig-Jahn-Straße vor dem Haus, Aachener und Goethestraße beide Fahrbahnen, Parkplatz Bonnstraße, Weg im Süden. Bahnstraße war blau: mit den heutigen Regeln gelb. Abbiegespuren Aachener/Bonnstraße noch gelb: stören sie?
- 23 Orte: Köln, Umkreis 20 km um Weiden (18 Gemeinden), Freising, Hameln, Emmerthal, New York
- GPS-Zappeln im Haus gilt als Halt (nicht gezeichnet, macht nichts gelb)
- Gespeicherte Ergebnisse gelten nur für eine Version der Kartendaten; nach einem OpenFreeMap-Update wird einmal alles neu gerechnet
- Lücken in Autofahrten (bis 400 m) und nach Overland-Pausen werden nachgezeichnet, `ABGLEICH_VERSION` 12
- Öffnen am letzten Standort (letzter Overland-Punkt oder Standort-Knopf), nicht am zuletzt gewählten Ort
- Ort hinzufügen: Pass → Orte → Suche, Ort wird vorgemerkt und beim nächsten Mal aufgenommen
- Reisen (F6): Reisenamen sollen ins Konto (bisher nur auf dem iPhone)?
- Ort hinzufügen ohne Claude: nächtlicher automatischer Lauf auf GitHub, der vorgemerkte Orte aufnimmt (braucht einmal einen Schlüssel bei GitHub)? Suche am iPhone testen (in der Claude-Umgebung gesperrt)
- 27.–29.11. am iPhone prüfen: Polaroid (größer, verschwommen, „Fertig“, Punkt bleibt im Bild, gerade Linie); Monatsrückblick (ohne Schraffur, näher, Zahl); blauer Schnipsel 28.11. 16:13 jetzt zu Fuß; Danziger Straße (Pausen-Brücke) und 21.11. Braugasse/Am Heidstamm; Zuhause erkannt (Weiden), kein Rückblick mehr für Bewegung im Haus; Schild an der Autobahnauffahrt
- Routenerkennung (Idee B, 29.11.): ergänzend eingeschaltet (+385 m bei Michi). Michi prüft noch Emil-Schreiterer-Platz und Am Kliepesch. Messwerkzeug: apps/web/src/werkzeuge/vergleich.ts
- Offen zur Entscheidung: „neu gesehen“ im Monatsrückblick zählt Fußwege mit, die Prozente nicht (umstellen?); Zuhause in den Einstellungen anzeigen/ändern?
- Wege schöner gezeichnet (25.11.: glätten, auf Straßen einrasten, saubere Ecken) am iPhone prüfen
- Polaroid beim Öffnen (25.11.) ausprobieren: Größe, Tempo, Pause zwischen Bildern, Beschriftung?
- Schwebende Drohne (25.11.) ausprobieren: Höhe, Tempo, Ruhe der Kamera? Bleibt sie oder die ruhige Variante?
- GPS-Zappeln: Sind die Zacken weg, wird die eigene Straße vor der Haustür noch gelb?
- Fehlendes Gelb (Ludwig-Jahn-Straße, Hans-Willy-Mertens-Straße) kam vom Karten-Update am 22.11. (behoben am 24.11.): nach dem Neuöffnen prüfen, ob beide jetzt gelb sind
- Plan Abschnitt 10: Monatsrückblick als Video? Backlog (Umweg-Tipp, Steckbrief, Trampelpfade, Heute vor einem Jahr, Rekorde, Fast fertig) rein oder raus? App weitergeben (Einladungs-Code, Erste Schritte) wann?
- D8: Tabelle `privacy_zones` und alte Zonen-Funktionen löschen? (bleiben bis zu Michis Ja)
- Rückblick (F1): nah genug, zu schnell, zu langsam? (an drei echten Tagen prüfen)
- Wirtschaftswege und Zufahrten ab 100 m werden schmal gelb gezeichnet: passt das so?
- Notizen aus der Prüfwoche (Etappe D) fehlen noch; in der Sitzung vom 22.11. stand nur der Platzhalter
- Eine Woche normal nutzen (Abschluss Etappe D) und aufschreiben, wo er sucht oder was hakt
- Overland: „Min Time Between Points“ auf 10 s stellen; Mitteilungen von Overland ggf. aus (Statuszeile in Unterwegs reicht)
- Test, ob Overland nach „Location updates were stopped“ von selbst weiterläuft
- Anmelden mit Apple: später (Michi 22.11.: „Erst Mail, später Apple“), braucht Apple-Entwicklerkonto

## Zu Beginn jeder Sitzung
- `select name, meters, first_seen from region_wishes` prüfen und Orte mit `npm run region` aufnehmen
