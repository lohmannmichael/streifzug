/**
 * Checking tool (Michi, 29.11.2026): works out the whole plan for a file of points the way the app
 * does (see planRechnen.ts) and writes it as GeoJSON: drawn yellow, drawn pen line, every counted
 * piece, and the points with their kind of leg. The points never go into the repository.
 *
 *   cd apps/web && NODE_USE_ENV_PROXY=1 npx tsx src/werkzeuge/plan.ts /pfad/zu/punkte.json /pfad/zu/plan.geojson
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { Piece } from "@streifzug/core";
import { strassenName } from "../daten/strassen";
import { fixesAus, planRechnen } from "./planRechnen";

const [datei, ziel] = process.argv.slice(2);
if (!datei || !ziel) throw new Error("Datei mit Punkten und Zieldatei angeben");
const plan = await planRechnen(fixesAus(JSON.parse(readFileSync(datei, "utf8")) as Record<string, unknown>[]));
console.log("Zuhause", plan.heim, "Wege", plan.wege.length);

const gezeigt = new Set(plan.gelb.map((p) => p.id));
const namen = new Map<string, string | null>();
for (const p of [...plan.aktiv.values(), ...plan.gefahren.values()]) namen.set(p.id, await strassenName(p));
const linie = (p: Piece, ebene: string): GeoJSON.Feature => ({ type: "Feature", properties: { ebene, id: p.id, kind: p.kind, weight: p.weight, weg: plan.herkunft.get(p.id) ?? null, name: namen.get(p.id) ?? null }, geometry: { type: "LineString", coordinates: p.coords.map((c) => [c[0], c[1]]) } });
const features = [
  ...[...plan.aktiv.values()].filter((p) => !gezeigt.has(p.id)).map((p) => linie(p, "versteckt")),
  ...plan.gelb.map((p) => linie(p, "gelb")),
  ...plan.rot.map((p) => linie(p, "kuli")),
  ...plan.punkte.map((q): GeoJSON.Feature => ({ type: "Feature", properties: { ebene: "punkt", weg: q.weg, t: new Date(q.fix.t).toISOString(), art: q.art, acc: q.fix.acc }, geometry: { type: "Point", coordinates: [q.fix.lon, q.fix.lat] } })),
];
writeFileSync(ziel, JSON.stringify({ type: "FeatureCollection", features }));
const meter = [...plan.aktiv.values()].filter((p) => p.kind === "street").reduce((s, p) => s + p.lengthM * p.weight, 0);
console.log(`Straße gesehen: ${Math.round(meter)} m, gelb gezeichnet ${plan.gelb.length} Stücke, Kuli ${plan.rot.length}`);
