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
