import { describe, expect, it } from "vitest";
import { eckenSchliessen, lueckenSchliessen, lueckenZwischenWegen, sackgassenGesehen, stummelEntfernen } from "./luecken";
import type { Piece } from "./pieces";

const M = 1 / 111_195;
const stueck = (id: string, von: number, bis: number, kind: Piece["kind"] = "street"): Piece => ({
  id,
  kind,
  weight: 1,
  lengthM: bis - von,
  coords: [[6.83, 50.94 + von * M], [6.83, 50.94 + bis * M]],
  mid: [6.83, 50.94 + ((von + bis) / 2) * M],
});

describe("lueckenSchliessen", () => {
  const a = stueck("a", 0, 80);
  const kurz = stueck("kurz", 80, 110);
  const b = stueck("b", 110, 200);

  it("fills a short piece between two walked ones", () => {
    expect([...lueckenSchliessen([a, kurz, b], new Set(["a", "b"]))]).toEqual(["kurz"]);
  });

  it("leaves a gap open when only one side was walked", () => {
    expect(lueckenSchliessen([a, kurz, b], new Set(["a"])).size).toBe(0);
  });

  it("leaves long pieces open", () => {
    const lang = stueck("lang", 80, 180);
    const c = stueck("c", 180, 260);
    expect(lueckenSchliessen([a, lang, c], new Set(["a", "c"])).size).toBe(0);
  });

  it("closes a gap of two short pieces", () => {
    const k1 = stueck("k1", 80, 100);
    const k2 = stueck("k2", 100, 120);
    const c = stueck("c", 120, 200);
    expect([...lueckenSchliessen([a, k1, k2, c], new Set(["a", "c"]))].sort()).toEqual(["k1", "k2"]);
  });

  it("never fills motorways", () => {
    expect(lueckenSchliessen([a, stueck("ab", 80, 110, "drive"), b], new Set(["a", "b"])).size).toBe(0);
  });
});

describe("eckenSchliessen", () => {
  const a = stueck("a", 0, 80);
  const ecke = stueck("ecke", 80, 105);
  const fix = (m: number, acc = 5) => ({ lon: 6.83, lat: 50.94 + m * M, acc });

  it("counts a corner piece next to yellow with a point near its middle", () => {
    expect([...eckenSchliessen([a, ecke], new Set(["a"]), [fix(93)])]).toEqual(["ecke"]);
  });

  it("not without a point near the middle (just crossing at the junction)", () => {
    expect(eckenSchliessen([a, ecke], new Set(["a"]), [fix(80)]).size).toBe(0);
  });

  it("not when the piece does not join anything yellow", () => {
    expect(eckenSchliessen([a, ecke], new Set(), [fix(93)]).size).toBe(0);
  });

  it("not with an inaccurate point", () => {
    expect(eckenSchliessen([a, ecke], new Set(["a"]), [fix(93, 30)]).size).toBe(0);
  });
});


describe("stummelEntfernen (Michi, 25.11.2026: kleine Kreuze und Stummel an Kreuzungen)", () => {
  // A walked street along the north axis (0 to 200 m) and a side street crossing it at 100 m.
  const OST = 1 / 70_000;
  const quer = (id: string, von: number, bis: number): Piece => ({
    id,
    kind: "street",
    weight: 1,
    lengthM: Math.abs(bis - von),
    coords: [[6.83 + von * OST, 50.94 + 100 * M], [6.83 + bis * OST, 50.94 + 100 * M]],
    mid: [6.83 + ((von + bis) / 2) * OST, 50.94 + 100 * M],
  });
  const a = stueck("a", 0, 100);
  const b = stueck("b", 100, 200);
  const stummel = quer("stummel", 0, 20);
  const fix = (nord: number, ost = 0) => ({ lat: 50.94 + nord * M, lon: 6.83 + ost * OST, t: 0 });
  const entlang = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200].map((n) => fix(n));

  it("takes out a short side piece you only passed at the crossing", () => {
    expect([...stummelEntfernen([a, b, stummel], new Set(["a", "b", "stummel"]), entlang)]).toEqual(["stummel"]);
  });

  it("keeps it when you went to its end", () => {
    expect(stummelEntfernen([a, b, stummel], new Set(["a", "b", "stummel"]), [...entlang, fix(100, 18)]).size).toBe(0);
  });

  it("keeps short pieces inside a walked street (both ends joined)", () => {
    const kurz = stueck("kurz", 100, 115);
    const weiter = stueck("weiter", 115, 200);
    expect(stummelEntfernen([a, kurz, weiter], new Set(["a", "kurz", "weiter"]), entlang).size).toBe(0);
  });

  it("keeps longer pieces", () => {
    const lang = quer("lang", 0, 60);
    expect(stummelEntfernen([a, b, lang], new Set(["a", "b", "lang"]), entlang).size).toBe(0);
  });

  it("also takes out a short piece standing alone far from any point", () => {
    const allein = quer("allein", 300, 320);
    expect([...stummelEntfernen([a, b, allein], new Set(["a", "b", "allein"]), entlang)]).toEqual(["allein"]);
  });
});

describe("stummelEntfernen an Ecken (26.11.2026: Lücken an Moltke-/Brauweilerstraße)", () => {
  const OST = 1 / 70_000;
  const quer = (id: string, von: number, bis: number, nord = 100): Piece => ({
    id,
    kind: "street",
    weight: 1,
    lengthM: Math.abs(bis - von),
    coords: [[6.83 + von * OST, 50.94 + nord * M], [6.83 + bis * OST, 50.94 + nord * M]],
    mid: [6.83 + ((von + bis) / 2) * OST, 50.94 + nord * M],
  });
  const fix = (nord: number, ost = 0) => ({ lat: 50.94 + nord * M, lon: 6.83 + ost * OST, t: 0 });

  it("keeps the corner piece that sticks out a few meters past the crossing, when its street goes on in yellow", () => {
    // Walked north on a (0–100 m), then turned east at 100 m. The east street's first piece runs
    // from -10 m (sticking out west past the crossing) to 15 m, then the next one goes on.
    const a = stueck("a", 0, 100);
    const ecke = quer("ecke", -10, 15);
    const weiter = quer("weiter", 15, 40);
    const fixes = [0, 25, 50, 75].map((n) => fix(n)).concat([fix(100, 20), fix(100, 40)]);
    expect(stummelEntfernen([a, ecke, weiter], new Set(["a", "ecke", "weiter"]), fixes).size).toBe(0);
  });

  it("keeps the last piece of a walked run", () => {
    const a = stueck("a", 0, 25);
    const b = stueck("b", 25, 50);
    const fixes = [0, 10, 20, 30].map((n) => fix(n));
    expect(stummelEntfernen([a, b], new Set(["a", "b"]), fixes).size).toBe(0);
  });
});

describe("sackgassenGesehen (Michi, 29.11.2026: ganz kurze Sackgassen zählen beim Vorbeigehen)", () => {
  const OST = 1 / 70_000;
  const quer = (id: string, von: number, bis: number, nord = 100): Piece => ({
    id,
    kind: "street",
    weight: 1,
    lengthM: Math.abs(bis - von),
    coords: [[6.83 + von * OST, 50.94 + nord * M], [6.83 + bis * OST, 50.94 + nord * M]],
    mid: [6.83 + ((von + bis) / 2) * OST, 50.94 + nord * M],
  });
  const fix = (nord: number, ost = 0) => ({ lat: 50.94 + nord * M, lon: 6.83 + ost * OST, t: 0 });
  const a = stueck("a", 0, 100);
  const b = stueck("b", 100, 200);
  const vorbei = [0, 20, 40, 60, 80, 100, 120, 140].map((n) => fix(n));

  it("a dead end of 25 m counts when you pass its entrance", () => {
    expect([...sackgassenGesehen([a, b, quer("kurz", 0, 25)], new Set(["a", "b"]), vorbei)]).toEqual(["kurz"]);
  });

  it("a longer dead end (two pieces, 50 m) must be walked", () => {
    expect(sackgassenGesehen([a, b, quer("s1", 0, 25), quer("s2", 25, 50)], new Set(["a", "b"]), vorbei).size).toBe(0);
  });

  it("not when you did not pass the entrance", () => {
    const weit = [0, 20, 40].map((n) => fix(n));
    expect(sackgassenGesehen([a, b, quer("kurz", 0, 25)], new Set(["a", "b"]), weit).size).toBe(0);
  });

  it("not a short piece that leads on to another street (no dead end)", () => {
    const weiter = { ...stueck("weiter", 100, 200), id: "weiter", coords: [[6.83 + 25 * OST, 50.94 + 100 * M], [6.83 + 25 * OST, 50.94 + 200 * M]] as Piece["coords"] };
    expect(sackgassenGesehen([a, b, quer("kurz", 0, 25), weiter], new Set(["a", "b"]), vorbei).size).toBe(0);
  });

  it("also when a footpath branches off at its entrance (Michi, 29.11.2026: Schulstraße)", () => {
    const weg: Piece = { ...quer("weg", 0, -40), kind: "path" };
    expect([...sackgassenGesehen([a, b, quer("rest", 0, 18), weg], new Set(["a", "b"]), vorbei)]).toEqual(["rest"]);
  });

  it("but not when a path goes on from its far end", () => {
    const weg: Piece = { ...quer("weg", 18, 60), kind: "path" };
    expect(sackgassenGesehen([a, b, quer("rest", 0, 18), weg], new Set(["a", "b"]), vorbei).size).toBe(0);
  });
});

describe("lueckenZwischenWegen (Michi, 29.11.2026: Aachener Straße)", () => {
  const a = stueck("a", 0, 80);
  const kurz = stueck("kurz", 80, 105);
  const b = stueck("b", 105, 200);

  it("fills a short piece between pieces walked on different days, from the later day on", () => {
    const r = lueckenZwischenWegen([a, kurz, b], new Map([["a", 1000], ["b", 5000]]));
    expect([...r]).toEqual([["kurz", 5000]]);
  });

  it("leaves a dead end open", () => {
    expect(lueckenZwischenWegen([a, kurz], new Map([["a", 1000]])).size).toBe(0);
  });
});
