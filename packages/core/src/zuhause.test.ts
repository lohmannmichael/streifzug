import { describe, expect, it } from "vitest";
import { distanceM, type LonLat } from "./geo";
import type { Fix } from "./track";
import { hausBruecken, ohneZuhause, zuhauseAus } from "./zuhause";

const pt = (x: number, y: number): LonLat => [6.83 + x / 70_200, 50.94 + y / 111_195];

describe("zuhauseAus (Michi, 28.11.2026: Bewegung im Haus braucht keinen Rückblick)", () => {
  it("finds the place where most ways begin and end", () => {
    const enden = [...Array.from({ length: 12 }, (_, i) => pt((i % 3) * 8, (i % 4) * 6)), pt(800, 0), pt(800, 10), pt(-500, 300), pt(1200, -400)];
    const z = zuhauseAus(enden)!;
    expect(distanceM(z, pt(8, 9))).toBeLessThan(15);
  });

  it("finds nothing with too few ways or no clear place", () => {
    expect(zuhauseAus([pt(0, 0), pt(5, 5), pt(10, 0)])).toBeNull();
    expect(zuhauseAus(Array.from({ length: 12 }, (_, i) => pt(i * 300, 0)))).toBeNull();
  });
});

describe("ohneZuhause", () => {
  const fix = (x: number, y: number, s: number): Fix => {
    const [lon, lat] = pt(x, y);
    return { t: s * 1000, lon, lat, acc: 10 };
  };

  it("leaves out the points around home, keeps the way outside", () => {
    const weg = [fix(5, 5, 0), fix(20, 10, 10), fix(-15, 30, 20), fix(80, 0, 30), fix(150, 0, 40)];
    expect(ohneZuhause(weg, pt(0, 0)).map((f) => f.t / 1000)).toEqual([30, 40]);
  });

  it("without a home everything stays", () => {
    const weg = [fix(5, 5, 0), fix(80, 0, 30)];
    expect(ohneZuhause(weg, null)).toHaveLength(2);
  });
});

describe("hausBruecken (Michi, 29.11.2026: Ludwig-Jahn-Straße vor dem Haus blieb weiß)", () => {
  const fix = (x: number, y: number, s: number): Fix => {
    const [lon, lat] = pt(x, y);
    return { t: s * 1000, lon, lat, acc: 10 };
  };

  it("joins home to the first point outside, and the last one outside back home", () => {
    const weg = [fix(5, 5, 0), fix(20, 10, 10), fix(80, 0, 60), fix(150, 0, 90), fix(70, 0, 200), fix(10, 5, 260)];
    const b = hausBruecken(weg, pt(0, 0));
    expect(b.map((s) => s.map((f) => f.t / 1000))).toEqual([[0, 60], [200, 260]]);
    // The door end lies at home itself, not at a point somewhere in the zone.
    expect(distanceM([b[0]![0]!.lon, b[0]![0]!.lat], pt(0, 0))).toBeLessThan(0.1);
    expect(distanceM([b[1]![1]!.lon, b[1]![1]!.lat], pt(0, 0))).toBeLessThan(0.1);
  });

  it("builds nothing for a way that neither starts nor ends at home", () => {
    const weg = [fix(300, 0, 0), fix(80, 0, 60), fix(10, 0, 100), fix(-80, 0, 140), fix(-300, 0, 200)];
    expect(hausBruecken(weg, pt(0, 0))).toEqual([]);
    expect(hausBruecken(weg, null)).toEqual([]);
  });
});
