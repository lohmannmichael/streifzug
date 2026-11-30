import { distanceM, pointInGeometry, type LonLat, type PolygonGeometry } from "@streifzug/core";
import type { Map as MapLibreMap, MapGeoJSONFeature } from "maplibre-gl";
import { t } from "../texte/de";
import { LEER, setzeDaten } from "./ebenen";

/**
 * Home on the plan (Michi, 30.11.2026: "mein Zuhause markieren, das Haus, in dem ich wohne"): the
 * building at home is filled with the highlighter and outlined in ink, "Zuhause" below it, as if
 * marked by hand on a printed map. The building comes from the map itself (layer "building"); it
 * is looked up when the plan is close enough to show houses and fully loaded. Without a building
 * there: a dot.
 */

/** Houses are drawn from about this zoom on. */
const AB_ZOOM = 14.5;
/** The building may lie this far from the home point (home is the middle of many start points). */
const SUCHE_M = 25;

const tinte = () => (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "#e6ebf5" : "#1e2a4a");

/** Adds the layers (after each style load, above the plan, below the own lines). */
export function zuhauseEbenen(karte: MapLibreMap, marker: string) {
  if (karte.getSource("zuhause")) return;
  karte.addSource("zuhause", { type: "geojson", data: LEER });
  const vor = karte.getLayer("gefahren") ? "gefahren" : undefined;
  karte.addLayer({ id: "zuhause-haus", type: "fill", source: "zuhause", filter: ["==", ["geometry-type"], "Polygon"], minzoom: AB_ZOOM, paint: { "fill-color": marker, "fill-opacity": 0.95 } }, vor);
  karte.addLayer({ id: "zuhause-rand", type: "line", source: "zuhause", filter: ["==", ["geometry-type"], "Polygon"], minzoom: AB_ZOOM, paint: { "line-color": tinte(), "line-width": ["interpolate", ["linear"], ["zoom"], 15, 1.2, 18, 2.2] } }, vor);
  karte.addLayer({ id: "zuhause-punkt", type: "circle", source: "zuhause", filter: ["==", ["geometry-type"], "Point"], minzoom: AB_ZOOM, paint: { "circle-radius": 6, "circle-color": marker, "circle-stroke-color": tinte(), "circle-stroke-width": 2 } }, vor);
  karte.addLayer({
    id: "zuhause-name",
    type: "symbol",
    source: "zuhause",
    filter: ["==", ["get", "name"], true],
    minzoom: 15.5,
    layout: { "text-field": t.karte.zuhause, "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 15.5, 11, 18, 14], "text-anchor": "top", "text-offset": [0, 0.9], "text-allow-overlap": true },
    paint: { "text-color": tinte(), "text-halo-color": window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "#17181a" : "#fbfbf8", "text-halo-width": 2 },
  });
}

/** The highlighter colour changed (pens). */
export function zuhauseFarbe(karte: MapLibreMap, marker: string) {
  if (karte.getLayer("zuhause-haus")) karte.setPaintProperty("zuhause-haus", "fill-color", marker);
  if (karte.getLayer("zuhause-punkt")) karte.setPaintProperty("zuhause-punkt", "circle-color", marker);
}

/**
 * Keeps the mark up to date: call after moves. Looks for the building only while home is in view
 * and houses are drawn; once found it stays (until home changes).
 */
export function zuhauseFolgen(karte: MapLibreMap): (punkt: LonLat | null) => void {
  let fuer: string | null = null;
  let gefunden = false;
  let punktJetzt: LonLat | null = null;
  const suchen = () => {
    const punkt = punktJetzt;
    // Only on a fully loaded plan (else a half-loaded tile offers a wrong neighbour).
    if (!punkt || gefunden || karte.getZoom() < AB_ZOOM || !karte.getLayer("building") || !karte.areTilesLoaded()) return;
    const p = karte.project(punkt as [number, number]);
    const { clientWidth: w, clientHeight: h } = karte.getContainer();
    if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) return;
    const px = Math.max(8, (SUCHE_M / metersProPixel(karte, punkt[1])) | 0);
    const kandidaten = karte.queryRenderedFeatures([[p.x - px, p.y - px], [p.x + px, p.y + px]], { layers: ["building"] });
    const haus = besteHaus(kandidaten, punkt);
    gefunden = true;
    setzeDaten(karte, "zuhause", {
      type: "FeatureCollection",
      features: haus
        ? [{ type: "Feature", properties: { name: true }, geometry: haus }]
        : [{ type: "Feature", properties: { name: true }, geometry: { type: "Point", coordinates: punkt } }],
    });
  };
  karte.on("idle", suchen);
  return (punkt) => {
    const k = punkt ? `${punkt[0].toFixed(5)},${punkt[1].toFixed(5)}` : null;
    if (k === fuer) return;
    fuer = k;
    punktJetzt = punkt;
    gefunden = false;
    setzeDaten(karte, "zuhause", LEER);
    suchen();
  };
}

function metersProPixel(karte: MapLibreMap, lat: number): number {
  return (40_075_016 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** karte.getZoom());
}

/**
 * The building containing home, else the nearest within SUCHE_M (by its outline). The map data
 * often holds many houses as one multipolygon: each polygon of it is looked at on its own.
 */
function besteHaus(kandidaten: readonly MapGeoJSONFeature[], punkt: LonLat): PolygonGeometry | null {
  let best: { g: PolygonGeometry; d: number } | null = null;
  for (const f of kandidaten) {
    const g = f.geometry as unknown as PolygonGeometry;
    if (g.type !== "Polygon" && g.type !== "MultiPolygon") continue;
    const teile: PolygonGeometry[] = g.type === "Polygon" ? [g] : g.coordinates.map((c) => ({ type: "Polygon", coordinates: c }));
    for (const teil of teile) {
      if (pointInGeometry(punkt, teil)) return teil;
      let d = Infinity;
      for (const c of teil.coordinates[0] ?? []) d = Math.min(d, distanceM(punkt, c as LonLat));
      if (d <= SUCHE_M && (!best || d < best.d)) best = { g: teil, d };
    }
  }
  return best?.g ?? null;
}
