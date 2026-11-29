/**
 * Home (Michi, 28.11.2026): "Bewegung im Haus brauche ich nicht". Home is the place where most
 * ways begin and end; points around it are left out (the streets in front of the house are walked
 * anyway), so moving about in the house is neither matched nor played back.
 */
import { distanceM, type LonLat } from "./geo";
import type { Fix } from "./track";

/** Ways begin and end within this distance of home. */
const ZUHAUSE_NAH_M = 80;
/** At least this many ends, and at least this share of all, for a clear home. */
const ZUHAUSE_MIN = 6;
const ZUHAUSE_ANTEIL = 0.25;
/** Points within this distance of home are left out. */
export const ZUHAUSE_RADIUS_M = 60;

/** The place where most ways begin and end (start and end points), or null if there is none clear. */
export function zuhauseAus(enden: readonly LonLat[]): LonLat | null {
  if (enden.length < ZUHAUSE_MIN) return null;
  let best: LonLat[] = [];
  for (const e of enden) {
    const nah = enden.filter((x) => distanceM(e, x) <= ZUHAUSE_NAH_M);
    if (nah.length > best.length) best = nah;
  }
  if (best.length < ZUHAUSE_MIN || best.length < ZUHAUSE_ANTEIL * enden.length) return null;
  return [best.reduce((s, p) => s + p[0], 0) / best.length, best.reduce((s, p) => s + p[1], 0) / best.length];
}

/** The fixes without those around home. */
export function ohneZuhause(fixes: readonly Fix[], zuhause: LonLat | null, radiusM = ZUHAUSE_RADIUS_M): Fix[] {
  if (!zuhause) return [...fixes];
  return fixes.filter((f) => distanceM([f.lon, f.lat], zuhause) > radiusM);
}

/**
 * Bridges from home (Michi, 29.11.2026: the street in front of the house stayed white). The points
 * around home are left out, so a way starting at home begins some 60 m away. Returns pairs of
 * points to be traced along the streets (like the pause bridge): home and the first point outside
 * at the start, the last point outside and home at the end.
 */
export function hausBruecken(fixes: readonly Fix[], zuhause: LonLat | null, radiusM = ZUHAUSE_RADIUS_M): Fix[][] {
  if (!zuhause || fixes.length < 2) return [];
  const daheim = (f: Fix) => distanceM([f.lon, f.lat], zuhause) <= radiusM;
  const out: Fix[][] = [];
  // At the door: home itself, at the time of the first (last) point at home, so the time check is
  // generous (the points at home lie anywhere in the zone, often right at its edge).
  const tuer = (f: Fix): Fix => ({ ...f, lon: zuhause[0], lat: zuhause[1], acc: 5 });
  const raus = fixes.findIndex((f) => !daheim(f));
  if (raus > 0) out.push([tuer(fixes[0]!), fixes[raus]!]);
  let rein = -1;
  for (let i = fixes.length - 1; i >= 0 && daheim(fixes[i]!); i--) rein = i;
  if (rein > 0 && !daheim(fixes[rein - 1]!) && rein - 1 >= raus) out.push([fixes[rein - 1]!, tuer(fixes.at(-1)!)]);
  return out;
}
