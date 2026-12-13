import { describe, expect, it } from "vitest";
import type { LonLat } from "./geo";
import { eineLinieJeStrasse, fahrbahnenErgaenzen } from "./linien";
import type { Piece } from "./pieces";

// About 1 m per 0.0000142719° of longitude and 0.0000089932° of latitude at 50.94° N.
const LON_M = 0.0000142719;
const LAT_M = 1 / 111_195;
const at = (ostM: number, nordM = 0): LonLat => [6.83 + ostM * LON_M, 50.94 + nordM * LAT_M];
/** A 25 m piece running east, `nordM` north of the reference line. */
function stueck(id: string, nordM: number, kind: Piece["kind"] = "street", weight = 1, ostM = 0): Piece {
  const a = at(ostM, nordM);
  const b = at(ostM + 25, nordM);
  return { id, kind, weight, lengthM: 25, coords: [a, b], mid: at(ostM + 12.5, nordM) };
}
const ids = (l: readonly Piece[]) => l.map((p) => p.id).sort();

describe("eineLinieJeStrasse", () => {
  it("draws a sidewalk beside a yellow street not as a second line", () => {
    const r = eineLinieJeStrasse([stueck("strasse", 0), stueck("gehweg", 6, "path")], []);
    expect(ids(r.gelb)).toEqual(["strasse"]);
  });

  it("keeps a path that has no yellow street beside it (park, Schleichweg)", () => {
    const park = [0, 25, 50, 75].map((x) => stueck(`parkweg${x}`, 60, "path", 1, x));
    const r = eineLinieJeStrasse([stueck("strasse", 0), ...park], []);
    expect(ids(r.gelb)).toEqual(["parkweg0", "parkweg25", "parkweg50", "parkweg75", "strasse"]);
  });

  it("draws both yellow carriageways (Michi, 29.11.2026)", () => {
    const r = eineLinieJeStrasse([stueck("nord", 12, "street", 0.5), stueck("sued", -12, "street", 0.5)], []);
    expect(ids(r.gelb)).toEqual(["nord", "sued"]);
  });

  it("draws no pen line beside either yellow carriageway", () => {
    const r = eineLinieJeStrasse([stueck("nord", 12, "street", 0.5), stueck("sued", -12, "street", 0.5)], [stueck("rot", -14, "street", 0.5)]);
    expect(r.rot).toEqual([]);
  });

  it("draws a single carriageway when only one is yellow", () => {
    const r = eineLinieJeStrasse([stueck("nord", 12, "street", 0.5)], []);
    expect(ids(r.gelb)).toEqual(["nord"]);
  });

  it("keeps two separate streets next to each other (house rows between)", () => {
    const r = eineLinieJeStrasse([stueck("a", 0), stueck("b", 45)], []);
    expect(ids(r.gelb)).toEqual(["a", "b"]);
  });

  it("keeps a crossing street and a street that just continues", () => {
    const quer: Piece = { id: "quer", kind: "street", weight: 1, lengthM: 25, coords: [at(12.5, -12), at(12.5, 13)], mid: at(12.5, 0.5) };
    const r = eineLinieJeStrasse([stueck("a", 0), stueck("weiter", 0, "street", 1, 25), quer], []);
    expect(ids(r.gelb)).toEqual(["a", "quer", "weiter"]);
  });

  it("draws no red pen line right beside yellow", () => {
    const r = eineLinieJeStrasse([stueck("gelb", 0)], [stueck("rot-daneben", 8, "drive"), stueck("rot-woanders", 80, "drive"), stueck("rot-woanders2", 80, "drive", 1, 25)]);
    expect(ids(r.rot)).toEqual(["rot-woanders", "rot-woanders2"]);
  });

  it("only leaves out what is drawn; the input stays as it is", () => {
    const gelb = [stueck("strasse", 0), stueck("gehweg", 6, "path")];
    eineLinieJeStrasse(gelb, []);
    expect(gelb).toHaveLength(2);
  });
});

describe("fahrbahnenErgaenzen", () => {
  it("counts the other carriageway when one was walked (Aachener Straße with tram in between)", () => {
    const alle = [stueck("nord", 15, "street", 0.5), stueck("sued", -15, "street", 0.5)];
    expect([...fahrbahnenErgaenzen(alle, new Set(["nord"]))]).toEqual(["sued"]);
  });

  it("not a street with another name running beside it (Michi, 11.12.2026, Freising: Moltkestraße next to the Wiesenthalstraße)", () => {
    const alle = [stueck("wiesenthal", 10, "street", 0.5), stueck("moltke", -10, "street", 0.5), stueck("ohne-name", -10, "street", 0.5, 25)];
    const namen: Record<string, string | null> = { wiesenthal: "Wiesenthalstraße", moltke: "Moltkestraße", "ohne-name": null };
    const gesehen = new Set(["wiesenthal", "w2"]);
    alle.push(stueck("w2", 10, "street", 0.5, 25));
    namen.w2 = "Wiesenthalstraße";
    expect([...fahrbahnenErgaenzen(alle, gesehen, {}, (p) => namen[p.id] ?? null)]).toEqual(["ohne-name"]);
    expect([...fahrbahnenErgaenzen(alle, gesehen, {}, (p) => (p.id === "moltke" ? "Wiesenthalstraße" : namen[p.id] ?? null))].sort()).toEqual(["moltke", "ohne-name"]);
  });

  it("does not add a separate street next to it, nor a single street", () => {
    const alle = [stueck("nord", 15, "street", 0.5), stueck("nachbar", 60, "street", 1), stueck("parallel", -15, "street", 1)];
    expect([...fahrbahnenErgaenzen(alle, new Set(["nord"]))]).toEqual([]);
  });

  it("only beside what was walked, not further along the street", () => {
    const alle = [stueck("nord", 15, "street", 0.5), stueck("sued-weiter", -15, "street", 0.5, 60)];
    expect([...fahrbahnenErgaenzen(alle, new Set(["nord"]))]).toEqual([]);
  });
});

/** A piece from (ostM, nordM) to (ostM2, nordM2). */
function linie(id: string, von: [number, number], bis: [number, number], kind: Piece["kind"] = "street", weight = 1): Piece {
  const a = at(von[0], von[1]);
  const b = at(bis[0], bis[1]);
  const lengthM = Math.hypot(bis[0] - von[0], bis[1] - von[1]);
  return { id, kind, weight, lengthM, coords: [a, b], mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
}
/** A straight yellow street east, 100 m in four pieces. */
const hauptstrasse = () => [0, 25, 50, 75].map((x) => linie(`h${x}`, [x, 0], [x + 25, 0]));

describe("eineLinieJeStrasse: Stummel", () => {
  it("does not draw a short path stub hanging off the line (end of a crossing, sidewalk bit)", () => {
    const r = eineLinieJeStrasse([...hauptstrasse(), linie("stummel", [50, 0], [50, 20], "path")], []);
    expect(ids(r.gelb)).not.toContain("stummel");
    expect(r.gelb).toHaveLength(4);
  });

  it("does not draw a short street stub either (turning link at a junction)", () => {
    const r = eineLinieJeStrasse([...hauptstrasse(), linie("abbieger", [25, 0], [40, -15])], []);
    expect(ids(r.gelb)).not.toContain("abbieger");
  });

  it("removes a stub made of two short pieces as a whole", () => {
    const r = eineLinieJeStrasse([...hauptstrasse(), linie("s1", [50, 0], [50, 10], "path"), linie("s2", [50, 10], [60, 15], "path")], []);
    expect(ids(r.gelb)).toEqual(["h0", "h25", "h50", "h75"]);
  });

  it("keeps a side street that was really walked into (longer than 30 m)", () => {
    const r = eineLinieJeStrasse([...hauptstrasse(), linie("q1", [50, 0], [50, 25]), linie("q2", [50, 25], [50, 50])], []);
    expect(ids(r.gelb)).toContain("q1");
    expect(ids(r.gelb)).toContain("q2");
  });

  it("keeps the ends of the main line, a short street on its own and a long park path", () => {
    const park = [0, 30, 60, 90].map((x) => linie(`park${x}`, [x, 300], [x + 30, 300], "path"));
    const r = eineLinieJeStrasse([...hauptstrasse(), linie("gasse", [0, 200], [20, 200]), ...park], []);
    expect(r.gelb).toHaveLength(9);
  });

  it("does not draw short path bits on their own (Michi, 29.11.2026: Gut Clarenhof)", () => {
    const bits = [linie("b1", [0, 300], [30, 300], "path"), linie("b2", [30, 300], [60, 302], "path"), linie("allein", [0, 400], [20, 400], "path")];
    const r = eineLinieJeStrasse([...hauptstrasse(), ...bits], []);
    expect(ids(r.gelb)).toEqual(["h0", "h25", "h50", "h75"]);
  });

  it("does not draw a path branching off for less than 60 m (Michi, 29.11.2026: Aachener Straße)", () => {
    const ast = [linie("a1", [50, 0], [50, 25], "path"), linie("a2", [50, 25], [70, 40], "path")];
    const r = eineLinieJeStrasse([...hauptstrasse(), ...ast], []);
    expect(ids(r.gelb)).toEqual(["h0", "h25", "h50", "h75"]);
  });

  it("keeps a short piece between two lines (both ends attached)", () => {
    const zweite = [0, 25, 50, 75].map((x) => linie(`n${x}`, [x, 60], [x + 25, 60]));
    const r = eineLinieJeStrasse([...hauptstrasse(), ...zweite, linie("verbindung", [50, 0], [50, 60], "path")], []);
    expect(ids(r.gelb)).toContain("verbindung");
  });

  it("treats ends less than 2 m apart as one point (pieces cut at a tile edge)", () => {
    const r = eineLinieJeStrasse([...hauptstrasse(), linie("weiter", [100.8, 0.3], [120, 0]), linie("stummel", [50, 0], [50, 20], "path")], []);
    expect(ids(r.gelb)).toContain("weiter");
    expect(ids(r.gelb)).not.toContain("stummel");
  });

  it("does not draw a short loop that leaves the line and comes back (turning loop, U-turn link)", () => {
    const schlaufe = [linie("l1", [50, 0], [52, -10]), linie("l2", [52, -10], [58, -10]), linie("l3", [58, -10], [60, 0])];
    const r = eineLinieJeStrasse([...hauptstrasse(), linie("h50a", [50, 0], [60, 0]), ...schlaufe].filter((p) => p.id !== "h50").concat([linie("h60", [60, 0], [75, 0])]), []);
    expect(ids(r.gelb).filter((i) => i.startsWith("l"))).toEqual([]);
  });

  it("keeps a short straight link between two separate streets", () => {
    const zweite = [0, 25, 50, 75].map((x) => linie(`n${x}`, [x, 25], [x + 25, 25]));
    const r = eineLinieJeStrasse([...hauptstrasse(), ...zweite, linie("gasse", [50, 0], [50, 25], "path")], []);
    expect(ids(r.gelb)).toContain("gasse");
  });

  it("does not draw the V of a junction running down to the hidden other carriageway", () => {
    // Ends 25 m apart on the line, tip 14 m south: 2 × 18.9 m.
    const v = [linie("v1", [62.5, 0], [50, -14]), linie("v2", [50, -14], [37.5, 0])];
    const linieMitPunkten = [linie("a", [0, 0], [37.5, 0]), linie("b", [37.5, 0], [62.5, 0]), linie("c", [62.5, 0], [100, 0])];
    const r = eineLinieJeStrasse([...linieMitPunkten, ...v], []);
    expect(ids(r.gelb)).toEqual(["a", "b", "c"]);
  });

  it("keeps a real side loop that is long (a walked U-shaped street)", () => {
    const u = [linie("u1", [25, 0], [25, 40]), linie("u2", [25, 40], [50, 40]), linie("u3", [50, 40], [50, 0])];
    const r = eineLinieJeStrasse([...hauptstrasse(), ...u], []);
    expect(ids(r.gelb).filter((i) => i.startsWith("u"))).toEqual(["u1", "u2", "u3"]);
  });

  it("does not draw a turning link that starts in the middle of a piece and ends at the hidden other carriageway", () => {
    const haken = [linie("k1", [37, 0], [40, -10]), linie("k2", [40, -10], [35, -17]), linie("k3", [35, -17], [30, -17])];
    const r = eineLinieJeStrasse([...hauptstrasse(), ...haken], []);
    expect(ids(r.gelb)).toEqual(["h0", "h25", "h50", "h75"]);
  });

  it("hides a sidewalk piece beside the street even with a small jog in it", () => {
    // Start to end runs at about 28°, the longest part along the street.
    const knick: Piece = { id: "gehweg", kind: "path", weight: 1, lengthM: 20, coords: [at(30, 9), at(40, 9), at(40, 2), at(43, 2)], mid: at(40, 5.5) };
    const r = eineLinieJeStrasse([...hauptstrasse(), knick], []);
    expect(ids(r.gelb)).not.toContain("gehweg");
  });
});

describe("eineLinieJeStrasse: zweite Fahrbahn nur neben der ersten (Michi, 01.12.2026: Moltkestraße)", () => {
  // Cross street east–west at y = 0; a north–south street with two carriageways (x = ±7) south of
  // it, and on both sides a 21 m stub north of the crossing.
  const quer = [linie("q-west", [-60, 0], [-7, 0]), linie("q-mitte", [-7, 0], [7, 0]), linie("q-ost", [7, 0], [60, 0])];
  const sued = [-75, -50, -25].flatMap((y) => [linie(`w${y}`, [-7, y], [-7, y + 25], "street", 0.5), linie(`o${y}`, [7, y], [7, y + 25], "street", 0.5)]);
  const stummel = [linie("w-nord", [-7, 0], [-7, 21], "street", 0.5), linie("o-nord", [7, 0], [7, 21], "street", 0.5)];

  it("draws both carriageways where the street was walked, but no stub of the second one", () => {
    const r = ids(eineLinieJeStrasse([...quer, ...sued, ...stummel], []).gelb);
    expect(r).toContain("w-50");
    expect(r).toContain("o-50");
    expect(r).not.toContain("w-nord");
    expect(r).not.toContain("o-nord");
  });
});

describe("eineLinieJeStrasse: Gelb und Kuli schließen aneinander an (Michi, 05.12.2026: Egelspfad)", () => {
  it("draws a short yellow piece between a yellow street and the pen line (no stub)", () => {
    const kurz = linie("kurz", [50, 0], [50, 16]);
    const rot = [linie("r1", [50, 16], [50, 40]), linie("r2", [50, 40], [50, 65])];
    const r = eineLinieJeStrasse([...hauptstrasse(), kurz], rot);
    expect(ids(r.gelb)).toContain("kurz");
    expect(ids(r.rot)).toEqual(["r1", "r2"]);
  });

  it("but a stub of one carriageway not when the pen line comes from another, later way (Michi, 11.12.2026: Moltkestraße)", () => {
    const kurz = linie("kurz", [50, 0], [50, 16], "street", 0.5);
    const rot = [linie("r1", [50, 16], [50, 40], "street", 0.5), linie("r2", [50, 40], [50, 65], "street", 0.5)];
    const weg = (p: { id: string }) => (p.id.startsWith("r") ? 2 : 1);
    expect(ids(eineLinieJeStrasse([...hauptstrasse(), kurz], rot, {}, (g, k) => weg(g) === weg(k)).gelb)).not.toContain("kurz");
    expect(ids(eineLinieJeStrasse([...hauptstrasse(), kurz], rot, {}, () => true).gelb)).toContain("kurz");
  });

  it("draws that stub as pen line instead, so the pen line reaches the junction without a gap", () => {
    const kurz = linie("kurz", [50, 0], [50, 16], "street", 0.5);
    const rot = [linie("r1", [50, 16], [50, 40], "street", 0.5), linie("r2", [50, 40], [50, 65], "street", 0.5)];
    const weg = (p: { id: string }) => (p.id.startsWith("r") ? 2 : 1);
    expect(ids(eineLinieJeStrasse([...hauptstrasse(), kurz], rot, {}, (g, k) => weg(g) === weg(k)).rot)).toContain("kurz");
    expect(ids(eineLinieJeStrasse([...hauptstrasse(), kurz], rot, {}, () => true).rot)).not.toContain("kurz");
    // With the other carriageway beside it: one pen line (the western one), reaching the junction.
    const gegen = linie("gegen", [62, 0], [62, 16], "street", 0.5);
    const gegenRot = [linie("g1", [62, 16], [62, 40], "street", 0.5)];
    const r = ids(eineLinieJeStrasse([...hauptstrasse(), kurz, gegen], [...rot, ...gegenRot], {}, (g, k) => weg(g) === weg(k)).rot);
    expect(r).toContain("kurz");
    expect(r).not.toContain("gegen");
    expect(r).not.toContain("g1");
  });
});

describe("eineLinieJeStrasse: Kuli-Linie bis zur Kreuzung (Michi, 13.12.2026: Moltkestraße)", () => {
  it("draws the hidden bit of the eastern carriageway between the pen line and the junction as pen line", () => {
    // Western carriageway stub yellow (walked), eastern one too; only the eastern one has a pen line north of it.
    const west = linie("west", [50, 0], [50, 16], "street", 0.5);
    const ost = linie("ost", [62, 0], [62, 16], "street", 0.5);
    const rot = [linie("r1", [62, 16], [62, 40], "street", 0.5), linie("r2", [62, 40], [62, 65], "street", 0.5)];
    // The main street with nodes where the carriageways meet it (as in the map data).
    const haupt = [linie("h0", [0, 0], [50, 0]), linie("h50", [50, 0], [62, 0]), linie("h62", [62, 0], [100, 0])];
    const r = eineLinieJeStrasse([...haupt, west, ost], rot, {}, () => false);
    expect(ids(r.rot)).toContain("ost");
    expect(ids(r.rot)).not.toContain("west");
  });
});

describe("eineLinieJeStrasse: eine Kuli-Linie je Straße (Michi, 12.12.2026: Doppellinien in Freising)", () => {
  const nord = [0, 25, 50, 75].map((x) => stueck(`n${x}`, 12, "street", 0.5, x));
  const sued = [0, 25, 50, 75].map((x) => stueck(`s${x}`, -12, "street", 0.5, x));

  it("draws only one of two driven carriageways", () => {
    expect(ids(eineLinieJeStrasse([], [...nord, ...sued]).rot)).toEqual(ids(nord));
  });

  it("draws no driven path beside a driven street (cycleway beside the road)", () => {
    const radweg = [0, 25, 50, 75].map((x) => stueck(`rad${x}`, 8, "path", 1, x));
    const strasse = [0, 25, 50, 75].map((x) => stueck(`str${x}`, 0, "street", 1, x));
    expect(ids(eineLinieJeStrasse([], [...strasse, ...radweg]).rot)).toEqual(ids(strasse));
  });

  it("keeps the other carriageway where the line moves over to it (no gap)", () => {
    const weiterSued = [100, 125].map((x) => stueck(`s${x}`, -12, "street", 0.5, x));
    expect(ids(eineLinieJeStrasse([], [...nord, ...sued, ...weiterSued]).rot)).toEqual(ids([...nord, ...sued, ...weiterSued]));
  });

  it("keeps yellow on both carriageways", () => {
    expect(ids(eineLinieJeStrasse([...nord, ...sued], []).gelb)).toEqual(ids([...nord, ...sued]));
  });
});

describe("eineLinieJeStrasse: einzelne Kuli-Schnipsel (Michi, 11.12.2026: Grottenau in Freising)", () => {
  it("leaves out a short pen line bit that touches nothing drawn", () => {
    const schnipsel = linie("schnipsel", [50, 60], [50, 84]);
    expect(ids(eineLinieJeStrasse(hauptstrasse(), [schnipsel]).rot)).not.toContain("schnipsel");
  });

  it("keeps a short pen line bit at a yellow line, and a longer one on its own", () => {
    const dran = linie("dran", [50, 0], [50, 24]);
    const lang = [linie("l1", [50, 60], [50, 90]), linie("l2", [50, 90], [50, 120])];
    expect(ids(eineLinieJeStrasse(hauptstrasse(), [dran, ...lang]).rot)).toEqual(expect.arrayContaining(["dran", "l1", "l2"]));
  });
});

describe("eineLinieJeStrasse: Querstück über zwei Fahrbahnen (Michi, 05.12.2026: Moltkestraße/Aachener Straße)", () => {
  // Two carriageways east–west at y = +12 and y = -12; a side street crosses them (x = 50).
  const nord = [0, 25, 50, 75].map((x) => linie(`n${x}`, [x, 12], [x + 25, 12], "street", 0.5));
  const sued = [0, 25, 50, 75].map((x) => linie(`s${x}`, [x, -12], [x + 25, -12], "street", 0.5));
  // Walked: north of the street and across it, the side street south of it was not walked.
  const quer = [linie("q-nord", [50, 12], [50, 60]), linie("q-mitte", [50, 12], [50, -12])];

  it("draws the crossing piece between the two drawn carriageways", () => {
    expect(ids(eineLinieJeStrasse([...nord, ...sued, ...quer], []).gelb)).toContain("q-mitte");
  });

  it("still leaves out a diagonal turning link between them", () => {
    const abbieger = linie("abbieger", [30, 12], [45, -12]);
    expect(ids(eineLinieJeStrasse([...nord, ...sued, ...quer, abbieger], []).gelb)).not.toContain("abbieger");
  });
});

describe("eineLinieJeStrasse: stabil bei seltenen Formen (Belastungstest 05.12.2026)", () => {
  it("does not crash on a piece whose two ends are the same point (a small loop)", () => {
    const schleife: Piece = { id: "schleife", kind: "street", weight: 1, lengthM: 40, coords: [at(100, 0), at(110, 15), at(120, 0), at(100, 0)], mid: at(110, 15) };
    const fuer: Piece = { ...schleife, coords: [at(200, 50), at(210, 65), at(220, 50), at(200, 50)], mid: at(210, 65) };
    expect(() => eineLinieJeStrasse([...hauptstrasse(), schleife, linie("weiter", [100, 0], [100, -30]), fuer], [])).not.toThrow();
  });
});
