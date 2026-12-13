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
/**
 * No snippets: every yellow piece (of that kind) within `m` of the point belongs to a drawn line of
 * at least `minM` (pieces joined end to end, with all yellow). Walked ways there are fine.
 */
const keineSchnipsel = (punkt: LonLat, m: number, minM: number, kind?: Piece["kind"]): Pruefung => (plan) => {
  const alleGelb = plan.gelb;
  const el = alleGelb.map((_, i) => i);
  const wz = (i: number): number => (el[i] === i ? i : (el[i] = wz(el[i]!)));
  alleGelb.forEach((p, i) => {
    for (const e of [p.coords[0]!, p.coords.at(-1)!]) alleGelb.forEach((q, j) => i !== j && distanceToLineM(e, q.coords) <= 3 && (el[wz(i)] = wz(j)));
  });
  const laenge = new Map<number, number>();
  alleGelb.forEach((p, i) => laenge.set(wz(i), (laenge.get(wz(i)) ?? 0) + p.lengthM));
  const kurz = alleGelb.filter((p, i) => (!kind || p.kind === kind) && distanceToLineM(punkt, p.coords) <= m && laenge.get(wz(i))! < minM);
  return kurz.length ? `Schnipsel: ${kurz.map((p) => p.id).join(", ")}` : null;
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
/** Distance from p to the line, only where p lies beside it (not in front or behind). */
const seitlichM = (p: LonLat, linie: readonly LonLat[]): number | null => {
  const kx = 111_195 * Math.cos((p[1] * Math.PI) / 180);
  let best: number | null = null;
  for (let i = 1; i < linie.length; i++) {
    const [ax, ay] = [linie[i - 1]![0] * kx, linie[i - 1]![1] * 111_195];
    const [bx, by] = [linie[i]![0] * kx, linie[i]![1] * 111_195];
    const [px, py] = [p[0] * kx, p[1] * 111_195];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    if (l2 === 0) continue;
    const t = ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l2;
    if (t < 0 || t > 1) continue;
    const d = Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)));
    if (best === null || d < best) best = d;
  }
  return best;
};
/** One pen line per street near the point: no two pen line pieces side by side (2–30 m apart, parallel). */
const eineKuliLinie = (punkt: LonLat, m = 40): Pruefung => (plan) => {
  const da = nah(plan.rot, punkt, m);
  const richtung = (p: Piece) => Math.atan2(p.coords.at(-1)![1] - p.coords[0]![1], (p.coords.at(-1)![0] - p.coords[0]![0]) * Math.cos((p.mid[1] * Math.PI) / 180));
  const paare: string[] = [];
  for (const a of da)
    for (const b of da) {
      if (a.id >= b.id) continue;
      let w = Math.abs(richtung(a) - richtung(b)) % Math.PI;
      w = Math.min(w, Math.PI - w);
      const abstand = seitlichM(a.mid, b.coords);
      if (w < (25 * Math.PI) / 180 && abstand !== null && abstand > 2 && abstand <= 30) paare.push(`${a.id}|${b.id}`);
    }
  return paare.length ? `doppelt: ${paare.slice(0, 3).join(", ")}` : null;
};
/** Names of drawn and counted pieces, worked out once per plan. */
const namenCache = new WeakMap<Plan, Map<string, string | null>>();
async function namen(plan: Plan): Promise<Map<string, string | null>> {
  let m = namenCache.get(plan);
  if (!m) {
    m = new Map();
    for (const p of [...plan.aktiv.values(), ...plan.gefahren.values()]) m.set(p.id, await strassenName(p));
    namenCache.set(plan, m);
  }
  return m;
}
/** A street is drawn yellow for at least `minM` meters. */
const strasseGelb = (name: string, minM: number): Pruefung => async (plan) => {
  const n = await namen(plan);
  const m = plan.gelb.filter((p) => n.get(p.id) === name).reduce((s, p) => s + p.lengthM, 0);
  return m >= minM ? null : `nur ${Math.round(m)} m gelb (mindestens ${minM})`;
};
/** A street is drawn (yellow or pen line) for at least `minM` meters: no gap, whichever it is. */
const strasseGezeichnet = (name: string, minM: number): Pruefung => async (plan) => {
  const n = await namen(plan);
  const m = [...plan.gelb, ...plan.rot].filter((p) => n.get(p.id) === name).reduce((s, p) => s + p.lengthM, 0);
  return m >= minM ? null : `nur ${Math.round(m)} m gezeichnet (mindestens ${minM})`;
};
/** The drawn yellow of two streets meets (a corner without a gap). */
const ecke = (a: string, b: string): Pruefung => async (plan) => {
  const n = await namen(plan);
  const enden = (name: string) => plan.gelb.filter((p) => n.get(p.id) === name).flatMap((p) => [p.coords[0]!, p.coords.at(-1)!]);
  const ea = enden(a);
  const eb = enden(b);
  if (!ea.length || !eb.length) return `${!ea.length ? a : b} nicht gelb`;
  return ea.some((x) => eb.some((y) => distanceM(x, y) <= 3)) ? null : "Ecke offen";
};
/** All points in the time span (UTC) are of this kind (at least `min` of them). */
const art = (von: string, bis: string, soll: "aktiv" | "gefahren", min = 3): Pruefung => (plan) => {
  const [a, b] = [Date.parse(von), Date.parse(bis)];
  const q = plan.punkte.filter((x) => x.fix.t >= a && x.fix.t <= b && x.art !== null);
  if (q.length < min) return `nur ${q.length} Punkte`;
  const falsch = q.filter((x) => x.art !== soll).length;
  return falsch ? `${falsch} von ${q.length} Punkten nicht ${soll === "aktiv" ? "zu Fuß/Rad" : "Auto"}` : null;
};
/**
 * The drawn line of a way (yellow or pen) is one piece, without gaps (Michi, 05.12.2026: "die Strecke
 * immer nachfahren, nicht Punkt für Punkt"): the drawn pieces near the way's points, joined where
 * their ends touch, form one whole; `rest` allows a few loose bits (other days nearby).
 */
const durchgehend = (von: string, bis: string, rest = 0): Pruefung => (plan) => {
  const [a, b] = [Date.parse(von), Date.parse(bis)];
  const punkte = plan.punkte.filter((q) => q.fix.t >= a && q.fix.t <= b && q.fix.acc <= 25).map((q): LonLat => [q.fix.lon, q.fix.lat]);
  if (punkte.length < 3) return `nur ${punkte.length} Punkte`;
  // Near the line through the points (car points lie 100 m apart; a piece between them is far from both).
  // Yellow paths are left out (sidewalks beside the street); a pen line over a path (a crossing
  // the car took) is part of the line (13.12.2026).
  const stuecke = [...plan.gelb.filter((p) => p.kind !== "path"), ...plan.rot].filter((p) => [p.mid, p.coords[0]!, p.coords.at(-1)!].some((c) => distanceToLineM(c, punkte) <= 25));
  // Union–find over pieces whose ends touch another piece (within 3 m).
  const eltern = stuecke.map((_, i) => i);
  const wurzel = (i: number): number => (eltern[i] === i ? i : (eltern[i] = wurzel(eltern[i]!)));
  stuecke.forEach((p, i) => {
    for (const ende of [p.coords[0]!, p.coords.at(-1)!])
      stuecke.forEach((q, j) => {
        if (i !== j && distanceToLineM(ende, q.coords) <= 3) eltern[wurzel(i)] = wurzel(j);
      });
  });
  const teile = new Map<number, number>();
  const nurAutobahn = new Map<number, boolean>();
  stuecke.forEach((p, i) => {
    teile.set(wurzel(i), (teile.get(wurzel(i)) ?? 0) + p.lengthM);
    nurAutobahn.set(wurzel(i), (nurAutobahn.get(wurzel(i)) ?? true) && p.kind === "drive");
  });
  // A motorway passing under the way (bridge) is a bit of another ride, not a gap.
  for (const [k, ja] of nurAutobahn) if (ja && (teile.get(k) ?? 0) < 100) teile.delete(k);
  const anzahl = teile.size;
  return anzahl <= 1 + rest ? null : `${anzahl} getrennte Teile (${[...teile.values()].map(Math.round).sort((x, y) => y - x).join(", ")} m)`;
};
const alle = (...p: Pruefung[]): Pruefung => async (plan) => {
  for (const x of p) {
    const f = await x(plan);
    if (f) return f;
  }
  return null;
};

export const FAELLE: Fall[] = [
  // Rules that must always hold.
  {
    gemeldet: "Regel",
    was: "Autobahnen und Auffahrten werden nie gelb (zählen nicht)",
    pruefen: (plan) => {
      const n = [...plan.aktiv.values()].filter((p) => p.kind === "drive").length;
      return n ? `${n} Autobahnstücke gelb` : null;
    },
  },
  {
    gemeldet: "Regel",
    was: "Was gezeichnet ist, ist auch gezählt oder ein Weg",
    pruefen: (plan) => {
      const n = plan.gelb.filter((p) => !plan.aktiv.has(p.id)).length;
      return n ? `${n} gezeichnete Stücke ohne Grundlage` : null;
    },
  },
  // Earlier reports (before the case list, from docs/entscheidungen.md).
  { gemeldet: "24.11. Karten-Update", was: "Ludwig-Jahn- und Hans-Willy-Mertens-Straße gelb", pruefen: alle(strasseGelb("Ludwig-Jahn-Straße", 1100), strasseGelb("Hans-Willy-Mertens-Straße", 180)) },
  { gemeldet: "24.11. Moltkestraße", was: "ohne Lücke gezeichnet (Kuli der Autofahrt, später gelb)", pruefen: strasseGezeichnet("Moltkestraße", 1000) },
  { gemeldet: "26.11. Lövenich", was: "Ecke Moltkestraße/Brauweilerstraße geschlossen", pruefen: ecke("Moltkestraße", "Brauweilerstraße") },
  { gemeldet: "29.11. Raabestraße/Schützenweg", was: "Spaziergang 28.11. zu Fuß, nicht blau", pruefen: alle(art("2026-11-28T15:13:00Z", "2026-11-28T15:19:00Z", "aktiv"), strasseGelb("Raabestraße", 100), strasseGelb("Schützenweg", 100)) },
  { gemeldet: "29.11. Danziger Straße", was: "gelb („wo ich hingehe, muss ich auch wieder wegkommen“)", pruefen: strasseGelb("Danziger Straße", 440) },
  { gemeldet: "29.11. Routenerkennung", was: "Breslauer Straße, Diepenbeekallee, Am Clarenhof gelb (Michi bestätigt)", pruefen: alle(strasseGelb("Breslauer Straße", 230), strasseGelb("Diepenbeekallee", 240), strasseGelb("Am Clarenhof", 200)) },
  { gemeldet: "29.11. Auto ab Mitte 30", was: "Stadtfahrt 26.11. abends bleibt Auto", pruefen: art("2026-11-26T18:38:00Z", "2026-11-26T18:40:40Z", "gefahren") },
  { gemeldet: "29.11. Lastenrad", was: "Lastenrad mit 23–26 km/h bleibt Rad (30.11.)", pruefen: art("2026-11-30T14:12:30Z", "2026-11-30T14:13:30Z", "aktiv") },
  // Reports since the case list.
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
  // 11.12.: since the walk on 06.12. the ways there are walked and yellow; still no snippets.
  { gemeldet: "29.11. Gut Clarenhof", was: "keine Wegschnipsel (seit dem Spaziergang am 06.12. sind die Wege dort gelb)", pruefen: keineSchnipsel([6.8133, 50.937], 60, 100, "path") },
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
  { gemeldet: "01.12. Moltkestraße (Neustadt-Süd)", was: "kein Zipfel nördlich der Richard-Wagner-Straße", pruefen: nichtGezeichnet([6.93271, 50.9356], 3) },
  { gemeldet: "05.12. Autofahrt Weiden-Nord", was: "Strecke vom 2.12. (15:09–15:21) durchgehend gezeichnet, ohne Lücken an den Ecken", pruefen: durchgehend("2026-12-02T14:09:00Z", "2026-12-02T14:21:20Z") },
  { gemeldet: "01.12. Kita", was: "Weg von der Ludwig-Jahn-Straße zur Kita bleibt gelb (Michi bestätigt)", pruefen: gezeichnet([6.8501, 50.9423], 6) },
  { gemeldet: "11.12. Freising, Alte Poststraße", was: "gelb vom Übernachten bis zum ersten Punkt am Morgen (Brücke über Nacht)", pruefen: alle(gezeichnet([11.75467, 48.4055]), gezeichnet([11.75549, 48.40583])) },
  { gemeldet: "13.12. Autofahrt Freising–München", was: "Kuli-Linie folgt der gefahrenen Strecke: keine Stummel an Auffahrten und am Kreuz München-Süd, eine Linie auf der A995", pruefen: alle(keinKuli([11.59744, 48.08389], 3), keinKuli([11.59672, 48.0833], 3), keinKuli([11.66807, 48.03176], 3), eineKuliLinie([11.5977, 48.07])) },
  { gemeldet: "13.12. Autofahrt Freising–München", was: "Strecke höchstens in 13 Teilen (vorher 28; mit Stücken anderer Tage daneben; Obergrenze, nur senken)", pruefen: durchgehend("2026-12-13T08:04:00Z", "2026-12-13T08:47:00Z", 12) },
  { gemeldet: "12.12. Freising, Doppellinien", was: "eine Kuli-Linie je Straße: Bahnhofstraße und Landshuter Straße ohne Radweg daneben, Isarstraße nur eine Fahrbahn", pruefen: alle(eineKuliLinie([11.7431, 48.398]), eineKuliLinie([11.7551, 48.405]), eineKuliLinie([11.7505, 48.4019])) },
  { gemeldet: "11.12. Freising, Wiesenthalstraße", was: "keine Stummel in Grottenau und Moltkestraße (keine zweite Fahrbahn)", pruefen: alle(nichtGezeichnet([11.75877, 48.40822], 3), nichtGezeichnet([11.75975, 48.40933], 3)) },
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
  // Every way drawn in one piece? Shown, not (yet) a hard rule: the number must not go down.
  let ganz = 0;
  const offen: string[] = [];
  for (const w of plan.wege) {
    const von = new Date(w[0]!.t).toISOString();
    const bis = new Date(w.at(-1)!.t).toISOString();
    const r = await durchgehend(von, bis)(plan);
    if (r === `nur ${plan.punkte.filter((q) => q.fix.t >= w[0]!.t && q.fix.t <= w.at(-1)!.t && q.fix.acc <= 25).length} Punkte`) continue;
    if (r) offen.push(`${von.slice(0, 16)} ${r}`);
    else ganz++;
  }
  console.log(`Wege durchgehend gezeichnet: ${ganz} von ${ganz + offen.length}`);
  for (const o of offen) console.log(`  offen  ${o}`);
  process.exitCode = fehler ? 1 : 0;
}
