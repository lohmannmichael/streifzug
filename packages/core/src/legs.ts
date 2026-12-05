import { distanceM, type LonLat } from "./geo";
import { schnellBestaetigt } from "./import";
import { seenPieceIds, type MatchOptions } from "./match";
import type { Piece } from "./pieces";
import { MAX_ACCURACY_M, type Fix } from "./track";

/**
 * Splitting an outing into legs that are either "aktiv" (on foot, by bike: highlighter, counts)
 * or "gefahren" (car, bus, train: pen line, never counts). Rule of thumb: the way of moving
 * only changes when you stand still. See docs/PLAN.md, section 6.2.
 */

export type Art = "aktiv" | "gefahren";

/** What Michi says a leg was (Bauplan 3, C2). Walking and cycling both count ("aktiv"). */
export type KorrekturArt = "zuFuss" | "rad" | "gefahren";

/** A correction for one leg, found again by its time (start and end of the leg). */
export interface Korrektur {
  von: number;
  bis: number;
  art: KorrekturArt;
}

export interface Leg {
  art: Art;
  /** Classified by speed alone in the 30–38 km/h band: could be a fast bike. */
  unsicher: boolean;
  /** Set when Michi corrected this leg; then it wins over the recognition. */
  korrigiert?: KorrekturArt;
  /** Fast enough to be a slow car ride (90 % of its speed above 27 km/h; see GRENZ_MS). */
  grenz?: boolean;
  von: number;
  bis: number;
  fixes: Fix[];
}

const MAX_ACC_M = 50;
const MAX_SPEED_MS = 50;
const SMOOTH_MS = 5_000;
const HALT_SPEED_MS = 0.4;
const HALT_MS = 30_000;
const GAP_MS = 60_000;
/** A run may begin at the last point up to this long before its first moving point (pause, geofence). */
const VORLAUF_MS = 10 * 60_000;
/** GPS jitter indoors (Michi, 23.11.2026): two and a half minutes inside a box of 100 m is standing, not walking. */
const ZAPPEL_BOX_M = 100;
const ZAPPEL_MS = 150_000;
/** Straight-line distance over path length below this (five points around): jumping back and forth. */
const ZAPPEL_GERADE = 0.6;
const MOTION_SWITCH_MS = 20_000;
/** Stops up to this long still belong to the same trip. */
const FAHRT_PAUSE_MS = 5 * 60_000;
const SHORT_MS = 60_000;
const SHORT_M = 150;
const ACTIVE = new Set(["walking", "running", "cycling"]);

const d = (a: Fix, b: Fix) => distanceM([a.lon, a.lat], [b.lon, b.lat]);

/** What the phone says about how one moves at this point, if anything. */
function motionArt(f: Fix): Art | null {
  if (!f.motion || f.motion.length === 0) return null;
  // iOS calls it "automotive"; Overland sends "driving" (seen on 22.11.2026). Both mean car, bus, train.
  if (f.motion.includes("automotive") || f.motion.includes("driving")) return "gefahren";
  if (f.motion.some((m) => ACTIVE.has(m))) return "aktiv";
  return null;
}

/** Sorted, without duplicates, very inaccurate points (over 50 m) and jumps (over 50 m/s, unless confirmed). */
function saeubern(input: readonly Fix[]): Fix[] {
  const sorted = [...input].sort((a, b) => a.t - b.t);
  const out: Fix[] = [];
  const genau = sorted.filter((f) => f.acc <= MAX_ACC_M);
  genau.forEach((f, i) => {
    const prev = out.at(-1);
    if (prev) {
      const dt = (f.t - prev.t) / 1000;
      // Faster than 50 m/s only when the next point confirms it (motorway, train; Michi, 30.11.2026).
      if (dt <= 0 || (d(prev, f) / dt > MAX_SPEED_MS && !schnellBestaetigt(prev, f, genau[i + 1]))) return;
    }
    out.push(f);
  });
  return out;
}

/** Speed at each point, averaged over ±5 s of track (m/s). */
function glatteTempi(f: Fix[]): number[] {
  const kum = [0];
  for (let i = 1; i < f.length; i++) kum.push(kum[i - 1]! + d(f[i - 1]!, f[i]!));
  const out: number[] = [];
  let a = 0;
  let b = 0;
  for (let i = 0; i < f.length; i++) {
    while (f[a]!.t < f[i]!.t - SMOOTH_MS) a++;
    while (b + 1 < f.length && f[b + 1]!.t <= f[i]!.t + SMOOTH_MS) b++;
    // Sparse points (Overland sends about one every 30 s): the window always reaches the neighbours,
    // otherwise a lone point would count as standing still.
    const von = a === i && i > 0 ? i - 1 : a;
    const bis = b === i && i + 1 < f.length ? i + 1 : b;
    const dt = (f[bis]!.t - f[von]!.t) / 1000;
    out.push(dt > 0 ? (kum[bis]! - kum[von]!) / dt : (f[i]!.speed ?? 0));
  }
  return out;
}

function quantil(werte: number[], q: number): number {
  if (werte.length === 0) return 0;
  const s = [...werte].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
}

/** Car from here (Michi, 29.11.2026: "Auto ab Mitte 30"): a cargo e-bike stops helping at 25 km/h. */
const AUTO_MS = 35 / 3.6;
/** Between this and AUTO_MS a bike is marked "unsicher" (easy to correct); the cargo e-bike stays below. */
const UNSICHER_MS = 30 / 3.6;
/** Up to this (90 % of the time) it is walking: in a car trip such a leg stays on foot. */
const GEHEN_MS = 8 / 3.6;

/**
 * Faster than 35 km/h for at least 15 s and 150 m in a row. A single jump (an old cached position
 * at the start, seen on 25.11.2026: "119 km/h") is not enough.
 */
function warSchnell(fixes: readonly Fix[], tempi: readonly number[]): boolean {
  let von = -1;
  for (let i = 0; i <= tempi.length; i++) {
    if (i < tempi.length && tempi[i]! >= AUTO_MS) {
      if (von < 0) von = i;
      continue;
    }
    if (von >= 0) {
      const bis = i - 1;
      let m = 0;
      for (let k = von + 1; k <= bis; k++) m += d(fixes[k - 1]!, fixes[k]!);
      if (fixes[bis]!.t - fixes[von]!.t >= SCHNELL_MS && m >= SCHNELL_M) return true;
      von = -1;
    }
  }
  return false;
}
const SCHNELL_MS = 15_000;
const SCHNELL_M = 150;
/**
 * Or at least three times and 10 % of the time faster than 34 km/h: with Overland's sparse points
 * (every 11–30 s) a run of 15 s may not show (26.11.2026: a city drive at 38–39 km/h), but the
 * cargo e-bike never gets there (Michi's rides: at most 27 km/h). One jump (an old cached position)
 * touches at most two points and is not enough.
 */
const AUTO_OFT_MS = 34 / 3.6;

function istAuto(fixes: readonly Fix[], tempi: readonly number[]): boolean {
  // Speeds from point to point (the smoothed ones average a short 38 km/h away at sparse points).
  let oft = 0;
  for (let i = 1; i < fixes.length; i++) {
    const dt = (fixes[i]!.t - fixes[i - 1]!.t) / 1000;
    if (dt > 0 && d(fixes[i - 1]!, fixes[i]!) / dt >= AUTO_OFT_MS) oft++;
  }
  // Or half the time 28 km/h and more (24.11.2026: start of a car ride, 29 km/h in the middle; the
  // cargo e-bike stays at about 25 km/h).
  // The speed the phone measured at each point (Belastungstest 05.12.2026: with a point every 20 s
  // the point-to-point speed averages the short fast stretches between the lights away; the phone's
  // own speed does not depend on how often points are kept).
  const geraet = fixes.filter((f) => (f.speed ?? 0) >= AUTO_OFT_MS).length;
  return (
    warSchnell(fixes, tempi) ||
    (oft >= 3 && oft >= 0.1 * (fixes.length - 1)) ||
    (geraet >= 3 && geraet >= 0.1 * fixes.length) ||
    (tempi.length >= 4 && quantil([...tempi], 0.5) >= AUTO_MITTE_MS)
  );
}
const AUTO_MITTE_MS = 28 / 3.6;
/** Above this (90 % of a ride's speed) a ride may be a slow car ride; the cargo e-bike stays below. */
const GRENZ_MS = 27 / 3.6;
/** A car ride starting at most this far and this long after a ride ended (the car stood there). */
const AUTO_STEHT_M = 150;
const AUTO_STEHT_MS = 3 * 3600_000;

/** 90 % speed of a leg: the phone's own speed where it has one, else from the track. */
function grenzTempo(l: Leg, tempi: readonly number[]): number {
  const geraet = l.fixes.map((f) => f.speed).filter((v): v is number => v !== undefined && v >= 0);
  return quantil(geraet.length >= l.fixes.length / 2 ? geraet : [...tempi], 0.9);
}

function einstufen(fixes: Fix[], tempi: number[]): { art: Art; unsicher: boolean } {
  // A leg alone: car only when it was faster than 35 km/h for a while (the phone's "car" is not
  // believed below that: it takes a cargo e-bike for a car). The trip rule in splitLegs adds the
  // slower legs of a car trip.
  if (istAuto(fixes, tempi)) return { art: "gefahren", unsicher: false };
  return { art: "aktiv", unsicher: quantil(tempi, 0.9) >= UNSICHER_MS };
}

export function splitLegs(input: readonly Fix[], korrekturen: readonly Korrektur[] = []): Leg[] {
  const f = saeubern(input);
  if (f.length < 2) return [];
  const tempi = glatteTempi(f);

  // Halts: runs below 1 m/s that last at least 30 s. Their points belong to no leg.
  const halt = new Array<boolean>(f.length).fill(false);
  for (let i = 0; i < f.length; ) {
    if (tempi[i]! >= HALT_SPEED_MS) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < f.length && tempi[j + 1]! < HALT_SPEED_MS) j++;
    if (f[j]!.t - f[i]!.t >= HALT_MS) for (let k = i; k <= j; k++) halt[k] = true;
    i = j + 1;
  }

  // GPS jitter in a house: the position jumps back and forth (often faster than walking), but over
  // two and a half minutes everything stays within about 100 m. That is a halt too.
  for (let i = 0; i < f.length; ) {
    let [w, s, o, n] = [f[i]!.lon, f[i]!.lat, f[i]!.lon, f[i]!.lat];
    let j = i;
    while (j + 1 < f.length) {
      const p = f[j + 1]!;
      const [w2, s2, o2, n2] = [Math.min(w, p.lon), Math.min(s, p.lat), Math.max(o, p.lon), Math.max(n, p.lat)];
      if (distanceM([w2, s2], [o2, n2]) > ZAPPEL_BOX_M) break;
      [w, s, o, n] = [w2, s2, o2, n2];
      j++;
    }
    if (f[j]!.t - f[i]!.t >= ZAPPEL_MS) {
      // Only points that jump back and forth; arriving and leaving go one way and stay a way.
      const zappelt = (k: number) => {
        const a = Math.max(i, k - 2);
        const b = Math.min(j, k + 2);
        let weg = 0;
        for (let q = a; q < b; q++) weg += d(f[q]!, f[q + 1]!);
        return weg > 0 && d(f[a]!, f[b]!) / weg < ZAPPEL_GERADE;
      };
      const markiert: boolean[] = [];
      for (let k = i; k <= j; k++) markiert.push(halt[k]! || zappelt(k));
      // A few straight points in the middle of jumping are jumping too.
      for (let k = 0; k < markiert.length; ) {
        if (markiert[k]) {
          k++;
          continue;
        }
        let e = k;
        while (e + 1 < markiert.length && !markiert[e + 1]) e++;
        const innen = k > 0 && e < markiert.length - 1;
        if (innen && e - k < 3) for (let q = k; q <= e; q++) markiert[q] = true;
        k = e + 1;
      }
      for (let k = i; k <= j; k++) halt[k] = markiert[k - i]!;
      i = j + 1;
    } else i++;
  }

  // Raw pieces of movement, cut at halts, gaps and lasting changes of the phone's motion activity.
  const teile: number[][] = [];
  let aktuell: number[] = [];
  let artJetzt: Art | null = null;
  const schliessen = () => {
    if (aktuell.length >= 2) teile.push(aktuell);
    aktuell = [];
    artJetzt = null;
  };
  for (let i = 0; i < f.length; i++) {
    if (halt[i]) {
      schliessen();
      continue;
    }
    const prev = aktuell.at(-1);
    if (prev !== undefined && f[i]!.t - f[prev]!.t > GAP_MS) schliessen();
    const m = motionArt(f[i]!);
    if (m && artJetzt && m !== artJetzt) {
      // Only a change that lasts 20 s counts (a short "automotive" on a bike is noise).
      let k = i;
      while (k + 1 < f.length && !halt[k + 1] && (motionArt(f[k + 1]!) ?? m) === m) k++;
      if (f[k]!.t - f[i]!.t >= MOTION_SWITCH_MS) {
        schliessen();
      }
    }
    if (m && !artJetzt) artJetzt = m;
    aktuell.push(i);
  }
  schliessen();

  const legs: Leg[] = teile.map((idx) => {
    const fixes = idx.map((i) => f[i]!);
    return { ...einstufen(fixes, idx.map((i) => tempi[i]!)), von: fixes[0]!.t, bis: fixes.at(-1)!.t, fixes };
  });
  const tempoJeLeg = teile.map((idx) => idx.map((i) => tempi[i]!));
  legs.forEach((l, i) => (l.grenz = grenzTempo(l, tempoJeLeg[i]!) >= GRENZ_MS));

  // One trip = legs with only short stops between them (traffic lights, junctions). If it was
  // faster than 35 km/h for a while anywhere (Michi, 29.11.2026), it was a car: all its legs become
  // driven, except walking ones (the way from the car park).
  let start = 0;
  for (let i = 1; i <= legs.length; i++) {
    if (i < legs.length && legs[i]!.von - legs[i - 1]!.bis <= FAHRT_PAUSE_MS) continue;
    const fahrt = legs.slice(start, i).map((l, k) => ({ l, tempi: tempoJeLeg[start + k]! }));
    if (fahrt.some((x) => istAuto(x.l.fixes, x.tempi)))
      for (const { l, tempi: t } of fahrt) {
        if (l.art === "gefahren") continue;
        const sagt = l.fixes.map(motionArt).filter((a): a is Art => a !== null);
        const sagtAuto = sagt.length > 0 && sagt.filter((a) => a === "gefahren").length >= sagt.length / 2;
        if (sagtAuto || quantil(t, 0.9) > GEHEN_MS) {
          l.art = "gefahren";
          l.unsicher = false;
        }
      }
    start = i;
  }

  // The car is where you left it (Michi, 05.12.2026: Kita on 2.12.): a ride in the borderline band
  // (90 % of its speed at most 27 km/h is the cargo e-bike; above that a slow city drive) that ends
  // where a car ride starts, or starts where one ends, is a car ride too. Repeated, so a chain of
  // such rides follows. Does not depend on how dense the points are.
  for (let geaendert = true; geaendert; ) {
    geaendert = false;
    legs.forEach((l, i) => {
      if (l.art !== "aktiv" || !l.grenz) return;
      const anschluss = legs.some((x, j) => {
        if (x.art !== "gefahren" || j === i) return false;
        const [a, b] = j < i ? [x.fixes.at(-1)!, l.fixes[0]!] : [l.fixes.at(-1)!, x.fixes[0]!];
        return b.t - a.t >= 0 && b.t - a.t <= AUTO_STEHT_MS && d(a, b) <= AUTO_STEHT_M;
      });
      if (anschluss) {
        l.art = "gefahren";
        l.unsicher = false;
        geaendert = true;
      }
    });
  }

  // Smoothing: short legs between two neighbours of the same kind take their kind.
  for (let i = 1; i + 1 < legs.length; i++) {
    const l = legs[i]!;
    const laenge = l.fixes.reduce((m, x, k) => (k ? m + d(l.fixes[k - 1]!, x) : 0), 0);
    if ((l.bis - l.von < SHORT_MS || laenge < SHORT_M) && legs[i - 1]!.art === legs[i + 1]!.art && l.art !== legs[i - 1]!.art) {
      l.art = legs[i - 1]!.art;
      l.unsicher = false;
    }
  }
  // Corrections win over everything (Bauplan 3, C2): a leg whose middle lies in a corrected time span.
  for (const l of legs) {
    const mitte = (l.von + l.bis) / 2;
    const k = korrekturen.find((x) => mitte >= x.von - 1000 && mitte <= x.bis + 1000);
    if (!k) continue;
    l.art = k.art === "gefahren" ? "gefahren" : "aktiv";
    l.unsicher = false;
    l.korrigiert = k.art;
  }
  return legs;
}

/**
 * Runs of walked or cycled points: consecutive aktiv legs together with the stops between them,
 * split wherever something was driven. Used to trace gaps along the streets.
 */
export function aktiveFolgen(fixes: readonly Fix[], korrekturen: readonly Korrektur[] = []): Fix[][] {
  return folgenDerArt(fixes, korrekturen, "aktiv");
}

/** Runs of consecutive legs of one kind, with all their points (e.g. car rides for the pen line). */
export function folgenDerArt(fixes: readonly Fix[], korrekturen: readonly Korrektur[], art: Art): Fix[][] {
  const legs = splitLegs(fixes, korrekturen);
  const sortiert = [...fixes].sort((x, y) => x.t - y.t);
  const out: Fix[][] = [];
  for (let i = 0; i < legs.length; i++) {
    if (legs[i]!.art !== art) continue;
    let j = i;
    while (j + 1 < legs.length && legs[j + 1]!.art === art) j++;
    const von = legs[i]!.von;
    const bis = legs[j]!.bis;
    // After a pause (Overland's geofence wakes the GPS only after about 100 m) the last point
    // before it is where the run began; with it the gap can be traced along the streets.
    const davor = sortiert.filter((x) => x.t < von && von - x.t <= VORLAUF_MS).at(-1);
    out.push([...(davor ? [davor] : []), ...sortiert.filter((x) => x.t >= von && x.t <= bis)]);
    i = j;
  }
  return out;
}

/**
 * What an outing covered, per kind of leg: "aktiv" (streets only, points up to 25 m inaccurate)
 * and "gefahren" (streets and motorways, 30 m to the side, points up to 50 m inaccurate).
 */
export function seenByLegs(pieces: readonly Piece[], fixes: readonly Fix[], options: Partial<MatchOptions> = {}, korrekturen: readonly Korrektur[] = []): { aktiv: Set<string>; gefahren: Set<string> } {
  // Paths (park, Tierpark, forest) are recognised too: drawn, but they never count (only streets do).
  const strassen = pieces.filter((p) => p.kind === "street" || p.kind === "path");
  const fahrbar = pieces.filter((p) => p.kind === "street" || p.kind === "drive");
  const aktiv = new Set<string>();
  const gefahren = new Set<string>();
  // Aktiv legs one after another (only a halt between them, nothing driven) are matched as one
  // walk, with the points of the halt: otherwise the street where you slowed down stays white.
  const legs = splitLegs(fixes, korrekturen);
  const sortiert = [...fixes].sort((x, y) => x.t - y.t);
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]!;
    if (leg.art !== "aktiv") {
      for (const id of seenPieceIds(fahrbar, leg.fixes, { ...options, radiusM: 30 })) gefahren.add(id);
      continue;
    }
    let j = i;
    while (j + 1 < legs.length && legs[j + 1]!.art === "aktiv") j++;
    const von = leg.von;
    const bis = legs[j]!.bis;
    const genau = sortiert.filter((x) => x.t >= von && x.t <= bis && x.acc <= MAX_ACCURACY_M);
    for (const id of seenPieceIds(strassen, genau, options)) aktiv.add(id);
    i = j;
  }
  return { aktiv, gefahren };
}

/** A leg in short: enough to see which rides belong to one car ride across ways. */
export interface LegKurz {
  art: Art;
  /** Fast enough to be a slow car ride (90 % of its speed above 27 km/h). */
  grenz: boolean;
  von: number;
  bis: number;
  /** First and last point. */
  a: LonLat;
  b: LonLat;
  /** Michi corrected it: never changed. */
  korrigiert?: boolean;
}

/** The legs of a way in short (with Michi's corrections applied). */
export function legsKurz(fixes: readonly Fix[], korrekturen: readonly Korrektur[] = []): LegKurz[] {
  return splitLegs(fixes, korrekturen).map((l) => ({
    art: l.art,
    grenz: l.grenz ?? false,
    von: l.von,
    bis: l.bis,
    a: [l.fixes[0]!.lon, l.fixes[0]!.lat],
    b: [l.fixes.at(-1)!.lon, l.fixes.at(-1)!.lat],
    ...(l.korrigiert ? { korrigiert: true } : {}),
  }));
}

/**
 * The car is where you left it, across ways (Belastungstest 05.12.2026: with signal gaps a car ride
 * falls apart into several ways, and the borderline part lost the car ride it belonged to). A
 * borderline leg (see splitLegs) that ends at most 150 m and 3 hours before a car ride starts, or
 * starts where one ended, becomes a car ride; repeated for chains. Returns per way the corrections
 * to add (Michi's own corrections always win). With `alleFahrten` it returns every car ride (see below).
 */
export function autoKorrekturen(wege: readonly { id: string; legs: readonly LegKurz[] }[], alleFahrten = false): Map<string, Korrektur[]> {
  const alle = wege.flatMap((w) => w.legs.map((l) => ({ id: w.id, l, art: l.art })));
  alle.sort((x, y) => x.l.von - y.l.von);
  const out = new Map<string, Korrektur[]>();
  for (let geaendert = true; geaendert; ) {
    geaendert = false;
    for (const x of alle) {
      if (x.art !== "aktiv" || !x.l.grenz || x.l.korrigiert) continue;
      const anschluss = alle.some((y) => {
        if (y.art !== "gefahren" || y === x) return false;
        const [a, b] = y.l.bis <= x.l.von ? [y.l.b, x.l.a] : y.l.von >= x.l.bis ? [x.l.b, y.l.a] : [null, null];
        const dt = y.l.bis <= x.l.von ? x.l.von - y.l.bis : y.l.von - x.l.bis;
        return a !== null && b !== null && dt <= AUTO_STEHT_MS && distanceM(a, b) <= AUTO_STEHT_M;
      });
      if (!anschluss) continue;
      x.art = "gefahren";
      geaendert = true;
      if (!alleFahrten) (out.get(x.id) ?? out.set(x.id, []).get(x.id)!).push({ von: x.l.von, bis: x.l.bis, art: "gefahren" });
    }
  }
  // With alleFahrten every car ride of the whole way is fixed (Belastungstest 05.12.2026): the app
  // leaves out the points at home before matching, and without the start of a ride (fast, in the
  // street at home) the rest looked like a bike ride. The kind is decided once, on the whole way.
  if (alleFahrten)
    for (const x of alle)
      if (x.art === "gefahren" && !x.l.korrigiert) (out.get(x.id) ?? out.set(x.id, []).get(x.id)!).push({ von: x.l.von, bis: x.l.bis, art: "gefahren" });
  return out;
}
