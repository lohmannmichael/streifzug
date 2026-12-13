import { describe, expect, it } from "vitest";
import type { LonLat } from "./geo";
import { mProGradLon } from "./nachzeichnen";
import type { Piece } from "./pieces";
import { abseitsDerRoute, nebenAutobahn, nebenwegeOhneRoute, routeAbgleich } from "./routen";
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

describe("nebenwegeOhneRoute (Michi, 29.11.2026: Parkplatz an der Bonnstraße)", () => {
  const weg = (name: string, von: [number, number], bis: [number, number]) => strasse(name, von, bis).map((p) => ({ ...p, kind: "path" as const }));
  const radweg = weg("R", [0, 0], [200, 0]);
  const gasse = weg("P", [0, 14], [200, 14]);
  const strasseDaneben = strasse("S", [0, 14], [200, 14]);
  const ids = (l: Piece[]) => new Set(l.map((p) => p.id));

  it("takes out a path running 14 m beside the route that only the point matching found", () => {
    const raus = nebenwegeOhneRoute([...radweg, ...gasse], ids(gasse), ids(radweg));
    expect(raus).toEqual(ids(gasse));
  });

  it("keeps a street beside the route (walking on the sidewalk counts the street)", () => {
    expect(nebenwegeOhneRoute([...radweg, ...strasseDaneben], ids(strasseDaneben), ids(radweg)).size).toBe(0);
  });

  it("keeps a path with no route beside it, and one the route covers", () => {
    const weit = weg("W", [0, 60], [200, 60]);
    expect(nebenwegeOhneRoute([...radweg, ...weit], ids(weit), ids(radweg)).size).toBe(0);
    expect(nebenwegeOhneRoute([...radweg, ...gasse], ids(gasse), new Set([...ids(radweg), ...ids(gasse)])).size).toBe(0);
  });
});

describe("nebenAutobahn (Michi, 30.11.2026: Goldammerweg neben der Auffahrt zur A1)", () => {
  const auffahrt = strasse("A", [0, 0], [0, 200]).map((p) => ({ ...p, kind: "drive" as const }));
  const wohn = strasse("G", [25, 0], [25, 200]);
  const quer = strasse("Q", [0, 0], [200, 0]);
  const ids = (l: Piece[]) => new Set(l.map((p) => p.id));

  it("a car ride takes out a street 25 m beside the motorway or ramp it drove on", () => {
    expect(nebenAutobahn([...auffahrt, ...wohn], ids([...auffahrt, ...wohn]))).toEqual(ids(wohn));
  });

  it("keeps a crossing street, and streets when no motorway was driven", () => {
    expect(nebenAutobahn([...auffahrt, ...quer], ids([...auffahrt, ...quer])).size).toBe(0);
    expect(nebenAutobahn([...auffahrt, ...wohn], ids(wohn)).size).toBe(0);
  });
});

describe("routeAbgleich ohne Umkehr (Michi, 13.12.2026: Abstecher auf Auffahrten)", () => {
  // A motorway east along y = 0; a ramp branches off at x = 200 to the north-east.
  const autobahn = strasse("A", [0, 0], [400, 0]);
  const rampe = strasse("R", [200, 0], [240, 30]);
  const fahrt = [0, 100, 225, 300, 400].map((x, i) => {
    const [lon, lat] = x === 225 ? pt(228, 22) : pt(x, 0);
    return { t: i * 4000, lon, lat, acc: 5 } as Fix;
  });

  it("a car ride does not drive up the ramp and straight back for a point lying near it", () => {
    const r = routeAbgleich([...autobahn, ...rampe], fahrt, { mitAutobahn: true, ohneUmkehr: true, sigmaM: 5 });
    expect([...r].filter((id) => id.startsWith("R"))).toEqual([]);
    expect([...autobahn].every((p) => r.has(p.id))).toBe(true);
  });

  it("without the option the detour stays (walking into a dead end and back is real)", () => {
    const r = routeAbgleich([...autobahn, ...rampe], fahrt, { mitAutobahn: true, sigmaM: 5 });
    expect([...r].some((id) => id.startsWith("R"))).toBe(true);
  });
});

describe("routeAbgleich: Wege zählen für Autos dreifach (Michi, 13.12.2026: Radweg neben der Isarstraße blau)", () => {
  const strasseA = strasse("S", [0, 0], [400, 0]);
  const radweg = strasse("W", [0, 8], [400, 8]).map((p) => ({ ...p, kind: "path" as const }));
  // Points nearer the cycleway than the street.
  const fahrt = [0, 100, 200, 300, 400].map((x, i) => {
    const [lon, lat] = pt(x, 7);
    return { t: i * 6000, lon, lat, acc: 5 } as Fix;
  });

  it("a car ride follows the street, not the cycleway beside it", () => {
    const r = routeAbgleich([...strasseA, ...radweg], fahrt, { pfadFaktor: 3 });
    expect([...r].some((id) => id.startsWith("W"))).toBe(false);
    expect([...r].filter((id) => id.startsWith("S")).length).toBeGreaterThan(10);
  });

  it("without the option it takes the cycleway (walking and cycling)", () => {
    const r = routeAbgleich([...strasseA, ...radweg], fahrt);
    expect([...r].some((id) => id.startsWith("W"))).toBe(true);
  });
});

describe("abseitsDerRoute (Michi, 13.12.2026: Stummel an Autobahnkreuzen, Freising–München)", () => {
  const autobahn = strasse("A", [0, 0], [400, 0]).map((p) => ({ ...p, kind: "drive" as const }));
  const gegen = strasse("G", [0, 30], [400, 30]).map((p) => ({ ...p, kind: "drive" as const }));
  const bruecke = strasse("B", [200, -50], [200, 50]);
  const rampe = strasse("R", [250, 0], [280, 40]).map((p) => ({ ...p, kind: "drive" as const }));
  const weit = strasse("W", [0, 300], [400, 300]);
  const ids = (l: Piece[]) => new Set(l.map((p) => p.id));
  const alle = [...autobahn, ...gegen, ...bruecke, ...rampe, ...weit];

  it("takes out the other carriageway, a crossing bridge and the start of a ramp near the route", () => {
    const raus = abseitsDerRoute(alle, ids(alle), ids(autobahn));
    expect(raus).toEqual(ids([...gegen, ...bruecke, ...rampe]));
  });

  it("keeps pieces that join two parts of the line (the route took the lane beside them)", () => {
    const luecke = autobahn.filter((p) => p.id === "A7" || p.id === "A8");
    const ohne = ids(autobahn.filter((p) => !luecke.includes(p)));
    expect(abseitsDerRoute(alle, ids(alle), ohne).has("A7")).toBe(false);
    expect(abseitsDerRoute(alle, ids(alle), ohne).has("A8")).toBe(false);
  });

  it("keeps what is far from the route (the route broke off there) and everything without a route", () => {
    expect(abseitsDerRoute(alle, ids(alle), ids(autobahn)).has("W0")).toBe(false);
    expect(abseitsDerRoute(alle, ids(alle), new Set()).size).toBe(0);
  });
});

describe("routeAbgleich: Strecke nachfahren (Michi, 05.12.2026)", () => {
  // An L: street A east along y = 0 to x = 200, then street S north from (200, 0) to (200, 200).
  const netz = [...strasse("A", [0, 0], [200, 0]), ...strasse("S", [200, 0], [200, 200])];
  it("a point far off the streets (GPS jump) does not break the route", () => {
    const gang = fixes([[10, 2], [60, 3], [110, 2], [150, 80], [190, 3], [200, 40], [201, 90], [199, 150], [200, 195]], 15);
    const r = routeAbgleich(netz, gang);
    expect(r.has("A6")).toBe(true);
    expect(r.has("A7")).toBe(true);
    expect(r.has("S0")).toBe(true);
  });

  it("a car ride with points 100 m apart takes the whole corner", () => {
    const fahrt = fixes([[20, 3], [120, 2], [205, 60], [198, 160]], 8);
    const r = routeAbgleich(netz, fahrt, { mitAutobahn: true });
    for (const i of ["A1", "A4", "A6", "A7", "S0", "S1", "S5"]) expect(r.has(i)).toBe(true);
  });

  it("a car ride can use a motorway ramp (drive), when allowed", () => {
    const rampe = strasse("M", [0, 50], [200, 50]).map((p) => ({ ...p, kind: "drive" as const }));
    const fahrt = fixes([[10, 52], [100, 49], [190, 51]], 4);
    expect(namen(routeAbgleich([...netz, ...rampe], fahrt, { mitAutobahn: true }))).toEqual(["M"]);
    expect(routeAbgleich([...netz, ...rampe], fahrt).size).toBe(0);
  });
});
