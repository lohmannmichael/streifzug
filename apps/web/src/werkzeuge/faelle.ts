/**
 * Michi's cases (Michi, 30.11.2026: "alles, was ich hier reinschicke, soll so gebaut werden, dass
 * es nicht mehr vorkommt"). Every place he reported is a case with what it must look like. Before
 * any change to matching or drawing, all cases run against his real points (read only); a change
 * goes live only when all pass. New reports are added here. The points never go into the repo.
 *
 *   cd apps/web && NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1 npx tsx src/werkzeuge/faelle.ts /pfad/zu/punkte.json
 *
 * Points file: JSON list of {t (ms), lon, lat, acc, motion} from `received_points` (see CLAUDE.md).
 */
import { readFileSync } from "node:fs";
import { distanceM, distanceToLineM, type LonLat, type Piece } from "@streifzug/core";
import { strassenName } from "../daten/strassen";
import { fixesAus, planRechnen, type Plan } from "./planRechnen";

type Pruefung = (plan: Plan) => Promise<string | null> | string | null;
interface Fall {
  /** Date Michi reported it and what he said, short. */
  gemeldet: string;
  was: string;
  pruefen: Pruefung;
}

const nah = (liste: Iterable<Piece>, punkt: LonLat, m: number, kind?: Piece["kind"]) => [...liste].filter((p) => (!kind || p.kind === kind) && distanceToLineM(punkt, p.coords) <= m);

/** Something yellow is drawn within `m` of the point. */
const gezeichnet = (punkt: LonLat, m = 6): Pruefung => (plan) => (nah(plan.gelb, punkt, m).length ? null : `nichts Gelbes bis ${m} m`);
/** Nothing yellow (of that kind) is drawn within `m` of the point. */
const nichtGezeichnet = (punkt: LonLat, m = 6, kind?: Piece["kind"]): Pruefung => (plan) => {
  const da = nah(plan.gelb, punkt, m, kind);
  return da.length ? `gelb gezeichnet: ${da.map((p) => p.id).join(", ")}` : null;
};
/** No counted street within `m` of the point. */
const nichtGezaehlt = (punkt: LonLat, m = 5): Pruefung => (plan) => {
  const da = nah(plan.aktiv.values(), punkt, m, "street");
  return da.length ? `gezählt: ${da.map((p) => p.id).join(", ")}` : null;
};
/** No pen line within `m` of the point. */
const keinKuli = (punkt: LonLat, m = 8): Pruefung => (plan) => {
  const da = nah(plan.rot, punkt, m);
  return da.length ? `Kuli: ${da.map((p) => p.id).join(", ")}` : null;
};
const alle = (...p: Pruefung[]): Pruefung => async (plan) => {
  for (const x of p) {
    const f = await x(plan);
    if (f) return f;
  }
  return null;
};

export const FAELLE: Fall[] = [
  { gemeldet: "29.11. Bistritzer Straße", was: "Ecke Kronstädter/Bistritzer Straße geschlossen", pruefen: gezeichnet([6.8429, 50.93122]) },
  { gemeldet: "29.11. Frechener Weg", was: "Abbiegung Frechener Weg → Gertrudisstraße geschlossen", pruefen: gezeichnet([6.82676, 50.93505]) },
  { gemeldet: "29.11. Am Kliepesch", was: "Ecke Am Kliepesch/Am Clarenhof geschlossen", pruefen: gezeichnet([6.82797, 50.93596]) },
  { gemeldet: "29.11. Ignystraße", was: "kein Stummel nach Norden", pruefen: alle(nichtGezaehlt([6.84606, 50.93322]), nichtGezeichnet([6.84606, 50.93322], 4)) },
  {
    gemeldet: "29.11. Ludwig-Jahn-Straße",
    was: "Straße vor dem Haus gelb",
    pruefen: async (plan) => {
      if (!plan.heim) return "kein Zuhause erkannt";
      const vorDemHaus = nah(plan.gelb, plan.heim, 80, "street").length;
      return vorDemHaus ? null : "vor dem Haus nichts gelb";
    },
  },
  { gemeldet: "29.11. Aachener Straße", was: "beide Fahrbahnen gelb, ohne Lücke", pruefen: alle(gezeichnet([6.83578, 50.93838], 4), gezeichnet([6.83578, 50.93811], 4)) },
  {
    gemeldet: "29.11. Goethestraße",
    was: "beide Fahrbahnen gelb",
    pruefen: async (plan) => {
      const zwei = [...plan.aktiv.values()].filter((p) => p.kind === "street" && p.weight < 1 && distanceM(p.mid, [6.8336, 50.9395]) < 150);
      const namen = await Promise.all(zwei.map(strassenName));
      const goethe = zwei.filter((_, i) => namen[i] === "Goethestraße");
      const gezeigt = new Set(plan.gelb.map((p) => p.id));
      const fehlt = goethe.filter((p) => !gezeigt.has(p.id));
      return goethe.length === 0 ? "keine Fahrbahnen gezählt" : fehlt.length > goethe.length * 0.2 ? `${fehlt.length} von ${goethe.length} Stücken nicht gezeichnet` : null;
    },
  },
  { gemeldet: "29.11. Bonnstraße", was: "keine Parkplatzgasse gelb", pruefen: nichtGezeichnet([6.81538, 50.93888], 5, "path") },
  { gemeldet: "29.11. Süden", was: "kein Seitenweg an der Kronstädter Straße", pruefen: nichtGezeichnet([6.83952, 50.93007], 5, "path") },
  { gemeldet: "29.11. Bahnstraße", was: "gelb, nicht blau", pruefen: alle(gezeichnet([6.8395, 50.9405]), keinKuli([6.8395, 50.9405])) },
  { gemeldet: "29.11. Schulstraße", was: "Ende der Stichstraße gelb", pruefen: gezeichnet([6.83006, 50.93668]) },
  { gemeldet: "29.11. Gut Clarenhof", was: "keine Wegschnipsel", pruefen: nichtGezeichnet([6.8133, 50.937], 60, "path") },
  { gemeldet: "29.11. Aachener Straße Ost", was: "kein Radweg-Bogen neben der Straße", pruefen: nichtGezeichnet([6.8175, 50.93871], 4, "path") },
  {
    gemeldet: "30.11. Autofahrt",
    was: "Rückfahrt 13:47 ein Weg, ganz Auto, nichts gelb",
    pruefen: (plan) => {
      const von = Date.parse("2026-11-30T12:47:00Z");
      const bis = Date.parse("2026-11-30T12:52:00Z");
      const weg = plan.wege.filter((w) => w.some((f) => f.t >= von && f.t <= bis));
      if (weg.length !== 1) return `${weg.length} Wege statt einem`;
      const zuFuss = plan.punkte.filter((q) => q.fix.t >= von && q.fix.t <= bis && q.art === "aktiv");
      if (zuFuss.length) return `${zuFuss.length} Punkte zu Fuß`;
      const name = new Date(weg[0]![0]!.t).toISOString().slice(0, 16);
      const gelb = [...plan.herkunft].filter(([, w]) => w === name);
      return gelb.length ? `${gelb.length} Stücke gelb aus der Autofahrt` : null;
    },
  },
  { gemeldet: "30.11. Goldammerweg", was: "nicht blau (Auffahrt zur A1 daneben)", pruefen: alle(keinKuli([6.8501, 50.941]), keinKuli([6.85014, 50.9406])) },
];

const datei = process.argv[2];
if (datei) {
  const plan = await planRechnen(fixesAus(JSON.parse(readFileSync(datei, "utf8")) as Record<string, unknown>[]));
  let fehler = 0;
  for (const f of FAELLE) {
    const ergebnis = await f.pruefen(plan);
    if (ergebnis) fehler++;
    console.log(`${ergebnis ? "FEHLER" : "ok    "}  ${f.gemeldet}: ${f.was}${ergebnis ? ` (${ergebnis})` : ""}`);
  }
  console.log(fehler ? `${fehler} von ${FAELLE.length} Fällen nicht erfüllt` : `Alle ${FAELLE.length} Fälle erfüllt`);
  process.exitCode = fehler ? 1 : 0;
}
