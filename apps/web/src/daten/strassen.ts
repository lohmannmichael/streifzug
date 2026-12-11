import { VectorTile } from "@mapbox/vector-tile";
import { kartenStandAusUrl, nameNear, piecesFromTile, tileFor, TILE_ZOOM, type LonLat, type NamedLine, type OmtTransportation, type Piece, type Tile, type TileFeature } from "@streifzug/core";
import { PbfReader } from "pbf";

let vorlage: Promise<string> | null = null;
interface Kachel {
  stuecke: Piece[];
  /** Named street lines (OpenMapTiles layer "transportation_name"), for street names. */
  namen: NamedLine[];
}

const kacheln = new Map<string, Promise<Kachel>>();

function tileUrl(): Promise<string> {
  vorlage ??= fetch("https://tiles.openfreemap.org/planet")
    .then((r) => r.json() as Promise<{ tiles: string[] }>)
    .then((j) => j.tiles[0]!);
  // A failed request is not kept: the next try (e.g. "Nochmal versuchen") asks again.
  vorlage.catch(() => (vorlage = null));
  return vorlage;
}

async function bytes(antwort: Response): Promise<Uint8Array> {
  const roh = new Uint8Array(await antwort.arrayBuffer());
  // Some servers send gzip without saying so; unpack it ourselves then.
  if (roh[0] === 0x1f && roh[1] === 0x8b) {
    const strom = new Blob([roh]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(strom).arrayBuffer());
  }
  return roh;
}

function linienVon(geo: { type: string; coordinates?: unknown }): LonLat[][] {
  return geo.type === "LineString" ? [geo.coordinates as LonLat[]] : geo.type === "MultiLineString" ? (geo.coordinates as LonLat[][]) : [];
}

/** Version of the street data in use (part of every stored result's key, see rechnen.ts). */
export async function kartenStandHolen(): Promise<string> {
  return kartenStandAusUrl(await tileUrl());
}

/** One zoom-14 tile, loaded and decoded once: counted pieces and named lines. */
function ladeKachel(tile: Tile): Promise<Kachel> {
  const key = `${tile.x}/${tile.y}`;
  let p = kacheln.get(key);
  if (!p) {
    p = (async () => {
      const url = (await tileUrl()).replace("{z}", String(TILE_ZOOM)).replace("{x}", String(tile.x)).replace("{y}", String(tile.y));
      const antwort = await fetch(url);
      // Only "no tile here" (404, 204) means no streets. Any other error (busy, rate limit while a
      // long car ride loads hundreds of tiles; Michi, 11.12.2026: drive to Freising drawn as dots)
      // must fail the calculation, or the gap would be stored with the result for good.
      if (antwort.status === 404 || antwort.status === 204) return { stuecke: [], namen: [] };
      if (!antwort.ok) throw new Error(`Kachel ${key}: ${antwort.status}`);
      const vt = new VectorTile(new PbfReader(await bytes(antwort)));
      const ebene = vt.layers.transportation;
      const features: TileFeature[] = [];
      for (let i = 0; ebene && i < ebene.length; i++) {
        const f = ebene.feature(i);
        features.push({ props: f.properties as OmtTransportation, lines: linienVon(f.toGeoJSON(tile.x, tile.y, TILE_ZOOM).geometry) });
      }
      const namen: NamedLine[] = [];
      const namenEbene = vt.layers.transportation_name;
      for (let i = 0; namenEbene && i < namenEbene.length; i++) {
        const f = namenEbene.feature(i);
        const props = f.properties as Record<string, unknown>;
        const name = String(props["name:de"] ?? props.name_de ?? props.name ?? "").trim();
        if (!name) continue;
        for (const coords of linienVon(f.toGeoJSON(tile.x, tile.y, TILE_ZOOM).geometry)) namen.push({ name, coords });
      }
      return { stuecke: piecesFromTile(tile, features, { drive: true }), namen };
    })().catch((e: unknown) => {
      // No network or a broken answer: never count this as "no streets here" (the result of a way
      // would be stored empty). Forget the try and let the calculation fail; it is repeated later.
      kacheln.delete(key);
      throw e;
    });
    kacheln.set(key, p);
  }
  return p;
}

/** Counted street pieces of one zoom-14 tile, from the same map data and rules as the region totals. */
export async function stueckeDerKachel(tile: Tile): Promise<Piece[]> {
  return (await ladeKachel(tile)).stuecke;
}

/** Street name of a piece ("Aachener Straße"), or null for unnamed ways. */
export async function strassenName(piece: Piece): Promise<string | null> {
  const [z, x, y] = piece.id.split(":")[0]!.split("/").map(Number);
  if (z === undefined || x === undefined || y === undefined) return null;
  return nameNear(piece.mid, (await ladeKachel({ z, x, y })).namen);
}

/** The name of the street nearest to a point (within 80 m), e.g. for home. */
export async function strasseBei(punkt: LonLat): Promise<string | null> {
  return nameNear(punkt, (await ladeKachel(tileFor(punkt, TILE_ZOOM))).namen, 80);
}

/**
 * Name of the town or city at a point (OpenMapTiles layer "place", zoom-10 tile), in German
 * where the map has it. For places that have no region yet ("Lissabon wird vorbereitet").
 */
export async function ortsName(punkt: LonLat): Promise<string | null> {
  const z = 10;
  const tile = tileFor(punkt, z);
  try {
    const url = (await tileUrl()).replace("{z}", String(z)).replace("{x}", String(tile.x)).replace("{y}", String(tile.y));
    const antwort = await fetch(url);
    if (!antwort.ok) return null;
    const ebene = new VectorTile(new PbfReader(await bytes(antwort))).layers.place;
    const rang: Record<string, number> = { city: 0, town: 1, village: 2 };
    let best: { name: string; wert: number } | null = null;
    for (let i = 0; ebene && i < ebene.length; i++) {
      const f = ebene.feature(i);
      const props = f.properties as Record<string, unknown>;
      const r = rang[String(props.class)];
      if (r === undefined) continue;
      const geo = f.toGeoJSON(tile.x, tile.y, z).geometry as unknown as { type: string; coordinates: LonLat };
      if (geo.type !== "Point") continue;
      const dx = (geo.coordinates[0] - punkt[0]) * Math.cos((punkt[1] * Math.PI) / 180);
      const dy = geo.coordinates[1] - punkt[1];
      // Nearest place, larger places count as a little nearer (a village next to a city loses).
      const wert = Math.hypot(dx, dy) * (1 + r * 0.6);
      const name = String(props["name:de"] ?? props.name_de ?? props.name ?? "").trim();
      if (name && (!best || wert < best.wert)) best = { name, wert };
    }
    return best?.name ?? null;
  } catch {
    return null;
  }
}
