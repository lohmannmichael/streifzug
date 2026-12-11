import { eineLinieJeStrasse, meterBis, type Piece, polaroidStationen, vormonat, wegArt, zeitleiste, type Zeitleiste } from "@streifzug/core";
import { fragen } from "./daten/arbeiter";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNeueStrassen } from "./daten/unterwegs";
import { useAufzeichnung, useStreifzuege } from "./daten/aufzeichnung";
import { ergebnisSchluessel, gebietAn, meterJeGebiet, useFortschritt, type Fortschritt, type Spur, type Zaehlen } from "./daten/fortschritt";
import { LETZTER_ORT, useOverlandAbholen, useOverlandStatus, wegeSeit } from "./daten/import";
import { letzterOrtLesen, letzterOrtMerken } from "./daten/letzterOrt";
import { useOnline } from "./daten/netz";
import { alsGesehenMerken, kurzMitArt, useRueckblick } from "./daten/rueckblick";
import { useSitzung } from "./daten/supabase";
import { findeNachName, gesamtMeter, orteLaden, ortLadenAuf, prozent, regionenJetzt, useRegionen, zaehlendeMeter, type Regionen } from "./daten/regionen";
import { useAusnahmen } from "./daten/ausnahmen";
import { useKorrekturen } from "./daten/korrekturen";
import { useFremdeOrte } from "./daten/orte";
import { markerJetzt, useEinstellungen } from "./einstellungen";
import { Blatt, type BlattProps, type Hoehe } from "./seiten/Blatt";
import { StempelSeite } from "./seiten/Stempel";
import { OrteSeite } from "./seiten/Orte";
import { PassSeite, type PassTeil } from "./seiten/Pass";
import { EinstellungenSeite } from "./seiten/Einstellungen";
import { neuInZeitraum, RueckblickeSeite, type Tag, type ZeitraumWahl } from "./seiten/Rueckblicke";
import { ZeitraumDatum, ZeitraumKarte } from "./seiten/ZeitraumKarte";
import { RueckblickAnzeige, type RbAnzeigeStand } from "./seiten/RueckblickAnzeige";
import { Polaroid } from "./seiten/Polaroid";
import { alsStrecke } from "./daten/regionen";
import { reiseUmbenennen, type ReiseZeile } from "./daten/reisen";
import type { ZeitraumWeg } from "./karte/zeitraum";
import { ZeitreiseLeiste } from "./seiten/Zeitreise";
import { Karte } from "./karte/Karte";
import type { RueckblickWeg } from "./karte/rueckblick";
import { t } from "./texte/de";
import { IconPass, IconStandort } from "./ui/Icons";

// Until the location is used, the map starts at home; the last chosen area is remembered.
const START_NAME = "Weiden";
const START_ORT = "koeln";
const MONAT_GESEHEN = "streifzug.monat-gesehen";
const monatLang = new Intl.DateTimeFormat("de-DE", { month: "long" });
// The place of the chosen area, so it can be loaded on opening (Bauplan 3, E4).
const MERKEN_ORT = "streifzug.gebietOrt";
const MERKEN = "streifzug.gebiet";

/** Ways shown as Polaroid pictures (on opening or a day under "Rückblicke"). */
interface PolQuelle {
  nr: number;
  wege: { startedAt: number; endedAt: number; distanceM: number; coords: [number, number][]; gefahren?: boolean[] }[];
  /** New only until here (a past day ends at midnight). */
  bis: number;
  beimOeffnen: boolean;
}

export function App() {
  const sitzung = useSitzung();
  const [hoehe, setHoehe] = useState<Hoehe>(1);
  // The Pass and its pages (Bauplan 3, D1); null = the plan.
  const [pass, setPass] = useState<PassTeil | null>(null);
  const overland = useOverlandStatus();
  const [safariHinweis, setSafariHinweis] = useState(() => new URLSearchParams(location.search).get("konto") === "bestaetigt");
  // One past day from "Rückblicke" (Bauplan 3, D4).
  // A trip opened from Orte (Bauplan 3, F6): the map shows it, the sheet offers its replay.
  const [reise, setReise] = useState<ReiseZeile | null>(null);
  const [box, setBox] = useState<{ b: [[number, number], [number, number]]; nr: number } | null>(null);
  // A period played back (Bauplan 3, F2), and the date of the way being drawn.
  const [zeitraum, setZeitraum] = useState<(ZeitraumWahl & { wege: ZeitraumWeg[]; nr: number; fertig: boolean }) | null>(null);
  const [zrDatum, setZrDatum] = useState<number | null>(null);
  // Zeitreise (Bauplan 3, F3): end of the chosen day, or null.
  const [zeitreise, setZeitreise] = useState<number | null>(null);
  const [einzeln, setEinzeln] = useState<{ wege: RueckblickWeg[]; seit: number; bis: number; nr: number } | null>(null);
  // Shortcut from the sheet: open the settings at Overland.
  const [importZeigen, setImportZeigen] = useState<"overland" | "gpx" | "ueber" | null>(null);
  // Opening starts where you last were (Michi, 23.11.2026): the area there is chosen once the
  // places are loaded; until then the remembered area is not shown (it may be somewhere else).
  const [startOrt] = useState(letzterOrtLesen);
  const [gewaehlt, setGewaehlt] = useState<string | null>(() => (startOrt ? null : localStorage.getItem(MERKEN)));
  // A tap or a list choice by Michi: from then on the opening does not move the map any more.
  const selbstGewaehlt = useRef(false);
  const [springeZu, setSpringeZu] = useState<{ p: [number, number]; nr: number } | null>(null);
  const [einstellungen, aendern] = useEinstellungen(sitzung);
  // On opening only Köln and the place of the chosen area are loaded; more places follow when needed.
  const [startOrte] = useState(() => [...new Set([START_ORT, localStorage.getItem(MERKEN_ORT) ?? START_ORT])]);
  const daten = useRegionen(startOrte);
  // While the place of the chosen area is still loading, nothing is shown instead of jumping to Weiden.
  const gewaehltOrt = localStorage.getItem(MERKEN_ORT);
  const wartetAufOrt = !!gewaehlt && !!gewaehltOrt && !!daten && !daten.gebiete.has(gewaehlt) && !daten.geladen.has(gewaehltOrt) && daten.liste.some((r) => r.id === gewaehltOrt);
  const gebiet = daten && !wartetAufOrt ? (daten.gebiete.get(gewaehlt ?? "") ?? findeNachName(daten, START_NAME) ?? null) : null;
  // Choosing from a list or the map brings the area into view; locating keeps the map on your position.
  const springen = useRef(!startOrt);
  const waehlen = (id: string, sprung = true) => {
    if (sprung) selbstGewaehlt.current = true;
    springen.current = sprung;
    setReise(null);
    setGewaehlt(id);
    localStorage.setItem(MERKEN, id);
    const ort = regionenJetzt()?.gebiete.get(id)?.regionId;
    if (ort) localStorage.setItem(MERKEN_ORT, ort);
  };
  // Remember the place of an area chosen before this version too.
  useEffect(() => {
    if (gebiet) localStorage.setItem(MERKEN_ORT, gebiet.regionId);
  }, [gebiet?.regionId]);
  const aufzeichnung = useAufzeichnung();
  const warAktivFuerRueckblick = useRef(false);
  const aufnahmeAktiv = useRef(false);
  // An outing watched live counts as seen (no replay of it on the next opening).
  useEffect(() => {
    if (!aufzeichnung.aktiv && warAktivFuerRueckblick.current) alsGesehenMerken();
    // Unterwegs-Modus: small sheet while recording, the quarter (with what was added) afterwards.
    if (aufzeichnung.aktiv) setHoehe(1);
    else if (warAktivFuerRueckblick.current) setHoehe(2);
    warAktivFuerRueckblick.current = aufzeichnung.aktiv;
    aufnahmeAktiv.current = aufzeichnung.aktiv;
  }, [aufzeichnung.aktiv]);
  const streifzuege = useStreifzuege();
  // Car rides count only with the switch on (docs/PLAN.md, section 2). The page holds only own
  // outings; imports and Overland are loaded by the background worker, each with its switch.
  // All own outings take part; per leg it is decided what is "aktiv" (counts) or "gefahren" (pen line).
  const zaehlende = streifzuege;
  const ausnahmen = useAusnahmen();
  const korrekturen = useKorrekturen();
  const benutzer = sitzung.status === "bereit" ? sitzung.session.user.id : null;
  const zaehlen: Zaehlen = useMemo(
    // Everything counts (Bauplan: no counting switches); per leg it is decided what is aktiv.
    () => ({ quellen: { gpx: true, overland: true }, ausnahmen, korrekturen, zuhause: einstellungen.zuhause }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ausnahmen, korrekturen, einstellungen.zuhause?.[0], einstellungen.zuhause?.[1]],
  );
  // The pen colours live in CSS too (marker swipe behind the percentage).
  const marker = markerJetzt(einstellungen);
  useEffect(() => document.documentElement.style.setProperty("--marker", marker), [marker]);
  // Replay on opening: after fetching Overland points, run along what came in since the last visit.
  const { rueckblick, pruefen: rueckblickPruefen, beenden: rueckblickBeenden } = useRueckblick();
  useOverlandAbholen(daten, () => {
    if (!aufnahmeAktiv.current) void rueckblickPruefen();
  });
  const spuren: Spur[] = [
    ...zaehlende.map((s) => ({
      id: s.id,
      t: s.startedAt,
      fixes: s.fixes,
      // Matched in an earlier session: no need to match again.
      ...(s.stueckIds && s.stueckIdsGueltig === ergebnisSchluessel(s.fixes, korrekturen[s.id]) ? { ids: s.stueckIds, gefahren: s.stueckIdsGefahren ?? [], gueltig: s.stueckIdsGueltig } : {}),
    })),
    ...(aufzeichnung.aktiv ? [{ id: `live:${aufzeichnung.startedAt}`, t: aufzeichnung.startedAt ?? Date.now(), fixes: aufzeichnung.fixes }] : []),
  ];
  const { fortschritt, vorlaeufig, rechnet, fehler: rechenFehler, nochmal: nochmalRechnen } = useFortschritt(spuren, zaehlen, daten);
  // Places where ways lie are loaded too (names, shares, stamps).
  useEffect(() => {
    if (!daten || !fortschritt) return;
    orteLaden(daten.liste.filter((r) => zaehlendeMeter(fortschritt.proGebiet.get(r.wurzel) ?? { strasse_m: 0, weg_m: 0 }, false) >= 1).map((r) => r.id));
  }, [daten?.liste, fortschritt]);
  // Home marked on the plan (Michi, 30.11.2026): asked from the worker once results are there.
  const [zuhausePunkt, setZuhausePunkt] = useState<[number, number] | null>(null);
  const hatErgebnis = !!fortschritt;
  useEffect(() => {
    if (!hatErgebnis) return;
    let lebt = true;
    void fragen<"zuhause">({ typ: "zuhause" })
      .antwort.then((a) => lebt && setZuhausePunkt(a.punkt))
      .catch(() => undefined);
    return () => {
      lebt = false;
    };
  }, [hatErgebnis, einstellungen.zuhause?.[0], einstellungen.zuhause?.[1]]);
  const zeitraumStarten = (z: ZeitraumWahl) => {
    void wegeSeit(z.von - 86400_000).then((andere) => {
      const wege: ZeitraumWeg[] = [
        ...andere.filter((w) => w.startedAt >= z.von && w.startedAt < z.bis).map((w) => ({ coords: w.coords, startedAt: w.startedAt })),
        ...streifzuege.filter((s) => s.status !== "aktiv" && s.startedAt >= z.von && s.startedAt < z.bis && s.fixes.length > 1).map((s) => ({ coords: kurzMitArt(s.fixes).coords, startedAt: s.startedAt })),
      ];
      setPass(null);
      setZrDatum(null);
      setZeitraum((alt) => ({ ...z, wege, nr: (alt?.nr ?? 0) + 1, fertig: false }));
    });
  };
  // First days of a new month: "Dein November ist fertig" in the sheet, played only on a tap.
  const vm = vormonat(Date.now());
  const vormonatM = useMemo(() => neuInZeitraum(fortschritt, vormonat(Date.now())), [fortschritt]);
  const monatFertig =
    new Date().getDate() <= 7 && localStorage.getItem(MONAT_GESEHEN) !== String(vm.von) && vormonatM >= 1
      ? {
          titel: monatLang.format(vm.von),
          abspielen: () => {
            localStorage.setItem(MONAT_GESEHEN, String(vm.von));
            zeitraumStarten({ ...vm, titel: t.zeitraum.dein(monatLang.format(vm.von)) });
          },
        }
      : null;
  const online = useOnline();
  // Back online after a failed calculation: try again by itself.
  useEffect(() => {
    if (online && rechenFehler) nochmalRechnen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);
  // When the app was opened or came back (Bauplan 3, C3: replay only on its own within 8 s).
  const geoeffnetAm = useRef(Date.now());
  useEffect(() => {
    const zurueck = () => document.visibilityState === "visible" && (geoeffnetAm.current = Date.now());
    document.addEventListener("visibilitychange", zurueck);
    return () => document.removeEventListener("visibilitychange", zurueck);
  }, []);
  // Progress before the current outing, to show what it added afterwards.
  const vorher = useRef<Fortschritt | null>(null);
  const warAktiv = useRef(false);
  if (aufzeichnung.aktiv && !warAktiv.current) vorher.current = fortschritt ?? { stuecke: [], erstesMal: [], gefahren: [], proGebiet: new Map(), abzug: new Map(), draussen: [] };
  warAktiv.current = aufzeichnung.aktiv;
  // While out and about: what this outing has discovered so far (for the counter at the top).
  const vorherIds = useMemo(() => new Set((vorher.current?.stuecke ?? []).map((p) => p.id)), [vorher.current]);
  // Yellow: streets (they count) and paths (shown thinner, never counted).
  const zaehlendeStuecke = useMemo(
    () => (fortschritt?.stuecke ?? []).filter((p) => p.kind === "street" || p.kind === "path"),
    [fortschritt],
  );
  // On the map one line per street (Michi, 22.11.): no sidewalk, second carriageway or red pen
  // line beside the yellow. Counting is not affected.
  // A yellow stub joins the pen line only when both come from the same way (Michi, 11.12.2026).
  const linien = useMemo(() => {
    const f = fortschritt;
    if (!f?.gefahrenSeit) return eineLinieJeStrasse(zaehlendeStuecke, f?.gefahren ?? []);
    const gelbSeit = new Map(f.stuecke.map((p, i) => [p.id, f.erstesMal[i]] as const));
    const rotSeit = new Map(f.gefahren.map((p, i) => [p.id, f.gefahrenSeit![i]] as const));
    return eineLinieJeStrasse(zaehlendeStuecke, f.gefahren, {}, (g, r) => gelbSeit.get(g.id) === rotSeit.get(r.id));
  }, [zaehlendeStuecke, fortschritt]);
  const fremdeOrte = useFremdeOrte(fortschritt?.draussen, benutzer);
  // Places with ways, as points for the overview far out (Bauplan 3, F5): the middle of their box.
  const ortePunkte = useMemo(
    () =>
      (daten?.liste ?? [])
        .filter((r) => zaehlendeMeter(fortschritt?.proGebiet.get(r.wurzel) ?? { strasse_m: 0, weg_m: 0 }, false) >= 1)
        .map((r) => ({ id: r.id, name: r.name, punkt: [(r.bbox[0] + r.bbox[2]) / 2, (r.bbox[1] + r.bbox[3]) / 2] as [number, number] })),
    [daten?.liste, fortschritt],
  );
  const ortOeffnen = (id: string) => {
    const r = daten?.liste.find((x) => x.id === id);
    if (r) void ortLadenAuf(r.id).then(() => waehlen(r.wurzel), () => undefined);
  };
  // Complete streets with the lines of their pieces, for their names on the plan (Bauplan 3, F4).
  const komplettLinien = useMemo(() => {
    const k = fortschritt?.komplett ?? [];
    if (k.length === 0) return [];
    const nachId = new Map((fortschritt?.stuecke ?? []).map((p) => [p.id, p]));
    return k.map((s) => ({ name: s.name, coords: s.ids.flatMap((id) => { const p = nachId.get(id); return p ? [p.coords] : []; }) }));
  }, [fortschritt]);
  // Zeitreise: the shares of all areas on the chosen day, for hatching and numbers far out.
  const [zeitleisten, setZeitleisten] = useState<Map<string, Zeitleiste> | null>(null);
  useEffect(() => {
    if (zeitreise === null || !daten) return setZeitleisten(null);
    if (zeitleisten) return;
    let lebt = true;
    void fragen<"zeitleisten">({ typ: "zeitleisten", liste: daten.liste }).antwort.then((a) => {
      if (lebt) setZeitleisten(new Map(a.jeGebiet.map(([g, t, m]) => [g, zeitleiste(t.map((x, i) => ({ t: x, m: m[i]! })))])));
    });
    return () => {
      lebt = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zeitreise === null, fortschritt]);
  const prozenteZeitreise = useMemo(() => {
    if (zeitreise === null || !zeitleisten || !daten || !fortschritt) return null;
    const m = new Map<string, number>();
    for (const [id, z] of zeitleisten) {
      const g = daten.gebiete.get(id);
      if (g) m.set(id, prozent(meterBis(z, zeitreise - 1), gesamtMeter(g, fortschritt.abzug)));
    }
    return m;
  }, [zeitreise, zeitleisten, daten, fortschritt]);
  // During the Zeitreise only what was yellow by the chosen day; the red pen line is left out.
  const gelbZeitreise = useMemo(
    () => (zeitreise === null ? linien.gelb : linien.gelb.filter((p) => (erstesMalRoh(fortschritt, p.id) ?? 0) < zeitreise)),
    [zeitreise, linien.gelb, fortschritt],
  );
  const erstesMal = useMemo(() => new Map((fortschritt?.stuecke ?? []).map((p, i) => [p.id, fortschritt!.erstesMal[i] ?? Date.now()])), [fortschritt]);

  // Replay on opening (Bauplan 5.1): starts once the progress includes the new ways (at most 2.5 s wait).
  const [rbBereit, setRbBereit] = useState<number | null>(null);
  // Took longer than 8 s: the replay is offered as a button instead of starting by itself.
  const [rbAngebot, setRbAngebot] = useState<number | null>(null);
  useEffect(() => {
    if (!rueckblick) {
      setRbAngebot(null);
      return setRbBereit(null);
    }
    if (rbBereit === rueckblick.nr || rbAngebot === rueckblick.nr) return;
    // Never before the progress is there and fully calculated (after an update everything is
    // matched again, which takes a while on the phone).
    // The stored last state does not have the new ways yet: wait for the real result.
    if (!fortschritt || vorlaeufig || rechnet || rechenFehler) return;
    const los = () => (Date.now() - geoeffnetAm.current > 8000 ? setRbAngebot(rueckblick.nr) : setRbBereit(rueckblick.nr));
    if (fortschritt.erstesMal.some((t) => t >= rueckblick.seit)) return los();
    const warten = window.setTimeout(los, 2500);
    return () => window.clearTimeout(warten);
  }, [rueckblick, fortschritt, vorlaeufig, rechnet, rechenFehler, rbBereit, rbAngebot]);
  // The share before the new ways: the number stays there during the replay and counts up afterwards (Nr. 6).
  const [zahlVorher, setZahlVorher] = useState<number | null>(null);
  const [hochzaehlen, setHochzaehlen] = useState<{ von: number; nr: number } | null>(null);
  useEffect(() => {
    if (!rueckblick || rbBereit !== rueckblick.nr || !daten || !gebiet || !fortschritt) return setZahlVorher(null);
    let lebt = true;
    const alt = fortschritt.stuecke.filter((p, i) => (p.kind === "street" || p.kind === "path") && (fortschritt.erstesMal[i] ?? 0) < rueckblick.seit);
    void meterJeGebiet(alt, daten).then((m) => {
      if (lebt) setZahlVorher(prozent(zaehlendeMeter(m.get(gebiet.id) ?? { strasse_m: 0, weg_m: 0 }, false), gesamtMeter(gebiet, fortschritt.abzug)));
    });
    return () => {
      lebt = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rbBereit, gebiet?.id]);
  const stifte = useMemo(
    () => ({ marker: einstellungen.marker, kuli: einstellungen.kuli, jahresFarben: einstellungen.jahresFarben }),
    [einstellungen.marker, einstellungen.kuli, einstellungen.jahresFarben],
  );
  const neuUnterwegs = aufzeichnung.aktiv ? zaehlendeStuecke.filter((p) => !vorherIds.has(p.id)) : [];
  const neuUnterwegsM = neuUnterwegs.reduce((m, p) => m + (p.kind === "street" ? p.lengthM * p.weight : 0), 0);
  const neueStrassen = useNeueStrassen(neuUnterwegs.filter((p) => p.kind === "street"));
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [zentrieren, setZentrieren] = useState(0);
  const [standortFehler, setStandortFehler] = useState(false);
  // Locating: move there and show the area you are standing in (with your share) in the sheet.
  const datenRef = useRef(daten);
  datenRef.current = daten;
  const zumStandort = () => {
    setStandortFehler(false);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const hier: [number, number] = [p.coords.longitude, p.coords.latitude];
        setPosition(hier);
        letzterOrtMerken(hier, Date.now());
        setZentrieren((n) => n + 1);
        if (datenRef.current)
          void gebietAn(hier, datenRef.current).then((id) => {
            if (id) waehlen(id, false);
          });
      },
      () => setStandortFehler(true),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  };

  // When location is already allowed, start where you are (no question pops up). Otherwise the
  // area at the last known place is chosen, without moving the map (it opened there already).
  const gestartet = useRef(false);
  const geoeffnet = useRef(Date.now());
  useEffect(() => {
    if (!daten || gestartet.current) return;
    gestartet.current = true;
    if (startOrt)
      void gebietAn(startOrt.punkt, daten).then((id) => {
        if (id && !selbstGewaehlt.current) waehlen(id, false);
        else if (!id && !selbstGewaehlt.current) setGewaehlt(localStorage.getItem(MERKEN));
      });
    void navigator.permissions
      ?.query({ name: "geolocation" })
      .then((s) => {
        if (s.state === "granted") zumStandort();
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daten]);

  // A newer Overland point arrives just after opening (you were somewhere else in between): go
  // there once, as long as Michi has not chosen anything himself.
  useEffect(() => {
    const neu = () => {
      const o = letzterOrtLesen();
      const d = datenRef.current;
      if (!o || !d || selbstGewaehlt.current || Date.now() - geoeffnet.current > 15_000) return;
      if (startOrt && Math.abs(o.punkt[0] - startOrt.punkt[0]) < 0.002 && Math.abs(o.punkt[1] - startOrt.punkt[1]) < 0.0015) return;
      setSpringeZu((alt) => ({ p: o.punkt, nr: (alt?.nr ?? 0) + 1 }));
      void gebietAn(o.punkt, d).then((id) => id && !selbstGewaehlt.current && waehlen(id, false));
    };
    window.addEventListener(LETZTER_ORT, neu);
    return () => window.removeEventListener(LETZTER_ORT, neu);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blattProps: BlattProps = {
    hoehe: hoehe,
    setHoehe: setHoehe,
    gebiet: gebiet,
    daten: daten,
    fortschritt: fortschritt,
    vorher: vorher.current,
    rechnet: rechnet,
    aufzeichnung: aufzeichnung,
    standortFehler: standortFehler,
    neuUnterwegsM: neuUnterwegsM,
    neueStrassen: neueStrassen,
    rueckblick: rueckblick && !aufzeichnung.aktiv ? rueckblick : null,
    rueckblickBeenden: rueckblickBeenden,
    rueckblickAngebot: !!rueckblick && rbAngebot === rueckblick.nr && rbBereit !== rueckblick.nr,
    rueckblickStarten: () => rueckblick && setRbBereit(rueckblick.nr),
    online: online,
    nochmalRechnen: nochmalRechnen,
    overland,
    einstellungen: (ziel?: "overland") => {
            setImportZeigen(ziel ?? null);
            setPass("einstellungen");
          },
    position: position,
    waehlen: (id: string) => waehlen(id),
    fremdeOrte: fremdeOrte,
    zahlVorher: rueckblick && !aufzeichnung.aktiv ? zahlVorher : null,
    hochzaehlen: hochzaehlen,
    rechenFehler: rechenFehler,
    monatFertig,
    reise: reise
      ? {
          name: reise.name,
          abspielen: () => {
            const r = reise;
            setReise(null);
            zeitraumStarten({ von: r.von, bis: r.bis + 1, titel: r.name });
          },
          umbenennen: () => {
            const neu = window.prompt(t.orte.neuerName, reise.name);
            if (neu === null) return;
            reiseUmbenennen(reise.id, neu);
            setReise({ ...reise, name: neu.trim() || reise.name });
          },
        }
      : null,
    quelle: () => {
      setImportZeigen("ueber");
      setPass("einstellungen");
    },
  };

  // Polaroid (Michi, 25.11.2026): on opening one picture per day (several days) or per way; a day
  // tapped under "Rückblicke" one picture per way.
  const rbLaeuft = !!rueckblick && rbBereit === rueckblick.nr && !aufzeichnung.aktiv;
  const [tagPol, setTagPol] = useState<PolQuelle | null>(null);
  const polQuelle: PolQuelle | null =
    tagPol ?? (rbLaeuft && rueckblick && einstellungen.rueckblickPolaroid && !einzeln ? { nr: rueckblick.nr, wege: rueckblick.wege, bis: Infinity, beimOeffnen: true } : null);
  const polaroidAn = !!polQuelle;
  const stationen = useMemo(() => {
    if (!polQuelle) return [];
    const wege = polQuelle.wege.map((w) => ({ startedAt: w.startedAt, endedAt: w.endedAt, distanceM: w.distanceM, gefahrenAnteil: w.gefahren?.length ? w.gefahren.filter(Boolean).length / w.gefahren.length : 0 }));
    return polaroidStationen(wege).map((st) => ({
      ...st,
      bis: Math.min(st.bis, polQuelle.bis),
      zeile: st.art === "weg" ? `${t.polaroid.uhr(wege[st.wege[0]!]!.startedAt)} · ${t.polaroid.art[wegArt(wege[st.wege[0]!]!)]}` : t.polaroid.wege(st.wege.length),
      gesamtM: st.distanceM,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polQuelle?.nr]);
  const [pol, setPol] = useState<{ nr: number; i: number; lauf: number; fenster: DOMRect | null; fertig?: boolean } | null>(null);
  const polWeiter = useRef(0);
  useEffect(() => {
    if (polQuelle && pol?.nr !== polQuelle.nr) setPol({ nr: polQuelle.nr, i: 0, lauf: 1, fenster: null });
    if (!polQuelle && pol) setPol(null);
  }, [polQuelle, pol]);
  useEffect(() => () => window.clearTimeout(polWeiter.current), []);
  const polWahl = (i: number) => {
    window.clearTimeout(polWeiter.current);
    setPol((p) => (p ? { ...p, i, lauf: p.lauf + 1 } : p));
  };
  const polStation = pol && polQuelle && pol.nr === polQuelle.nr ? stationen[pol.i] : undefined;
  // Replay: one way tapped under "Zuletzt", or what came in since the last visit (as Polaroid
  // pictures, or on the big map).
  const abspielen =
    einzeln ??
    (polQuelle
      ? pol?.fenster && polStation
        ? { wege: polStation.wege.map((i) => polQuelle.wege[i]!).map((w) => ({ coords: w.coords, ...(w.gefahren ? { gefahren: w.gefahren } : {}) })), seit: polStation.seit, bis: polStation.bis, nr: polQuelle.nr * 1000 + pol.lauf }
        : null
      : rbLaeuft && rueckblick
        ? { wege: rueckblick.wege.map((w) => ({ coords: w.coords, ...(w.gefahren ? { gefahren: w.gefahren } : {}) })), seit: rueckblick.seit, nr: rueckblick.nr }
        : null);
  const rueckblickFertig = () => {
    if (zahlVorher !== null) setHochzaehlen((alt) => ({ von: zahlVorher, nr: (alt?.nr ?? 0) + 1 }));
    rueckblickBeenden();
  };
  const polaroidZu = () => {
    window.clearTimeout(polWeiter.current);
    setPol(null);
    if (tagPol) setTagPol(null);
    else rueckblickFertig();
  };
  // During a replay: "+340 m neu" and the street just turned yellow (Michi, 24.11.2026).
  const [rbAnzeige, setRbAnzeige] = useState<RbAnzeigeStand | null>(null);
  const rbNamen = useRef(new Map<string, string | null>());
  const rbKomplett = useRef(new Map<string, { name: string; offen: Set<string> }>());
  useEffect(() => {
    if (!abspielen || !fortschritt) return setRbAnzeige(null);
    setRbAnzeige({ m: 0, zeile: null, komplett: false });
    const bisZeit = "bis" in abspielen && abspielen.bis !== undefined ? abspielen.bis : Infinity;
    const neueIds = fortschritt.stuecke.filter((p, i) => p.kind === "street" && (fortschritt.erstesMal[i] ?? 0) >= abspielen.seit && (fortschritt.erstesMal[i] ?? 0) < bisZeit).map((p) => p.id);
    rbNamen.current = new Map();
    void fragen<"namen">({ typ: "namen", ids: neueIds }).antwort.then((a) => (rbNamen.current = new Map(a.namen)));
    // Streets completed by these ways: their name lights up once their last piece turns yellow.
    rbKomplett.current = new Map();
    for (const k of fortschritt.komplett ?? []) {
      if (k.seit < abspielen.seit) continue;
      const eintrag = { name: k.name, offen: new Set(k.ids.filter((id) => neueIds.includes(id))) };
      for (const id of eintrag.offen) rbKomplett.current.set(id, eintrag);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abspielen?.nr]);
  const gelbDazu = (stuecke: readonly Piece[]) => {
    let dazu = 0;
    let zeile: string | null = null;
    let komplett = false;
    for (const p of stuecke) {
      dazu += p.kind === "street" ? p.lengthM * p.weight : p.kind === "path" ? p.lengthM : 0;
      const k = rbKomplett.current.get(p.id);
      if (k) {
        k.offen.delete(p.id);
        if (k.offen.size === 0) {
          zeile = t.rbAnzeige.komplett(k.name);
          komplett = true;
        }
      }
      const name = rbNamen.current.get(p.id);
      if (name && !komplett) zeile = t.rbAnzeige.strasse(name);
    }
    setRbAnzeige((alt) => {
      const neu = { m: (alt?.m ?? 0) + dazu, zeile: alt?.zeile ?? null, komplett: alt?.komplett ?? false };
      // A new name only when it changes; a completed street stays a moment longer than plain names.
      if (zeile && zeile !== alt?.zeile) return { ...neu, zeile, komplett };
      return neu;
    });
  };

  // Opened from the confirmation link (in Safari): say where to go on.
  if (safariHinweis)
    return (
      <div className="app">
        <section className="seite seite-voll" aria-labelledby="bestaetigt-titel">
          <h1 id="bestaetigt-titel">{t.konto.safariTitel}</h1>
          <p className="leer gross">{t.konto.safariText}</p>
          <button
            type="button"
            className="datei-knopf"
            onClick={() => {
              history.replaceState(null, "", "/");
              setSafariHinweis(false);
            }}
          >
            {t.konto.safariWeiter}
          </button>
        </section>
      </div>
    );

  const zumPass = () => setPass("start");
  const seite =
    pass === "start" && daten ? (
      <PassSeite
        daten={daten}
        fortschritt={fortschritt}
        fremdeOrte={fremdeOrte}
        overland={overland}
        marker={marker}
        kuli={einstellungen.kuli}
        oeffnen={(teil) => {
          if (teil === "einstellungen") setImportZeigen(null);
          setPass(teil);
        }}
        schliessen={() => setPass(null)}
      />
    ) : pass === "orte" && daten ? (
      <OrteSeite
        daten={daten}
        fortschritt={fortschritt}
        fremdeOrte={fremdeOrte}
        zurueck={zumPass}
        reiseOeffnen={(r) => {
          setPass(null);
          setHoehe(1);
          setReise(r);
          setBox((alt) => ({ b: r.box, nr: (alt?.nr ?? 0) + 1 }));
        }}
        oeffnen={(wurzel) => {
          // Pass closes, the plan goes to the whole place, the sheet shows it (Bauplan 3, D2).
          setPass(null);
          setHoehe(1);
          const ort = daten.liste.find((r) => r.wurzel === wurzel);
          if (ort) void ortLadenAuf(ort.id).then(() => waehlen(wurzel), () => undefined);
        }}
      />
    ) : pass === "stempel" ? (
      <StempelSeite daten={daten!} fortschritt={fortschritt} fremdeOrte={fremdeOrte} zurueck={zumPass} />
    ) : pass === "rueckblicke" ? (
      <RueckblickeSeite
        fortschritt={fortschritt}
        zurueck={zumPass}
        zeitraum={zeitraumStarten}
        zeitreise={() => {
          // Starts today; the slider goes back from there.
          setPass(null);
          setZeitreise(new Date().setHours(24, 0, 0, 0));
        }}
        abspielen={(tag: Tag) => {
          // The pass closes and the day runs on the plan: its ways, only what was new that day.
          void wegeSeit(tag.von - 86400_000).then((andere) => {
            const wege: PolQuelle["wege"] = [
              ...andere.filter((w) => w.startedAt >= tag.von && w.startedAt < tag.bis),
              ...streifzuege
                .filter((s) => s.status !== "aktiv" && s.startedAt >= tag.von && s.startedAt < tag.bis && s.fixes.length > 1)
                .map((s) => ({ startedAt: s.startedAt, endedAt: s.endedAt ?? s.startedAt, distanceM: s.distanceM, ...kurzMitArt(s.fixes) })),
            ].sort((a, b) => a.startedAt - b.startedAt);
            setPass(null);
            setHoehe(1);
            // As Polaroid pictures, one per way (Michi, 25.11.2026), or on the big map.
            if (einstellungen.rueckblickPolaroid) setTagPol((alt) => ({ nr: (alt?.nr ?? 1_000_000) + 1, wege, bis: tag.bis, beimOeffnen: false }));
            else setEinzeln((alt) => ({ wege: wege.map((w) => ({ coords: w.coords, ...(w.gefahren ? { gefahren: w.gefahren } : {}) })), seit: tag.von, bis: tag.bis, nr: (alt?.nr ?? 1000) + 1 }));
          });
        }}
      />
    ) : pass === "einstellungen" ? (
      <EinstellungenSeite
        sitzung={sitzung}
        werte={einstellungen}
        aendern={aendern}
        daten={daten}
        overland={overland}
        start={importZeigen === "overland" ? "aufzeichnung" : importZeigen === "gpx" ? "gpx" : importZeigen === "ueber" ? "ueber" : null}
        zumPass={() => {
          setPass("start");
          setImportZeigen(null);
        }}
        offeneApp={() => {
          // Fallback when Overland fails (Bauplan 3, D8): record while the app is open.
          setPass(null);
          setImportZeigen(null);
          aufzeichnung.starten();
        }}
        zustand={[
          [t.zustand.version, new Date(__BAUSTAND__).toLocaleString("de-DE")],
          [t.zustand.eigene, String(streifzuege.length)],
          [t.zustand.stuecke, fortschritt ? t.zustand.stueckeWert(fortschritt.stuecke.filter((p) => p.kind === "street").length, fortschritt.gefahren.length) : t.zustand.nochNicht],
          [t.zustand.rechnet, rechenFehler ?? (rechnet ? `${rechnet.fertig} / ${rechnet.gesamt}` : t.zustand.fertig)],
          [t.zustand.netz, online ? t.zustand.online : t.zustand.offline],
        ]}
      />
    ) : null;

  // Pages of the Pass lie over the plan; the plan stays as it is underneath (Bauplan 3, D2).
  return (
    <>
    <div className="app" aria-hidden={seite ? true : undefined}>
      <main className="inhalt">
        <Karte
          daten={daten}
          gewaehlt={gebiet?.id ?? null}
          gewaehltName={gebiet?.name ?? ""}
          onWaehlen={(id, sprung) => {
            // A tap on the quarter already shown puts the sheet down (Bauplan 3, B3).
            if (id === gebiet?.id && sprung === undefined) setHoehe(1);
            if (sprung === undefined) selbstGewaehlt.current = true;
            waehlen(id, sprung);
          }}
          springen={springen.current}
          spur={aufzeichnung.fixes}
          entdeckt={gelbZeitreise}
          gefahren={zeitreise === null ? linien.rot : []}
          prozente={prozenteZeitreise ?? prozenteJeGebiet(daten, fortschritt)}
          folgen={aufzeichnung.aktiv}
          zeichnen={aufzeichnung.aktiv}
          wegeZaehlen={false}
          position={position}
          zentrieren={zentrieren}
          rueckblick={abspielen}
          rueckblickDrohne={einstellungen.rueckblickDrohne}
          onGelbDazu={gelbDazu}
          rueckblickFenster={polaroidAn && !einzeln ? (pol?.fenster ?? null) : null}
          onRueckblickEnde={() => {
            setEinzeln(null);
            if (einzeln) return;
            if (polaroidAn) {
              // The picture stays a moment, then the next one comes; the last one stays open.
              if (pol && pol.i < stationen.length - 1) polWeiter.current = window.setTimeout(() => polWahl(pol.i + 1), 1000);
              else setPol((p) => (p ? { ...p, fertig: true } : p));
              return;
            }
            rueckblickFertig();
          }}
          erstesMal={erstesMal}
          stifte={stifte}
          zuhause={zuhausePunkt}
          zeitraum={zeitraum}
          komplett={zeitreise === null ? komplettLinien : []}
          ueberblick={zeitreise === null ? fortschritt?.ueberblick : undefined}
          orte={ortePunkte}
          onOrt={ortOeffnen}
          springeZu={springeZu}
          box={box}
          onZeitraumDatum={setZrDatum}
          onZeitraumEnde={() => setZeitraum((z) => (z ? { ...z, fertig: true } : z))}
        />
        {zeitraum && !zeitraum.fertig && zrDatum !== null && <ZeitraumDatum t={zrDatum} />}
        {abspielen && !polaroidAn && rbAnzeige && rbAnzeige.m >= 1 && <RueckblickAnzeige stand={rbAnzeige} />}
        {polaroidAn && pol && pol.nr === polQuelle?.nr && stationen.length > 0 && (
          <Polaroid
            bilder={stationen}
            i={pol.i}
            neuM={pol.fenster ? (rbAnzeige?.m ?? 0) : 0}
            gesamtM={stationen[pol.i]?.gesamtM ?? 0}
            onWahl={polWahl}
            onZu={polaroidZu}
            onFenster={(fenster) => setPol((p) => (p ? { ...p, fenster } : p))}
            fenster={pol.fenster}
            fertig={!!pol.fertig}
          />
        )}
        <div className="karten-knoepfe" hidden={polaroidAn}>
          <button type="button" className="rund-knopf" aria-label={t.pass.oeffnen} onClick={() => setPass("start")}>
            <IconPass />
          </button>
          <button type="button" className="rund-knopf" aria-label={t.karte.standort} onClick={zumStandort}>
            <IconStandort />
          </button>
        </div>
        {zeitraum ? (
          <ZeitraumKarte titel={zeitraum.titel} von={zeitraum.von} bis={zeitraum.bis} fortschritt={fortschritt} fertig={zeitraum.fertig} schliessen={() => setZeitraum(null)} />
        ) : zeitreise !== null && daten && fortschritt ? (
          <ZeitreiseLeiste daten={daten} gebiet={gebiet} fortschritt={fortschritt} bis={zeitreise} setBis={setZeitreise} schliessen={() => setZeitreise(null)} />
        ) : (
          <Blatt {...blattProps} />
        )}
      </main>
    </div>
    {seite && <div className="ueber-plan">{seite}</div>}
    </>
  );
}

/** When a piece was first walked (index lookup, built once per progress). */
const erstesMalIndex = new WeakMap<Fortschritt, Map<string, number>>();
function erstesMalRoh(f: Fortschritt | null, id: string): number | undefined {
  if (!f) return undefined;
  let m = erstesMalIndex.get(f);
  if (!m) {
    m = new Map(f.stuecke.map((p, i) => [p.id, f.erstesMal[i] ?? 0]));
    erstesMalIndex.set(f, m);
  }
  return m.get(id);
}

function prozenteJeGebiet(daten: Regionen | null, f: Fortschritt | null): Map<string, number> {
  const m = new Map<string, number>();
  if (!daten || !f) return m;
  for (const [id, gesehen] of f.proGebiet) {
    const g = daten.gebiete.get(id);
    if (g) m.set(id, prozent(zaehlendeMeter(gesehen, false), gesamtMeter(g, f.abzug)));
  }
  return m;
}
