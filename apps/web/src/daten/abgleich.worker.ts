/// <reference lib="webworker" />
import { BRUECKE_MAX_MS, autoKorrekturen, legsKurz, type LegKurz, ausnahmeAufloesen, hausBruecken, lueckenZwischenWegen, ohneZuhause, zuhauseAus, artJePunkt, type KompletteStrasse, type LonLat, type ReiseWeg, ueberblickLinien, gpxAus, zipErstellen, cleanFixes, density, distanceToLineM, parseGpx, splitOutings, summarizeImported, tileFor, TILE_ZOOM, type Fix, type Korrektur, type KorrekturArt, type Piece, distanceM, splitLegs } from "@streifzug/core";
import { abgleichen, gueltigFuer, kartenStandSetzen, korrekturHash, meterJeGebiet, stueckeFuerIds, zuhauseSchluesselSetzen } from "./rechnen";
import { kartenStandHolen, ortsName, stueckeDerKachel, strasseBei, strassenName } from "./strassen";
import { kompletteBerechnen } from "./komplett";
import type { Region, Summe } from "./regionen";
import { alleLaden, einenLaden, ergebnisseMerken, importeEntfernen, importeLaden, loeschen, vieleSpeichern, type ImportQuelle, type Streifzug } from "./speicher";

/**
 * Background worker. Everything heavy happens here, so the page stays smooth:
 * matching tracks to streets, sums per area, and all outings that do not come from the
 * page's own recording (imported files, Overland). The page never loads those itself.
 * Results are stored with each outing, so each one is matched only once.
 */

export interface SpurDaten {
  id: string;
  /** Number of fixes: a result is valid only for the same track. */
  n: number;
  /** Start time, for "gegangen am …" and the year colours. */
  t: number;
  fixes?: Fix[];
  /** Stored result from an earlier session (piece ids, "aktiv" and "gefahren"); then no fixes are needed. */
  ids?: string[];
  gefahren?: string[];
  /** The key the stored result was made under (rules, map data version, length, corrections). */
  gueltig?: string;
}

/** Which other sources count. (Car, bus, train never count: that is decided per leg.) */
export interface Zaehlen {
  quellen: Record<ImportQuelle, boolean>;
  /** "Hier komme ich nicht hin": pieces that do not count, neither seen nor in the total. */
  ausnahmen: string[];
  /** Corrected legs per way (Bauplan 3, C2). */
  korrekturen: Record<string, Korrektur[]>;
  /** Map data version last used (for offline starts; see rechnen.ts). */
  kartenStand?: string;
  /** Home set by hand ([lon, lat]); null or missing = found automatically. */
  zuhause?: [number, number] | null;
}

export interface ImportVorschau {
  quelle: "gpx";
  wege: number;
  km: { fuss: number; rad: number; auto: number };
  dichte: number;
  von: number | null;
  bis: number | null;
  punkteGesamt: number;
}

export type QuellenInfo = Partial<Record<ImportQuelle, { wege: number; km: number; von: number; bis: number }>>;

export type Anfrage =
  | { typ: "berechne"; nr: number; eigene: SpurDaten[]; zaehlen: Zaehlen; liste: Region[] }
  | { typ: "zeitraum"; nr: number; ab: number; bis: number; zaehlen: Zaehlen }
  | { typ: "importLesen"; nr: number; dateien: File[]; liste: Region[] }
  | { typ: "importUebernehmen"; nr: number }
  | { typ: "quelleLoeschen"; nr: number; quelle: ImportQuelle }
  | { typ: "info"; nr: number }
  | { typ: "overlandAbholen"; nr: number; url: string; schluessel: string; jwt: string; seit: string | null; liste: Region[] }
  | { typ: "wegeSeit"; nr: number; seit: number }
  | { typ: "letzteWege"; nr: number; anzahl: number }
  | { typ: "etikett"; nr: number; punkt: [number, number]; radiusM: number }
  | { typ: "ortsName"; nr: number; punkt: [number, number] }
  | { typ: "zuhause"; nr: number }
  | { typ: "export"; nr: number; extra: { name: string; text: string }[] }
  | { typ: "wegeListe"; nr: number; seit: number }
  | { typ: "reiseWege"; nr: number }
  | { typ: "zeitleisten"; nr: number; liste: Region[] }
  | { typ: "namen"; nr: number; ids: string[] }
  | { typ: "abschnitte"; nr: number; id: string; korrekturen: Korrektur[] };

export type Antwort =
  | { typ: "stand"; nr: number; fertig: number; gesamt: number }
  | { typ: "ergebnis"; nr: number; stuecke: Piece[]; erstesMal: number[]; gefahren: Piece[]; gefahrenSeit: number[]; proGebiet: [string, Summe][]; abzug: [string, Summe][]; draussen: Draussen[]; uebersprungen: string[]; komplett: KompletteStrasse[]; ueberblick: { gelb: LonLat[][]; rot: LonLat[][] }; kartenStand: string }
  | { typ: "stuecke"; nr: number; stuecke: Piece[] }
  | { typ: "komplett"; nr: number; komplett: KompletteStrasse[] }
  | { typ: "reiseWege"; nr: number; wege: ReiseWeg[] }
  | { typ: "zeitleisten"; nr: number; jeGebiet: [string, number[], number[]][] }
  | { typ: "namen"; nr: number; namen: [string, string | null][] }
  | { typ: "vorschau"; nr: number; vorschau: ImportVorschau | null; fehler: string | null }
  | { typ: "info"; nr: number; info: QuellenInfo }
  | { typ: "abgeholt"; nr: number; punkte: number; bis: string | null; fehler: string | null }
  | { typ: "ok"; nr: number }
  | { typ: "wege"; nr: number; wege: KurzWeg[] }
  | { typ: "etikett"; nr: number; etikett: Etikett | null }
  | { typ: "ortsName"; nr: number; name: string | null }
  | { typ: "zuhause"; nr: number; punkt: [number, number] | null; gesetzt: boolean; strasse: string | null }
  | { typ: "fehler"; nr: number; text: string }
  | { typ: "exportStand"; nr: number; anteil: number }
  | { typ: "wegeListe"; nr: number; wege: WegKopf[] }
  | { typ: "abschnitte"; nr: number; abschnitte: Abschnitt[] }
  | { typ: "exportFertig"; nr: number; zip: Uint8Array; wege: number };

/** One way in the list (Bauplan 3, C2 / D4): without its points. */
export interface WegKopf {
  id: string;
  startedAt: number;
  endedAt: number;
  distanceM: number;
  quelle: string;
}

/** One leg of a way, as shown for correcting it. */
export interface Abschnitt {
  von: number;
  bis: number;
  /** What it counts as now: corrected, or as recognised (walking/cycling told apart by speed). */
  art: KorrekturArt;
  korrigiert: boolean;
  unsicher: boolean;
  m: number;
}

/** Walked streets outside all regions, per cell of about 5 km (a place that is not prepared yet). */
export interface Draussen {
  zelle: string;
  punkt: [number, number];
  /** Meters walked or cycled there. */
  m: number;
  /** First time walked there. */
  seit: number;
}

const ZELLE = 0.05;
const ausserhalb = (p: [number, number], liste: Region[]) =>
  !liste.some((r) => p[0] >= r.bbox[0] && p[0] <= r.bbox[2] && p[1] >= r.bbox[1] && p[1] <= r.bbox[3]);

/** What the tapped street is (Bauplan 3.2, "Etikett einer Straße"). */
export interface Etikett {
  id: string;
  name: string | null;
  coords: [number, number][];
  zustand: "aktiv" | "gefahren" | "offen";
  /** First time seen in this state. */
  zeit: number | null;
  /** Open meters of this street nearby (same name). */
  restM: number;
  ausnahme: boolean;
  /** The whole street (in its place) is yellow since then (Bauplan 3, F4). */
  komplettSeit: number | null;
}

/** An outing reduced for the replay on opening the app (at most ~400 points). */
export interface KurzWeg {
  id: string;
  startedAt: number;
  endedAt: number;
  distanceM: number;
  coords: [number, number][];
  /** Per coordinate: part of a car, bus or train leg (replay, Bauplan 3, F1). */
  gefahren?: boolean[];
}

/** At most about 400 points of a way, for drawing. */
function kurzIndizes(n: number): number[] {
  const schritt = Math.max(1, Math.ceil(n / 400));
  const out: number[] = [];
  for (let i = 0; i < n; i += schritt) out.push(i);
  if (n > 0 && (n - 1) % schritt !== 0) out.push(n - 1);
  return out;
}

export function kuerzen(fixes: Fix[]): [number, number][] {
  return kurzIndizes(fixes.length).map((i) => [fixes[i]!.lon, fixes[i]!.lat]);
}

/** Shortened way with the car legs marked (with Michi's corrections); halts and jitter left out. */
function kurzMitArt(fixes: Fix[], korrekturen: readonly Korrektur[] = []): { coords: [number, number][]; gefahren: boolean[] } {
  const art = artJePunkt(fixes, korrekturen);
  const bewegt = fixes.filter((_, i) => art[i] !== null);
  const arten = art.filter((a) => a !== null);
  // A way that is only standing around is drawn as it was (rare, e.g. a short test).
  if (bewegt.length < 2) return { coords: kuerzen(fixes), gefahren: kurzIndizes(fixes.length).map(() => false) };
  const idx = kurzIndizes(bewegt.length);
  return { coords: idx.map((i) => [bewegt[i]!.lon, bewegt[i]!.lat]), gefahren: idx.map((i) => arten[i] === "gefahren") };
}

const senden = (a: Antwort) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(a);
const gueltig = (n: number, hash = "") => gueltigFuer(n, hash);
let korrekturenJetzt: Record<string, Korrektur[]> = {};
/**
 * Corrections the app adds itself (Belastungstest 05.12.2026): every car ride, decided on the whole
 * way before the points at home are left out, and a borderline ride that belongs to a car ride in
 * the next or previous way (see autoKorrekturen). Michi's own corrections come first.
 */
let autoJe = new Map<string, Korrektur[]>();
const kurzJe = new Map<string, { n: number; legs: LegKurz[] }>();
const korrekturenFuer = (id: string): Korrektur[] => [...(korrekturenJetzt[id] ?? []), ...(autoJe.get(id) ?? [])];
const hashVon = (id: string) => korrekturHash(korrekturenFuer(id));

/** Michi's corrections laid over the legs in short (they are never changed by the app). */
function mitKorrekturen(legs: readonly LegKurz[], k: readonly Korrektur[] | undefined): LegKurz[] {
  if (!k?.length) return [...legs];
  return legs.map((l) => {
    const mitte = (l.von + l.bis) / 2;
    const x = k.find((c) => mitte >= c.von - 1000 && mitte <= c.bis + 1000);
    return x ? { ...l, art: x.art === "gefahren" ? "gefahren" : "aktiv", korrigiert: true } : l;
  });
}
const QUELLEN: ImportQuelle[] = ["gpx", "overland"];

// Matching results per outing (own and others) and the pieces behind them.
const jeSpur = new Map<string, { key: string; ids: string[]; gefahren: string[] }>();
const stueckNachId = new Map<string, Piece>();

// Other outings, loaded once from the device storage. Fixes are kept only until matched.
type Kopf = Omit<Streifzug, "fixes"> & { fixes: Fix[] | null; n: number };
let andere: Promise<Map<string, Kopf>> | null = null;

/**
 * Home (Michi, 28.11.2026): where most ways of the last 60 days begin and end. Points around it
 * are left out (matching and replay), so moving about in the house is not a way. Worked out once.
 */
let zuhause: Promise<LonLat | null> | null = null;
/** Set by hand in the settings; wins over the automatic one. */
let zuhauseGesetzt: LonLat | null = null;
function zuhauseHolen(): Promise<LonLat | null> {
  if (zuhauseGesetzt) return Promise.resolve(zuhauseGesetzt);
  zuhause ??= (async () => {
    const seit = Date.now() - 60 * 86_400_000;
    const enden: LonLat[] = [];
    for (const k of (await andereLaden()).values()) {
      if (k.startedAt < seit) continue;
      const fixes = k.fixes ?? (await einenLaden(k.id))?.fixes ?? [];
      if (fixes.length > 1) enden.push([fixes[0]!.lon, fixes[0]!.lat], [fixes.at(-1)!.lon, fixes.at(-1)!.lat]);
    }
    return zuhauseAus(enden);
  })().catch(() => null);
  return zuhause;
}

const strecke = (fixes: readonly Fix[]) => {
  let m = 0;
  for (let i = 1; i < fixes.length; i++) m += distanceM([fixes[i - 1]!.lon, fixes[i - 1]!.lat], [fixes[i]!.lon, fixes[i]!.lat]);
  return m;
};

/** A way for the replay without the points at home; null if nothing is left of it. */
function ohneHaus(fixes: Fix[], heim: LonLat | null): Fix[] | null {
  const rest = ohneZuhause(fixes, heim);
  return rest.length > 1 && strecke(rest) >= 50 ? rest : null;
}

/** The version of the map data, before any stored result is checked (offline: the one last used). */
let kartenStandBekannt = "";
async function kartenStandAktuell(): Promise<string> {
  kartenStandBekannt = await kartenStandHolen().catch(() => kartenStandBekannt);
  kartenStandSetzen(kartenStandBekannt);
  return kartenStandBekannt;
}

function andereLaden(): Promise<Map<string, Kopf>> {
  andere ??= kartenStandAktuell().then(() => importeLaden(QUELLEN)).then(async (roh) => {
    // Stored ways are cleaned again with the current rules (Michi, 29.11.2026: Bahnstraße stayed
    // blue, the way of 28.11. was stored before spikes were filtered). A changed way is saved; its
    // point count changes, so its stored result no longer fits and it is worked out again.
    const geaendert = new Map<string, Streifzug>();
    let liste = roh.map((s) => {
      const sauber = cleanFixes([...s.fixes]);
      if (sauber.length === s.fixes.length || sauber.length < 2) return s;
      const neu = { ...s, fixes: sauber, startedAt: sauber[0]!.t, endedAt: sauber.at(-1)!.t };
      geaendert.set(neu.id, neu);
      return neu;
    });
    // Overland ways split at a jump that fits the time are joined again (Michi, 30.11.2026: a car
    // ride fell apart, its second half counted as on foot). The earlier one keeps its id; all
    // points stay (they are also on the server).
    const weg = new Set<string>();
    const overland = liste.filter((s) => s.quelle === "overland").sort((a, b) => a.startedAt - b.startedAt);
    for (let i = 1; i < overland.length; i++) {
      const a = overland[i - 1]!;
      const b = overland[i]!;
      if (b.startedAt - (a.endedAt ?? a.startedAt) > 600_000) continue;
      const zusammen = splitOutings(cleanFixes([...a.fixes, ...b.fixes]));
      if (zusammen.length !== 1) continue;
      const sum = summarizeImported(zusammen[0]!);
      const neu = { ...a, fixes: zusammen[0]!, endedAt: zusammen[0]!.at(-1)!.t, distanceM: sum.distanceM, mode: sum.mode };
      overland[i] = neu;
      geaendert.delete(a.id);
      geaendert.set(neu.id, neu);
      geaendert.delete(b.id);
      weg.add(b.id);
    }
    if (weg.size) {
      const neu = new Map(overland.map((s) => [s.id, s]));
      liste = liste.filter((s) => !weg.has(s.id)).map((s) => neu.get(s.id) ?? s);
      for (const id of weg) await loeschen(id);
    }
    if (geaendert.size) await vieleSpeichern([...geaendert.values()]);
    const m = new Map<string, Kopf>();
    for (const s of liste) {
      const n = s.fixes.length;
      // Legs in short, for the car rule across ways (autoKorrekturen); kept while the way is unchanged.
      if (kurzJe.get(s.id)?.n !== n) kurzJe.set(s.id, { n, legs: legsKurz(s.fixes) });
      // A stored result for this length (with or without corrections); whether its corrections are
      // still the current ones is checked when calculating.
      if (s.stueckIds && s.stueckIdsGueltig && (s.stueckIdsGueltig === gueltig(n) || s.stueckIdsGueltig.startsWith(`${gueltig(n)}:`))) {
        jeSpur.set(s.id, { key: s.stueckIdsGueltig, ids: s.stueckIds, gefahren: s.stueckIdsGefahren ?? [] });
        m.set(s.id, { ...s, fixes: null, n });
      } else m.set(s.id, { ...s, n });
    }
    return m;
  });
  return andere;
}

const zaehlt = (k: Pick<Streifzug, "quelle">, z: Zaehlen) => k.quelle === undefined || k.quelle === "aufnahme" || z.quellen[k.quelle];

let neueste = 0;
// Pieces covered "aktiv" in the last complete calculation (for "Noch offen").
let zuletztGesehen = new Set<string>();
// First time each piece was seen, per state, and the current exceptions (for the street label).
let ersteAktiv = new Map<string, number>();
let ersteGefahren = new Map<string, number>();
let zuletztAusnahmen = new Set<string>();
let zuletztKomplett: KompletteStrasse[] = [];
const mittelpunkte = new Map<string, LonLat>();
let komplettSeit = new Map<string, number>();

/** The counting piece nearest to a tapped point (within radiusM), with its state. */
async function etikettAn(punkt: [number, number], radiusM: number): Promise<Etikett | null> {
  const mitte = tileFor(punkt, TILE_ZOOM);
  let best: { p: Piece; d: number } | null = null;
  const nahe: Piece[] = [];
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      for (const p of await stueckeDerKachel({ z: TILE_ZOOM, x: mitte.x + dx, y: mitte.y + dy })) {
        if (p.kind !== "street") continue;
        nahe.push(p);
        const d = distanceToLineM(punkt, p.coords);
        if (d <= radiusM && (!best || d < best.d)) best = { p, d };
      }
  if (!best) return null;
  const p = best.p;
  const name = await strassenName(p);
  let restM = 0;
  if (name)
    for (const q of nahe)
      if (!zuletztGesehen.has(q.id) && !zuletztAusnahmen.has(q.id) && (await strassenName(q)) === name) restM += q.lengthM * q.weight;
  const zustand = zuletztGesehen.has(p.id) ? "aktiv" : ersteGefahren.has(p.id) ? "gefahren" : "offen";
  const zeit = zustand === "aktiv" ? (ersteAktiv.get(p.id) ?? null) : zustand === "gefahren" ? (ersteGefahren.get(p.id) ?? null) : null;
  return { id: p.id, name, coords: p.coords.map((c) => [c[0], c[1]] as [number, number]), zustand, zeit, restM, ausnahme: zuletztAusnahmen.has(p.id), komplettSeit: komplettSeit.get(p.id) ?? null };
}

async function berechne(nr: number, eigene: SpurDaten[], z: Zaehlen, liste: Region[]) {
  neueste = nr;
  zuhauseGesetzt = z.zuhause ?? null;
  zuhauseSchluesselSetzen(z.zuhause);
  korrekturenJetzt = z.korrekturen ?? {};
  // New map data since the last calculation: stored results no longer fit (ids name other pieces).
  if (!kartenStandBekannt && z.kartenStand) kartenStandBekannt = z.kartenStand;
  const standVorher = kartenStandBekannt;
  const stand = await kartenStandAktuell();
  if (standVorher && stand !== standVorher) {
    jeSpur.clear();
    andere = null;
  }
  // All ways first: the car rule across ways decides some corrections, and they are part of the keys.
  const alle = await andereLaden();
  const zaehlende = [...alle.values()].filter((k) => zaehlt(k, z));
  autoJe = autoKorrekturen([
    ...zaehlende.flatMap((k) => (kurzJe.has(k.id) ? [{ id: k.id, legs: mitKorrekturen(kurzJe.get(k.id)!.legs, korrekturenJetzt[k.id]) }] : [])),
    ...eigene.flatMap((e) => (e.fixes ? [{ id: e.id, legs: legsKurz(e.fixes, korrekturenJetzt[e.id]) }] : [])),
  ], true);
  const keyVon = (id: string, n: number) => gueltig(n, hashVon(id));
  // Own outings: stored results first (cheap). The page sends them only if valid with the corrections.
  const fehlend: string[] = [];
  // Only results made under the current key (after a map update the ids may name other pieces).
  for (const s of eigene) if (s.ids && s.gueltig === keyVon(s.id, s.n) && jeSpur.get(s.id)?.key !== keyVon(s.id, s.n)) jeSpur.set(s.id, { key: keyVon(s.id, s.n), ids: s.ids, gefahren: s.gefahren ?? [] });
  for (const id of [...eigene.map((s) => s.id), ...zaehlende.map((k) => k.id)]) {
    const e = jeSpur.get(id);
    for (const p of [...(e?.ids ?? []), ...(e?.gefahren ?? [])]) if (!stueckNachId.has(p)) fehlend.push(p);
  }
  for (const p of await stueckeFuerIds(fehlend)) stueckNachId.set(p.id, p);

  // Then everything that still needs matching (new outings, or after a rules change).
  // Others whose corrections changed need their points again.
  for (const k of zaehlende) if (jeSpur.get(k.id)?.key !== keyVon(k.id, k.n) && !k.fixes) k.fixes = (await einenLaden(k.id))?.fixes ?? null;
  const offen: { id: string; n: number; fixes: Fix[]; locker: boolean; speichern: boolean }[] = [
    ...eigene.filter((s) => jeSpur.get(s.id)?.key !== keyVon(s.id, s.n) && s.fixes).map((s) => ({ id: s.id, n: s.n, fixes: s.fixes!, locker: false, speichern: !s.id.startsWith("live:") })),
    ...zaehlende.filter((k) => jeSpur.get(k.id)?.key !== keyVon(k.id, k.n) && k.fixes).map((k) => ({ id: k.id, n: k.n, fixes: k.fixes!, locker: true, speichern: true })),
  ];
  let merken: { id: string; ids: string[]; gefahren: string[]; gueltig: string }[] = [];
  const uebersprungen: string[] = [];
  // Pause bridges: the way that ended last before each one began (all sources, own and imported).
  const zeiten = [
    ...eigene.map((e) => ({ id: e.id, von: e.t, bis: e.fixes?.at(-1)?.t ?? e.t, eigen: e })),
    ...zaehlende.map((k) => ({ id: k.id, von: k.startedAt, bis: k.endedAt ?? k.startedAt, eigen: null })),
  ];
  const heim = await zuhauseHolen();
  const davorVon = async (id: string, von: number): Promise<Fix | undefined> => {
    let best: (typeof zeiten)[number] | null = null;
    for (const z of zeiten) if (z.id !== id && z.bis < von && von - z.bis <= BRUECKE_MAX_MS && (!best || z.bis > best.bis)) best = z;
    if (!best) return undefined;
    if (best.eigen) return best.eigen.fixes?.at(-1);
    return (alle.get(best.id)?.fixes ?? (await einenLaden(best.id))?.fixes ?? undefined)?.at(-1);
  };
  for (let i = 0; i < offen.length; i++) {
    const s = offen[i]!;
    // A newer request (e.g. the next live fixes) takes over; what is done so far is kept.
    if (neueste !== nr) break;
    senden({ typ: "stand", nr, fertig: i, gesamt: offen.length });
    // One broken outing must not stop all the others: it is skipped (and tried again next time).
    let r: Awaited<ReturnType<typeof abgleichen>>;
    try {
      r = await abgleichen(ohneZuhause(s.fixes, heim), s.locker, korrekturenFuer(s.id), await davorVon(s.id, s.fixes[0]?.t ?? 0), hausBruecken(s.fixes, heim));
    } catch (e) {
      console.warn("Weg übersprungen", s.id, e);
      uebersprungen.push(s.id);
      continue;
    }
    for (const p of [...r.aktiv, ...r.gefahren]) stueckNachId.set(p.id, p);
    const ids = r.aktiv.map((p) => p.id);
    const gefahren = r.gefahren.map((p) => p.id);
    jeSpur.set(s.id, { key: keyVon(s.id, s.n), ids, gefahren });
    const kopf = alle.get(s.id);
    if (kopf) kopf.fixes = null;
    if (s.speichern) merken.push({ id: s.id, ids, gefahren, gueltig: keyVon(s.id, s.n) });
    if (merken.length >= 25) {
      await ergebnisseMerken(merken);
      merken = [];
    }
  }
  await ergebnisseMerken(merken);
  if (neueste !== nr) return;

  // State per piece: "aktiv" wins over "gefahren" (yellow paints over the pen line).
  // Exceptions ("Hier komme ich nicht hin") count neither as seen nor in the total.
  // Exceptions are found by their place in the current map data (their ids may have changed).
  const ausnahmen = new Set<string>();
  for (const e of z.ausnahmen ?? []) {
    const kachel = e.split(":")[0]!.split("/").map(Number) as [number, number, number];
    const stuecke = await stueckeDerKachel({ z: kachel[0], x: kachel[1], y: kachel[2] }).catch(() => []);
    ausnahmen.add(ausnahmeAufloesen(e, stuecke));
  }
  const gesehen = new Map<string, Piece>();
  const gefahren = new Map<string, Piece>();
  const aktivAb = new Map<string, number>();
  const gefahrenAb = new Map<string, number>();
  const start = new Map<string, number>(eigene.map((s) => [s.id, s.t]));
  for (const k of zaehlende) start.set(k.id, k.startedAt);
  for (const [id, t] of start) {
    const e = jeSpur.get(id);
    for (const pid of e?.ids ?? []) {
      const p = stueckNachId.get(pid);
      if (!p) continue;
      if (!ausnahmen.has(pid)) gesehen.set(pid, p);
      if (t < (aktivAb.get(pid) ?? Infinity)) aktivAb.set(pid, t);
    }
    for (const pid of e?.gefahren ?? []) {
      const p = stueckNachId.get(pid);
      if (!p) continue;
      gefahren.set(pid, p);
      if (t < (gefahrenAb.get(pid) ?? Infinity)) gefahrenAb.set(pid, t);
    }
  }
  // Short gaps between ways of different days (Michi, 29.11.2026: Aachener Straße).
  const umgebung: Piece[] = [];
  for (const k of new Set([...gesehen.keys()].map((id) => id.split(":")[0]!))) {
    const [kz, kx, ky] = k.split("/").map(Number) as [number, number, number];
    for (const p of await stueckeDerKachel({ z: kz, x: kx, y: ky }).catch(() => [] as Piece[])) umgebung.push(p);
  }
  const seitGesehen = new Map([...gesehen.keys()].map((id) => [id, aktivAb.get(id) ?? Date.now()] as const));
  const nachId = new Map(umgebung.map((p) => [p.id, p]));
  for (const [pid, t] of lueckenZwischenWegen(umgebung, seitGesehen)) {
    const p = nachId.get(pid);
    if (!p || ausnahmen.has(pid)) continue;
    gesehen.set(pid, p);
    aktivAb.set(pid, t);
  }
  for (const pid of gesehen.keys()) gefahren.delete(pid);
  zuletztGesehen = new Set(gesehen.keys());
  ersteAktiv = aktivAb;
  ersteGefahren = gefahrenAb;
  zuletztAusnahmen = ausnahmen;
  const proGebiet = await meterJeGebiet(gesehen.values(), liste, (p) => aktivAb.get(p.id));
  const abzug = ausnahmen.size ? await meterJeGebiet(await stueckeFuerIds([...ausnahmen]), liste) : new Map<string, Summe>();
  const stuecke = [...gesehen.values()];
  const erstesMal = stuecke.map((p) => aktivAb.get(p.id) ?? Date.now());
  // Places without a region: kept and drawn, counted once the region is there.
  const zellen = new Map<string, Draussen>();
  for (const p of stuecke) {
    if (!ausserhalb(p.mid as [number, number], liste)) continue;
    const zelle = `${Math.round(p.mid[0] / ZELLE)},${Math.round(p.mid[1] / ZELLE)}`;
    const e = zellen.get(zelle) ?? { zelle, punkt: [p.mid[0], p.mid[1]] as [number, number], m: 0, seit: Infinity };
    e.m += p.lengthM * p.weight;
    e.seit = Math.min(e.seit, aktivAb.get(p.id) ?? Date.now());
    zellen.set(zelle, e);
  }
  const draussen = [...zellen.values()].filter((e) => e.m >= 200);
  // Fine lines for the overview far out (Bauplan 3, F5), worked out once per calculation.
  const ueberblick = { gelb: ueberblickLinien(stuecke.filter((p) => p.kind !== "drive")), rot: ueberblickLinien(gefahren.values()) };
  const gefahrenListe = [...gefahren.values()];
  senden({ typ: "ergebnis", nr, stuecke, erstesMal, gefahren: gefahrenListe, gefahrenSeit: gefahrenListe.map((p) => gefahrenAb.get(p.id) ?? 0), proGebiet: [...proGebiet], abzug: [...abzug], draussen, uebersprungen, komplett: zuletztKomplett, ueberblick, kartenStand: stand });
  // Complete streets afterwards (Bauplan 3, F4): the first time with many ways this takes a few
  // seconds; the plan does not wait for it. A failure keeps the last list.
  try {
    const komplett = await kompletteBerechnen(gesehen, ausnahmen, aktivAb, liste);
    if (nr !== neueste) return;
    zuletztKomplett = komplett;
    komplettSeit = new Map(komplett.flatMap((k) => k.ids.map((id) => [id, k.seit] as const)));
    senden({ typ: "komplett", nr, komplett });
  } catch {
    // kept as it was
  }
}

function wegeAus(quelle: ImportQuelle, fixes: Fix[]): Streifzug[] {
  return splitOutings(fixes).map((t) => {
    const sum = summarizeImported(t);
    // Same id for the same outing when data comes again, so nothing is doubled.
    return { id: `${quelle}:${t[0]!.t}`, startedAt: t[0]!.t, endedAt: t.at(-1)!.t, fixes: t, distanceM: sum.distanceM, mode: sum.mode, status: "importiert", quelle };
  });
}

let wartend: Streifzug[] = [];

async function importLesen(nr: number, dateien: File[], _liste: Region[]) {
  try {
    const fixes: Fix[] = [];
    // No spread here: tens of thousands of points would overflow the call stack.
    for (const d of dateien) for (const f of parseGpx(await d.text())) fixes.push(f);
    if (fixes.length === 0) throw new Error("In den Dateien stehen keine Wege mit Zeitangaben.");
    fixes.sort((a, b) => a.t - b.t);
    // Everything is kept, also outside the regions: it counts once the place is prepared.
    const wege = wegeAus("gpx", fixes);
    wartend = wege;
    const km = { fuss: 0, rad: 0, auto: 0 };
    for (const w of wege) km[w.mode === "foot" ? "fuss" : w.mode === "bike" ? "rad" : "auto"] += w.distanceM / 1000;
    senden({
      typ: "vorschau",
      nr,
      fehler: null,
      vorschau: { quelle: "gpx", wege: wege.length, km, dichte: density(wege.map((w) => w.fixes)), von: wege[0]?.startedAt ?? null, bis: wege.at(-1)?.endedAt ?? null, punkteGesamt: fixes.length },
    });
  } catch (e) {
    senden({ typ: "vorschau", nr, vorschau: null, fehler: e instanceof Error ? e.message : String(e) });
  }
}

/** New points from the Overland receiver, appended to the last outing if it just continues. */
async function overlandAbholen(nr: number, url: string, schluessel: string, jwt: string, seit: string | null, _liste: Region[]) {
  try {
    const neu: Fix[] = [];
    let ab = seit;
    // Page through the points (the server returns at most 1000 at a time).
    for (;;) {
      const filter = ab ? `&t=gt.${encodeURIComponent(ab)}` : "";
      const r = await fetch(`${url}/rest/v1/received_points?select=t,lon,lat,acc,motion,speed&order=t.asc&limit=1000${filter}`, {
        headers: { apikey: schluessel, Authorization: `Bearer ${jwt}` },
      });
      if (!r.ok) throw new Error(`Abholen fehlgeschlagen (${r.status})`);
      const seite = (await r.json()) as { t: string; lon: number; lat: number; acc: number | null; motion: string[] | null; speed: number | null }[];
      for (const p of seite)
        neu.push({
          t: Date.parse(p.t),
          lon: p.lon,
          lat: p.lat,
          acc: p.acc ?? 10,
          // iOS motion activity and speed: used to tell "aktiv" from "gefahren" per leg.
          ...(p.motion?.length ? { motion: p.motion } : {}),
          ...(p.speed !== null && p.speed !== undefined ? { speed: p.speed } : {}),
        });
      if (seite.length < 1000) break;
      ab = seite.at(-1)!.t;
    }
    const bis = neu.length ? new Date(neu.reduce((m, f) => Math.max(m, f.t), 0)).toISOString() : seit;
    // All points are kept, also in places without a region yet (counted once it is prepared).
    const imGebiet = neu;
    if (imGebiet.length > 0) {
      // Continue the last outing if the new points follow on within its pause limit.
      const alle = await andereLaden();
      const letzte = [...alle.values()].filter((k) => k.quelle === "overland").sort((a, b) => b.startedAt - a.startedAt)[0];
      let basis: Fix[] = [];
      if (letzte && (letzte.endedAt ?? 0) >= imGebiet[0]!.t - 600_000) basis = (await einenLaden(letzte.id))?.fixes ?? [];
      const jetzt = Date.now();
      const wege = wegeAus("overland", cleanFixes([...basis, ...imGebiet])).map((w) => ({ ...w, empfangenAm: jetzt }));
      await vieleSpeichern(wege);
      andere = null;
    }
    senden({ typ: "abgeholt", nr, punkte: neu.length, bis, fehler: null });
  } catch (e) {
    senden({ typ: "abgeholt", nr, punkte: 0, bis: seit, fehler: e instanceof Error ? e.message : String(e) });
  }
}

self.onmessage = async (e: MessageEvent<Anfrage>) => {
  try {
    await antworten(e.data);
  } catch (fehler) {
    // Never leave the page waiting: say what went wrong.
    senden({ typ: "fehler", nr: e.data.nr, text: fehler instanceof Error ? fehler.message : String(fehler) });
  }
};

async function antworten(a: Anfrage): Promise<void> {
  switch (a.typ) {
    case "berechne":
      return berechne(a.nr, a.eigene, a.zaehlen, a.liste);
    case "zeitraum": {
      // Pieces of the other outings that count and started in [ab, bis) (for the logbook).
      const out = new Map<string, Piece>();
      for (const k of (await andereLaden()).values()) {
        if (k.startedAt < a.ab || k.startedAt >= a.bis || !zaehlt(k, a.zaehlen)) continue;
        for (const pid of jeSpur.get(k.id)?.ids ?? []) {
          const p = stueckNachId.get(pid);
          if (p) out.set(pid, p);
        }
      }
      return senden({ typ: "stuecke", nr: a.nr, stuecke: [...out.values()] });
    }
    case "importLesen":
      return void importLesen(a.nr, a.dateien, a.liste);
    case "importUebernehmen":
      await vieleSpeichern(wartend);
      wartend = [];
      andere = null;
      return senden({ typ: "ok", nr: a.nr });
    case "quelleLoeschen":
      await importeEntfernen(a.quelle);
      for (const id of [...jeSpur.keys()]) if (id.startsWith(`${a.quelle}:`)) jeSpur.delete(id);
      andere = null;
      return senden({ typ: "ok", nr: a.nr });
    case "info": {
      const info: QuellenInfo = {};
      for (const k of (await andereLaden()).values()) {
        if (!k.quelle || k.quelle === "aufnahme") continue;
        const i = (info[k.quelle] ??= { wege: 0, km: 0, von: k.startedAt, bis: k.endedAt ?? k.startedAt });
        i.wege++;
        i.km += k.distanceM / 1000;
        i.von = Math.min(i.von, k.startedAt);
        i.bis = Math.max(i.bis, k.endedAt ?? k.startedAt);
      }
      return senden({ typ: "info", nr: a.nr, info });
    }
    case "overlandAbholen":
      return void overlandAbholen(a.nr, a.url, a.schluessel, a.jwt, a.seit, a.liste);
    case "wegeSeit": {
      // Other outings (Overland, GPX) that came in after a point in time, for the replay. Overland
      // sends with delay, so what counts is when the points arrived, not when they were recorded.
      const wege: KurzWeg[] = [];
      for (const k of (await andereLaden()).values()) {
        if ((k.empfangenAm ?? k.endedAt ?? k.startedAt) <= a.seit) continue;
        const fixes = ohneHaus(k.fixes ?? (await einenLaden(k.id))?.fixes ?? [], await zuhauseHolen());
        if (fixes) wege.push({ id: k.id, startedAt: k.startedAt, endedAt: k.endedAt ?? k.startedAt, distanceM: strecke(fixes), ...kurzMitArt(fixes, korrekturenFuer(k.id)) });
      }
      return senden({ typ: "wege", nr: a.nr, wege });
    }
    case "letzteWege": {
      // The newest other outings (Overland, GPX), for "Zuletzt" in the quarter sheet.
      const neueste = [...(await andereLaden()).values()].sort((x, y) => (y.endedAt ?? y.startedAt) - (x.endedAt ?? x.startedAt)).slice(0, a.anzahl);
      const wege: KurzWeg[] = [];
      for (const k of neueste) {
        const fixes = ohneHaus(k.fixes ?? (await einenLaden(k.id))?.fixes ?? [], await zuhauseHolen());
        if (fixes) wege.push({ id: k.id, startedAt: k.startedAt, endedAt: k.endedAt ?? k.startedAt, distanceM: strecke(fixes), coords: kuerzen(fixes) });
      }
      return senden({ typ: "wege", nr: a.nr, wege });
    }
    case "namen": {
      // Street names of pieces (replay: "Neu: Hans-Willy-Mertens-Straße").
      const namen: [string, string | null][] = [];
      for (const id of a.ids) {
        const p = stueckNachId.get(id);
        namen.push([id, p ? await strassenName(p).catch(() => null) : null]);
      }
      return senden({ typ: "namen", nr: a.nr, namen });
    }
    case "zeitleisten": {
      // Zeitreise (Bauplan 3, F3): for every area, when how many street meters were first walked.
      const jeGebiet = new Map<string, { t: number[]; m: number[] }>();
      const stuecke = [...zuletztGesehen].map((id) => stueckNachId.get(id)).filter((p): p is Piece => !!p && p.kind === "street");
      await meterJeGebiet(stuecke, a.liste, undefined, (g, p) => {
        const e = jeGebiet.get(g) ?? jeGebiet.set(g, { t: [], m: [] }).get(g)!;
        e.t.push(ersteAktiv.get(p.id) ?? 0);
        e.m.push(p.lengthM * p.weight);
      });
      return senden({ typ: "zeitleisten", nr: a.nr, jeGebiet: [...jeGebiet].map(([g, e]) => [g, e.t, e.m]) });
    }
    case "reiseWege": {
      // Every way with its time, middle point and length, for the trips (Bauplan 3, F6).
      const wege: ReiseWeg[] = [];
      for (const k of [...(await alleLaden()), ...(await andereLaden()).values()]) {
        let punkt = mittelpunkte.get(k.id);
        if (!punkt) {
          const fixes = k.fixes?.length ? k.fixes : ((await einenLaden(k.id))?.fixes ?? []);
          const f = fixes[Math.floor(fixes.length / 2)];
          if (!f) continue;
          punkt = [f.lon, f.lat];
          mittelpunkte.set(k.id, punkt);
        }
        wege.push({ id: k.id, start: k.startedAt, ende: k.endedAt ?? k.startedAt, punkt, m: k.distanceM });
      }
      return senden({ typ: "reiseWege", nr: a.nr, wege });
    }
    case "wegeListe": {
      const eigene = (await alleLaden()).map((s) => ({ id: s.id, startedAt: s.startedAt, endedAt: s.endedAt ?? s.startedAt, distanceM: s.distanceM, quelle: s.quelle ?? "aufnahme" }));
      const andereWege = [...(await andereLaden()).values()].map((k) => ({ id: k.id, startedAt: k.startedAt, endedAt: k.endedAt ?? k.startedAt, distanceM: k.distanceM, quelle: k.quelle ?? "" }));
      const wege = [...eigene, ...andereWege].filter((w) => w.endedAt >= a.seit).sort((x, y) => y.startedAt - x.startedAt);
      return senden({ typ: "wegeListe", nr: a.nr, wege });
    }
    case "abschnitte": {
      const fixes = (await einenLaden(a.id))?.fixes ?? [];
      const abschnitte = splitLegs(fixes, a.korrekturen).map((l): Abschnitt => {
        let m = 0;
        for (let i = 1; i < l.fixes.length; i++) m += distanceM([l.fixes[i - 1]!.lon, l.fixes[i - 1]!.lat], [l.fixes[i]!.lon, l.fixes[i]!.lat]);
        const kmh = (m / Math.max(1, (l.bis - l.von) / 1000)) * 3.6;
        const art: KorrekturArt = l.korrigiert ?? (l.art === "gefahren" ? "gefahren" : kmh > 11 ? "rad" : "zuFuss");
        return { von: l.von, bis: l.bis, art, korrigiert: !!l.korrigiert, unsicher: l.unsicher, m };
      });
      return senden({ typ: "abschnitte", nr: a.nr, abschnitte });
    }
    case "export":
      return exportieren(a.nr, a.extra);
    case "ortsName":
      return senden({ typ: "ortsName", nr: a.nr, name: await ortsName(a.punkt) });
    case "zuhause": {
      // Home for the settings page: where it is and the street there.
      const punkt = await zuhauseHolen();
      return senden({ typ: "zuhause", nr: a.nr, punkt: punkt ? [punkt[0], punkt[1]] : null, gesetzt: !!zuhauseGesetzt, strasse: punkt ? await strasseBei(punkt).catch(() => null) : null });
    }
    case "etikett":
      return senden({ typ: "etikett", nr: a.nr, etikett: await etikettAn(a.punkt, a.radiusM) });
  }
}

/** Everything for "Alles exportieren": every way as GPX (own, Overland, imported) plus the extra files. */
async function exportieren(nr: number, extra: { name: string; text: string }[]) {
  const enc = new TextEncoder();
  const zweistellig = (n: number) => String(n).padStart(2, "0");
  const wege = [...(await alleLaden()), ...(await importeLaden(QUELLEN))].filter((s) => s.fixes.length > 1).sort((a, b) => a.startedAt - b.startedAt);
  const namen = new Set<string>();
  const dateien = wege.map((s) => {
    const d = new Date(s.startedAt);
    const herkunft = s.quelle && s.quelle !== "aufnahme" ? s.quelle : "eigene";
    let name = `wege/${d.getFullYear()}-${zweistellig(d.getMonth() + 1)}-${zweistellig(d.getDate())}_${zweistellig(d.getHours())}${zweistellig(d.getMinutes())}_${herkunft}.gpx`;
    for (let k = 2; namen.has(name); k++) name = name.replace(/(_\d+)?\.gpx$/, `_${k}.gpx`);
    namen.add(name);
    return { name, daten: enc.encode(gpxAus(s.fixes, `Unterwegs ${d.toLocaleString("de-DE")}`)) };
  });
  for (const e of extra) dateien.push({ name: e.name, daten: enc.encode(e.text) });
  const zip = await zipErstellen(dateien, (anteil) => senden({ typ: "exportStand", nr, anteil }));
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ typ: "exportFertig", nr, zip, wege: wege.length } satisfies Antwort, [zip.buffer]);
}
