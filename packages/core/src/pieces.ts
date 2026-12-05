import { lineLengthM, pointAlong, type LonLat } from "./geo";
import { clipLine } from "./clip";
import { classifyOmt, nebenwegOmt, type OmtTransportation } from "./omt";
import { parallelWeights, type StreetGroup } from "./parallel";
import { splitWay } from "./segments";
import { tileBounds, type Tile } from "./tiles";

/** One feature of the OpenMapTiles "transportation" layer, already in longitude/latitude. */
export interface TileFeature {
  props: OmtTransportation;
  lines: LonLat[][];
}

/** A piece of about 25 m of something that counts, with its weight (0.5 for each of two carriageways). */
export interface Piece {
  /** "<z>/<x>/<y>:<line>:<piece>", stable for the same tile data. */
  id: string;
  kind: "street" | "path" | "drive";
  weight: number;
  lengthM: number;
  coords: LonLat[];
  mid: LonLat;
}

const MAJOR = new Set(["trunk", "primary", "secondary", "tertiary"]);
/** A footway at most this long that crosses a street is a crossing (Überweg; wide ones span two carriageways and tracks). */
const UEBERWEG_MAX_M = 50;

/**
 * Turns one street tile into counted pieces. Used by the region build (totals) and on the device
 * (what you have seen), so both always agree.
 */
export function piecesFromTile(tile: Tile, features: readonly TileFeature[], options: { drive?: boolean } = {}): Piece[] {
  const bounds = tileBounds(tile);
  const lines: { kind: Piece["kind"]; group: StreetGroup; coords: LonLat[]; kurz?: boolean; bruecke?: boolean }[] = [];
  for (const f of features) {
    const kind = classifyOmt(f.props, { includePaths: true, includeDrive: options.drive ?? false });
    if (!kind) continue;
    const group: StreetGroup = kind === "path" ? null : kind === "drive" || MAJOR.has(String(f.props.class)) ? "major" : "minor";
    for (const line of f.lines) {
      const kurz = kind === "path" && lineLengthM(line) <= UEBERWEG_MAX_M;
      const bruecke = !!f.props.brunnel;
      for (const part of clipLine(line, bounds)) if (lineLengthM(part) >= 0.5) lines.push({ kind, group, coords: [...part], ...(kurz ? { kurz } : {}), ...(bruecke ? { bruecke } : {}) });
    }
  }
  // Tracks and long service roads: drawn as paths, never counted (Michi, 22.11.2026). Added after
  // all other lines, so the ids of the other pieces (stored results, exceptions) stay the same.
  for (const f of features) {
    if (classifyOmt(f.props, { includePaths: true, includeDrive: options.drive ?? false })) continue;
    const mindest = nebenwegOmt(f.props);
    if (mindest === null) continue;
    for (const line of f.lines) {
      if (lineLengthM(line) < mindest) continue;
      const bruecke = !!f.props.brunnel;
      for (const part of clipLine(line, bounds)) if (lineLengthM(part) >= 0.5) lines.push({ kind: "path", group: null, coords: [...part], ...(bruecke ? { bruecke } : {}) });
    }
  }
  // Crossings (Michi, 26.11.2026): OpenMapTiles does not mark footway=crossing, so a short footway
  // that crosses a street is taken as one. Its line stays in the list (the ids of all other pieces
  // stay the same), only its pieces are left out: a few meters of zebra crossing say nothing.
  const strassen = lines.filter((l) => l.kind !== "path");
  const ueberweg = new Set(lines.flatMap((l, i) => (l.kurz && strassen.some((s) => kreuzen(l.coords, s.coords)) ? [i] : [])));
  // Junctions (Michi, 29.11.2026): a line is cut where another one shares a node with it, so pieces
  // end at junctions. Before, a 25 m piece reached round the corner: half walked it stayed white
  // (gap at the corner) or, counted, stuck out into the side street (stub).
  // The map data does not always share a node there (simplified lines, a way ending a meter beside
  // the street): such meeting points are added to both lines first.
  knotenErgaenzen(lines.filter((_, i) => !ueberweg.has(i)), tile);
  const knoten = new Map<string, number>();
  lines.forEach((l, i) => {
    if (ueberweg.has(i)) return;
    for (const k of new Set(l.coords.map(punktKey))) knoten.set(k, (knoten.get(k) ?? 0) + 1);
  });
  const raw = lines.flatMap((line, lineId) => {
    let index = 0;
    return anKreuzungen(line.coords, (c) => (knoten.get(punktKey(c)) ?? 0) >= 2).flatMap((teil) =>
      splitWay(lineId, teil).map((seg) => ({ lineId, seg: { ...seg, index: index++ } })),
    );
  });
  const weights = parallelWeights(raw.map((r) => ({ lineId: r.lineId, group: lines[r.lineId]!.group, coords: r.seg.coords })));
  const prefix = `${tile.z}/${tile.x}/${tile.y}`;
  return raw.flatMap((r, i) => (ueberweg.has(r.lineId) ? [] : [{
    id: `${prefix}:${r.lineId}:${r.seg.index}`,
    kind: lines[r.lineId]!.kind,
    weight: weights[i]!,
    lengthM: r.seg.lengthM,
    coords: r.seg.coords,
    mid: pointAlong(r.seg.coords, r.seg.lengthM / 2),
  }]));
}

const punktKey = (c: LonLat) => `${c[0]},${c[1]}`;

/** A way ending at most this far beside another one meets it (T-junction without a shared node). */
const EINMUENDUNG_M = 2;

/**
 * Adds the meeting points the map data leaves out, as nodes in both lines: where two lines cross
 * (not at a bridge or tunnel) and where a line ends right beside another one. Changes `coords` in
 * place; the shape stays the same (points on the line), an end beside a line is joined to it.
 */
function knotenErgaenzen(lines: readonly { coords: LonLat[]; bruecke?: boolean }[], tile: Tile) {
  const b = tileBounds(tile);
  const lat0 = (b.north + b.south) / 2;
  const mx = 111_320 * Math.cos((lat0 * Math.PI) / 180);
  const my = 111_195;
  const xy = (c: LonLat): [number, number] => [c[0] * mx, c[1] * my];
  // Grid of all segments (cells of 20 m).
  const ZELLE = 20;
  const raster = new Map<string, [number, number][]>();
  lines.forEach((l, li) => {
    for (let i = 1; i < l.coords.length; i++) {
      const [ax, ay] = xy(l.coords[i - 1]!);
      const [bx, by] = xy(l.coords[i]!);
      const zellen = new Set<string>();
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / ZELLE));
      for (let k = 0; k <= n; k++) zellen.add(`${Math.floor((ax + ((bx - ax) * k) / n) / ZELLE)}:${Math.floor((ay + ((by - ay) * k) / n) / ZELLE)}`);
      for (const z of zellen) (raster.get(z) ?? raster.set(z, []).get(z)!).push([li, i]);
    }
  });
  const umgebung = (x: number, y: number) => {
    const out: [number, number][] = [];
    const cx = Math.floor(x / ZELLE);
    const cy = Math.floor(y / ZELLE);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) out.push(...(raster.get(`${cx + dx}:${cy + dy}`) ?? []));
    return out;
  };
  // New nodes per line and segment: [segment index, position along it (0..1), point].
  const neu = lines.map(() => [] as [number, number, LonLat][]);
  const gesehen = new Set<string>();
  lines.forEach((l, li) => {
    for (let i = 1; i < l.coords.length; i++) {
      const p = xy(l.coords[i - 1]!);
      const q = xy(l.coords[i]!);
      for (const [lj, j] of umgebung((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) {
        if (lj <= li || l.bruecke || lines[lj]!.bruecke) continue;
        const k = `${li}:${i}:${lj}:${j}`;
        if (gesehen.has(k)) continue;
        gesehen.add(k);
        const r = xy(lines[lj]!.coords[j - 1]!);
        const s = xy(lines[lj]!.coords[j]!);
        const d = [q[0] - p[0], q[1] - p[1]];
        const e = [s[0] - r[0], s[1] - r[1]];
        const kreuz = d[0]! * e[1]! - d[1]! * e[0]!;
        if (Math.abs(kreuz) < 1e-9) continue;
        const t = ((r[0] - p[0]) * e[1]! - (r[1] - p[1]) * e[0]!) / kreuz;
        const u = ((r[0] - p[0]) * d[1]! - (r[1] - p[1]) * d[0]!) / kreuz;
        // Proper crossing, away from the segment ends (those are nodes already or handled below).
        if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) continue;
        const x: LonLat = [(p[0] + t * d[0]!) / mx, (p[1] + t * d[1]!) / my];
        neu[li]!.push([i, t, x]);
        neu[lj]!.push([j, u, x]);
      }
    }
  });
  // Ends right beside another line: that line gets the end as a node.
  lines.forEach((l, li) => {
    if (l.bruecke) return;
    for (const ende of [l.coords[0]!, l.coords.at(-1)!]) {
      const e = xy(ende);
      let best: [number, number, number] | null = null;
      for (const [lj, j] of umgebung(e[0], e[1])) {
        if (lj === li || lines[lj]!.bruecke) continue;
        const r = xy(lines[lj]!.coords[j - 1]!);
        const s = xy(lines[lj]!.coords[j]!);
        const [sx, sy] = [s[0] - r[0], s[1] - r[1]];
        const l2 = sx * sx + sy * sy;
        if (l2 === 0) continue;
        const u = ((e[0] - r[0]) * sx + (e[1] - r[1]) * sy) / l2;
        if (u <= 0 || u >= 1) continue;
        const d = Math.hypot(e[0] - r[0] - u * sx, e[1] - r[1] - u * sy);
        if (d <= EINMUENDUNG_M && (!best || d < best[2])) best = [lj, j, d];
      }
      if (!best) continue;
      const [lj, j] = best;
      const a = lines[lj]!.coords[j - 1]!;
      const z = lines[lj]!.coords[j]!;
      // Close to a node of the other line: the end becomes that node. Otherwise the end becomes a node there.
      const naechster = [a, z].find((c) => Math.hypot(xy(c)[0] - e[0], xy(c)[1] - e[1]) < MIN_TEIL_M);
      if (naechster) {
        l.coords[ende === l.coords[0] ? 0 : l.coords.length - 1] = naechster;
        continue;
      }
      const r = xy(a);
      const s = xy(z);
      const u = ((e[0] - r[0]) * (s[0] - r[0]) + (e[1] - r[1]) * (s[1] - r[1])) / ((s[0] - r[0]) ** 2 + (s[1] - r[1]) ** 2);
      neu[lj]!.push([j, u, ende]);
    }
  });
  // A point of a line lying on another line's segment (Michi, 05.12.2026: Mohnweg on the
  // Blumenallee, no shared node): that line gets the point as a node.
  const AUF_LINIE_M = 0.5;
  lines.forEach((l, li) => {
    if (l.bruecke) return;
    for (let i = 1; i < l.coords.length - 1; i++) {
      const v = l.coords[i]!;
      const e = xy(v);
      for (const [lj, j] of umgebung(e[0], e[1])) {
        if (lj === li || lines[lj]!.bruecke) continue;
        const r = xy(lines[lj]!.coords[j - 1]!);
        const s = xy(lines[lj]!.coords[j]!);
        const [sx, sy] = [s[0] - r[0], s[1] - r[1]];
        const l2 = sx * sx + sy * sy;
        if (l2 === 0) continue;
        const u = ((e[0] - r[0]) * sx + (e[1] - r[1]) * sy) / l2;
        if (u * Math.sqrt(l2) < MIN_TEIL_M || (1 - u) * Math.sqrt(l2) < MIN_TEIL_M) continue;
        if (Math.hypot(e[0] - r[0] - u * sx, e[1] - r[1] - u * sy) <= AUF_LINIE_M) neu[lj]!.push([j, u, v]);
      }
    }
  });
  lines.forEach((l, li) => {
    const liste = neu[li]!;
    if (liste.length === 0) return;
    liste.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const out: LonLat[] = [l.coords[0]!];
    let k = 0;
    for (let i = 1; i < l.coords.length; i++) {
      for (; k < liste.length && liste[k]![0] === i; k++) {
        const c = liste[k]![2];
        if (punktKey(c) !== punktKey(out.at(-1)!)) out.push(c);
      }
      out.push(l.coords[i]!);
    }
    l.coords.length = 0;
    for (const c of out) l.coords.push(c);
  });
}

/** Parts shorter than this are not cut off (two nodes a few centimeters apart are one junction). */
const MIN_TEIL_M = 1;

/** A line cut at its inner points where `kreuzung` holds (parts of at least MIN_TEIL_M). */
function anKreuzungen(coords: readonly LonLat[], kreuzung: (c: LonLat) => boolean): LonLat[][] {
  const gesamt = lineLengthM(coords);
  const teile: LonLat[][] = [];
  let teil: LonLat[] = [coords[0]!];
  let bisher = 0;
  let teilM = 0;
  for (let i = 1; i < coords.length; i++) {
    const m = lineLengthM([coords[i - 1]!, coords[i]!]);
    bisher += m;
    teilM += m;
    teil.push(coords[i]!);
    if (i < coords.length - 1 && kreuzung(coords[i]!) && teilM >= MIN_TEIL_M && gesamt - bisher >= MIN_TEIL_M) {
      teile.push(teil);
      teil = [coords[i]!];
      teilM = 0;
    }
  }
  teile.push(teil);
  return teile;
}

/** Whether two lines cross (a segment of one properly intersects a segment of the other). */
function kreuzen(a: readonly LonLat[], b: readonly LonLat[]): boolean {
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) if (schneiden(a[i - 1]!, a[i]!, b[j - 1]!, b[j]!)) return true;
  return false;
}

function schneiden(p: LonLat, q: LonLat, r: LonLat, s: LonLat): boolean {
  const seite = (a: LonLat, b: LonLat, c: LonLat) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return seite(p, q, r) * seite(p, q, s) < 0 && seite(r, s, p) * seite(r, s, q) < 0;
}
