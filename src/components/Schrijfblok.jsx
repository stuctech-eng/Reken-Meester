// Het schrijfblok (Nederlandse taal, fase NT6; wens van Dick: "een blok echt voor waar het voor bedoeld is: schrijven"): een
// vel om zelf een aanhef, een zin of een korte brief te schrijven, met tips volgens de regels uit de modus Schrijven.
// Geen cijfer en geen taalmodel (vrije teksten laten beoordelen blijft BLOCKED, plan NT1 par. 7.4). Tellen doet het nergens voor.
// De tekst blijft bewaard op dit toestel (localStorage, ook tussen vragen en sessies) tot je op Wissen tikt; nooit verstuurd.
// Pas geladen als de leerling het schrijfblok voor het eerst opent (lazy in PracticeScreen).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

import { useState, useEffect } from "react";
import { A, T } from "../styles/tokens.js";
import { tips } from "./schrijfblokTips.js";

var SLEUTEL = "rm-schrijfblok";
function lees() { try { return window.localStorage.getItem(SLEUTEL) || ""; } catch (e) { return ""; } }
function bewaar(t) { try { window.localStorage.setItem(SLEUTEL, t); } catch (e) { /* geen opslag: alleen in dit venster */ } }

var KNOP = { minHeight: 44, padding: "0 16px", borderRadius: 12, border: "none", fontWeight: 800, fontSize: T.md, cursor: "pointer", WebkitTapHighlightColor: "transparent" };

// hoogte: de hoogte van het open schrijfblok in px (met de lip)
export default function Schrijfblok({ hoogte, onKlaar }) {
  var tekstState = useState(lees), tekst = tekstState[0], setTekst = tekstState[1];
  var tipState = useState(null), lijst = tipState[0], setLijst = tipState[1];
  useEffect(function() { bewaar(tekst); }, [tekst]);
  var vel = Math.max(120, (hoogte || 400) - 52 - 64 - (lijst ? Math.min(150, 34 + lijst.length * 40) : 0) - 24);
  return (
    <div style={{ padding: "4px 12px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
      <textarea
        aria-label="Schrijfblok"
        value={tekst}
        onChange={function(e) { setTekst(e.target.value); setLijst(null); }}
        placeholder={"Schrijf hier, bijvoorbeeld een aanhef en een eerste zin."}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="sentences"
        style={{ width: "100%", boxSizing: "border-box", height: vel, resize: "none", padding: 12, borderRadius: 12, border: "2px solid " + A.border, fontSize: 18, lineHeight: 1.45, fontFamily: "inherit", color: A.text, background: "#fffef7" }}
      />
      {lijst && (
        <div role="status" data-schrijfbloktips style={{ maxHeight: 150, overflowY: "auto", background: A.bgCardHigh, borderRadius: 12, padding: "8px 12px", fontSize: T.sm, lineHeight: 1.4 }}>
          {lijst.length === 0 ? <div style={{ fontWeight: 800, color: "#15803d" }}>{"Geen tips: netjes geschreven volgens de regels uit deze modus."}</div> :
            lijst.map(function(t) { return <div key={t.id} data-tip={t.id} style={{ padding: "3px 0" }}>{"• " + t.tekst}</div>; })}
          <div style={{ color: A.textMid, marginTop: 4 }}>{"Tips, geen cijfer. Inhoud en toon beoordeel je zelf."}</div>
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" style={Object.assign({}, KNOP, { flex: 1, background: A.primary, color: "#fff" })} onClick={function() { setLijst(tips(tekst)); }}>{"Tips"}</button>
        <button type="button" style={Object.assign({}, KNOP, { background: A.bgCardHigh, color: A.text })} onClick={function() { setTekst(""); setLijst(null); }}>{"Wissen"}</button>
        <button type="button" style={Object.assign({}, KNOP, { background: A.bgCardHigh, color: A.text })} onClick={onKlaar}>{"Klaar"}</button>
      </div>
    </div>
  );
}
