/**
 * Measuring tool (Michi, 29.11.2026, idea D): for a file of points (JSON list of {t, lon, lat, acc,
 * motion}), compares the matching in use with the route matching (idea B): street meters found by
 * each, and where they differ, by street name. The points never go into the repository.
 *
 *   cd apps/web && NODE_USE_ENV_PROXY=1 npx tsx src/werkzeuge/vergleich.ts /pfad/zu/punkte.json
 */
import { readFileSync } from "node:fs";
import { aktiveFolgen, cleanFixes, routeAbgleich, splitOutings, TILE_ZOOM, type Fix, type Piece } from "@streifzug/core";
import { abgleichen, kachelnFuer } from "../daten/rechnen";
import { stueckeDerKachel, strassenName } from "../daten/strassen";

const datei = process.argv[2];
if (!datei) throw new Error("Datei mit Punkten angeben");
const roh = JSON.parse(readFileSync(datei, "utf8")) as Record<string, unknown>[];
const fixes = roh.map((f) => ({ t: f.t, lon: f.lon, lat: f.lat, acc: f.acc ?? 10, ...(f.motion ? { motion: f.motion } : {}) })) as Fix[];

const alt = new Map<string, Piece>();
const neu = new Map<string, Piece>();
for (const w of splitOutings(cleanFixes(fixes))) {
  for (const p of (await abgleichen(w, true)).aktiv) if (p.kind === "street") alt.set(p.id, p);
  const alle: Piece[] = [];
  for (const k of kachelnFuer([w])) alle.push(...(await stueckeDerKachel({ z: TILE_ZOOM, ...k })));
  const nachId = new Map(alle.map((p) => [p.id, p]));
  for (const folge of aktiveFolgen(w)) for (const id of routeAbgleich(alle, folge)) if (nachId.get(id)?.kind === "street") neu.set(id, nachId.get(id)!);
}
const meter = (m: Map<string, Piece>) => Math.round([...m.values()].reduce((s, p) => s + p.lengthM * p.weight, 0));
const nachStrasse = async (stuecke: Piece[]) => {
  const n = new Map<string, number>();
  for (const p of stuecke) {
    const k = (await strassenName(p)) ?? "(ohne Namen)";
    n.set(k, (n.get(k) ?? 0) + Math.round(p.lengthM * p.weight));
  }
  return [...n].sort((a, b) => b[1] - a[1]);
};
console.log(`Bisher: ${meter(alt)} m Straße, Routenerkennung: ${meter(neu)} m`);
console.log("Nur bisher:", JSON.stringify(await nachStrasse([...alt.values()].filter((p) => !neu.has(p.id)))));
console.log("Nur Routenerkennung:", JSON.stringify(await nachStrasse([...neu.values()].filter((p) => !alt.has(p.id)))));
