import { describe, expect, it } from "vitest";
import type { LonLat } from "./geo";
import { mProGradLon } from "./nachzeichnen";
import type { Piece } from "./pieces";
import { routeAbgleich } from "./routen";
import type { Fix } from "./track";

const LAT = 50.94;
const LON = 6.83;
const pt = (x: number, y: number): LonLat => [LON + x / mProGradLon(LAT), LAT + y / 111_195];
/** A street from (x0,y0) to (x1,y1) cut into pieces of 25 m. */
const strasse = (name: string, von: [number, number], bis: [number, number]): Piece[] => {
  const laenge = Math.hypot(bis[0] - von[0], bis[1] - von[1]);
  const n = Math.round(laenge / 25);
  return Array.from({ length: n }, (_, i) => {
    const a: [number, number] = [von[0] + ((bis[0] - von[0]) * i) / n, von[1] + ((bis[1] - von[1]) * i) / n];
    const b: [number, number] = [von[0] + ((bis[0] - von[0]) * (i + 1)) / n, von[1] + ((bis[1] - von[1]) * (i + 1)) / n];
    return { id: `${name}${i}`, kind: "street" as const, weight: 1, lengthM: laenge / n, coords: [pt(...a), pt(...b)], mid: pt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) };
  });
};
const fixes = (punkte: [number, number][], takt = 10): Fix[] => punkte.map(([x, y], i) => ({ t: i * takt * 1000, lon: pt(x, y)[0], lat: pt(x, y)[1], acc: 8 }));
const namen = (ids: Set<string>) => [...new Set([...ids].map((i) => i.replace(/\d+$/, "")))].sort();

describe("routeAbgleich (Idee B, Michi 29.11.2026)", () => {
  // Street A along y = 0, a parallel street B at y = 30, side streets joining them every 100 m.
  const netz = [
    ...strasse("A", [0, 0], [300, 0]),
    ...strasse("B", [0, 30], [300, 30]),
    ...strasse("Q", [100, 0], [100, 30]),
    ...strasse("R", [200, 0], [200, 30]),
    ...strasse("S", [150, 0], [150, -150]),
  ];

  it("walking A with GPS drifting towards B: only A", () => {
    const gang = fixes(Array.from({ length: 21 }, (_, i) => [i * 14, i % 3 === 0 ? 12 : 6]));
    expect(namen(routeAbgleich(netz, gang))).toEqual(["A"]);
  });

  it("all of A is covered, also between sparse points", () => {
    const gang = fixes([[5, 3], [60, 2], [130, 4], [190, 3], [250, 2], [295, 1]], 40);
    const ids = routeAbgleich(netz, gang);
    expect([...ids].filter((i) => i.startsWith("A")).length).toBeGreaterThanOrEqual(10);
  });

  it("turning into S at the crossing, GPS cutting the corner: A up to the corner, then S", () => {
    const gang = fixes([[60, 2], [90, 3], [120, 2], [140, -8], [152, -30], [151, -60], [149, -90], [150, -120]]);
    const ids = routeAbgleich(netz, gang);
    expect(namen(ids)).toEqual(["A", "S"]);
    expect(ids.has("A5")).toBe(true);
    expect(ids.has("S0")).toBe(true);
  });

  it("crossing Q and R does not count them", () => {
    const gang = fixes(Array.from({ length: 30 }, (_, i) => [i * 10, 3]));
    const ids = routeAbgleich(netz, gang);
    expect([...ids].some((i) => i.startsWith("Q") || i.startsWith("R"))).toBe(false);
  });
});
