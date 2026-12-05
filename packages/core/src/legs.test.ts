import { describe, expect, it } from "vitest";
import { folgenDerArt, seenByLegs, splitLegs, autoKorrekturen, type LegKurz } from "./legs";
import type { Piece } from "./pieces";
import type { Fix } from "./track";

const M_LAT = 1 / 111_195;

/** Moving north from `startM` at `kmh` for `sekunden`, one point every `takt` s. */
function strecke(t0: number, startM: number, kmh: number, sekunden: number, takt = 2, motion?: string[]): Fix[] {
  const v = kmh / 3.6;
  const out: Fix[] = [];
  for (let s = 0; s <= sekunden; s += takt) out.push({ t: t0 + s * 1000, lon: 6.83, lat: 50.94 + (startM + v * s) * M_LAT, acc: 8, ...(motion ? { motion } : {}) });
  return out;
}
/** Standing at `startM` for `sekunden`. */
const halt = (t0: number, startM: number, sekunden: number, motion?: string[]) => strecke(t0, startM, 0, sekunden, 2, motion);
const arten = (fixes: Fix[]) => splitLegs(fixes).map((l) => l.art);

describe("splitLegs", () => {
  it("on foot is aktiv", () => {
    expect(arten(strecke(0, 0, 5, 600))).toEqual(["aktiv"]);
  });

  it("by bike is aktiv", () => {
    expect(arten(strecke(0, 0, 18, 600))).toEqual(["aktiv"]);
  });

  it("by car is gefahren", () => {
    expect(arten(strecke(0, 0, 50, 600))).toEqual(["gefahren"]);
  });

  it("foot, train, foot gives three legs split at the halts", () => {
    const a = strecke(0, 0, 5, 300); // 417 m
    const h1 = halt(302_000, 417, 120);
    const b = strecke(424_000, 417, 80, 600); // 13.3 km
    const h2 = halt(1_026_000, 13_750, 60);
    const c = strecke(1_088_000, 13_750, 5, 300);
    const legs = splitLegs([...a, ...h1, ...b, ...h2, ...c]);
    expect(legs.map((l) => l.art)).toEqual(["aktiv", "gefahren", "aktiv"]);
  });

  it("a red light (40 s stop) in a car ride stays gefahren on both sides", () => {
    const a = strecke(0, 0, 50, 120);
    const h = halt(122_000, 1667, 40);
    const b = strecke(164_000, 1667, 50, 120);
    expect(arten([...a, ...h, ...b])).toEqual(["gefahren", "gefahren"]);
  });

  it("a traffic jam at walking pace alone is no car (Michi, 29.11.2026: car only from 35 km/h)", () => {
    expect(arten(strecke(0, 0, 8, 600, 2, ["automotive"]))).toEqual(["aktiv"]);
  });

  it("a jam after a fast stretch of the same trip is a car", () => {
    const schnell = strecke(0, 0, 50, 300, 2, ["automotive"]);
    const ampel = halt(302_000, 4167, 40, ["automotive"]);
    const stau = strecke(344_000, 4167, 8, 600, 2, ["automotive"]);
    expect(arten([...schnell, ...ampel, ...stau])).toEqual(["gefahren", "gefahren"]);
  });

  it("the cargo e-bike at 25 km/h with the phone saying car is a bike, at 40 km/h a car", () => {
    expect(arten(strecke(0, 0, 25, 600, 2, ["automotive"]))).toEqual(["aktiv"]);
    expect(arten(strecke(0, 0, 40, 600, 2, ["cycling"]))).toEqual(["gefahren"]);
  });

  it("steady 33 km/h is a car even if the phone says cycling (Michi rides a cargo e-bike, at most about 25 km/h)", () => {
    expect(arten(strecke(0, 0, 33, 600, 2, ["cycling"]))).toEqual(["gefahren"]);
  });

  it("a fast bike at 26 km/h without motion is a bike", () => {
    const [leg] = splitLegs(strecke(0, 0, 26, 600));
    expect(leg).toMatchObject({ art: "aktiv", unsicher: false });
  });

  it("a short burst between two walks takes the neighbours' kind", () => {
    const a = strecke(0, 0, 5, 300);
    const h1 = halt(302_000, 417, 40);
    const b = strecke(344_000, 417, 45, 10); // 125 m in 10 s
    const h2 = halt(356_000, 542, 40);
    const c = strecke(398_000, 542, 5, 300);
    expect(arten([...a, ...h1, ...b, ...h2, ...c])).toEqual(["aktiv", "aktiv", "aktiv"]);
  });

  it("splits at gaps over 60 s and drops very inaccurate points", () => {
    const a = strecke(0, 0, 5, 120);
    const b = strecke(300_000, 200, 5, 120);
    const schlecht = { t: 130_000, lon: 6.83, lat: 50.95, acc: 80 };
    expect(splitLegs([...a, schlecht, ...b])).toHaveLength(2);
  });
});

describe("seenByLegs", () => {
  const at = (m: number): [number, number] => [6.83, 50.94 + m * M_LAT];
  const piece = (id: string, von: number, bis: number, kind: Piece["kind"] = "street"): Piece => ({ id, kind, weight: 1, lengthM: bis - von, coords: [at(von), at(bis)], mid: at((von + bis) / 2) });

  it("credits the walk to aktiv and the train to gefahren, motorways only to gefahren", () => {
    const pieces = [piece("fuss", 50, 75), piece("bahn", 5000, 5025), piece("autobahn", 6000, 6025, "drive")];
    const a = strecke(0, 0, 5, 300);
    const h1 = halt(302_000, 417, 120);
    const b = strecke(424_000, 417, 80, 600);
    const r = seenByLegs(pieces, [...a, ...h1, ...b]);
    expect([...r.aktiv]).toEqual(["fuss"]);
    expect([...r.gefahren].sort()).toEqual(["autobahn", "bahn"]);
  });

  it("keeps the street between two walks when you slowed down in between (Overland every 31 s)", () => {
    // Walking at 1.4 m/s, a point every 31 s; in the middle two slow minutes (waiting at a crossing).
    const pos = [0, 43, 86, 129, 172, 175, 178, 181, 224, 267, 310, 353];
    const fixes: Fix[] = pos.map((m, i) => ({ t: i * 31_000, lon: 6.83, lat: 50.94 + m * M_LAT, acc: 8 }));
    const r = seenByLegs([piece("davor", 100, 170), piece("dazwischen", 181, 224), piece("danach", 230, 340)], fixes, { maxGapM: 60 });
    expect([...r.aktiv].sort()).toEqual(["danach", "davor", "dazwischen"]);
  });
});

describe("Overland motion words", () => {
  it('"driving" at 25 km/h is a (cargo) bike, not a car', () => {
    expect(arten(strecke(0, 0, 25, 300, 6, ["driving"]))).toEqual(["aktiv"]);
  });

  it('"driving" over 30 km/h is a car', () => {
    expect(arten(strecke(0, 0, 45, 300, 6, ["driving"]))).toEqual(["gefahren"]);
  });
});

describe("a trip faster than 40 km/h once is a car", () => {
  it("slow parts of a car trip (town, traffic lights) are driven too", () => {
    const a = strecke(0, 0, 22, 120, 6, ["driving"]); // slow residential street
    const h = halt(122_000, 733, 40, ["driving"]); // traffic light
    const b = strecke(164_000, 733, 60, 180, 6, ["driving"]); // main road
    expect(arten([...a, ...h, ...b])).toEqual(["gefahren", "gefahren"]);
  });

  it("a cargo bike at 25 km/h with stops stays a bike", () => {
    const a = strecke(0, 0, 25, 120, 6, ["driving"]);
    const h = halt(122_000, 833, 40, ["driving"]);
    const b = strecke(164_000, 833, 24, 180, 6, ["driving"]);
    expect(arten([...a, ...h, ...b])).toEqual(["aktiv", "aktiv"]);
  });

  it("walking after parking stays walking", () => {
    const a = strecke(0, 0, 55, 180, 6, ["driving"]);
    const h = halt(182_000, 2750, 60, ["stationary"]);
    const b = strecke(244_000, 2750, 5, 300, 6, ["walking"]);
    expect(arten([...a, ...h, ...b])).toEqual(["gefahren", "aktiv"]);
  });
});

describe("corrections (Bauplan 3, C2)", () => {
  it("a leg recognised as driven becomes walking when Michi says so, and counts again", () => {
    const fahrt = strecke(0, 0, 55, 180, 6, ["driving"]);
    const legs = splitLegs(fahrt);
    expect(legs.map((l) => l.art)).toEqual(["gefahren"]);
    const k = { von: legs[0]!.von, bis: legs[0]!.bis, art: "rad" as const };
    const neu = splitLegs(fahrt, [k]);
    expect(neu.map((l) => [l.art, l.korrigiert])).toEqual([["aktiv", "rad"]]);
    const at = (m: number): [number, number] => [6.83, 50.94 + m * M_LAT];
    const stueck: Piece = { id: "s", kind: "street", weight: 1, lengthM: 50, coords: [at(500), at(550)], mid: at(525) };
    expect(seenByLegs([stueck], fahrt).aktiv.has("s")).toBe(false);
    expect(seenByLegs([stueck], fahrt, {}, [k]).aktiv.has("s")).toBe(true);
  });

  it("a walk can be marked as driven (it no longer counts)", () => {
    const gehen = strecke(0, 0, 5, 300);
    const l = splitLegs(gehen)[0]!;
    expect(splitLegs(gehen, [{ von: l.von, bis: l.bis, art: "gefahren" }])[0]!.art).toBe("gefahren");
  });

  it("other legs of the same way stay as they were", () => {
    const a = strecke(0, 0, 5, 300);
    const h = halt(302_000, 417, 120);
    const b = strecke(424_000, 417, 80, 600);
    const legs = splitLegs([...a, ...h, ...b]);
    const k = { von: legs[1]!.von, bis: legs[1]!.bis, art: "rad" as const };
    expect(splitLegs([...a, ...h, ...b], [k]).map((l) => l.art)).toEqual(["aktiv", "aktiv"]);
    expect(splitLegs([...a, ...h, ...b], [k])[0]!.korrigiert).toBeUndefined();
  });
});


describe("GPS-Zappeln im Haus ist ein Halt (Michi, 23.11.2026)", () => {
  // Points every 10 s; inside a house the position jumps 20–40 m back and forth.
  const LAT = 50.94;
  const mX = 1 / 70_000;
  function weg(): Fix[] {
    const f: Fix[] = [];
    let t = 0;
    let x = 6.83;
    // 3 minutes walking east (1.4 m/s) ...
    for (let i = 0; i < 18; i++, t += 10_000) f.push({ t, lon: (x += 14 * mX), lat: LAT, acc: 8 });
    // ... 6 minutes in a house: jumps of up to 40 m, often faster than walking between two points ...
    const haus = x;
    const spruenge = [25, -15, 35, -30, 10, 40, -20, 0, 30, -35, 15, -10];
    for (let i = 0; i < 36; i++, t += 10_000) f.push({ t, lon: haus + spruenge[i % spruenge.length]! * mX, lat: LAT + (i % 3 === 0 ? 0.0002 : -0.0001), acc: 30 });
    // ... then 3 minutes walking on.
    x = haus;
    for (let i = 0; i < 18; i++, t += 10_000) f.push({ t, lon: (x += 14 * mX), lat: LAT, acc: 8 });
    return f;
  }

  it("leaves the jumping in the house out of every leg", () => {
    const legs = splitLegs(weg());
    const inLegs = legs.flatMap((l) => l.fixes.map((x) => x.t));
    const hausZeiten = weg().slice(19, 53).map((x) => x.t);
    expect(hausZeiten.filter((t) => inLegs.includes(t))).toEqual([]);
    expect(legs.length).toBe(2);
  });

  it("keeps the last meters before the house and the first after it as way (the own street)", () => {
    const f = weg();
    const inLegs = new Set(splitLegs(f).flatMap((l) => l.fixes.map((x) => x.t)));
    // Arriving: the walking points before the door (the door itself is the halt); leaving: the 6 after it.
    expect(f.slice(12, 17).every((x) => inLegs.has(x.t))).toBe(true);
    expect(f.slice(55, 61).every((x) => inLegs.has(x.t))).toBe(true);
  });

  it("keeps a slow stroll (0.8 m/s, a pram) as a leg", () => {
    const f: Fix[] = [];
    for (let i = 0; i < 36; i++) f.push({ t: i * 10_000, lon: 6.83 + i * 8 * mX, lat: LAT, acc: 8 });
    const legs = splitLegs(f);
    expect(legs.reduce((n, l) => n + l.fixes.length, 0)).toBeGreaterThan(30);
  });
});

describe("folgenDerArt", () => {
  it("gives the points of the car ride for the pen line", () => {
    const f: Fix[] = [];
    let lon = 6.82;
    let t = 0;
    for (let i = 0; i < 36; i++, t += 5000) f.push({ t, lon: (lon += (1.4 * 5) / 70_000), lat: 50.94, acc: 5 });
    for (let i = 0; i < 12; i++, t += 5000) f.push({ t, lon, lat: 50.94, acc: 5 });
    const autoStart = t;
    for (let i = 0; i < 36; i++, t += 5000) f.push({ t, lon: (lon += (14 * 5) / 70_000), lat: 50.94, acc: 5 });
    const auto = folgenDerArt(f, [], "gefahren");
    expect(auto).toHaveLength(1);
    // It may begin at the last point of the halt before it (pause, geofence).
    expect(auto[0]![0]!.t).toBeGreaterThanOrEqual(autoStart - 60_000);
    expect(auto[0]!.length).toBeGreaterThan(30);
  });
});

describe("Start nach einer Pause (Geofence, Michi 24.11.2026)", () => {
  it("starts the run at the last point before the pause, so the gap can be traced", () => {
    const f: Fix[] = [];
    let t = 0;
    // Parked: a few points without movement, then 4.5 minutes nothing, then driving 200 m further on.
    for (let i = 0; i < 6; i++, t += 10_000) f.push({ t, lon: 6.9325, lat: 50.9345, acc: 10 });
    const parkplatz = f.at(-1)!;
    t += 270_000;
    let lat = 50.9364;
    for (let i = 0; i < 20; i++, t += 10_000) f.push({ t, lon: 6.9328 - i * 0.0015, lat, acc: 8, speed: 11, motion: ["automotive"] });
    lat += 0;
    const auto = folgenDerArt(f, [], "gefahren");
    expect(auto).toHaveLength(1);
    expect(auto[0]![0]).toEqual(parkplatz);
  });

  it("does not reach back more than 10 minutes", () => {
    const f: Fix[] = [{ t: 0, lon: 6.9325, lat: 50.9345, acc: 10 }];
    for (let i = 0; i < 20; i++) f.push({ t: 700_000 + i * 10_000, lon: 6.9328 - i * 0.0015, lat: 50.9364, acc: 8, speed: 11, motion: ["automotive"] });
    expect(folgenDerArt(f, [], "gefahren")[0]![0]!.t).toBe(700_000);
  });
});

describe("Auto ab Mitte 30 (Michi, 29.11.2026)", () => {
  it("a city drive with sparse points touching 38 km/h now and then is a car", () => {
    // Every 11 s, mostly 20–30 km/h, three times 38 km/h.
    const kmh = [26, 38, 38, 19, 39, 18, 31, 30, 13, 27, 20];
    const out: Fix[] = [];
    let m = 0;
    kmh.forEach((v, i) => {
      m += (v / 3.6) * 11;
      out.push({ t: i * 11_000, lon: 6.83, lat: 50.94 + m * M_LAT, acc: 5 });
    });
    expect(arten(out)).toEqual(["gefahren"]);
  });

  it("a walk with one old cached position at the end stays on foot", () => {
    const geh = strecke(0, 0, 5, 120, 10);
    const sprung: Fix = { t: 121_000, lon: 6.83, lat: 50.94 + (5 / 3.6) * 120 * M_LAT + 16 * M_LAT, acc: 7 };
    expect(arten([...geh, sprung])).toEqual(["aktiv"]);
  });
});

describe("Auto: mittleres Tempo", () => {
  it("half the time 29 km/h is a car, the cargo e-bike at 24 km/h is not", () => {
    expect(arten(strecke(0, 0, 29, 120, 10))).toEqual(["gefahren"]);
    expect(arten(strecke(0, 0, 24, 600, 10, ["automotive"]))).toEqual(["aktiv"]);
  });
});

describe("Auto auch bei seltenen Punkten (Belastungstest 05.12.2026)", () => {
  // A city drive: points every 20 s, on average 28 km/h (stops at lights); the phone measured
  // 38–45 km/h at some points. The cargo e-bike: also every 20 s, the phone never above 27 km/h.
  const fahrt = (spitze: number, schnitt: number): Fix[] =>
    strecke(0, 0, schnitt, 600, 20).map((f, i) => ({ ...f, speed: (i % 4 === 1 ? spitze : schnitt * 0.8) / 3.6 }));

  it("a city drive with sparse points stays a car ride (the phone's speed counts)", () => {
    expect(arten(fahrt(42, 26))).toEqual(["gefahren"]);
  });

  it("the cargo e-bike with sparse points stays a bike", () => {
    expect(arten(fahrt(27, 22))).toEqual(["aktiv"]);
  });
});

describe("Wer mit dem Auto wegfährt, kam mit dem Auto (Michi, 05.12.2026: Kita 2.12.)", () => {
  // Stop and go to the Kita (20 s fast, 20 s slow, about the given peak), 20 minutes there, then on
  // clearly by car (70 km/h).
  const hin = (spitze: number): Fix[] => {
    const out: Fix[] = [];
    let m = 0;
    for (let s = 0; s <= 300; s += 10) {
      const kmh = Math.floor(s / 20) % 2 === 0 ? spitze : spitze * 0.6;
      out.push({ t: s * 1000, lon: 6.83, lat: 50.94 + m * M_LAT, acc: 8, speed: kmh / 3.6 });
      m += (kmh / 3.6) * 10;
    }
    return out;
  };
  const ende = (spitze: number) => {
    let m = 0;
    for (let s = 0; s < 300; s += 10) m += ((Math.floor(s / 20) % 2 === 0 ? spitze : spitze * 0.6) / 3.6) * 10;
    return m;
  };
  const dort = (kmh: number) => halt(301_000, ende(kmh), 1200);
  const weg = (kmh: number) => strecke(1_502_000, ende(kmh), 70, 300, 10).map((f) => ({ ...f, speed: 70 / 3.6 }));

  it("a borderline drive (peaks 32 km/h) that ends where a clear car ride starts is a car ride", () => {
    expect(arten([...hin(32), ...dort(32), ...weg(32)])).toEqual(["gefahren", "gefahren"]);
  });

  it("the cargo e-bike (peaks 25 km/h) before a car ride stays a bike", () => {
    expect(arten([...hin(25), ...dort(25), ...weg(25)])).toEqual(["aktiv", "gefahren"]);
  });

  it("a borderline ride on its own stays a bike", () => {
    expect(arten(hin(32))).toEqual(["aktiv"]);
  });
});

describe("autoKorrekturen: Auto-Zusammenhang über Weggrenzen (Belastungstest 05.12.2026: Funklöcher)", () => {
  const kurz = (art: "aktiv" | "gefahren", grenz: boolean, von: number, bis: number, a: number, b: number, korrigiert = false): LegKurz => ({
    art, grenz, von: von * 60_000, bis: bis * 60_000, a: [6.83, 50.94 + a * M_LAT], b: [6.83, 50.94 + b * M_LAT], ...(korrigiert ? { korrigiert } : {}),
  });

  it("a borderline ride in one way, a clear car ride starting there in the next way: car", () => {
    const r = autoKorrekturen([
      { id: "w1", legs: [kurz("aktiv", true, 0, 10, 0, 3000)] },
      { id: "w2", legs: [kurz("gefahren", false, 30, 40, 3050, 9000)] },
    ]);
    expect(r.get("w1")).toEqual([{ von: 0, bis: 600_000, art: "gefahren" }]);
    expect(r.has("w2")).toBe(false);
  });

  it("follows a chain, but not across a long gap, a far place, a slow ride or Michi's correction", () => {
    const r = autoKorrekturen([
      { id: "a", legs: [kurz("aktiv", true, 0, 10, 0, 3000)] },
      { id: "b", legs: [kurz("aktiv", true, 20, 30, 3000, 6000)] },
      { id: "c", legs: [kurz("gefahren", false, 40, 50, 6000, 9000)] },
      { id: "fern", legs: [kurz("aktiv", true, 51, 55, 9500, 12000)] },
      { id: "langsam", legs: [kurz("aktiv", false, 51, 55, 9000, 10000)] },
      { id: "spaet", legs: [kurz("aktiv", true, 300, 310, 9000, 11000)] },
      { id: "selbst", legs: [kurz("aktiv", true, 51, 55, 9000, 10000, true)] },
    ]);
    expect([...r.keys()].sort()).toEqual(["a", "b"]);
  });

  it("alleFahrten: every car ride of the whole way is fixed, so leaving out the points at home cannot turn it into a bike ride", () => {
    const r = autoKorrekturen(
      [
        { id: "w1", legs: [kurz("aktiv", true, 0, 10, 0, 3000)] },
        { id: "w2", legs: [kurz("gefahren", false, 30, 40, 3050, 9000), kurz("aktiv", false, 50, 60, 9000, 10000)] },
        { id: "w3", legs: [kurz("gefahren", false, 100, 110, 0, 5000, true)] },
      ],
      true,
    );
    expect(r.get("w1")).toEqual([{ von: 0, bis: 600_000, art: "gefahren" }]);
    expect(r.get("w2")).toEqual([{ von: 1_800_000, bis: 2_400_000, art: "gefahren" }]);
    expect(r.has("w3")).toBe(false);
  });
});
