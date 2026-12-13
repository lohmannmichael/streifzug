import type { LonLat } from "./geo";
import { MAX_GAP_M } from "./parallel";
import type { Piece } from "./pieces";

/**
 * One line per street on the map (Michi, 22.11.2026): counting already takes every street once,
 * but drawing showed several strokes side by side. Only what is drawn changes:
 * - a path (sidewalk, cycleway) running beside a yellow street is not drawn,
 * - of two yellow carriageways both are drawn (Michi, 29.11.2026; before only one), links over to
 *   the other carriageway are not,
 * - the red pen line is not drawn right beside yellow,
 * - short stubs hanging off the line are not drawn (end of a crossing path, a turning link, a
 *   bit of sidewalk the matching caught): they look like a scribble, not like a walked street.
 */
export interface LinienAbstaende {
  /** Sidewalks and cycleways next to the street. */
  wegM: number;
  /** Red beside yellow. */
  rotM: number;
  /** Largest angle between two lines that still count as running side by side. */
  winkelGrad: number;
  /** Stubs shorter than this are not drawn. */
  stummelM: number;
}

export const LINIEN_STANDARD: LinienAbstaende = { wegM: 18, rotM: 20, winkelGrad: 25, stummelM: 30 };

const M_LAT = 111_195;
type XY = [number, number];
interface Teil {
  stueck: Piece;
  a: XY;
  b: XY;
}

/**
 * Search among `liste`: does a line run beside piece p (not in front or behind it), roughly
 * parallel and within maxM? `passt` gets the other piece and its side: > 0 north (or west).
 */
function nachbarSuche(liste: readonly Piece[], bezugLat: number, winkelGrad: number) {
  const mx = M_LAT * Math.cos((bezugLat * Math.PI) / 180);
  const xy = (p: LonLat): XY => [p[0] * mx, p[1] * M_LAT];
  const zelle = MAX_GAP_M.major;
  const raster = new Map<string, Teil[]>();
  for (const s of liste)
    for (let i = 1; i < s.coords.length; i++) {
      const a = xy(s.coords[i - 1]!);
      const b = xy(s.coords[i]!);
      const k = `${Math.floor((a[0] + b[0]) / 2 / zelle)}:${Math.floor((a[1] + b[1]) / 2 / zelle)}`;
      (raster.get(k) ?? raster.set(k, []).get(k)!).push({ stueck: s, a, b });
    }
  return (p: Piece, maxM: number, passt: (q: Piece, seite: number) => boolean): boolean => {
    // Direction of the longest part (a sidewalk piece may have a small jog at a driveway).
    let [a, b]: [XY, XY] = [xy(p.coords[0]!), xy(p.coords[p.coords.length - 1]!)];
    let laengste = -1;
    for (let i = 1; i < p.coords.length; i++) {
      const u = xy(p.coords[i - 1]!);
      const v = xy(p.coords[i]!);
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]);
      if (l > laengste) [laengste, a, b] = [l, u, v];
    }
    const mitte = xy(p.mid);
    const winkel = Math.atan2(b[1] - a[1], b[0] - a[0]);
    // Mostly east–west: point east (left = north); mostly north–south: point north (left = west).
    let [dx0, dy0] = [b[0] - a[0], b[1] - a[1]];
    if (Math.abs(dx0) >= Math.abs(dy0) ? dx0 < 0 : dy0 < 0) [dx0, dy0] = [-dx0, -dy0];
    const cx = Math.floor(mitte[0] / zelle);
    const cy = Math.floor(mitte[1] / zelle);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const t of raster.get(`${cx + dx}:${cy + dy}`) ?? []) {
          if (t.stueck.id === p.id) continue;
          const abstand = seitlich(mitte, t.a, t.b);
          if (abstand === null || abstand > maxM) continue;
          let diff = Math.abs(winkel - Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0])) % Math.PI;
          diff = Math.min(diff, Math.PI - diff);
          if ((diff * 180) / Math.PI > winkelGrad) continue;
          const tm: XY = [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2];
          if (passt(t.stueck, dx0 * (tm[1] - mitte[1]) - dy0 * (tm[0] - mitte[0]))) return true;
        }
    return false;
  };
}

/**
 * `zusammen(gelb, rot)`: the yellow and the pen line piece come from the same way (Michi,
 * 11.12.2026). A stub of one carriageway of two that ends at the pen line joins it only then
 * (walked to the car); a pen line drawn later by another ride does not make it a line (it stayed
 * hidden before). Any other yellow piece at the pen line joins it always (Egelspfad).
 */
export function eineLinieJeStrasse(gelb: readonly Piece[], rot: readonly Piece[], optionen: Partial<LinienAbstaende> = {}, zusammen?: (gelb: Piece, rot: Piece) => boolean): { gelb: Piece[]; rot: Piece[] } {
  const o = { ...LINIEN_STANDARD, ...optionen };
  const erster = gelb[0] ?? rot[0];
  if (!erster) return { gelb: [], rot: [] };
  const lat = erster.mid[1];
  const strassen = nachbarSuche(
    gelb.filter((p) => p.kind === "street"),
    lat,
    o.winkelGrad,
  );
  const gezeigt = gelb.filter((p) => {
    if (p.kind === "path") return !strassen(p, o.wegM, () => true);
    // Two carriageways (weight 0.5 each): the northern (western) one stands for the street.
    if (p.kind === "street" && p.weight < 1) return !strassen(p, MAX_GAP_M.major, (q, seite) => q.weight < 1 && seite > 0);
    return true;
  });
  const zumKuli = new Set<string>();
  const ohneStummel = stummelWeg(gezeigt, lat, o.stummelM, o.wegM, rot, zusammen, zumKuli);
  // Both carriageways yellow (Michi, 29.11.2026: "in beide Richtungen markieren"). Stubs are still
  // found with one carriageway, so links over to the other one stay hidden; then the other
  // carriageway is drawn too.
  // Only beside a drawn piece of the first one (Michi, 01.12.2026: a stub of the second
  // carriageway came back where the first one's stub had been taken out).
  const da = new Set(gezeigt.map((p) => p.id));
  const ersteDa = nachbarSuche(ohneStummel.filter((p) => p.kind === "street" && p.weight < 1), lat, o.winkelGrad);
  const zweite = gelb.filter((p) => p.kind === "street" && p.weight < 1 && !da.has(p.id) && ersteDa(p, MAX_GAP_M.major, () => true));
  // A piece taken out as a stub because it ended at the (then hidden) other carriageway now joins
  // two drawn lines: the way across the street (Michi, 05.12.2026: Frechener Weg over the Aachener
  // Straße). Drawn again when it crosses that carriageway (not a diagonal turning link).
  const drin = new Set([...ohneStummel, ...zweite].map((p) => p.id));
  const allesSuche = nachbarSuche([...ohneStummel, ...zweite], lat, 180);
  const basis = [...ohneStummel, ...zweite];
  const quer = gezeigt.filter((p) => !drin.has(p.id) && p.kind !== "drive" && querDazu(p, basis) && [p.coords[0]!, p.coords[p.coords.length - 1]!].every((c) => {
    const punkt: Piece = { id: "", kind: "path", weight: 1, lengthM: 0, coords: [c, c], mid: c };
    return allesSuche(punkt, GLEICH_M, (q) => q.id !== p.id);
  }));
  const alle = [...ohneStummel, ...zweite, ...quer];
  const gelbe = nachbarSuche(alle, lat, o.winkelGrad);
  const drinAlle = new Set(alle.map((p) => p.id));
  const kuliErste = gezeigt.filter((p) => zumKuli.has(p.id) && !drinAlle.has(p.id));
  // The other carriageway beside it too (it is drawn only beside a yellow first one).
  const nebenKuli = nachbarSuche(kuliErste, lat, o.winkelGrad);
  const kuliDazu = [...kuliErste, ...gelb.filter((p) => p.kind === "street" && p.weight < 1 && !da.has(p.id) && !drinAlle.has(p.id) && nebenKuli(p, MAX_GAP_M.major, () => true))];
  const rotDa = [...rot.filter((p) => !gelbe(p, o.rotM, () => true)), ...kuliDazu];
  const kuli = eineKuliLinie(rotDa, lat, o);
  return { gelb: alle, rot: ohneKuliSchnipsel(alle, [...kuli, ...kuliBisGelb(gelb, alle, kuli, o.stummelM * 2)], lat) };
}

/**
 * Hidden yellow bits (at most `maxM` joined) between the end of a pen line and a drawn yellow line
 * are drawn as pen line (Michi, 11.12. and 13.12.2026, Moltkestraße: the stub of the carriageway
 * was hidden, the pen line stopped short of the junction). Whichever carriageway the pen line is on.
 */
function kuliBisGelb(gelb: readonly Piece[], gezeichnet: readonly Piece[], kuli: readonly Piece[], maxM: number): Piece[] {
  const da = new Set([...gezeichnet, ...kuli].map((p) => p.id));
  const versteckt = gelb.filter((p) => p.kind === "street" && !da.has(p.id));
  if (versteckt.length === 0 || kuli.length === 0) return [];
  const key = (c: LonLat) => `${c[0].toFixed(5)}:${c[1].toFixed(5)}`;
  const enden = (l: readonly Piece[]) => new Set(l.flatMap((p) => [key(p.coords[0]!), key(p.coords[p.coords.length - 1]!)]));
  const gelbEnden = enden(gezeichnet);
  const kuliEnden = enden(kuli);
  const eltern = versteckt.map((_, i) => i);
  const wurzel = (i: number): number => {
    while (eltern[i] !== i) i = eltern[i] = eltern[eltern[i]!]!;
    return i;
  };
  const anEnde = new Map<string, number>();
  versteckt.forEach((p, i) => {
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) {
      const j = anEnde.get(key(c));
      if (j === undefined) anEnde.set(key(c), i);
      else eltern[wurzel(i)] = wurzel(j);
    }
  });
  const laenge = new Map<number, number>();
  const anGelb = new Set<number>();
  const anKuli = new Set<number>();
  versteckt.forEach((p, i) => {
    const w = wurzel(i);
    laenge.set(w, (laenge.get(w) ?? 0) + p.lengthM);
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) {
      if (gelbEnden.has(key(c))) anGelb.add(w);
      if (kuliEnden.has(key(c))) anKuli.add(w);
    }
  });
  return versteckt.filter((_, i) => {
    const w = wurzel(i);
    return anGelb.has(w) && anKuli.has(w) && (laenge.get(w) ?? Infinity) <= maxM;
  });
}

/**
 * One pen line per street (Michi, 12.12.2026, Freising: "die Doppellinien sind doof"): of two
 * carriageways only the northern (western) one, and no path beside a pen line street (a car ride
 * matched onto the cycleway beside the road). Yellow keeps both carriageways (29.11.2026).
 */
function eineKuliLinie(rot: readonly Piece[], lat: number, o: LinienAbstaende): Piece[] {
  const strassen = nachbarSuche(rot.filter((p) => p.kind !== "path"), lat, o.winkelGrad);
  const halb = (p: Piece) => p.kind !== "path" && p.weight < 1;
  const daneben = (p: Piece) =>
    p.kind === "path" ? strassen(p, o.wegM, () => true) : halb(p) && strassen(p, MAX_GAP_M.major, (q, seite) => q.weight < 1 && seite > 0);
  const kand = rot.filter(daneben);
  if (kand.length === 0) return [...rot];
  // Joined runs of such pieces; a run is left out only as a whole and only if no piece of the same
  // sort continues it at an end (there the line moves over to this side: leaving it out cut the line).
  const mx = M_LAT * Math.cos((lat * Math.PI) / 180);
  const zelle = (c: LonLat) => `${Math.floor((c[0] * mx) / GLEICH_M)}:${Math.floor((c[1] * M_LAT) / GLEICH_M)}`;
  const anEnde = new Map<string, Piece[]>();
  for (const p of rot)
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) {
      const z = zelle(c);
      (anEnde.get(z) ?? anEnde.set(z, []).get(z)!).push(p);
    }
  const umEnde = (c: LonLat) => {
    const [x, y] = zelle(c).split(":").map(Number) as [number, number];
    const r: Piece[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const q of anEnde.get(`${x + dx}:${y + dy}`) ?? []) if (Math.hypot((q.coords[0]![0] - c[0]) * mx, (q.coords[0]![1] - c[1]) * M_LAT) < GLEICH_M || Math.hypot((q.coords[q.coords.length - 1]![0] - c[0]) * mx, (q.coords[q.coords.length - 1]![1] - c[1]) * M_LAT) < GLEICH_M) r.push(q);
    return r;
  };
  const inKand = new Set(kand.map((p) => p.id));
  const nr = new Map(kand.map((p, i) => [p.id, i]));
  const eltern = kand.map((_, i) => i);
  const wurzel = (i: number): number => {
    while (eltern[i] !== i) i = eltern[i] = eltern[eltern[i]!]!;
    return i;
  };
  const richtung = (p: Piece) => Math.atan2((p.coords[p.coords.length - 1]![1] - p.coords[0]![1]) * M_LAT, (p.coords[p.coords.length - 1]![0] - p.coords[0]![0]) * mx);
  const parallel = (p: Piece, q: Piece) => {
    let w = Math.abs(richtung(p) - richtung(q)) % Math.PI;
    w = Math.min(w, Math.PI - w);
    return (w * 180) / Math.PI <= o.winkelGrad;
  };
  const gleicheArt = (p: Piece, q: Piece) => (p.kind === "path" ? q.kind === "path" : halb(q));
  const weiter = new Set<number>();
  kand.forEach((p, i) => {
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!])
      for (const q of umEnde(c)) {
        if (q.id === p.id) continue;
        if (inKand.has(q.id)) eltern[wurzel(i)] = wurzel(nr.get(q.id)!);
        else if (gleicheArt(p, q) && parallel(p, q)) weiter.add(i);
      }
  });
  const bleibt = new Set([...weiter].map(wurzel));
  const weg = new Set(kand.filter((_, i) => !bleibt.has(wurzel(i))).map((p) => p.id));
  return rot.filter((p) => !weg.has(p.id));
}

/**
 * A bit of pen line on its own, touching nothing drawn at either end, shorter than this is not
 * drawn (Michi, 11.12.2026, Freising: a car ride on the Wiesenthalstraße matched onto the parallel
 * Grottenau for a moment; it stayed as a lone blue dash).
 */
const KULI_ALLEIN_M = 50;

function ohneKuliSchnipsel(gelb: readonly Piece[], rot: readonly Piece[], lat: number): Piece[] {
  if (rot.length === 0) return [];
  const suche = nachbarSuche([...gelb, ...rot], lat, 180);
  const nr = new Map(rot.map((p, i) => [p.id, i]));
  const eltern = rot.map((_, i) => i);
  const wurzel = (i: number): number => {
    while (eltern[i] !== i) i = eltern[i] = eltern[eltern[i]!]!;
    return i;
  };
  const angebunden = new Set<number>();
  rot.forEach((p, i) => {
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) {
      const punkt: Piece = { id: "", kind: "path", weight: 1, lengthM: 0, coords: [c, c], mid: c };
      suche(punkt, 3, (q) => {
        const j = nr.get(q.id);
        if (j === undefined) angebunden.add(i);
        else if (j !== i) eltern[wurzel(i)] = wurzel(j);
        return false;
      });
    }
  });
  const laenge = new Map<number, number>();
  const fest = new Set<number>();
  rot.forEach((p, i) => {
    const w = wurzel(i);
    laenge.set(w, (laenge.get(w) ?? 0) + p.lengthM);
    if (angebunden.has(i)) fest.add(w);
  });
  return rot.filter((_, i) => fest.has(wurzel(i)) || (laenge.get(wurzel(i)) ?? 0) >= KULI_ALLEIN_M);
}

/** A bit of path on its own shorter than this is not drawn. */
const WEG_ALLEIN_M = 80;

/** Whether a piece crosses a nearby piece of `andere` at a steep angle (at least 50°). */
function querDazu(p: Piece, andere: readonly Piece[]): boolean {
  const a = p.coords[0]!;
  const b = p.coords[p.coords.length - 1]!;
  const kx = Math.cos((a[1] * Math.PI) / 180);
  const r = [(b[0] - a[0]) * kx, b[1] - a[1]];
  const rl = Math.hypot(r[0]!, r[1]!);
  if (rl === 0) return false;
  return andere.some((q) => {
    const c = q.coords[0]!;
    const d = q.coords[q.coords.length - 1]!;
    const beruehrt = [c, d].some((e) => [a, b].some((f) => Math.hypot((e[0] - f[0]) * kx * M_LAT, (e[1] - f[1]) * M_LAT) < GLEICH_M));
    if (!beruehrt) return false;
    const s = [(d[0] - c[0]) * kx, d[1] - c[1]];
    const sl = Math.hypot(s[0]!, s[1]!);
    return sl > 0 && Math.abs((r[0]! * s[0]! + r[1]! * s[1]!) / (rl * sl)) <= Math.cos((50 * Math.PI) / 180);
  });
}

/** Ends closer than this are one point (pieces are cut at tile edges, coordinates differ a little). */
const GLEICH_M = 2;

/**
 * Removes short stubs and loops: chains of pieces (joined end to end, through points where only
 * two meet) shorter than `maxM` that
 * - hang off the drawing at one crossing, the other end loose (up to twice `maxM` when the loose
 *   end lies at something hidden beside the line: a link over to the other carriageway),
 * - or touch nothing, one end within `naheM` of a drawn piece and the other loose (they end at a
 *   hidden sidewalk or carriageway),
 * - or leave the line at one crossing and come back at another close by (turning loop, up to
 *   twice `maxM` long).
 * A short piece on its own (park path) and a short straight link between two lines stay.
 */
function stummelWeg(liste: readonly Piece[], bezugLat: number, maxM: number, naheM: number, rot: readonly Piece[] = [], zusammen?: (gelb: Piece, rot: Piece) => boolean, zumKuli?: Set<string>): Piece[] {
  if (liste.length < 2) return [...liste];
  const mx = M_LAT * Math.cos((bezugLat * Math.PI) / 180);
  const xy = (p: LonLat): XY => [p[0] * mx, p[1] * M_LAT];
  // Points: piece ends merged when closer than GLEICH_M.
  const punkte: XY[] = [];
  const raster = new Map<string, number[]>();
  const punktVon = (c: LonLat): number => {
    const q = xy(c);
    const cx = Math.floor(q[0] / GLEICH_M);
    const cy = Math.floor(q[1] / GLEICH_M);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const i of raster.get(`${cx + dx}:${cy + dy}`) ?? []) if (Math.hypot(punkte[i]![0] - q[0], punkte[i]![1] - q[1]) < GLEICH_M) return i;
    punkte.push(q);
    const k = `${cx}:${cy}`;
    (raster.get(k) ?? raster.set(k, []).get(k)!).push(punkte.length - 1);
    return punkte.length - 1;
  };
  const enden = liste.map((p) => [punktVon(p.coords[0]!), punktVon(p.coords[p.coords.length - 1]!)] as const);
  const anPunkt = new Map<number, number[]>();
  enden.forEach(([a, b], i) => {
    for (const k of [a, b]) (anPunkt.get(k) ?? anPunkt.set(k, []).get(k)!).push(i);
  });
  const grad = (k: number) => anPunkt.get(k)?.length ?? 0;
  const suche = nachbarSuche(liste, bezugLat, 180);

  // Ends of the pen line pieces (grid of 2 m cells).
  const kuliEnden = new Map<string, { q: XY; p: Piece }[]>();
  for (const p of rot)
    for (const c of [p.coords[0]!, p.coords[p.coords.length - 1]!]) {
      const q = xy(c);
      const k = `${Math.floor(q[0] / GLEICH_M)}:${Math.floor(q[1] / GLEICH_M)}`;
      (kuliEnden.get(k) ?? kuliEnden.set(k, []).get(k)!).push({ q, p });
    }
  // Only for one carriageway of two (the stub at a wide junction; Moltkestraße, 01.12. and 11.12.).
  const halb = (kette: readonly number[]) => kette.every((i) => liste[i]!.kind === "street" && liste[i]!.weight < 1);
  const anKuli = (k: number, kette: readonly number[], egal = false): boolean => {
    const q = punkte[k]!;
    const cx = Math.floor(q[0] / GLEICH_M);
    const cy = Math.floor(q[1] / GLEICH_M);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const e of kuliEnden.get(`${cx + dx}:${cy + dy}`) ?? [])
          if (Math.hypot(e.q[0] - q[0], e.q[1] - q[1]) < GLEICH_M && (egal || !zusammen || !halb(kette) || kette.some((i) => zusammen(liste[i]!, e.p)))) return true;
    return false;
  };
  const weg = new Set<number>();
  const besucht = new Set<number>();
  for (let start = 0; start < liste.length; start++) {
    if (besucht.has(start)) continue;
    // Walk the chain through points where exactly two pieces meet, in both directions.
    const kette = [start];
    besucht.add(start);
    const randpunkte: number[] = [];
    for (const richtung of [0, 1] as const) {
      let stueck = start;
      let punkt = enden[start]![richtung];
      for (;;) {
        if (grad(punkt) !== 2) break;
        // A piece whose two ends are one point (a small loop) has no other piece here.
        const weiter = anPunkt.get(punkt)!.find((i) => i !== stueck);
        if (weiter === undefined || besucht.has(weiter)) break;
        besucht.add(weiter);
        kette.push(weiter);
        stueck = weiter;
        punkt = enden[weiter]![0] === punkt ? enden[weiter]![1] : enden[weiter]![0];
      }
      randpunkte.push(punkt);
    }
    const laenge = kette.reduce((m, i) => m + liste[i]!.lengthM, 0);
    // Paths (never counted) are cut shorter (Michi, 29.11.2026: "warum sind da so kleine Linien?"):
    // a path branching off is a stub up to twice as long, a bit of path on its own up to WEG_ALLEIN_M
    // (GPS wobble during a visit, a bulge of the cycleway beside the street).
    const nurWege = kette.every((i) => liste[i]!.kind === "path");
    const grenze = nurWege ? 2 * maxM : maxM;
    // Loops may be up to twice as long as stubs (a turning link down to the other carriageway).
    if (laenge >= Math.max(2 * maxM, nurWege ? WEG_ALLEIN_M : 0)) continue;
    const inKette = new Set(kette.map((i) => liste[i]!.id));
    // A loose end near another drawn piece: it ends at something hidden beside the line (sidewalk,
    // the other carriageway). Pieces at the stub's other end do not count (it is always near them).
    const nahe = (k: number, maxAbstand: number) => {
      const andere = randpunkte.find((r) => r !== k);
      const daneben = new Set((andere === undefined ? [] : (anPunkt.get(andere) ?? [])).map((i) => liste[i]!.id));
      const p = punkte[k]!;
      const lonlat: LonLat = [p[0] / mx, p[1] / M_LAT];
      const punktStueck: Piece = { id: "", kind: "path", weight: 1, lengthM: 0, coords: [lonlat, lonlat], mid: lonlat };
      return suche(punktStueck, maxAbstand, (q) => !inKette.has(q.id) && !daneben.has(q.id));
    };
    const [r0, r1] = randpunkte as [number, number];
    // Attached: three or more pieces meet, or the end lies on another drawn piece between its ends.
    // An end at the pen line is joined too (Michi, 05.12.2026: a walked bit between a yellow
    // street and a car ride vanished as a "stub", the line had a gap).
    const kreuzung = (k: number) => grad(k) >= 3 || (grad(k) === 1 && (nahe(k, GLEICH_M) || anKuli(k, kette)));
    const kreuzungen = (kreuzung(r0) ? 1 : 0) + (kreuzung(r1) ? 1 : 0);
    const lose = [r0, r1].filter((k) => !kreuzung(k));
    // A loose end at something hidden may reach twice as far (a link over to the other carriageway).
    const stummel =
      (kreuzungen === 1 && (laenge < grenze || (laenge < 2 * maxM && nahe(lose[0]!, naheM)))) ||
      (kreuzungen === 0 && laenge < maxM && lose.filter((k) => nahe(k, naheM)).length === 1) ||
      (kreuzungen === 0 && nurWege && laenge < WEG_ALLEIN_M);
    // Leaves the line and comes back close by (turning loop, U-turn link, the "V" of a junction
    // down to the other carriageway): ends at most maxM apart and the way between clearly longer.
    const abstand = Math.hypot(punkte[r0]![0] - punkte[r1]![0], punkte[r0]![1] - punkte[r1]![1]);
    const schlaufe = kreuzungen === 2 && r0 !== r1 && abstand <= maxM && laenge >= 1.5 * abstand;
    if (stummel || schlaufe || (kreuzungen === 2 && r0 === r1)) {
      for (const i of kette) weg.add(i);
      // Ends at a pen line from another way: drawn as pen line instead (no gap before the junction).
      if (zumKuli && zusammen && halb(kette) && [r0, r1].some((k) => grad(k) === 1 && anKuli(k, kette, true))) for (const i of kette) zumKuli.add(liste[i]!.id);
    }
  }
  return liste.filter((_, i) => !weg.has(i));
}

/** Perpendicular distance from p to segment a–b, or null if p does not lie beside it. */
function seitlich(p: XY, a: XY, b: XY): number | null {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return null;
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  if (t < -0.05 || t > 1.05) return null;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/**
 * Two carriageways of one street (Michi, 22.11.2026): walking along one of them counts the other
 * too, whichever side. Returns the unseen carriageway pieces lying beside a seen one. With `name`,
 * only of the same street: two streets that run side by side for a while (Michi, 11.12.2026,
 * Freising: Moltkestraße and Grottenau beside the Wiesenthalstraße) are not one street's two sides.
 * Unnamed pieces still count.
 */
export function fahrbahnenErgaenzen(kandidaten: readonly Piece[], gesehen: ReadonlySet<string>, optionen: Partial<LinienAbstaende> = {}, name?: (p: Piece) => string | null): Set<string> {
  const o = { ...LINIEN_STANDARD, ...optionen };
  const halbe = kandidaten.filter((p) => p.kind === "street" && p.weight < 1);
  const dazu = new Set<string>();
  const erster = halbe[0];
  if (!erster) return dazu;
  const suche = nachbarSuche(halbe.filter((p) => gesehen.has(p.id)), erster.mid[1], o.winkelGrad);
  const gleich = (p: Piece, q: Piece) => {
    const a = name?.(p);
    const b = name?.(q);
    return !a || !b || a === b;
  };
  for (const p of halbe) if (!gesehen.has(p.id) && suche(p, MAX_GAP_M.major, (q) => gleich(p, q))) dazu.add(p.id);
  return dazu;
}
