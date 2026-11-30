import { distanceM } from "./geo";
import { MAX_ACCURACY_M, type Fix, type TrackSummary } from "./track";

/**
 * Reading tracks from other apps (GPX) into plain fixes (time, position, accuracy).
 * (A Google Timeline reader existed until 21.11.2026 and was removed on Michi's wish.)
 * Only real recorded points are used; nothing is guessed between them.
 */

/** Jumps faster than this are GPS errors (same limit as live recording). */
const MAX_SPEED_MS = 50;

function zeit(x: string | undefined): number | null {
  if (!x) return null;
  const t = Date.parse(x);
  return Number.isNaN(t) ? null : t;
}

/** Track points of a GPX file (Apple Health workout routes, Strava, Komoot, …). Points without time are skipped. */
export function parseGpx(text: string): Fix[] {
  const out: Fix[] = [];
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const lat = Number(/\blat="([^"]+)"/.exec(m[1]!)?.[1]);
    const lon = Number(/\blon="([^"]+)"/.exec(m[1]!)?.[1]);
    const t = zeit(/<time>([^<]+)<\/time>/.exec(m[2]!)?.[1]?.trim());
    const hacc = /<(?:\w+:)?hAcc>([^<]+)</.exec(m[2]!)?.[1];
    // Unterwegs' own export also keeps the phone's motion and the speed.
    const motion = /<(?:\w+:)?motion>([^<]+)</.exec(m[2]!)?.[1];
    const speed = /<(?:\w+:)?speed>([^<]+)</.exec(m[2]!)?.[1];
    if (Number.isFinite(lat) && Number.isFinite(lon) && t !== null)
      out.push({
        t,
        lon,
        lat,
        acc: hacc !== undefined ? Number(hacc) : 5,
        ...(motion ? { motion: motion.split(",") } : {}),
        ...(speed !== undefined && Number.isFinite(Number(speed)) ? { speed: Number(speed) } : {}),
      });
  }
  return cleanFixes(out);
}

/** Fast travel still counts up to this (about 300 km/h: motorway, ICE), when confirmed. */
export const MAX_FAHRT_MS = 85;

const tempo = (a: Fix, b: Fix) => {
  const dt = (b.t - a.t) / 1000;
  return dt <= 0 ? Infinity : distanceM([a.lon, a.lat], [b.lon, b.lat]) / dt;
};

/**
 * A point faster than 50 m/s from the one before (Michi, 30.11.2026: "auf der Autobahn mal 150
 * oder so") is real when the next point confirms it: also at most MAX_FAHRT_MS from it, and going
 * on in the same direction (an old location jumps away and back).
 */
export function schnellBestaetigt(a: Fix, f: Fix, b: Fix | undefined): boolean {
  if (!b || tempo(a, f) > MAX_FAHRT_MS || tempo(f, b) > MAX_FAHRT_MS) return false;
  const ky = 111_195;
  const kx = ky * Math.cos((f.lat * Math.PI) / 180);
  const u = [(f.lon - a.lon) * kx, (f.lat - a.lat) * ky];
  const v = [(b.lon - f.lon) * kx, (b.lat - f.lat) * ky];
  return u[0]! * v[0]! + u[1]! * v[1]! > 0.5 * Math.hypot(u[0]!, u[1]!) * Math.hypot(v[0]!, v[1]!);
}

/** Sorted by time, without duplicates, inaccurate points (over 25 m) and jumps (over 50 m/s, unless confirmed). */
export function cleanFixes(fixes: Fix[]): Fix[] {
  fixes.sort((a, b) => a.t - b.t);
  const gut = fixes.filter((f) => f.acc <= MAX_ACCURACY_M);
  const zuSchnell = (a: Fix, b: Fix) => {
    const dt = (b.t - a.t) / 1000;
    return dt <= 0 || distanceM([a.lon, a.lat], [b.lon, b.lat]) / dt > MAX_SPEED_MS;
  };
  /** Faster than MAX_SPEED_MS, but confirmed: motorway, train (see `schnellBestaetigt`). */
  // The last point has no next one: there the stretch before confirms it, if it was fast already.
  const bestaetigt = (a: Fix, f: Fix, i: number) => {
    if (gut[i + 1]) return schnellBestaetigt(a, f, gut[i + 1]);
    const davor = out.at(-2);
    return !!davor && tempo(davor, a) > 0.6 * MAX_SPEED_MS && schnellBestaetigt(davor, a, f);
  };
  const out: Fix[] = [];
  gut.forEach((f, i) => {
    const prev = out.at(-1);
    if (prev && f.t <= prev.t) return;
    // A jump after a long pause (a flight, the phone switched off) is a new start, not an
    // outlier, when the next point agrees with it. Otherwise everything at the destination
    // would be dropped until enough time has passed (Köln → Lissabon: about 10 hours).
    const neuerStart = prev && f.t - prev.t >= NEUER_START_MS && gut[i + 1] !== undefined && !zuSchnell(f, gut[i + 1]!);
    if (prev && zuSchnell(prev, f) && !neuerStart && !bestaetigt(prev, f, i)) return;
    out.push(f);
  });
  return ohneZacken(out);
}

/** A single point further than this from both neighbours, which lie close together, is a spike. */
const ZACKE_M = 60;

/**
 * Spikes (Michi, 28.11.2026): now and then one point lies 100–300 m away and the next is back on
 * the way. Under 50 m/s it passed, but as a speed it looked like a car ride. Such a point is
 * dropped when its neighbours lie close together (less than half the way out and back).
 */
function ohneZacken(fixes: Fix[]): Fix[] {
  const p = (f: Fix): [number, number] => [f.lon, f.lat];
  return fixes.filter((f, i) => {
    const a = fixes[i - 1];
    const b = fixes[i + 1];
    if (!a || !b || b.t - a.t > 120_000) return true;
    const hin = distanceM(p(a), p(f));
    const zurueck = distanceM(p(f), p(b));
    return !(hin > ZACKE_M && zurueck > ZACKE_M && distanceM(p(a), p(b)) < 0.5 * Math.min(hin, zurueck));
  });
}

/** From this pause on, a far jump can be a new start (same as the pause that splits outings). */
const NEUER_START_MS = 10 * 60_000;

/**
 * A jump that splits an outing: further than `maxJump`, unless it fits the time (Michi, 30.11.2026:
 * a car ride fell apart where three inaccurate points were dropped, 800 m in 44 s). Within
 * SPRUNG_ZEIT_MS and at most SPRUNG_TEMPO_MS it is going on, not a line across town.
 */
const SPRUNG_ZEIT_MS = 90_000;
const SPRUNG_TEMPO_MS = MAX_FAHRT_MS;
function sprung(a: Fix, b: Fix, maxJump: number): boolean {
  const d = distanceM([a.lon, a.lat], [b.lon, b.lat]);
  if (d <= maxJump) return false;
  const dt = b.t - a.t;
  return dt > SPRUNG_ZEIT_MS || dt <= 0 || d / (dt / 1000) > SPRUNG_TEMPO_MS;
}

/**
 * Splits a long history into outings at pauses (default 10 minutes) and at jumps (default 300 m
 * that do not fit the time, so no straight line is drawn across town); tiny ones are dropped.
 */
export function splitOutings(fixes: readonly Fix[], options: { maxPauseS?: number; maxJumpM?: number; minPoints?: number; minDistanceM?: number } = {}): Fix[][] {
  const maxPause = (options.maxPauseS ?? 600) * 1000;
  const maxJump = options.maxJumpM ?? 300;
  const minPoints = options.minPoints ?? 3;
  const minDistance = options.minDistanceM ?? 50;
  const teile: Fix[][] = [];
  let aktuell: Fix[] = [];
  for (const f of fixes) {
    const prev = aktuell.at(-1);
    if (prev && (f.t - prev.t > maxPause || sprung(prev, f, maxJump))) {
      teile.push(aktuell);
      aktuell = [];
    }
    aktuell.push(f);
  }
  if (aktuell.length) teile.push(aktuell);
  return teile.filter((t) => {
    if (t.length < minPoints) return false;
    let d = 0;
    for (let i = 1; i < t.length; i++) d += distanceM([t[i - 1]!.lon, t[i - 1]!.lat], [t[i]!.lon, t[i]!.lat]);
    return d >= minDistance;
  });
}

/**
 * How dense an imported history is: the share of consecutive points close enough in time (≤ 60 s)
 * or space (≤ 60 m) to be matched to streets. Google's smoothed paths are often coarser than that.
 */
export function density(outings: readonly Fix[][]): number {
  let gut = 0;
  let alle = 0;
  for (const o of outings)
    for (let i = 1; i < o.length; i++) {
      alle++;
      const a = o[i - 1]!;
      const b = o[i]!;
      if (b.t - a.t <= 60_000 || distanceM([a.lon, a.lat], [b.lon, b.lat]) <= 60) gut++;
    }
  return alle ? gut / alle : 0;
}

const FOOT_MAX_MS = 2;
const BIKE_MAX_MS = 30 / 3.6;

/** Distance, duration and way of moving of an imported outing, also when its points are minutes apart. */
export function summarizeImported(fixes: readonly Fix[]): TrackSummary {
  if (fixes.length < 2) return { distanceM: 0, durationS: 0, mode: "foot" };
  let distance = 0;
  const speeds: number[] = [];
  for (let i = 1; i < fixes.length; i++) {
    const a = fixes[i - 1]!;
    const b = fixes[i]!;
    const dt = (b.t - a.t) / 1000;
    if (dt <= 0) continue;
    const d = distanceM([a.lon, a.lat], [b.lon, b.lat]);
    distance += d;
    speeds.push(d / dt);
  }
  speeds.sort((x, y) => x - y);
  const median = speeds.length ? speeds[Math.floor(speeds.length / 2)]! : 0;
  return {
    distanceM: distance,
    durationS: Math.round((fixes[fixes.length - 1]!.t - fixes[0]!.t) / 1000),
    mode: median <= FOOT_MAX_MS ? "foot" : median <= BIKE_MAX_MS ? "bike" : "car",
  };
}
