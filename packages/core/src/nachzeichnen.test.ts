import { describe, expect, it } from "vitest";
import type { LonLat } from "./geo";
import { mProGradLon, nachzeichnen, PAUSENBRUECKE_OPTIONEN, pausenBruecke, strassenNebenGehwegen } from "./nachzeichnen";
import type { Piece } from "./pieces";
import type { Fix } from "./track";

// A small street grid in meters (x east, y north) around Weiden.
const LAT = 50.94;
const LON = 6.83;
const pt = (x: number, y: number): LonLat => [LON + x / mProGradLon(LAT), LAT + y / 111_195];
const strasse = (id: string, von: [number, number], bis: [number, number]): Piece => {
  const a = pt(...von);
  const b = pt(...bis);
  const lengthM = Math.hypot(bis[0] - von[0], bis[1] - von[1]);
  return { id, kind: "street", weight: 1, lengthM, coords: [a, b], mid: pt((von[0] + bis[0]) / 2, (von[1] + bis[1]) / 2) };
};
const fix = (x: number, y: number, s: number): Fix => {
  const [lon, lat] = pt(x, y);
  return { t: s * 1000, lon, lat, acc: 5 };
};

describe("nachzeichnen", () => {
  it("traces round a corner when that is the only way", () => {
    // An L: east along y=0 to the corner (100,0), then north. Points 30 m before and after the corner.
    const stuecke = [strasse("w1", [0, 0], [70, 0]), strasse("w2", [70, 0], [100, 0]), strasse("n1", [100, 0], [100, 30]), strasse("n2", [100, 30], [100, 100])];
    const dazu = nachzeichnen(stuecke, [[fix(70, 0, 0), fix(100, 30, 10)]], new Set());
    expect([...dazu].sort()).toEqual(["n1", "w2"]);
  });

  it("leaves the gap white when two ways are equally long (round the block either side)", () => {
    // A square block: from the south-west corner to the north-east corner, via east or via north.
    const stuecke = [strasse("s", [0, 0], [60, 0]), strasse("o", [60, 0], [60, 60]), strasse("w", [0, 0], [0, 60]), strasse("nn", [0, 60], [60, 60])];
    expect(nachzeichnen(stuecke, [[fix(0, 0, 0), fix(60, 60, 30)]], new Set()).size).toBe(0);
  });

  it("does not trace big gaps, or a long detour", () => {
    const lang = [strasse("a", [0, 0], [400, 0])];
    expect(nachzeichnen(lang, [[fix(0, 0, 0), fix(400, 0, 60)]], new Set()).size).toBe(0);
    // Straight line 50 m, but the streets go 150 m round: no.
    const umweg = [strasse("u1", [0, 0], [0, 50]), strasse("u2", [0, 50], [50, 50]), strasse("u3", [50, 50], [50, 0])];
    expect(nachzeichnen(umweg, [[fix(0, 0, 0), fix(50, 0, 20)]], new Set()).size).toBe(0);
  });

  it("never connects points of different runs (a drive in between)", () => {
    const stuecke = [strasse("w1", [0, 0], [70, 0]), strasse("w2", [70, 0], [100, 0]), strasse("n1", [100, 0], [100, 30])];
    expect(nachzeichnen(stuecke, [[fix(70, 0, 0)], [fix(100, 30, 10)]], new Set()).size).toBe(0);
  });
});

describe("nachzeichnen mit allen nahen Knoten (Fahrten, Michi 24.11.2026)", () => {
  // Two carriageways 15 m apart, not joined: the west one goes on south to the parking place.
  const stuecke = [strasse("sued", [0, -100], [0, 0]), strasse("west", [0, 0], [0, 200]), strasse("ost", [15, 0], [15, 200])];
  const gap = [[fix(0, -100, 0), fix(13, 195, 60)]];

  it("normally takes only the nearest node, which lies on the other carriageway", () => {
    expect(nachzeichnen(stuecke, gap, new Set(), { maxM: 400 }).size).toBe(0);
  });

  it("with alleNahen tries every node nearby and takes the shortest way", () => {
    expect([...nachzeichnen(stuecke, gap, new Set(), { maxM: 400, alleNahen: true })].sort()).toEqual(["sued", "west"]);
  });
});

describe("pausenBruecke (Michi, 28.11.2026: Danziger Straße)", () => {
  // Overland pauses while you stand still and wakes up only about 100 m later: the last point
  // before the pause and the first one after it are joined along the streets.
  const zuFuss = (x0: number, s0: number) => [0, 1, 2, 3, 4, 5].map((i) => fix(x0 + i * 12, 0, s0 + i * 10));

  it("joins the end of the last way with the start of the next one, walking on", () => {
    const b = pausenBruecke(fix(0, 0, 0), zuFuss(300, 35 * 60));
    expect(b).not.toBeNull();
    expect(b!.length).toBe(2);
  });

  it("also after a night (Michi, 11.12.2026, Freising: evening at the flat, first point next morning 260 m on)", () => {
    // fix(…, s) is s seconds after midnight UTC: evening 18:00, next morning 08:00 (a night).
    const abends = 18 * 3600;
    expect(pausenBruecke(fix(0, 0, abends), zuFuss(300, abends + 14 * 3600))).not.toBeNull();
  });

  it("but not after a long stop during the day (Moltkestraße, 01.12.2026: 4.5 hours at work)", () => {
    expect(pausenBruecke(fix(0, 0, 7 * 3600), zuFuss(300, 11.5 * 3600))).toBeNull();
  });

  it("not over a long time (a day away), a long distance or when the next way starts by car", () => {
    expect(pausenBruecke(fix(0, 0, 18 * 3600), zuFuss(300, 18 * 3600 + 21 * 3600))).toBeNull();
    expect(pausenBruecke(fix(0, 0, 0), zuFuss(900, 35 * 60))).toBeNull();
    const auto = [0, 1, 2, 3, 4, 5].map((i) => fix(300 + i * 150, 0, 35 * 60 + i * 10));
    expect(pausenBruecke(fix(0, 0, 0), auto)).toBeNull();
  });

  it("a sidewalk mapped beside the street is not a second way (Michi, 11.12.2026, Freising: Alte Poststraße)", () => {
    const stuecke = [strasse("a", [0, 0], [100, 0]), strasse("b", [100, 0], [200, 0]), strasse("c", [200, 0], [300, 0])];
    const gehweg = [strasse("g0", [0, 0], [0, 8]), strasse("g1", [0, 8], [150, 8]), strasse("g2", [150, 8], [300, 8]), strasse("g3", [300, 8], [300, 0])].map((p) => ({ ...p, kind: "path" as const }));
    const b = pausenBruecke(fix(0, 0, 0), zuFuss(300, 35 * 60))!;
    expect([...nachzeichnen([...stuecke, ...gehweg], [b], new Set(), PAUSENBRUECKE_OPTIONEN)].sort()).toEqual(["a", "b", "c"]);
  });

  it("without points the street wins over the sidewalk beside it, even from the sidewalk's side", () => {
    const stuecke = [strasse("a", [0, 0], [100, 0]), strasse("b", [100, 0], [200, 0]), strasse("c", [200, 0], [300, 0])];
    const gehweg = [strasse("g0", [0, 0], [0, 8]), strasse("g1", [0, 8], [150, 8]), strasse("g2", [150, 8], [300, 8]), strasse("g3", [300, 8], [300, 0])].map((p) => ({ ...p, kind: "path" as const }));
    const morgens = [0, 1, 2, 3, 4, 5].map((i) => fix(300 + i * 12, 6, 17 * 3600 + i * 10));
    const b = pausenBruecke(fix(0, 6, 0), morgens)!;
    expect([...nachzeichnen([...stuecke, ...gehweg], [b], new Set(), PAUSENBRUECKE_OPTIONEN)].sort()).toEqual(["a", "b", "c"]);
  });

  it("then the gap is traced along the street when the way is clear", () => {
    const stuecke = [strasse("a", [0, 0], [100, 0]), strasse("b", [100, 0], [200, 0]), strasse("c", [200, 0], [300, 0])];
    const b = pausenBruecke(fix(0, 0, 0), zuFuss(300, 35 * 60))!;
    expect([...nachzeichnen(stuecke, [b], new Set(), PAUSENBRUECKE_OPTIONEN)].sort()).toEqual(["a", "b", "c"]);
  });
});

describe("nachzeichnen: größere Lücken mit Zeitcheck (Michi, 29.11.2026)", () => {
  const gerade = [strasse("a", [0, 0], [100, 0]), strasse("b", [100, 0], [200, 0]), strasse("c", [200, 0], [280, 0]), strasse("d", [280, 0], [300, 0])];

  it("traces a clear gap of 280 m on foot", () => {
    expect([...nachzeichnen(gerade, [[fix(0, 0, 0), fix(280, 0, 200)]], new Set())].sort()).toEqual(["a", "b", "c"]);
  });

  it("not when the time is too short for the way (over 25 km/h)", () => {
    expect(nachzeichnen(gerade, [[fix(0, 0, 0), fix(280, 0, 20)]], new Set()).size).toBe(0);
  });
});

describe("nachzeichnen: Autofahrt auf der Autobahn (Michi, 30.11.2026: Goldammerweg)", () => {
  // A motorway (drive) north–south at x = 0, a residential street beside it at x = 15.
  const autobahn = [0, 100, 200, 300].map((y) => ({ ...strasse(`a${y}`, [0, y], [0, y + 100]), kind: "drive" as const }));
  const daneben = [0, 100, 200, 300].map((y) => strasse(`d${y}`, [15, y], [15, y + 100]));
  const fahrt = [fix(0, 0, 0), fix(0, 400, 16)];

  it("traces a car gap along the motorway, not the street beside it", () => {
    const r = nachzeichnen([...autobahn, ...daneben], [fahrt], new Set(), { maxM: 450, alleNahen: true, eindeutigFaktor: 0.99, fangM: 25, maxTempoMs: 200 / 3.6, mitAutobahn: true });
    expect([...r].some((id) => id.startsWith("d"))).toBe(false);
  });

  it("walking never uses the motorway", () => {
    const r = nachzeichnen([...autobahn, ...daneben], [[fix(0, 0, 0), fix(0, 400, 300)]], new Set(), { maxM: 450 });
    expect([...r].some((id) => id.startsWith("a"))).toBe(false);
  });
});

describe("strassenNebenGehwegen (Michi, 11.12.2026, Freising: Alte Poststraße)", () => {
  it("a traced sidewalk counts the street beside it, not a side street or a street further away", () => {
    const strassen = [strasse("a", [0, 0], [25, 0]), strasse("b", [25, 0], [50, 0]), strasse("quer", [25, 0], [25, -25]), strasse("weit", [0, 40], [50, 40])];
    const gehweg = [strasse("g1", [0, 8], [25, 8]), strasse("g2", [25, 8], [50, 8])].map((p) => ({ ...p, kind: "path" as const }));
    expect([...strassenNebenGehwegen([...strassen, ...gehweg], new Set(["g1", "g2"]))].sort()).toEqual(["a", "b"]);
  });
});
