/**
 * The whole plan for a list of points, worked out the way the app does (home left out, pause and
 * home bridges, gaps between days, one line per street). Used by the checking tools plan.ts and
 * faelle.ts; never by the app itself.
 */
import { BRUECKE_MAX_MS, artJePunkt, autoKorrekturen, legsKurz, cleanFixes, eineLinieJeStrasse, hausBruecken, lueckenZwischenWegen, ohneZuhause, splitOutings, zuhauseAus, type Fix, type LonLat, type Piece } from "@streifzug/core";
import { abgleichen } from "../daten/rechnen";
import { stueckeDerKachel } from "../daten/strassen";

export interface PlanPunkt {
  fix: Fix;
  /** Start of its way (ISO, minutes). */
  weg: string;
  art: "aktiv" | "gefahren" | null;
}

export interface Plan {
  wege: Fix[][];
  heim: LonLat | null;
  /** Counted pieces (walked or cycled), with the way they came from first. */
  aktiv: Map<string, Piece>;
  herkunft: Map<string, string>;
  /** Pen line pieces (driven, not walked). */
  gefahren: Map<string, Piece>;
  /** What the map draws: yellow and the pen line. */
  gelb: Piece[];
  rot: Piece[];
  punkte: PlanPunkt[];
}

/** Points from a JSON list of {t, lon, lat, acc, motion} (as read from the server). */
export function fixesAus(roh: readonly Record<string, unknown>[]): Fix[] {
  // As the worker reads them from the server (motion and the phone's speed tell car from bike).
  return roh.map((f) => ({ t: Number(f.t), lon: f.lon, lat: f.lat, acc: f.acc ?? 10, ...(f.motion ? { motion: f.motion } : {}), ...(f.speed !== null && f.speed !== undefined ? { speed: Number(f.speed) } : {}) })) as Fix[];
}

export async function planRechnen(fixes: Fix[]): Promise<Plan> {
  const wege = splitOutings(cleanFixes([...fixes]));
  const heim = zuhauseAus(wege.flatMap((w) => [[w[0]!.lon, w[0]!.lat], [w.at(-1)!.lon, w.at(-1)!.lat]] as LonLat[]));
  const aktiv = new Map<string, Piece>();
  const gefahren = new Map<string, Piece>();
  const herkunft = new Map<string, string>();
  const wegeGelb = new Map<string, Set<string>>();
  const wegeRot = new Map<string, Set<string>>();
  const merken = (m: Map<string, Set<string>>, id: string, w: string) => (m.get(id) ?? m.set(id, new Set()).get(id)!).add(w);
  const punkte: PlanPunkt[] = [];
  // As the worker: the car rule across ways adds corrections.
  const auto = autoKorrekturen(wege.map((w, i) => ({ id: String(i), legs: legsKurz(w) })), true);
  let davor: Fix | undefined;
  for (const [wi, w] of wege.entries()) {
    const korrekturen = auto.get(String(wi)) ?? [];
    const vorher = davor && w[0]!.t - davor.t <= BRUECKE_MAX_MS ? davor : undefined;
    const ohne = ohneZuhause(w, heim);
    davor = w.at(-1);
    if (ohne.length < 2) continue;
    const r = await abgleichen(ohne, true, korrekturen, vorher, hausBruecken(w, heim));
    const name = new Date(w[0]!.t).toISOString().slice(0, 16);
    for (const p of r.aktiv) {
      aktiv.set(p.id, p);
      if (!herkunft.has(p.id)) herkunft.set(p.id, name);
      merken(wegeGelb, p.id, name);
    }
    for (const p of r.gefahren) {
      gefahren.set(p.id, p);
      merken(wegeRot, p.id, name);
    }
    const arten = artJePunkt(ohne, korrekturen);
    ohne.forEach((f, i) => punkte.push({ fix: f, weg: name, art: arten[i] ?? null }));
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
  const linien = eineLinieJeStrasse([...aktiv.values()].filter((p) => p.kind === "street" || p.kind === "path"), [...gefahren.values()], {}, (g, r) => [...(wegeGelb.get(g.id) ?? [])].some((w) => wegeRot.get(r.id)?.has(w)));
  return { wege, heim, aktiv, herkunft, gefahren, gelb: linien.gelb, rot: linien.rot, punkte };
}
