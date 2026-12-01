// Het kladblok (plan K1): een rooster van vakjes om zelf op te rekenen, met een eigen cijferblok. Tellen doet het nergens
// voor: geen score, niets bewaard of verstuurd; bij elke nieuwe vraag weer leeg (PracticeScreen geeft per vraag een nieuwe key).
// Pas geladen als de leerling het kladblok voor het eerst opent (lazy in PracticeScreen).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Twee standen (schakelaar Onder elkaar | Vrij):
// - Onder elkaar: een kolomsom. Is de vraag een som met hele getallen (optellen of aftrekken met twee of meer getallen,
//   vermenigvuldigen met twee), dan staan de getallen er al rechts uitgelijnd in, met bovenaan een rij voor het onthouden
//   (klein, rood) en onder de streep de uitkomst (blauw). Bij keer met een getal van twee of meer cijfers: per cijfer een
//   tussenrij ("6 × 47", "30 × 47"), een streep en "samen". Typen gaat van rechts naar links, zoals je een kolomsom maakt.
//   Andere vragen: hetzelfde rooster, leeg.
// - Vrij: een leeg rooster; typen gaat van links naar rechts, met de tekens + − × : = , x (die rij toetsen alleen bij Vrij).

import { useState, useRef, useEffect } from "react";
import { A, T } from "../styles/tokens.js";
import { leesSom, roosterOnder, roosterVrij } from "./kladblokModel.js";

var MIN = "\u2212", KEER = "\u00d7";
var ONTHOUD_KLEUR = "#dc2626", KLEUR = { getal: A.text, uitkomst: "#2563eb" };
var LABEL_B = 78;
var TOETSEN = [["1", "2", "3", "4", "5", "⌫"], ["6", "7", "8", "9", "0", ","], ["+", MIN, KEER, ":", "=", "x"]];

function breedte() {
  return typeof window === "undefined" ? 375 : Math.min(window.innerWidth, 560) - 24;
}

// hoogte (optioneel): de hoogte van het open kladblok in px (met de lip); de vakjes worden zo groot dat het rooster daarin
// past (nooit kleiner dan 32 px; past het dan nog niet, dan schuift het rooster, met het gekozen vakje in beeld)
var LIP_EN_BALK = 52 + 56, BLOK_RIJ = 50;
export default function Kladblok({ vraag, onKlaar, hoogte }) {
  var som = leesSom(vraag);
  var onder = roosterOnder(som);
  var vrij = roosterVrij(Math.max(6, Math.min(10, Math.floor(breedte() / 40))));

  var standState = useState(som ? "onder" : "vrij"), stand = standState[0], setStand = standState[1];
  var celState = useState({ onder: {}, vrij: {} }), cellen = celState[0], setCellen = celState[1];
  var cursorState = useState({ onder: onder.start, vrij: vrij.start }), cursors = cursorState[0], setCursors = cursorState[1];

  var R = stand === "onder" ? onder : vrij;
  var mijn = cellen[stand], cur = cursors[stand];
  var labelB = R.labels ? LABEL_B : 0;
  var eenheden = 0, strepen = 0;
  R.rijen.forEach(function(x) { eenheden += x.soort === "onthoud" ? 0.62 : x.soort === "vast" ? 0.8 : 1; if (x.streep) strepen++; });
  var hoogteRooster = (hoogte || 420) - LIP_EN_BALK - (stand === "onder" ? 2 : 3) * BLOK_RIJ - 16 - 12 - R.rijen.length - 7 * strepen;
  var cel = Math.max(32, Math.min(44, Math.floor((breedte() - labelB) / R.W), Math.floor(hoogteRooster / eenheden)));

  // het gekozen vakje in beeld houden (alleen nodig als het rooster schuift)
  var roosterRef = useRef(null);
  useEffect(function() {
    // alleen het rooster zelf schuift (niet de pagina)
    var bak = roosterRef.current;
    var e = bak && bak.querySelector("[data-rij='" + cur.r + "'][data-kol='" + cur.c + "']");
    if (!e) return;
    var b = bak.getBoundingClientRect(), v = e.getBoundingClientRect();
    if (v.bottom > b.bottom) bak.scrollTop += v.bottom - b.bottom + 4;
    else if (v.top < b.top) bak.scrollTop -= b.top - v.top + 4;
  }, [cur.r, cur.c, stand]);

  function bewerkbaar(r) { return R.rijen[r] && R.rijen[r].soort !== "vast"; }
  function zetCursor(p) { var n = Object.assign({}, cursors); n[stand] = p; setCursors(n); }
  function zetCel(p, t, naar) {
    var c = Object.assign({}, cellen), m = Object.assign({}, mijn);
    if (t) m[p.r + "," + p.c] = t; else delete m[p.r + "," + p.c];
    c[stand] = m; setCellen(c);
    zetCursor(naar || p);
  }
  function vooruit(p) {
    if (stand === "onder") return { r: p.r, c: Math.max(0, p.c - 1) };
    if (p.c + 1 < R.W) return { r: p.r, c: p.c + 1 };
    return p.r + 1 < R.rijen.length ? { r: p.r + 1, c: 0 } : p;
  }
  function terug(p) {
    if (stand === "onder") return { r: p.r, c: Math.min(R.W - 1, p.c + 1) };
    if (p.c > 0) return { r: p.r, c: p.c - 1 };
    return p.r > 0 ? { r: p.r - 1, c: R.W - 1 } : p;
  }
  function toets(t) {
    if (!bewerkbaar(cur.r)) return;
    if (t === "⌫") {
      if (mijn[cur.r + "," + cur.c]) { zetCel(cur, ""); return; }
      var p = terug(cur);
      zetCel(p, "");
      return;
    }
    zetCel(cur, t, vooruit(cur));
  }
  function wissen() {
    var c = Object.assign({}, cellen); c[stand] = {}; setCellen(c);
    zetCursor(R.start);
  }

  var knop = {
    minHeight: 44, minWidth: 44, padding: "0 10px", border: "1.5px solid " + A.border, borderRadius: A.r12,
    background: A.bgCard, color: A.text, fontSize: T.sm, fontWeight: 800, cursor: "pointer", WebkitTapHighlightColor: "transparent"
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", fontFamily: "'Nunito', 'Inter', system-ui, sans-serif" }}>

      {/* Schakelaar Onder elkaar | Vrij, en Wissen en Klaar */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", flexShrink: 0 }}>
        <div role="radiogroup" aria-label="Kladblok" style={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3, padding: 3, background: A.border, borderRadius: A.r12 }}>
          {[["onder", "Onder elkaar"], ["vrij", "Vrij"]].map(function(opt) {
            var aan = stand === opt[0];
            return (
              <button key={opt[0]} role="radio" aria-checked={aan} onClick={function() { setStand(opt[0]); }} style={{
                minHeight: 40, padding: "0 6px", border: "none", borderRadius: 10, background: aan ? A.bgCard : "transparent",
                color: aan ? A.primary : A.textSoft, fontSize: T.sm, fontWeight: 800, boxShadow: aan ? A.shadow : "none",
                cursor: "pointer", whiteSpace: "nowrap", WebkitTapHighlightColor: "transparent"
              }}>{opt[1]}</button>
            );
          })}
        </div>
        <button onClick={wissen} style={knop}>{"Wissen"}</button>
        <button onClick={onKlaar} style={Object.assign({}, knop, { background: A.primary, borderColor: A.primary, color: "#ffffff" })}>{"Klaar"}</button>
      </div>

      {/* Het rooster */}
      <div ref={roosterRef} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 12px 8px", display: "flex", flexDirection: "column", alignItems: "center" }}>
        {R.rijen.map(function(rij, r) {
          var klein = rij.soort === "onthoud";
          // de vaste getallen tik je niet aan: lager, zodat er meer rijen in beeld passen
          var h = klein ? Math.round(cel * 0.62) : rij.soort === "vast" ? Math.round(cel * 0.8) : cel;
          var vakjes = [];
          for (var c = 0; c < R.W; c++) {
            var sleutel = r + "," + c;
            if (rij.soort === "vast") {
              vakjes.push(<div key={c} style={{ width: cel, height: h, display: "flex", alignItems: "center", justifyContent: "center", fontSize: Math.round(cel * 0.62), fontWeight: 900, color: A.text }}>{rij.tekens[c]}</div>);
              continue;
            }
            var gekozen = cur.r === r && cur.c === c;
            vakjes.push(
              <button
                key={c}
                data-rij={r}
                data-kol={c}
                aria-label={"Vakje rij " + (r + 1) + " kolom " + (c + 1)}
                onClick={(function(p) { return function() { zetCursor(p); }; })({ r: r, c: c })}
                style={{
                  width: cel, height: h, padding: 0, margin: 0, boxSizing: "border-box",
                  border: gekozen ? "2px solid " + A.primary : "1px dashed " + A.border,
                  borderRadius: 6, background: gekozen ? "rgba(37, 99, 235, 0.08)" : "transparent",
                  color: klein ? ONTHOUD_KLEUR : KLEUR[rij.kleur], fontSize: Math.round(cel * (klein ? 0.42 : 0.62)), fontWeight: klein ? 800 : 900,
                  fontFamily: "inherit", fontVariantNumeric: "tabular-nums", cursor: "pointer", WebkitTapHighlightColor: "transparent"
                }}
              >{mijn[sleutel] || ""}</button>
            );
          }
          return (
            <div key={r} style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
              {R.labels && <div style={{ width: labelB }} />}
              <div style={{ display: "flex", borderBottom: rij.streep ? "3px solid " + A.text : "none", paddingBottom: rij.streep ? 2 : 0, marginBottom: rij.streep ? 3 : 1 }}>{vakjes}</div>
              {R.labels && <div style={{ width: labelB, paddingLeft: 8, boxSizing: "border-box", fontSize: 12, fontWeight: 700, color: A.textSoft, whiteSpace: "nowrap" }}>{rij.label || ""}</div>}
            </div>
          );
        })}
      </div>

      {/* Het cijferblok van het kladblok */}
      <div style={{ flexShrink: 0, display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, padding: "6px 12px 10px", borderTop: "1px solid " + A.border }}>
        {(stand === "onder" ? TOETSEN.slice(0, 2) : TOETSEN).map(function(rij) {
          return rij.map(function(t) {
            var wis = t === "⌫";
            return (
              <button key={t} onClick={function() { toets(t); }} aria-label={wis ? "Wis vakje" : t} style={{
                minHeight: 44, border: "1.5px solid " + A.border, borderRadius: A.r12, background: wis ? A.bg : A.bgCard,
                color: A.text, fontSize: 20, fontWeight: 800, fontFamily: "inherit", cursor: "pointer", WebkitTapHighlightColor: "transparent"
              }}>{t}</button>
            );
          });
        })}
      </div>
    </div>
  );
}
