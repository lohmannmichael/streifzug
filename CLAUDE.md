# CLAUDE.md: Unterwegs (früher Streifzug)

Claude Code liest diese Datei bei jedem Start.

## Was wir bauen

Name der App: **Unterwegs** (seit 21.11.2026). Technische Namen bleiben „streifzug“ (Repo, Cloudflare-Projekt und Adresse streifzug.pages.dev, Supabase-Tabellen, IndexedDB `streifzug`, localStorage `streifzug.*`), damit keine Daten verloren gehen.


Eine App, die aufzeichnet, wo Michi zu Fuß und mit dem Rad war, Straßen freischaltet und zeigt, wie viel Prozent einer Stadt, eines Bezirks und eines Stadtteils schon gesehen sind. Erst für Michi allein, von Anfang an so gebaut, dass daraus ein Produkt im App Store werden kann.

- **Geltender Plan: `docs/PLAN-3.md` = Bauplan Fassung 3 (Umbauplan, 22.11.2026)**: Etappen A–F, ein Schritt = ein Commit = eine Live-Version, nach jedem Schritt prüft Michi am iPhone. Fassung 2 (`docs/PLAN.md`) gilt weiter für Zählregeln, Datenbasis, Pipeline und Design-System, außer wo Fassung 3 etwas anderes sagt. Alter Plan: `docs/archiv/PLAN-fassung-1.md`. Logo, App-Symbol und Zielbilder: `docs/design/`
- Geschäftsseite: `docs/BUSINESSPLAN.md`
- Entscheidungen: `docs/entscheidungen.md` (neue Einträge oben, mit Datum)
- Aktueller Stand und nächste Schritte: `docs/STAND.md` (zu Beginn jeder Sitzung lesen, am Ende aktualisieren); Lizenzen: `docs/lizenzen.md`
- Ideenliste: `docs/IDEEN.md` (neue Ideen von Michi dort eintragen, mit Datum)

## Stack

- Monorepo: `packages/core` (TypeScript, Logik mit Tests), `apps/web` (Vite + React + TypeScript + MapLibre GL JS, Web-App auf dem Homescreen), `supabase/` (Migrationen, Zugriffsregeln)
- Supabase (Postgres + PostGIS, Auth), Projekt `jbtrjmuztsjnzpokmymq`, Region Irland (EU). Jede Tabelle mit `user_id` und Row Level Security
- Rohdaten der Aufzeichnungen: Supabase Storage, privater Bucket `spuren`, Ordner je Nutzer:in. Später bei vielen Nutzer:innen Umzug nach Cloudflare R2
- Web-Hosting: Cloudflare Pages, Projekt `streifzug`, Adresse https://streifzug.pages.dev. Jeder Push nach `main` wird automatisch veröffentlicht (Build `npm run build`, Ausgabe `apps/web/dist`, `NODE_VERSION=22`). Nach jedem Push prüfen, ob die Veröffentlichung durchgelaufen ist (Pages-API, Token liegt in der Umgebung „Michis Apps“)
- Karte: MapLibre + OpenFreeMap. Straßen aus OpenStreetMap über die OpenFreeMap-Vektorkacheln, Gebietsgrenzen aus Overture Maps (beides weltweit einheitlich; Overpass, Geofabrik und die Kölner Open-Data-Server sperren die Claude-Umgebung). Namensnennung „© OpenStreetMap-Mitwirkende“, „Overture Maps“
- Regionen: `regionen/*.json` → `apps/web/public/regionen/` (Grenzen, Namen, km je Gebiet, Index). Die App liest den Index, neue Regionen brauchen keine Code-Änderung

## Datenbank

- Migrationen liegen in `supabase/migrations/` und werden über die Supabase-Verwaltungs-API eingespielt (`POST /v1/projects/<ref>/database/query`, Token liegt in der Umgebung „Michis Apps“). Danach den Sicherheits-Check prüfen (`GET /v1/projects/<ref>/advisors/security`)
- Edge Functions liegen in `supabase/functions/<name>/index.ts` und werden über die Verwaltungs-API veröffentlicht (`POST /v1/projects/<ref>/functions/deploy?slug=<name>`, multipart mit `metadata` und Datei). `overland` empfängt Punkte der Overland-App (ohne JWT-Prüfung, eigener Schlüssel)
- Die Oberfläche lädt nur eigene Runden; Importe und Overland-Wege verarbeitet nur der Hintergrund-Worker (`apps/web/src/daten/abgleich.worker.ts`). Keine `push(...liste)`/`Math.min(...liste)` mit großen Listen
- Die App nutzt nur den öffentlichen Publishable Key (`apps/web/src/konfig.ts`); was jemand sehen darf, regelt der Zeilenschutz (RLS)
- Supabase-Anfragen laufen erst, wenn man sie mit `await` oder `.then()` abwartet
- Browser-Tests legen anonyme Konten an. Aufräumen nur gezielt: die IDs der Testkonten merken und genau diese löschen, nie pauschal „alle anonymen der letzten X Minuten“ (könnte Michis echtes Konto treffen). Dateien in Storage nur über die Storage-API löschen (direktes SQL ist gesperrt)

## Befehle

- `npm install` einmal, dann `npm run dev` (Web-App lokal), `npm test` (Tests), `npm run check` (Typen, Tests, Build und Oberflächentests wie in der GitHub-Prüfung)
- `npm run e2e`: Oberflächentests (Playwright, `apps/web/e2e/`, braucht vorher `npm run build`). Server und Kartendienst werden im Test ersetzt, kein echtes Konto. Fehlen aufgenommene Kartenkacheln (neue Testwege): `AUFNEHMEN=1 npm run e2e`; Testwege neu erzeugen: `npx tsx apps/web/e2e/werkzeuge/wege-erzeugen.ts`
- Michis gemeldete Stellen prüfen: `cd apps/web && NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1 npx tsx src/werkzeuge/faelle.ts <punkte.json>`; Plan als GeoJSON: `src/werkzeuge/plan.ts <punkte.json> <ziel.geojson>`; Belastungstest (Punkte verschlechtert, etwa 2 Minuten): `src/werkzeuge/robust.ts <punkte.json>`. Punkte-Datei (nur in den Scratchpad, nie ins Repo) über die Verwaltungs-API: `select extract(epoch from t)*1000 as t, lon, lat, acc, motion, speed from received_points where user_id = (select user_id from received_points group by 1 order by count(*) desc limit 1) order by t`
- `npm run region -- "<Ortsname>"`: neuen Ort finden und aufnehmen; `npm run region -- <id>`: bestehende Region neu berechnen. Ablauf, Prüfung und Grenzen: Skill `region-hinzufuegen`

## Regeln

- Code und Kommentare auf Englisch, Oberfläche und Doku auf Deutsch

- Immer nur den aktuellen Schritt aus `docs/PLAN-3.md` bauen, in kleinen, prüfbaren Schritten (Skill `incremental-implementation`). Nichts Neues vor Etappe F; Ideen in `docs/IDEEN.md`. Aufzeichnung über Overland, kein Apple-Entwicklerkonto, keine native App
- Logik in `packages/core` immer mit Tests (Skill `test-driven-development`)
- Michis Meldungen (Screenshot „hier war ich nicht“, „das fehlt“, „das springt“): erst mit seinen echten Punkten nachstellen (nur lesend), dann als Fall in `apps/web/src/werkzeuge/faelle.ts` aufnehmen (muss mit dem alten Stand scheitern), dann beheben. Vor jedem Push, der Abgleich, Zeichnen oder Rückblick ändert, laufen alle Fälle; alle müssen bestehen, sonst nicht veröffentlichen
- Jede Änderung kurz und verständlich erklären; Michi ist kein Entwickler und pflegt die App mit Claude
- Keine Geheimnisse ins Repo (Schlüssel, Tokens, Passwörter); `.env*` in `.gitignore`
- Abgleich Weg → Straße läuft auf dem Gerät; Rohdaten komprimiert als Datei, nicht als Tabellenzeilen
- Daten exportierbar und löschbar halten (DSGVO). Daten sind heilig: nichts löschen, was Rohdaten, Konten oder Dateien in `spuren` enthält, ohne Michis Ja
- Oberfläche: Deutsch, Du-Form, keine Emojis, kurze Texte, gendern mit Doppelpunkt (Nutzer:innen). Alle Texte in einer Sprachdatei (später Englisch)
- Design laut `docs/PLAN.md` Abschnitt 4 (Design-System, Verbotsliste gegen den „KI-Look“) und 5 (Animationen); bei Oberflächen-Arbeit die Skills `frontend-design`, `ui-ux-pro-max`, `web-design-guidelines`, `accessibility-engineering` nutzen
- Vor neuen Bibliotheken: offizielle Doku prüfen (Skill `source-driven-development`)

## Erfahrungen (immer beachten, aus Michis Meldungen 22.–30.11.2026)

- Ändert sich eine Regel im Abgleich, `ABGLEICH_VERSION` in `apps/web/src/daten/rechnen.ts` hochzählen, sonst rechnet das iPhone mit alten Ergebnissen weiter
- Neue Regeln fürs Bereinigen oder Trennen von Punkten wirken nicht von selbst auf schon gespeicherte Wege: beim Laden nachziehen (Worker `andereLaden`: bereinigen, getrennte Overland-Wege zusammenführen)
- Michis Bild zuerst auf die Version prüfen (Polaroid-Aussehen, „Version vom …“ unter Einstellungen); oft lief noch der alte Stand. Ihm dann sagen: App ganz schließen und neu öffnen
- Änderungen an den Straßenstücken (`pieces.ts`): Gesamt-km eines Ausschnitts vorher/nachher messen (Abweichung unter 0,1 %, sonst Orte neu berechnen); Stück-Kennungen ändern sich, also Abgleich-Version hoch
- Nur gemessene Ursachen beheben: erst mit Michis Punkten nachstellen (`plan.ts`, Bild mit Punkten), dann ändern; jede neue Regel mit seinen Daten vorher/nachher vergleichen und nicht Gemeintes (zum Beispiel echte kurze Straßen) ausschließen
- Oberfläche (Polaroid, Rückblick, Karte): im Test-Browser Bildschirmfotos in hell und dunkel zu mehreren Zeitpunkten ansehen, nicht nur Tests laufen lassen. Bei Geschmacksfragen 2–3 Varianten als Bild zeigen und Michi wählen lassen
- Maße von Elementen mit Animation erst nach dem Ende der Animation nehmen (das iPhone ist nach einem Update stark beschäftigt)
- Oberflächentests dürfen nicht von Uhrzeit oder Datum abhängen (Testwege über Mitternacht, Reisen)
- Autofahrten: Punkte liegen 100–300 m auseinander, Tempo bis 300 km/h ist echt (Autobahn, ICE); Autobahnen sind keine gezählten Stücke, aber Teil des Netzes für die Kuli-Linie
- Nach jedem Push die Veröffentlichung prüfen und Michi die Uhrzeit der Version nennen

