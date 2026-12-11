/**
 * Tracing gaps along the streets (Michi, 22.11.2026): between two points that are further apart,
 * the app looks for the way along the street network and marks it, but only when that way is clear:
 * not much longer than the straight line, and no second way of almost the same length (e.g. around
 * the block on the other side). Unclear gaps stay white; wrong yellow is worse than missing yellow.
 */
import { distanceM, type LonLat } from "./geo";
import { distanceToLineM } from "./ziele";
import type { Piece } from "./pieces";
import type { Fix } from "./track";

export interface NachzeichnenOptionen {
  /** Gaps shorter than this are covered by the normal matching. */
  minM: number;
  /** Gaps longer than this are not traced (too many possibilities). */
  maxM: number;
  /** Points may be this far from the street network. */
  fangM: number;
  /** The way along the streets may be at most this factor of the straight line (plus `zuschlagM`). */
  umwegFaktor: number;
  zuschlagM: number;
  /** A second way shorter than this factor of the best makes the gap unclear. */
  eindeutigFaktor: number;
  /** Share of a piece the traced ways must cover for it to count. */
  anteil: number;
  /**
   * Try every street node within `fangM` of both points, not only the nearest (car rides: two
   * carriageways side by side may not be joined in the map data).
   */
  alleNahen?: boolean;
  /**
   * With alleNahen: how many nodes near each point are tried (default 6). More for the few pause
   * bridges (Michi, 11.12.2026, Freising: the evening point lay in a courtyard, its 6 nearest
   * nodes were all on yard paths without a way out; the street in front was never tried).
   */
  naheAnzahl?: number;
  /**
   * Paths count this much longer when choosing the way (default 1). For pause bridges, where no
   * point tells the side: the street wins over the sidewalk beside it (Freising, 11.12.2026: the
   * bridge ran on the sidewalk, which is not drawn beside a street, so nothing showed).
   */
  pfadFaktor?: number;
  /**
   * Time check (Michi, 29.11.2026): the way along the streets must fit the time between the two
   * points at this speed at most (m/s); a way you could not have made in that time is not traced.
   */
  maxTempoMs?: number;
  /**
   * Car rides (Michi, 30.11.2026: Goldammerweg turned blue beside the A1): motorways and their
   * ramps belong to the network, else a gap on the motorway is traced along a street beside it.
   */
  mitAutobahn?: boolean;
}

export const NACHZEICHNEN_STANDARD: NachzeichnenOptionen = {
  minM: 15,
  // 29.11.2026: up to 300 m (was 150), with the time check below; still only when the way is clear.
  maxM: 300,
  fangM: 20,
  umwegFaktor: 1.3,
  zuschlagM: 20,
  eindeutigFaktor: 1.25,
  anteil: 0.6,
  // On foot or by bike: at most 25 km/h along the traced way.
  maxTempoMs: 25 / 3.6,
};

export interface Kante {
  nach: number;
  laenge: number;
  stueck: string;
  /** A path (sidewalk, park way), not a street. */
  pfad?: boolean;
}


const M_LAT = 111_195;

/** Street network from pieces: nodes are the vertices (rounded to about 1 m), edges their segments. */
export function netz(pieces: readonly Piece[], mitAutobahn = false) {
  const id = new Map<string, number>();
  const lage: LonLat[] = [];
  const kanten: Kante[][] = [];
  const knoten = (p: LonLat) => {
    const k = `${p[0].toFixed(5)},${p[1].toFixed(5)}`;
    let i = id.get(k);
    if (i === undefined) {
      i = lage.length;
      id.set(k, i);
      lage.push(p);
      kanten.push([]);
    }
    return i;
  };
  for (const p of pieces) {
    if (p.kind === "drive" && !mitAutobahn) continue;
    for (let i = 1; i < p.coords.length; i++) {
      const a = knoten(p.coords[i - 1]!);
      const b = knoten(p.coords[i]!);
      if (a === b) continue;
      const laenge = distanceM(p.coords[i - 1]!, p.coords[i]!);
      const pfad = p.kind === "path" ? { pfad: true } : {};
      kanten[a]!.push({ nach: b, laenge, stueck: p.id, ...pfad });
      kanten[b]!.push({ nach: a, laenge, stueck: p.id, ...pfad });
    }
  }
  // Grid for finding the nearest node.
  const zelle = 0.0004;
  const raster = new Map<string, number[]>();
  lage.forEach((p, i) => {
    const k = `${Math.floor(p[0] / zelle)},${Math.floor(p[1] / zelle)}`;
    (raster.get(k) ?? raster.set(k, []).get(k)!).push(i);
  });
  /** Nodes within `maxM` of a point, nearest first. */
  const nahe = (p: LonLat, maxM: number): { i: number; d: number }[] => {
    const cx = Math.floor(p[0] / zelle);
    const cy = Math.floor(p[1] / zelle);
    const out: { i: number; d: number }[] = [];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const i of raster.get(`${cx + dx},${cy + dy}`) ?? []) {
          const d = distanceM(p, lage[i]!);
          if (d <= maxM) out.push({ i, d });
        }
    return out.sort((x, y) => x.d - y.d);
  };
  const naechster = (p: LonLat, maxM: number): number | null => nahe(p, maxM)[0]?.i ?? null;
  return { lage, kanten, naechster, nahe };
}

/** Shortest way from a to b (Dijkstra), not longer than `grenze`; `strafe` makes some edges dearer. */
function weg(kanten: Kante[][], a: number, b: number, grenze: number, strafe?: Set<string>, pfadFaktor = 1): { laenge: number; gewicht: number; kanten: Kante[] } | null {
  const dist = new Map<number, number>([[a, 0]]);
  const vor = new Map<number, { von: number; kante: Kante }>();
  const offen: [number, number][] = [[0, a]];
  const fertig = new Set<number>();
  while (offen.length) {
    // Small graphs and short ways: a sorted list is enough.
    let mi = 0;
    for (let i = 1; i < offen.length; i++) if (offen[i]![0] < offen[mi]![0]) mi = i;
    const [d, u] = offen.splice(mi, 1)[0]!;
    if (fertig.has(u)) continue;
    fertig.add(u);
    if (u === b) break;
    if (d > grenze) return null;
    for (const k of kanten[u]!) {
      const nd = d + k.laenge * (strafe?.has(`${u}>${k.nach}`) ? 3 : 1) * (k.pfad ? pfadFaktor : 1);
      if (nd < (dist.get(k.nach) ?? Infinity)) {
        dist.set(k.nach, nd);
        vor.set(k.nach, { von: u, kante: k });
        offen.push([nd, k.nach]);
      }
    }
  }
  if (!fertig.has(b)) return null;
  const pfad: Kante[] = [];
  let laenge = 0;
  for (let x = b; x !== a; ) {
    const v = vor.get(x)!;
    pfad.push(v.kante);
    laenge += v.kante.laenge;
    x = v.von;
  }
  return laenge <= grenze ? { laenge, gewicht: dist.get(b)!, kanten: pfad.reverse() } : null;
}

/**
 * Pieces to add for the walked or cycled points (`folgen`: each a run of points that belong
 * together, e.g. one walk without a drive in between). `schon` are pieces seen already.
 */
export function nachzeichnen(pieces: readonly Piece[], folgen: readonly Fix[][], schon: ReadonlySet<string>, optionen: Partial<NachzeichnenOptionen> = {}): Set<string> {
  const o = { ...NACHZEICHNEN_STANDARD, ...optionen };
  const netzDaten = netz(pieces, o.mitAutobahn);
  const { kanten, naechster, nahe } = netzDaten;
  const lage = (i: number) => netzDaten.lage[i]!;
  const laengeJe = new Map(pieces.map((p) => [p.id, p.lengthM]));
  const nachId = new Map(pieces.map((p) => [p.id, p]));
  const bedeckt = new Map<string, number>();
  for (const folge of folgen) {
    const punkte = folge.filter((f) => f.acc <= 25);
    for (let i = 1; i < punkte.length; i++) {
      const a: LonLat = [punkte[i - 1]!.lon, punkte[i - 1]!.lat];
      const b: LonLat = [punkte[i]!.lon, punkte[i]!.lat];
      const luft = distanceM(a, b);
      if (luft < o.minM || luft > o.maxM) continue;
      const grenze = luft * o.umwegFaktor + o.zuschlagM;
      let ka = naechster(a, o.fangM);
      let kb = naechster(b, o.fangM);
      const pf = o.pfadFaktor ?? 1;
      let best = ka !== null && kb !== null && ka !== kb ? weg(kanten, ka, kb, grenze * pf, undefined, pf) : null;
      if (best && best.laenge > grenze) best = null;
      if (o.alleNahen) {
        // The shortest way between any nodes near both points (a few each), counting the way to them.
        let bestGesamt = best ? best.gewicht + distanceM(a, lage(ka!)) + distanceM(b, lage(kb!)) : Infinity;
        for (const x of nahe(a, o.fangM).slice(0, o.naheAnzahl ?? 6))
          for (const y of nahe(b, o.fangM).slice(0, o.naheAnzahl ?? 6)) {
            if (x.i === y.i) continue;
            const w = weg(kanten, x.i, y.i, grenze * pf, undefined, pf);
            if (w && w.laenge <= grenze && w.gewicht + x.d + y.d < bestGesamt) {
              bestGesamt = w.gewicht + x.d + y.d;
              best = w;
              ka = x.i;
              kb = y.i;
            }
          }
      }
      if (!best || ka === null || kb === null) continue;
      const sekunden = (punkte[i]!.t - punkte[i - 1]!.t) / 1000;
      if (o.maxTempoMs !== undefined && sekunden > 0 && best.laenge / sekunden > o.maxTempoMs) continue;
      // A second way that avoids the first one: if it is almost as short, the gap is unclear.
      const strafe = new Set<string>();
      let u = ka;
      for (const k of best.kanten) {
        strafe.add(`${u}>${k.nach}`);
        strafe.add(`${k.nach}>${u}`);
        u = k.nach;
      }
      const zweiter = weg(kanten, ka, kb, best.laenge * o.eindeutigFaktor, strafe);
      if (zweiter && geteilterAnteil(best.kanten, zweiter.kanten, nachId) < 0.7) continue;
      for (const k of best.kanten) bedeckt.set(k.stueck, (bedeckt.get(k.stueck) ?? 0) + k.laenge);
    }
  }
  const dazu = new Set<string>();
  for (const [id, m] of bedeckt) if (!schon.has(id) && m >= o.anteil * (laengeJe.get(id) ?? Infinity)) dazu.add(id);
  return dazu;
}

/**
 * Share of the second way's length that runs on the first: on the same pieces, or right beside
 * them (Michi, 11.12.2026, Freising: a sidewalk mapped as its own way beside the street is the same
 * way, not a second one; before, every bridge there stayed white).
 */
function geteilterAnteil(erster: Kante[], zweiter: Kante[], nachId: ReadonlyMap<string, Piece>): number {
  const stuecke = new Set(erster.map((k) => k.stueck));
  const ersteStuecke = [...stuecke].flatMap((id) => (nachId.get(id) ? [nachId.get(id)!] : []));
  // Only a path beside a street (or a street beside a path): two park ways side by side stay two ways.
  const daneben = (id: string) => {
    const p = nachId.get(id);
    if (!p || p.kind === "drive") return false;
    const linien = ersteStuecke.filter((q) => (q.kind === "path") !== (p.kind === "path")).map((q) => q.coords);
    return [p.mid, p.coords[0]!, p.coords[p.coords.length - 1]!].every((c) => linien.some((l) => distanceToLineM(c, l) <= NEBEN_M));
  };
  const gesamt = zweiter.reduce((s, k) => s + k.laenge, 0) || 1;
  return zweiter.reduce((s, k) => s + (stuecke.has(k.stueck) || daneben(k.stueck) ? k.laenge : 0), 0) / gesamt;
}

/** A way at most this far beside another one runs along it (sidewalk beside the street). */
const NEBEN_M = 15;

/** Meters per degree of longitude at a latitude (for tests and callers that build points). */
export const mProGradLon = (lat: number) => M_LAT * Math.cos((lat * Math.PI) / 180);

/**
 * A pause bridge spans at most this long a pause and this far a gap: 3 hours during the day, up to
 * 20 hours over a night (Michi, 11.12.2026, Freising: from the holiday flat in the evening to the
 * first point next morning, 260 m along the Alte Poststraße). Longer daytime stops (an office, a
 * visit) stay unbridged: there the bridge drew a stub at the Moltkestraße (01.12.).
 */
export const BRUECKE_MAX_MS = 20 * 3600_000;
const BRUECKE_TAG_MS = 3 * 3600_000;
/** The pause spans a night: it contains 2 o'clock UTC (3 or 4 in the morning in Germany). */
const ueberNacht = (von: number, bis: number) => {
  const tag = 86_400_000;
  const zwei = Math.floor(von / tag) * tag + 2 * 3600_000;
  return (zwei >= von ? zwei : zwei + tag) <= bis;
};
const BRUECKE_MAX_M = 500;
const BRUECKE_MIN_M = 30;

/** Tracing a pause bridge: further than a normal gap; where you stood (a garden, a playground) may lie up to 70 m from the street; still only when the way is clear. */
export const PAUSENBRUECKE_OPTIONEN: Partial<NachzeichnenOptionen> = { maxM: 650, umwegFaktor: 1.4, zuschlagM: 40, fangM: 70, alleNahen: true, naheAnzahl: 24, pfadFaktor: 1.15, maxTempoMs: 25 / 3.6 };

/**
 * Pause bridge (Michi, 28.11.2026: "Danziger Straße"; "wo ich hingehe, muss ich auch wieder
 * wegkommen"). Overland pauses while you stand still (a visit, a playground) and wakes up only
 * about 100 m later, so the first stretch after the pause is missing. If the next way starts within
 * 3 hours (or after a night, see BRUECKE_MAX_MS) and at most 500 m from where the last one ended, and starts on foot or by bike, the two
 * points are returned to be traced along the streets (only when that way is clear).
 */
export function pausenBruecke(davor: Fix, fixes: readonly Fix[]): Fix[] | null {
  const erster = fixes[0];
  if (!erster || erster.t <= davor.t || erster.t - davor.t > BRUECKE_MAX_MS) return null;
  if (erster.t - davor.t > BRUECKE_TAG_MS && !ueberNacht(davor.t, erster.t)) return null;
  const d = distanceM([davor.lon, davor.lat], [erster.lon, erster.lat]);
  if (d < BRUECKE_MIN_M || d > BRUECKE_MAX_M) return null;
  // The next way starts on foot or by bike: its first minute stays under 25 km/h.
  const minute = fixes.filter((f) => f.t - erster.t <= 60_000);
  const letzter = minute.at(-1)!;
  const dauer = (letzter.t - erster.t) / 1000;
  let weg = 0;
  for (let i = 1; i < minute.length; i++) weg += distanceM([minute[i - 1]!.lon, minute[i - 1]!.lat], [minute[i]!.lon, minute[i]!.lat]);
  if (dauer > 0 && weg / dauer > 25 / 3.6) return null;
  return [davor, erster];
}

/**
 * Streets beside traced sidewalks (Michi, 11.12.2026, Freising: a pause bridge ran on the sidewalk
 * of the Alte Poststraße, which is mapped as its own way; sidewalks beside a street are not drawn,
 * so nothing showed). As with points, walking the sidewalk counts the street: street pieces whose
 * middle lies at most 15 m beside a traced path piece and run the same way.
 */
export function strassenNebenGehwegen(pieces: readonly Piece[], wege: ReadonlySet<string>): Set<string> {
  const pfade = pieces.filter((p) => p.kind === "path" && wege.has(p.id));
  const dazu = new Set<string>();
  if (!pfade.length) return dazu;
  const richtung = (p: Piece) => {
    const a = p.coords[0]!;
    const b = p.coords[p.coords.length - 1]!;
    return Math.atan2(b[1] - a[1], (b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180));
  };
  for (const s of pieces) {
    if (s.kind !== "street" || wege.has(s.id)) continue;
    for (const p of pfade) {
      if (distanceM(s.mid, p.mid) > 40 || distanceToLineM(s.mid, p.coords) > NEBEN_M) continue;
      let diff = Math.abs(richtung(s) - richtung(p)) % Math.PI;
      diff = Math.min(diff, Math.PI - diff);
      if (diff <= Math.PI / 6) {
        dazu.add(s.id);
        break;
      }
    }
  }
  return dazu;
}
