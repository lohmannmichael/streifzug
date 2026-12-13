/**
 * Route matching (Michi, 29.11.2026, idea B): instead of asking point by point "which street is
 * near?", the most likely connected route through the street network is chosen for all points of
 * a way together (hidden Markov model, Viterbi). A point fits a street node by its distance; two
 * points fit a way between their nodes when the way along the streets is about as long as the
 * straight line between the points. The result: the pieces that route covers.
 * First built next to the old matching and compared with Michi's ways before it is switched on.
 */
import { distanceM, type LonLat } from "./geo";
import { netz, type Kante } from "./nachzeichnen";
import type { Piece } from "./pieces";
import type { Fix } from "./track";

export interface RoutenOptionen {
  /** Candidate nodes within this distance of a point. */
  suchM: number;
  /** At most this many candidates per point. */
  kandidaten: number;
  /** GPS spread (m) for how well a node fits a point. */
  sigmaM: number;
  /** How strictly the way along the streets must match the straight line (m). */
  betaM: number;
  /** Points closer than this to the last used one are skipped. */
  mindestM: number;
  /** Share of a piece the route must cover. */
  anteil: number;
  /** Car rides: motorways and ramps belong to the network (Michi, 30.11.2026). */
  mitAutobahn?: boolean;
  /** Car rides: no driving out a piece and straight back (Michi, 13.12.2026). */
  ohneUmkehr?: boolean;
  /** Paths count this many times their length (cars: the street, not the cycleway beside it; Isarstraße, 13.12.2026). */
  pfadFaktor?: number;
}

export const ROUTEN_STANDARD: RoutenOptionen = { suchM: 30, kandidaten: 6, sigmaM: 10, betaM: 20, mindestM: 8, anteil: 0.6 };

/** Distances from a node to all nodes reachable within `grenze` (Dijkstra), with the edge used to get there. */
function vonKnoten(kanten: Kante[][], a: number, grenze: number, pfadFaktor = 1) {
  const dist = new Map<number, number>([[a, 0]]);
  const vor = new Map<number, { von: number; kante: Kante }>();
  const offen: [number, number][] = [[0, a]];
  const fertig = new Set<number>();
  while (offen.length) {
    let mi = 0;
    for (let i = 1; i < offen.length; i++) if (offen[i]![0] < offen[mi]![0]) mi = i;
    const [d, u] = offen.splice(mi, 1)[0]!;
    if (fertig.has(u) || d > grenze) continue;
    fertig.add(u);
    for (const k of kanten[u]!) {
      const nd = d + k.laenge * (k.pfad ? pfadFaktor : 1);
      if (nd <= grenze && nd < (dist.get(k.nach) ?? Infinity)) {
        dist.set(k.nach, nd);
        vor.set(k.nach, { von: u, kante: k });
        offen.push([nd, k.nach]);
      }
    }
  }
  const pfad = (b: number): Kante[] => {
    const out: Kante[] = [];
    for (let x = b; x !== a; ) {
      const v = vor.get(x);
      if (!v) return [];
      out.push(v.kante);
      x = v.von;
    }
    return out.reverse();
  };
  return { dist, pfad };
}

/** Ids of the pieces covered by the most likely route of `fixes` (only points up to 25 m inaccurate). */
export function routeAbgleich(pieces: readonly Piece[], fixes: readonly Fix[], optionen: Partial<RoutenOptionen> = {}): Set<string> {
  const o = { ...ROUTEN_STANDARD, ...optionen };
  const { kanten, nahe } = netz(pieces, o.mitAutobahn);
  // Points: accurate ones, not bunched up.
  const punkte: LonLat[] = [];
  for (const f of fixes) {
    if (f.acc > 25) continue;
    const p: LonLat = [f.lon, f.lat];
    if (punkte.length && distanceM(punkte.at(-1)!, p) < o.mindestM) continue;
    punkte.push(p);
  }
  const bedeckt = new Map<string, number>();
  const laengeJe = new Map(pieces.map((p) => [p.id, p.lengthM]));
  // Viterbi over the points; where no way connects two points the chain starts again.
  type Schritt = { knoten: number[]; wert: number[]; zurueck: number[]; wege: (Kante[] | null)[][] };
  let kette: Schritt[] = [];
  const abschliessen = () => {
    if (kette.length < 2) {
      kette = [];
      return;
    }
    let j = kette.at(-1)!.wert.indexOf(Math.max(...kette.at(-1)!.wert));
    const teile: { start: number; kanten: Kante[] }[] = [];
    for (let t = kette.length - 1; t > 0; t--) {
      const i = kette[t]!.zurueck[j]!;
      teile.push({ start: kette[t - 1]!.knoten[i]!, kanten: kette[t]!.wege[j]![i] ?? [] });
      j = i;
    }
    // In driving order. Without U-turns (cars): a piece driven out and straight back is a detour
    // to a point lying nearer a ramp, not the way (Michi, 13.12.2026: stubs at motorway junctions).
    const stapel: { von: number; k: Kante }[] = [];
    for (const { start, kanten } of teile.reverse()) {
      let u = start;
      for (const k of kanten) {
        const oben = stapel.at(-1);
        if (o.ohneUmkehr && oben && oben.k.stueck === k.stueck && oben.von === k.nach) stapel.pop();
        else stapel.push({ von: u, k });
        u = k.nach;
      }
    }
    for (const { k } of stapel) bedeckt.set(k.stueck, (bedeckt.get(k.stueck) ?? 0) + k.laenge);
    kette = [];
  };
  // The last point the chain used (a point without streets nearby is skipped, Michi 05.12.2026:
  // a GPS jump or a gap must not break the route).
  let zuletzt: LonLat | null = null;
  for (let t = 0; t < punkte.length; t++) {
    const p = punkte[t]!;
    const kand = nahe(p, o.suchM).slice(0, o.kandidaten);
    if (kand.length === 0) continue;
    const emission = kand.map((k) => -0.5 * (k.d / o.sigmaM) ** 2);
    const vorher = kette.at(-1);
    if (!vorher || !zuletzt) {
      kette.push({ knoten: kand.map((k) => k.i), wert: emission, zurueck: kand.map(() => -1), wege: kand.map(() => []) });
      zuletzt = p;
      continue;
    }
    const luft = distanceM(zuletzt, p);
    zuletzt = p;
    const grenze = luft * 2 + 60;
    const suche = vorher.knoten.map((a) => vonKnoten(kanten, a, grenze, o.pfadFaktor));
    const wert: number[] = [];
    const zurueck: number[] = [];
    const wege: (Kante[] | null)[][] = [];
    kand.forEach((k, j) => {
      let best = -Infinity;
      let bi = -1;
      const w: (Kante[] | null)[] = [];
      vorher.knoten.forEach((_, i) => {
        const r = suche[i]!.dist.get(k.i);
        if (r === undefined) {
          w.push(null);
          return;
        }
        w.push(suche[i]!.pfad(k.i));
        const v = vorher.wert[i]! - Math.abs(r - luft) / o.betaM;
        if (v > best) {
          best = v;
          bi = i;
        }
      });
      wert.push(best + emission[j]!);
      zurueck.push(bi);
      wege.push(w);
    });
    if (wert.every((v) => v === -Infinity)) {
      abschliessen();
      kette.push({ knoten: kand.map((k) => k.i), wert: emission, zurueck: kand.map(() => -1), wege: kand.map(() => []) });
      continue;
    }
    kette.push({ knoten: kand.map((k) => k.i), wert, zurueck, wege });
  }
  abschliessen();
  const out = new Set<string>();
  for (const [id, m] of bedeckt) if (m >= o.anteil * (laengeJe.get(id) ?? Infinity)) out.add(id);
  return out;
}

/** A path only the point matching found, at most this far beside the route, is taken out. */
const NEBEN_M = 25;
const NEBEN_WINKEL_GRAD = 30;

/**
 * Paths beside the route (Michi, 29.11.2026: "Teile vom Parkplatz abgefahren, obwohl das gar nicht
 * stimmt"; a side path in the south). The point matching takes any path within 20 m that runs
 * along the track: a parking aisle 14 m beside the cycleway, a path branching off at a small
 * angle. The route matching chose the way actually taken. A path that only the point matching
 * found and that runs beside a piece of the route is taken out again. Streets stay (walking on the
 * sidewalk counts the street). Returns the ids to take out.
 */
export function nebenwegeOhneRoute(pieces: readonly Piece[], nurPunkte: ReadonlySet<string>, route: ReadonlySet<string>): Set<string> {
  return nebenher(pieces.filter((p) => p.kind === "path" && nurPunkte.has(p.id) && !route.has(p.id)), pieces.filter((p) => route.has(p.id)), NEBEN_M);
}

/** A street this far beside a driven motorway or ramp is not part of the car ride. */
const NEBEN_AUTOBAHN_M = 50;

/**
 * Car rides (Michi, 30.11.2026: Goldammerweg turned blue, he drove up the A1 ramp beside it): the
 * point matching takes any street within 20 m of the track. A street (or path) running beside a
 * motorway or ramp of the same ride is taken out again. Returns the ids to take out.
 */
export function nebenAutobahn(pieces: readonly Piece[], gefahren: ReadonlySet<string>): Set<string> {
  const autobahn = pieces.filter((p) => p.kind === "drive" && gefahren.has(p.id));
  if (autobahn.length === 0) return new Set();
  return nebenher(pieces.filter((p) => p.kind !== "drive" && gefahren.has(p.id)), autobahn, NEBEN_AUTOBAHN_M);
}

/** Pieces of a car ride this close to its route, but not on it, were only near the points. */
const ABSEITS_ROUTE_M = 60;

/**
 * Car rides follow the route (Michi, 13.12.2026, Freising–München: "warum checkst du nicht, dass
 * ich einfach den Weg gefahren bin"): the point matching also takes bridges crossing the motorway,
 * the first bits of ramps and the other carriageway, all within 20 m of a point. Where the route
 * matching found the way, those are taken out: every driven piece not on the route whose middle
 * lies within 60 m of it, at any angle. Away from the route (where it broke off) nothing changes.
 */
export function abseitsDerRoute(pieces: readonly Piece[], gefahren: ReadonlySet<string>, route: ReadonlySet<string>): Set<string> {
  const bezug = pieces.filter((p) => route.has(p.id));
  const raus = nebenher(pieces.filter((p) => gefahren.has(p.id) && !route.has(p.id)), bezug, ABSEITS_ROUTE_M, true);
  // A run of such streets that joins the line at two places stays: it fills a gap where the route
  // took the lane beside it (A9, 13.12.2026). Stubs and bridges join it at one place or none.
  const key = (c: LonLat) => `${c[0].toFixed(5)}:${c[1].toFixed(5)}`;
  const bleibtEnden = new Set<string>();
  for (const p of pieces) if (gefahren.has(p.id) && !raus.has(p.id)) for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) bleibtEnden.add(key(c));
  // Streets and motorways only: a cycleway beside the road is no lane the car took.
  const lauf = pieces.filter((p) => raus.has(p.id) && p.kind !== "path");
  const eltern = lauf.map((_, i) => i);
  const wurzel = (i: number): number => {
    while (eltern[i] !== i) i = eltern[i] = eltern[eltern[i]!]!;
    return i;
  };
  const anEnde = new Map<string, number>();
  lauf.forEach((p, i) => {
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) {
      const k = key(c);
      const j = anEnde.get(k);
      if (j === undefined) anEnde.set(k, i);
      else eltern[wurzel(i)] = wurzel(j);
    }
  });
  const anschluesse = new Map<number, Set<string>>();
  lauf.forEach((p, i) => {
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) {
      const k = key(c);
      if (!bleibtEnden.has(k)) continue;
      const w = wurzel(i);
      (anschluesse.get(w) ?? anschluesse.set(w, new Set()).get(w)!).add(k);
    }
  });
  lauf.forEach((p, i) => {
    if ((anschluesse.get(wurzel(i))?.size ?? 0) >= 2) raus.delete(p.id);
  });
  return raus;
}

/** Ids of `kandidaten` whose middle lies at most `maxM` beside a roughly parallel piece of `bezug` (any angle with `jederWinkel`). */
function nebenher(kandidaten: readonly Piece[], bezug: readonly Piece[], maxM: number, jederWinkel = false): Set<string> {
  const raus = new Set<string>();
  if (kandidaten.length === 0 || bezug.length === 0) return raus;
  const lat0 = kandidaten[0]!.mid[1];
  const kx = 111_320 * Math.cos((lat0 * Math.PI) / 180);
  const xy = (c: LonLat): [number, number] => [c[0] * kx, c[1] * 111_195];
  const ZELLE = maxM;
  const raster = new Map<string, [[number, number], [number, number]][]>();
  for (const p of bezug) {
    for (let i = 1; i < p.coords.length; i++) {
      const a = xy(p.coords[i - 1]!);
      const b = xy(p.coords[i]!);
      const k = `${Math.floor((a[0] + b[0]) / 2 / ZELLE)}:${Math.floor((a[1] + b[1]) / 2 / ZELLE)}`;
      (raster.get(k) ?? raster.set(k, []).get(k)!).push([a, b]);
    }
  }
  const cosMax = Math.cos((NEBEN_WINKEL_GRAD * Math.PI) / 180);
  for (const p of kandidaten) {
    const m = xy(p.mid);
    const a = xy(p.coords[0]!);
    const b = xy(p.coords[p.coords.length - 1]!);
    const r = [b[0] - a[0], b[1] - a[1]];
    const rl = Math.hypot(r[0]!, r[1]!);
    if (rl < 1) continue;
    const [cx, cy] = [Math.floor(m[0] / ZELLE), Math.floor(m[1] / ZELLE)];
    let daneben = false;
    for (let dx = -1; dx <= 1 && !daneben; dx++)
      for (let dy = -1; dy <= 1 && !daneben; dy++)
        for (const [u, v] of raster.get(`${cx + dx}:${cy + dy}`) ?? []) {
          const s = [v[0] - u[0], v[1] - u[1]];
          const sl = Math.hypot(s[0]!, s[1]!);
          if (sl < 0.5 || (!jederWinkel && Math.abs((r[0]! * s[0]! + r[1]! * s[1]!) / (rl * sl)) < cosMax)) continue;
          let t = ((m[0] - u[0]) * s[0]! + (m[1] - u[1]) * s[1]!) / (sl * sl);
          if (jederWinkel) t = Math.min(1, Math.max(0, t));
          else if (t < 0 || t > 1) continue;
          if (Math.hypot(m[0] - u[0] - t * s[0]!, m[1] - u[1] - t * s[1]!) <= maxM) {
            daneben = true;
            break;
          }
        }
    if (daneben) raus.add(p.id);
  }
  return raus;
}
