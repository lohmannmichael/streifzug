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
}

export const ROUTEN_STANDARD: RoutenOptionen = { suchM: 30, kandidaten: 6, sigmaM: 10, betaM: 20, mindestM: 8, anteil: 0.6 };

/** Distances from a node to all nodes reachable within `grenze` (Dijkstra), with the edge used to get there. */
function vonKnoten(kanten: Kante[][], a: number, grenze: number) {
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
      const nd = d + k.laenge;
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
  const { kanten, nahe } = netz(pieces);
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
    for (let t = kette.length - 1; t > 0; t--) {
      const i = kette[t]!.zurueck[j]!;
      for (const k of kette[t]!.wege[j]![i] ?? []) bedeckt.set(k.stueck, (bedeckt.get(k.stueck) ?? 0) + k.laenge);
      j = i;
    }
    kette = [];
  };
  for (let t = 0; t < punkte.length; t++) {
    const p = punkte[t]!;
    const kand = nahe(p, o.suchM).slice(0, o.kandidaten);
    if (kand.length === 0) {
      abschliessen();
      continue;
    }
    const emission = kand.map((k) => -0.5 * (k.d / o.sigmaM) ** 2);
    const vorher = kette.at(-1);
    if (!vorher) {
      kette.push({ knoten: kand.map((k) => k.i), wert: emission, zurueck: kand.map(() => -1), wege: kand.map(() => []) });
      continue;
    }
    const luft = distanceM(punkte[t - 1]!, p);
    const grenze = luft * 2 + 60;
    const suche = vorher.knoten.map((a) => vonKnoten(kanten, a, grenze));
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
