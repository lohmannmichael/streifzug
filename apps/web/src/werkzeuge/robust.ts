/**
 * Stress test (Michi, 05.12.2026: "so aufbauen, dass es richtig stabil läuft"): Michi's real points
 * are made worse on purpose (fewer points, dropped points, GPS noise, Overland settings that save
 * battery) and the plan is worked out again. Compared with the full data: how much of what was
 * walked is still found (Treffer), how much is new and possibly wrong (Zusatz), and how many ways
 * are drawn in one piece. The points never go into the repository.
 *
 *   cd apps/web && NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1 npx tsx src/werkzeuge/robust.ts /pfad/zu/punkte.json
 */
import { readFileSync } from "node:fs";
import { distanceM, distanceToLineM, type Fix, type LonLat, type Piece } from "@streifzug/core";
import { fixesAus, planRechnen, type Plan } from "./planRechnen";

const roh = fixesAus(JSON.parse(readFileSync(process.argv[2]!, "utf8")) as Record<string, unknown>[]).sort((a, b) => a.t - b.t);

/** Repeatable random numbers (the same test gives the same result). */
function zufall(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** At most one point every `s` seconds and (optionally) every `m` meters: Overland's "min time/distance". */
const ausduennen = (s: number, m = 0) => (fixes: Fix[]) => {
  const out: Fix[] = [];
  for (const f of fixes) {
    const l = out.at(-1);
    if (!l || (f.t - l.t >= s * 1000 && distanceM([l.lon, l.lat], [f.lon, f.lat]) >= m)) out.push(f);
  }
  return out;
};
const weglassen = (anteil: number) => (fixes: Fix[]) => {
  const r = zufall(7);
  return fixes.filter(() => r() >= anteil);
};
/** GPS noise: each point moved by about `m` meters in a random direction. */
const rauschen = (m: number) => (fixes: Fix[]) => {
  const r = zufall(11);
  return fixes.map((f) => {
    const w = r() * 2 * Math.PI;
    const d = m * Math.sqrt(-2 * Math.log(Math.max(1e-9, r())));
    return { ...f, lon: f.lon + (Math.cos(w) * d) / (111_320 * Math.cos((f.lat * Math.PI) / 180)), lat: f.lat + (Math.sin(w) * d) / 111_195 };
  });
};
/** Signal gaps: every 4–8 minutes 1–2 minutes without points (tunnel, phone in the bag). */
const funkloch = (fixes: Fix[]) => {
  const r = zufall(5);
  let lochVon = (fixes[0]?.t ?? 0) + (4 + r() * 4) * 60_000;
  let lochBis = lochVon + (60 + r() * 60) * 1000;
  return fixes.filter((f) => {
    while (f.t > lochBis) {
      lochVon = lochBis + (4 + r() * 4) * 60_000;
      lochBis = lochVon + (60 + r() * 60) * 1000;
    }
    return f.t < lochVon;
  });
};

const VARIANTEN: [string, (f: Fix[]) => Fix[]][] = [
  ["Original (etwa alle 10 s)", (f) => f],
  ["alle 20 s", ausduennen(20)],
  ["alle 30 s", ausduennen(30)],
  ["alle 60 s", ausduennen(60)],
  ["alle 15 s oder 25 m", ausduennen(15, 25)],
  ["20 % der Punkte fehlen", weglassen(0.2)],
  ["40 % der Punkte fehlen", weglassen(0.4)],
  ["GPS ungenau (±10 m)", rauschen(10)],
  ["GPS ungenau (±20 m)", rauschen(20)],
  ["Funklöcher (1–2 min alle 4–8 min)", funkloch],
];

const strassen = (plan: Plan) => new Map([...plan.aktiv].filter(([, p]) => p.kind === "street"));
const meter = (m: Iterable<Piece>) => [...m].reduce((s, p) => s + p.lengthM * p.weight, 0);

/** Ways drawn in one piece (as in faelle.ts), for points of the original ways. */
function durchgehend(plan: Plan): [number, number] {
  const st = [...plan.gelb, ...plan.rot].filter((p) => p.kind !== "path");
  let ganz = 0;
  let alle = 0;
  for (const w of plan.wege) {
    const punkte = plan.punkte.filter((q) => q.fix.t >= w[0]!.t && q.fix.t <= w.at(-1)!.t && q.fix.acc <= 25).map((q): LonLat => [q.fix.lon, q.fix.lat]);
    if (punkte.length < 3) continue;
    const nah = st.filter((p) => [p.mid, p.coords[0]!, p.coords.at(-1)!].some((c) => distanceToLineM(c, punkte) <= 25));
    const el = nah.map((_, i) => i);
    const wz = (i: number): number => (el[i] === i ? i : (el[i] = wz(el[i]!)));
    nah.forEach((p, i) => {
      for (const e of [p.coords[0]!, p.coords.at(-1)!]) nah.forEach((q, j) => i !== j && distanceToLineM(e, q.coords) <= 3 && (el[wz(i)] = wz(j)));
    });
    const teile = new Map<number, { m: number; auto: boolean }>();
    nah.forEach((p, i) => {
      const v = teile.get(wz(i)) ?? { m: 0, auto: true };
      v.m += p.lengthM;
      v.auto &&= p.kind === "drive";
      teile.set(wz(i), v);
    });
    alle++;
    if ([...teile.values()].filter((v) => !(v.auto && v.m < 100)).length <= 1) ganz++;
  }
  return [ganz, alle];
}

let basis: Map<string, Piece> | null = null;
console.log("Variante".padEnd(36), "Punkte".padStart(7), "Straße".padStart(9), "Treffer".padStart(8), "Zusatz".padStart(8), "durchgehend".padStart(12));
for (const [name, f] of VARIANTEN) {
  const fixes = f(roh.map((x) => ({ ...x })));
  const plan = await planRechnen(fixes);
  const s = strassen(plan);
  basis ??= s;
  const beide = [...s.values()].filter((p) => basis!.has(p.id));
  const zusatz = [...s.values()].filter((p) => !basis!.has(p.id));
  const [ganz, alle] = durchgehend(plan);
  console.log(
    name.padEnd(36),
    String(fixes.length).padStart(7),
    `${(meter(s.values()) / 1000).toFixed(2)} km`.padStart(9),
    `${Math.round((100 * meter(beide)) / meter(basis.values()))} %`.padStart(8),
    `${Math.round(meter(zusatz))} m`.padStart(8),
    `${ganz}/${alle}`.padStart(12),
  );
}
