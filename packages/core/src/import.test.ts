import { describe, expect, it } from "vitest";
import { cleanFixes, density, parseGpx, splitOutings, summarizeImported } from "./import";
import type { Fix } from "./track";

describe("parseGpx", () => {
  it("reads track points with time", () => {
    const gpx = `<?xml version="1.0"?><gpx><trk><trkseg>
      <trkpt lat="50.94" lon="6.83"><ele>50</ele><time>2026-05-01T08:00:00Z</time></trkpt>
      <trkpt lon="6.8301" lat="50.9401"><time>2026-05-01T08:00:05Z</time><extensions><hAcc>4</hAcc></extensions></trkpt>
      <trkpt lat="50.95" lon="6.84"></trkpt>
    </trkseg></trk></gpx>`;
    const fixes = parseGpx(gpx);
    expect(fixes).toHaveLength(2);
    expect(fixes[1]).toMatchObject({ lon: 6.8301, lat: 50.9401, acc: 4 });
  });
});

const fix = (t: number, nordM: number): Fix => ({ t: t * 1000, lon: 6.83, lat: 50.94 + nordM / 111_195, acc: 5 });

describe("splitOutings", () => {
  it("splits at pauses over 10 minutes and drops tiny parts", () => {
    const fixes = [fix(0, 0), fix(30, 40), fix(60, 80), fix(2000, 80), fix(2030, 82), fix(2060, 84)];
    const teile = splitOutings(fixes);
    expect(teile).toHaveLength(1);
    expect(teile[0]).toHaveLength(3);
  });
});

describe("splitOutings at jumps", () => {
  it("does not connect points more than 300 m apart after a longer gap (no line across town)", () => {
    const teile = splitOutings([fix(0, 0), fix(30, 40), fix(60, 80), fix(240, 900), fix(270, 940), fix(300, 980)]);
    expect(teile.map((t) => t.length)).toEqual([3, 3]);
  });

  it("nor a jump faster than a train (over 300 km/h)", () => {
    const teile = splitOutings([fix(0, 0), fix(30, 40), fix(60, 80), fix(65, 900), fix(100, 940), fix(130, 980)]);
    expect(teile.map((t) => t.length)).toEqual([3, 3]);
  });

  it("keeps a car ride together when a few inaccurate points in between were dropped (Michi, 30.11.2026)", () => {
    // 800 m in 44 s: about 65 km/h through town.
    const teile = splitOutings([fix(0, 0), fix(11, 200), fix(22, 400), fix(66, 1200), fix(77, 1350), fix(88, 1500)]);
    expect(teile.map((t) => t.length)).toEqual([6]);
  });
});

describe("summarizeImported", () => {
  it("measures sparse outings and tells walking from cycling", () => {
    const zuFuss = summarizeImported([fix(0, 0), fix(120, 150), fix(240, 300)]);
    expect(zuFuss.distanceM).toBeCloseTo(300, 0);
    expect(zuFuss.mode).toBe("foot");
    expect(summarizeImported([fix(0, 0), fix(60, 300), fix(120, 600)]).mode).toBe("bike");
  });
});

describe("density", () => {
  it("counts pairs close in time or space", () => {
    expect(density([[fix(0, 0), fix(30, 40), fix(300, 50), fix(600, 400)]])).toBeCloseTo(2 / 3, 5);
  });
});

describe("cleanFixes", () => {
  // Köln in the morning, then a flight: Lissabon is about 1850 km away.
  const koeln = (t: number, i: number): Fix => ({ t: t * 1000, lon: 6.83 + i * 0.0001, lat: 50.94, acc: 5 });
  const lissabon = (t: number, i: number): Fix => ({ t: t * 1000, lon: -9.14 + i * 0.0001, lat: 38.71, acc: 5 });

  it("drops a single point that jumps away and straight back (Michi, 28.11.2026: a walk looked like a car ride)", () => {
    // Walking east about 1 m/s; at 30 s one point 200 m away (18 m/s), then back on the way.
    const fixes = [0, 10, 20, 30, 40, 50].map((t, i) => koeln(t, i * 0.15));
    fixes[3] = { ...fixes[3]!, lat: 50.94 + 200 / 111_195 };
    expect(cleanFixes(fixes).map((f) => f.t / 1000)).toEqual([0, 10, 20, 40, 50]);
  });

  it("keeps a real fast stretch (no jump back)", () => {
    const fixes = [0, 10, 20, 30, 40].map((t, i) => koeln(t, i * 20));
    expect(cleanFixes(fixes)).toHaveLength(5);
  });

  it("drops a single point that would need more than plane speed (GPS outlier)", () => {
    const fixes = [koeln(0, 0), koeln(5, 1), { ...koeln(10, 2), lat: 51.5 }, koeln(15, 3)];
    expect(cleanFixes(fixes).map((f) => f.t / 1000)).toEqual([0, 5, 15]);
  });

  it("keeps the ways at the destination after a flight (3 hours later, same batch)", () => {
    const morgen = [0, 5, 10].map((t, i) => koeln(t, i));
    const ankunft = 3 * 3600;
    const dort = [0, 5, 10, 15].map((t, i) => lissabon(ankunft + t, i));
    expect(cleanFixes([...morgen, ...dort])).toHaveLength(7);
  });

  it("keeps a motorway ride at 200 km/h and a train at 300 km/h (Michi, 30.11.2026)", () => {
    // Points every 11 s: 611 m (200 km/h) and 917 m (300 km/h) apart, always going on.
    for (const mProS of [55.6, 83.3]) {
      const fixes = [0, 11, 22, 33, 44, 55].map((t) => koeln(t, 0)).map((f, i) => ({ ...f, lon: 6.83 + (i * 11 * mProS) / 70_200 }));
      expect(cleanFixes(fixes)).toHaveLength(6);
      expect(splitOutings(cleanFixes(fixes))).toHaveLength(1);
    }
  });

  it("drops a fast jump the next point does not confirm (an old location, then back on the way)", () => {
    // Driving 25 m/s; at 33 s an old location 700 m behind (64 m/s), then on along the road.
    const fixes = [0, 11, 22, 33, 44].map((t) => koeln(t, 0)).map((f, i) => ({ ...f, lon: 6.83 + (i * 11 * 25) / 70_200 }));
    fixes[3] = { ...fixes[3]!, lon: 6.83 - 700 / 70_200 };
    expect(cleanFixes(fixes).map((f) => f.t / 1000)).toEqual([0, 11, 22, 44]);
  });

  it("still drops a lone outlier after a pause when the next point does not confirm it", () => {
    const pause = 3600;
    const fixes = [koeln(0, 0), koeln(5, 1), { ...koeln(pause, 2), lat: 38.71 }, koeln(pause + 5, 3), koeln(pause + 10, 4)];
    expect(cleanFixes(fixes).map((f) => f.t / 1000)).toEqual([0, 5, pause + 5, pause + 10]);
  });
});
