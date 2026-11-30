import { distanceM, DROHNE_TEMPO, freigabeZeiten, planeDrohne, segmentArten, standBei, type LonLat, type ReplayWeg } from "@streifzug/core";
import { MercatorCoordinate, type Map as MapLibreMap } from "maplibre-gl";
import { LEER, setzeDaten } from "./ebenen";
import { zeigeBox } from "./kamera";
import { tippSperren } from "./tippSperre";
import { box, nurAktiv, rueckblickAbspielen, spurBis, type Fenster, type RueckblickDaten, type RueckblickKontext } from "./rueckblick";

/**
 * Replay "Drohne" (Michi, 24.11.2026; the second variant next to the calm one in rueckblick.ts).
 * Since 25.11.2026 ("viel zu hektisch, eher ruhig drüber schweben, Straßen gut lesbar") the camera
 * hovers at one height (zoom 15) and mostly stands still: it only glides gently after the pen when
 * the pen leaves a calm zone in the middle. Car rides, left-out stretches and the way to the next
 * way are a calm flight (MapLibre flyTo) while the pen waits. Start: a look over the day, then down
 * to the start. Tap skips, holding plays three times as fast. With "Reduce motion" the calm variant
 * runs.
 */
const ZOOM = 15;
/** In the smaller Polaroid picture a little higher, so it shows enough around the pen. */
const ZOOM_POLAROID = 14.4;
/** Polaroid: three times as fast (Michi, 26.11.2026: "noch bissl schneller"), at most 15 s per picture, shorter look from above (Michi, 25.11.2026). */
const POLAROID_TEMPO = 3;
const POLAROID_DECKEL_MS = 15_000;
const POLAROID_UEBERBLICK_MS = 300;
/** On a very full day the pen goes faster; then the camera goes up a little (at most this much). */
const ZOOM_HOECHSTENS_HOEHER = 0.8;
/** A jump of the pen further than this (car ride, left-out stretch, next way) is a flight. */
const SPRUNG_M = 250;
const UEBERBLICK_MS = 1200;
const OBEN = 70;
/** Calm zone: the camera stands still while the pen is within this share of the free area. */
const RUHE = 0.2;
/** The pen stays at least this far (px) from the edge of the free area or the picture. */
const RAND_PX = 40;
/** Gliding after the pen (ms): high = calm. */
const GLEITEN_MS = 900;
const HALTEN_MS = 350;
const SCHNELL = 3;

const ruhig = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const flugDauer = (m: number) => (m < 1500 ? 1000 : m < 20_000 ? 1600 : 2400);

export function drohneAbspielen(karte: MapLibreMap, daten: RueckblickDaten, k: RueckblickKontext, fertig: () => void): () => void {
  if (ruhig()) return k.fenster ? standbild(karte, daten, k.fenster, k, fertig) : rueckblickAbspielen(karte, daten, k, fertig);
  // The map remembers a padding from earlier moves (the sheet); the camera here works without it.
  karte.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
  const bis = daten.bis ?? Infinity;
  const neu = k.entdeckt.filter((p) => (k.erstesMal.get(p.id) ?? 0) >= daten.seit && (k.erstesMal.get(p.id) ?? 0) < bis);
  const alt = k.entdeckt.filter((p) => (k.erstesMal.get(p.id) ?? 0) < daten.seit);
  const roh = daten.wege.filter((w) => w.coords.length > 1);
  const wege: ReplayWeg[] = roh.map((w) => ({ coords: w.coords, arten: segmentArten(w.coords, neu, w.gefahren) }));
  const plan = planeDrohne(wege, k.fenster ? { tempoFaktor: POLAROID_TEMPO, deckelMs: POLAROID_DECKEL_MS } : {});
  const freigabe = freigabeZeiten(nurAktiv(plan), wege, neu);
  const reihenfolge = [...neu].sort((a, b) => (freigabe.get(a.id) ?? Infinity) - (freigabe.get(b.id) ?? Infinity));
  // A very full day: new streets go faster than planned; the camera goes up a little so the pen
  // keeps a calm pace on the screen.
  const neuPlan = plan.abschnitte.filter((a) => a.art === "neu");
  const neuDauer = neuPlan.reduce((s, a) => s + a.dauer, 0);
  const neuNatuerlich = neuPlan.reduce((s, a) => s + ((a.bis - a.von) / (DROHNE_TEMPO.neu * (k.fenster ? POLAROID_TEMPO : 1))) * 1000, 0);
  const zoom = (k.fenster ? ZOOM_POLAROID : ZOOM) - Math.min(ZOOM_HOECHSTENS_HOEHER, Math.max(0, neuDauer > 0 ? Math.log2(neuNatuerlich / neuDauer) : 0));

  let aus = false;
  let bild = 0;
  const zeiten: number[] = [];
  const container = karte.getContainer();
  let tempo = 1;
  let halten = 0;
  let gehalten = false;
  let gedrueckt = false;
  const ziehenWar = karte.dragPan.isEnabled();
  karte.dragPan.disable();

  const aufraeumen = () => {
    cancelAnimationFrame(bild);
    zeiten.forEach((z) => window.clearTimeout(z));
    window.clearTimeout(halten);
    container.removeEventListener("pointerdown", runter, true);
    container.removeEventListener("pointerup", hoch, true);
    container.removeEventListener("pointercancel", hoch, true);
    if (ziehenWar) karte.dragPan.enable();
    tippSperren();
    karte.stop();
    setzeDaten(karte, "rb", LEER);
    setzeDaten(karte, "rb-kopf", LEER);
  };
  const stopp = () => {
    if (aus) return;
    aus = true;
    aufraeumen();
    k.zeichnen(k.aktuell());
  };
  const ende = () => {
    if (aus) return;
    if (k.fenster) {
      // Polaroid: the picture stays as it is now, with all its ways in view.
      cancelAnimationFrame(bild);
      zeiten.forEach((z) => window.clearTimeout(z));
      bildFertig(karte, roh, k.fenster, k, bis);
      zeiten.push(window.setTimeout(fertig, 700));
      return;
    }
    stopp();
    if (k.veedel) zeigeBox(karte, k.veedel, { top: 60, bottom: k.untenFrei + 20, left: 30, right: 30 }, { maxZoom: 16, duration: 1200 });
    zeiten.push(window.setTimeout(fertig, 1200));
  };
  const runter = (e: Event) => {
    e.stopPropagation();
    tippSperren(60_000);
    gehalten = false;
    gedrueckt = true;
    halten = window.setTimeout(() => {
      gehalten = true;
      tempo = SCHNELL;
    }, HALTEN_MS);
  };
  const hoch = (e: Event) => {
    e.stopPropagation();
    tippSperren();
    window.clearTimeout(halten);
    if (!gedrueckt) return;
    gedrueckt = false;
    if (gehalten) tempo = 1;
    else ende();
  };
  container.addEventListener("pointerdown", runter, true);
  container.addEventListener("pointerup", hoch, true);
  container.addEventListener("pointercancel", hoch, true);

  if (plan.abschnitte.length === 0) {
    zeiten.push(window.setTimeout(ende, 300));
    return stopp;
  }

  let freigegeben = 0;
  const freigeben = (t: number) => {
    let m = freigegeben;
    while (m < reihenfolge.length && (freigabe.get(reihenfolge[m]!.id) ?? Infinity) <= t) m++;
    if (m !== freigegeben) {
      k.gelbDazu?.(reihenfolge.slice(freigegeben, m));
      freigegeben = m;
      k.zeichnen([...alt, ...reihenfolge.slice(0, m)]);
    }
  };
  k.zeichnen(alt);

  const f: Fenster = k.fenster ?? { oben: OBEN, unten: k.untenFrei, links: 0, rechts: 0 };
  /** Shift (px) from the map's middle to the middle of the free area. */
  const versatz = () => ({ x: (f.links - f.rechts) / 2, y: (f.oben - f.unten) / 2 });
  /** Map middle so that `punkt` is in the middle of the free area at zoom `z`. */
  const mitteFuer = (punkt: LonLat, z: number) => {
    const p = MercatorCoordinate.fromLngLat([punkt[0], punkt[1]]);
    const v = versatz();
    const welt = 512 * 2 ** z;
    return new MercatorCoordinate(p.x - v.x / welt, p.y - v.y / welt).toLngLat();
  };
  const freiB = () => container.clientWidth - f.links - f.rechts;
  const freiH = () => container.clientHeight - f.oben - f.unten;

  // A look at the whole day from above (all ways near the first), then down to the start.
  const erster = wege[plan.wege[0]!]!;
  const nah = wege.filter((w) => Math.abs(w.coords[0]![0] - erster.coords[0]![0]) < 0.6 && Math.abs(w.coords[0]![1] - erster.coords[0]![1]) < 0.36);
  const b = box(nah.flatMap((w) => w.coords));
  zeigeBox(karte, [[b[0], b[1]], [b[2], b[3]]], { top: f.oben + 10, bottom: f.unten + 20, left: f.links + 20, right: f.rechts + 20 }, { maxZoom: 14, duration: 0 });

  let mitte: { x: number; y: number } | null = null;
  let t = 0;
  let letzt = 0;
  let wegJetzt = -1;
  const fertigeWege: number[] = [];
  let letzterPunkt: LonLat | null = null;
  /** While a flight runs (until this time), the pen waits and the camera is MapLibre's. */
  let fliegtBis = 0;
  /** The car ride now shown from above. */
  let autoJetzt: (typeof plan.abschnitte)[number] | null = null;

  const fliegen = (ziel: LonLat, dauer: number, jetzt: number) => {
    karte.flyTo({ center: mitteFuer(ziel, zoom), zoom, bearing: 0, duration: dauer, essential: true });
    fliegtBis = jetzt + dauer;
    mitte = null;
  };

  /** The camera stands still while the pen is in the calm zone, else it glides gently after it. */
  const kamera = (stift: LonLat, dt: number) => {
    const welt = 512 * 2 ** zoom;
    if (!mitte) {
      const c = MercatorCoordinate.fromLngLat(karte.getCenter());
      mitte = { x: c.x, y: c.y };
    }
    const p = MercatorCoordinate.fromLngLat([stift[0], stift[1]]);
    // Pen relative to the middle of the free area, in px.
    const v = versatz();
    const dx = (p.x - mitte.x) * welt - v.x;
    const dy = (p.y - mitte.y) * welt - v.y;
    const d = Math.hypot(dx, dy);
    const ruhe = RUHE * Math.min(freiB(), freiH());
    if (d <= ruhe) return;
    const f = (1 - ruhe / d) * (1 - Math.exp(-dt / GLEITEN_MS));
    let [rx, ry] = [dx * (1 - f), dy * (1 - f)];
    // Never out of the picture (Michi, 27.11.2026: by bike the pen ran out of the Polaroid): at
    // most this close to the edge, else the camera follows at once.
    const gx = Math.max(0, freiB() / 2 - RAND_PX);
    const gy = Math.max(0, freiH() / 2 - RAND_PX);
    rx = Math.max(-gx, Math.min(gx, rx));
    ry = Math.max(-gy, Math.min(gy, ry));
    mitte = { x: mitte.x + (dx - rx) / welt, y: mitte.y + (dy - ry) / welt };
    karte.jumpTo({ center: new MercatorCoordinate(mitte.x, mitte.y).toLngLat(), zoom, bearing: 0 });
  };

  const schritt = (jetzt: number) => {
    if (aus) return;
    const dt = letzt ? Math.min(500, jetzt - letzt) : 16;
    letzt = jetzt;
    if (jetzt < fliegtBis) {
      bild = requestAnimationFrame(schritt);
      return;
    }
    t += dt * tempo;
    const st = standBei(plan, wege, t);
    if (st.weg !== wegJetzt) {
      if (wegJetzt !== -1) fertigeWege.push(wegJetzt);
      wegJetzt = st.weg;
    }
    const weg = wege[st.weg]!;
    const meter = plan.meter[st.weg]!;
    // Ink lines: the ways done so far in full, the current one up to the pen.
    const linien = [...fertigeWege.map((i) => spurBis(wege[i]!, plan.meter[i]!, Infinity).features).flat(), ...spurBis(weg, meter, st.m).features];
    setzeDaten(karte, "rb", { type: "FeatureCollection", features: linien });
    setzeDaten(karte, "rb-kopf", { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: st.punkt } });
    freigeben(t);
    if (st.fertig || t >= plan.dauer) {
      if (!k.fenster) k.zeichnen(k.aktuell());
      zeiten.push(window.setTimeout(ende, 500));
      return;
    }
    // A car ride in time lapse (Michi, 30.11.2026): the whole ride from above, the camera still.
    const auto = st.art === "gefahren" ? plan.abschnitte.find((a) => a.weg === st.weg && a.art === "gefahren" && a.dauer > 0 && st.m >= a.von - 0.5 && st.m <= a.bis + 0.5) : undefined;
    if (auto) {
      letzterPunkt = st.punkt;
      if (autoJetzt !== auto) {
        autoJetzt = auto;
        const b = box(weg.coords.filter((_, i) => meter[i]! >= auto.von - 1 && meter[i]! <= auto.bis + 1));
        const dauer = k.fenster ? 700 : 1200;
        zeigeBox(karte, [[b[0], b[1]], [b[2], b[3]]], { top: f.oben + 24, bottom: f.unten + 24, left: f.links + 24, right: f.rechts + 24 }, { maxZoom: zoom, duration: dauer });
        fliegtBis = jetzt + dauer;
        mitte = null;
      }
      bild = requestAnimationFrame(schritt);
      return;
    }
    // A jump (first start, left-out stretch, next way) or the end of a car ride: a calm flight, the pen waits.
    const sprung = letzterPunkt && !autoJetzt ? distanceM(letzterPunkt, st.punkt) : Infinity;
    autoJetzt = null;
    letzterPunkt = st.punkt;
    if (sprung > SPRUNG_M) fliegen(st.punkt, (sprung === Infinity ? 1800 : flugDauer(sprung)) * (k.fenster ? 0.45 : 1), jetzt);
    else kamera(st.punkt, dt);
    bild = requestAnimationFrame(schritt);
  };
  zeiten.push(window.setTimeout(() => (bild = requestAnimationFrame(schritt)), k.fenster ? POLAROID_UEBERBLICK_MS : UEBERBLICK_MS));
  return stopp;
}

/** Polaroid at its end: all ways of the picture in ink, its yellow, everything in view. */
function bildFertig(karte: MapLibreMap, wege: RueckblickDaten["wege"], f: Fenster, k: RueckblickKontext, bis: number) {
  const linien = wege.flatMap((w) => {
    const r: ReplayWeg = { coords: w.coords, arten: segmentArten(w.coords, [], w.gefahren) };
    const meter = [0];
    for (let i = 1; i < w.coords.length; i++) meter.push(meter[i - 1]! + distanceM(w.coords[i - 1]!, w.coords[i]!));
    return spurBis(r, meter, Infinity).features;
  });
  setzeDaten(karte, "rb", { type: "FeatureCollection", features: linien });
  setzeDaten(karte, "rb-kopf", LEER);
  k.zeichnen(k.entdeckt.filter((p) => (k.erstesMal.get(p.id) ?? 0) < bis));
  const b = box(wege.flatMap((w) => w.coords));
  if (Number.isFinite(b[0])) zeigeBox(karte, [[b[0], b[1]], [b[2], b[3]]], { top: f.oben + 16, bottom: f.unten + 16, left: f.links + 16, right: f.rechts + 16 }, { maxZoom: 16, duration: ruhig() ? 0 : 1000 });
}

/** Polaroid with "Reduce motion": the finished picture at once. */
function standbild(karte: MapLibreMap, daten: RueckblickDaten, f: Fenster, k: RueckblickKontext, fertig: () => void): () => void {
  karte.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
  const wege = daten.wege.filter((w) => w.coords.length > 1);
  bildFertig(karte, wege, f, k, daten.bis ?? Infinity);
  const z = window.setTimeout(fertig, 600);
  return () => {
    window.clearTimeout(z);
    setzeDaten(karte, "rb", LEER);
    k.zeichnen(k.aktuell());
  };
}
