/**
 * Checking tool (Michi, 29.11.2026): works out the whole plan for a file of points the way the app
 * does (home left out, pause bridges, all rules) and writes it as GeoJSON: drawn yellow, drawn pen
 * line, every counted piece, and the points with their kind of leg. The points never go into the
 * repository.
 *
 *   cd apps/web && NODE_USE_ENV_PROXY=1 npx tsx src/werkzeuge/plan.ts /pfad/zu/punkte.json /pfad/zu/plan.geojson
 */
import { readFileSync, writeFileSync } from "node:fs";
import { artJePunkt, hausBruecken, cleanFixes, eineLinieJeStrasse, lueckenZwischenWegen, ohneZuhause, splitOutings, zuhauseAus, type Fix, type LonLat, type Piece } from "@streifzug/core";
import { abgleichen } from "../daten/rechnen";
import { stueckeDerKachel, strassenName } from "../daten/strassen";

const [datei, ziel] = process.argv.slice(2);
if (!datei || !ziel) throw new Error("Datei mit Punkten und Zieldatei angeben");
const roh = JSON.parse(readFileSync(datei, "utf8")) as Record<string, unknown>[];
const fixes = roh.map((f) => ({ t: Number(f.t), lon: f.lon, lat: f.lat, acc: f.acc ?? 10, ...(f.motion ? { motion: f.motion } : {}) })) as Fix[];

const wege = splitOutings(cleanFixes(fixes));
const heim = zuhauseAus(wege.flatMap((w) => [[w[0]!.lon, w[0]!.lat], [w.at(-1)!.lon, w.at(-1)!.lat]] as LonLat[]));
console.log("Zuhause", heim, "Wege", wege.length);

const aktiv = new Map<string, Piece>();
const gefahren = new Map<string, Piece>();
const herkunft = new Map<string, string>();
const punkte: GeoJSON.Feature[] = [];
let davor: Fix | undefined;
for (const w of wege) {
  const vorher = davor && w[0]!.t - davor.t <= 3 * 3600_000 ? davor : undefined;
  const ohne = ohneZuhause(w, heim);
  davor = w.at(-1);
  if (ohne.length < 2) continue;
  const r = await abgleichen(ohne, true, [], vorher, hausBruecken(w, heim));
  const name = new Date(w[0]!.t).toISOString().slice(0, 16);
  for (const p of r.aktiv) {
    aktiv.set(p.id, p);
    if (!herkunft.has(p.id)) herkunft.set(p.id, name);
  }
  for (const p of r.gefahren) gefahren.set(p.id, p);
  const arten = artJePunkt(ohne);
  ohne.forEach((f, i) => punkte.push({ type: "Feature", properties: { ebene: "punkt", weg: name, t: new Date(f.t).toISOString(), art: arten[i], acc: f.acc }, geometry: { type: "Point", coordinates: [f.lon, f.lat] } }));
}
// As in the worker: short gaps between ways of different days.
const umgebung: Piece[] = [];
for (const k of new Set([...aktiv.keys()].map((id) => id.split(":")[0]!))) {
  const [z, x, y] = k.split("/").map(Number) as [number, number, number];
  for (const p of await stueckeDerKachel({ z, x, y })) umgebung.push(p);
}
const nachId = new Map(umgebung.map((p) => [p.id, p]));
for (const [id] of lueckenZwischenWegen(umgebung, new Map([...aktiv.keys()].map((id) => [id, 0] as const)))) aktiv.set(id, nachId.get(id)!);
for (const id of aktiv.keys()) gefahren.delete(id);
const zaehlend = [...aktiv.values()].filter((p) => p.kind === "street" || p.kind === "path");
const linien = eineLinieJeStrasse(zaehlend, [...gefahren.values()]);
const gezeigt = new Set(linien.gelb.map((p) => p.id));
const namen = new Map<string, string | null>();
for (const p of [...aktiv.values(), ...gefahren.values()]) namen.set(p.id, await strassenName(p));
const linie = (p: Piece, ebene: string): GeoJSON.Feature => ({ type: "Feature", properties: { ebene, id: p.id, kind: p.kind, weight: p.weight, weg: herkunft.get(p.id) ?? null, name: namen.get(p.id) ?? null }, geometry: { type: "LineString", coordinates: p.coords.map((c) => [c[0], c[1]]) } });
const features = [
  ...[...aktiv.values()].filter((p) => !gezeigt.has(p.id)).map((p) => linie(p, "versteckt")),
  ...linien.gelb.map((p) => linie(p, "gelb")),
  ...linien.rot.map((p) => linie(p, "kuli")),
  ...punkte,
];
writeFileSync(ziel, JSON.stringify({ type: "FeatureCollection", features }));
const meter = [...aktiv.values()].filter((p) => p.kind === "street").reduce((s, p) => s + p.lengthM * p.weight, 0);
console.log(`Straße gesehen: ${Math.round(meter)} m, gelb gezeichnet ${linien.gelb.length} Stücke, Kuli ${linien.rot.length}`);
