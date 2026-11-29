import { useEffect, useState } from "react";
import { fragen } from "../daten/arbeiter";
import type { Einstellungen } from "../einstellungen";
import { t } from "../texte/de";

/**
 * Home (Michi, 29.11.2026): what the app takes as home, set it to here, or back to automatic.
 * Around home (60 m) points are left out: moving about in the house is no way.
 */
export function Zuhause(props: { werte: Einstellungen; aendern: (teil: Partial<Einstellungen>) => void }) {
  const tx = t.zuhause;
  const [stand, setStand] = useState<{ punkt: [number, number] | null; gesetzt: boolean; strasse: string | null } | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [sucht, setSucht] = useState(false);
  useEffect(() => {
    let lebt = true;
    // Ask again shortly after a change: the worker takes the new home with the next calculation.
    const z = window.setTimeout(() => void fragen<"zuhause">({ typ: "zuhause" }).antwort.then((a) => lebt && setStand(a)), props.werte.zuhause ? 1500 : 0);
    return () => {
      lebt = false;
      window.clearTimeout(z);
    };
  }, [props.werte.zuhause?.[0], props.werte.zuhause?.[1]]);

  const hier = () => {
    setFehler(null);
    setSucht(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setSucht(false);
        props.aendern({ zuhause: [p.coords.longitude, p.coords.latitude] });
      },
      () => {
        setSucht(false);
        setFehler(tx.keinStandort);
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  const text = !stand ? tx.sucht : !stand.punkt ? tx.keins : stand.gesetzt ? tx.gesetzt(stand.strasse) : tx.erkannt(stand.strasse);
  return (
    <>
      <div className="gruppe">
        <p className="zeile-text">{text}</p>
        <p className="zeile-text leise">{tx.erklaerung}</p>
      </div>
      <div className="gruppe">
        <button type="button" className="zeile-knopf innen" onClick={hier} disabled={sucht}>
          <span>{sucht ? tx.suchtStandort : tx.hier}</span>
          <span className="wert">›</span>
        </button>
        {props.werte.zuhause && (
          <button type="button" className="zeile-knopf innen" onClick={() => props.aendern({ zuhause: null })}>
            <span>{tx.automatisch}</span>
            <span className="wert">›</span>
          </button>
        )}
      </div>
      {fehler && <p className="zeile-text fehler" role="alert">{fehler}</p>}
    </>
  );
}
