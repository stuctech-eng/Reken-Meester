import { useState, useRef, useLayoutEffect } from "react";
import { A } from "../../styles/tokens.js";
import { toonGelijkheid } from "../../core/answerCheck.js";
import { vlagUri, VLAG_RAND } from "../vlagBeeld.js";

// NO BACKTICKS / TEMPLATE LITERALS anywhere. String concatenation only.

// Antwoord kiezen: vier knoppen in twee kolommen. Kijkt zelf niet na; een klik gaat naar
// onChoice (het oefenscherm verwerkt het antwoord in handleChoice).
//
// Knopgrootte: de twee kolommen zijn altijd precies half zo breed (minmax(0, 1fr)), ook als een
// keuze niet kan afbreken ("3050 mm", "€ 27,30", "september"). Past een keuzetekst niet in zijn
// knop, dan worden alle vier de knoppen samen kleiner (zelfde letter, dus geen hint), tot
// hoogstens CH_FONT_MIN of CH_SMALL_MIN. Past alles, dan blijft het 38 px (of 24 px bij
// smallChoices en bij fout-spotters: vier hele sommen als keuze, isErrorSpotter). Gemeten vóór
// het eerste beeld, opnieuw na het laden van de letters en bij een andere schermbreedte; chFont staat niet in de afhankelijkheden, dus het meten geeft geen lus.
// Te hoog (alleen smallChoices en fout-spotters, chSmall): begint het blok in beeld maar loopt het onder het scherm door
// (vier lange zinnen op een klein scherm), dan worden de vier knoppen samen kleiner tot het past, tot hoogstens CH_SMALL_MIN.
//
// Formule op één regel (formuleEenRegel, alleen Algebra, Algebra 2 en Functies): een formule-keuze (geen woord
// van 2 of meer letters: "3x\u00b2 + 14x + 49", niet "x = \u22123 of x = 9") breekt niet af, als de
// vier knoppen dan passen met een letter van minstens CH_EEN_REGEL_MIN (of CH_SMALL_EEN_REGEL_MIN).
// Alles of niets: past dat niet, dan geldt voor de hele set precies de gewone meting hierboven
// (geen nowrap, afbreken toegestaan). De letter blijft voor alle vier gelijk.
//
// Knoptekst bij formuleEenRegel (alleen Algebra, Algebra 2 en Functies): toonGelijkheid(keuze), " = " met vaste spaties
// ("x = \u22129 of x = 9" breekt niet midden in "x = 9" af). In de andere modi de keuze zelf (fout spotten met
// eenheden breekt daar beter op de gewone spaties). Alleen het beeld: de meting hierboven meet de knop zoals hij
// getoond wordt; key, onChoice, selected en isFormuleKeuze gebruiken de keuze zelf.
var CH_FONT_MIN  = 22;
var CH_SMALL_MIN = 16;
var CH_EEN_REGEL_MIN       = 26;
var CH_SMALL_EEN_REGEL_MIN = 18;

export function isFormuleKeuze(choice) {
  return !/[A-Za-z\u00c0-\u024f]{2,}/.test(String(choice));
}

export default function ChoiceGrid({ vraag, size, feedback, selected, onChoice, formuleEenRegel }) {
  var tiny    = size === "tiny";
  var compact = size === "compact";

  var chRef       = useRef(null);
  var chFontState = useState(null);
  var chFont      = chFontState[0];
  var setChFont   = chFontState[1];
  var chNwState   = useState(null);
  var chNw        = chNwState[0];
  var setChNw     = chNwState[1];
  var chSmall     = !!(vraag.smallChoices || vraag.isErrorSpotter);
  var chBase      = chSmall ? 24 : 38;
  var chMin       = chSmall ? CH_SMALL_MIN : CH_FONT_MIN;
  var chKey       = String(vraag.question) + "|" + vraag.choices.join("|");

  useLayoutEffect(function() {
    var grid = chRef.current;
    if (!grid) return undefined;
    var active = true;
    function buttons() { return Array.prototype.slice.call(grid.querySelectorAll("button")); }
    function setAll(f) { buttons().forEach(function(b) { b.style.fontSize = f + "px"; }); }
    // Te breed: de tekst steekt uit de knop, of komt in de binnenmarge (padding) van de knop
    function knopTeBreed(b) {
      if (b.scrollWidth > b.clientWidth + 0.5) return true;
      if (!document.createRange) return false;
      var cs    = window.getComputedStyle(b);
      var avail = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var range = document.createRange();
      range.selectNodeContents(b);
      var rects = range.getClientRects ? range.getClientRects() : [];
      for (var i = 0; i < rects.length; i++) { if (rects[i].width > avail + 0.5) return true; }
      return false;
    }
    function tooWide() { return buttons().some(knopTeBreed); }
    // Te hoog: het blok begint in beeld maar loopt onder het scherm door (alleen bij chSmall gebruikt)
    function tooHigh() {
      var r = grid.getBoundingClientRect();
      return r.top >= 0 && r.top < window.innerHeight && r.bottom > window.innerHeight + 0.5;
    }
    function fit() {
      if (!active || !grid.isConnected) return;
      if (!formuleEenRegel) {
        setAll(chBase);
        var f = chBase;
        while (f > chMin && tooWide()) { f -= 1; setAll(f); }
        // Lange zinnen als keuze (chSmall): valt het blok onder het scherm, dan samen kleiner tot het past (Te hoog)
        if (chSmall) { while (f > chMin && tooHigh()) { f -= 1; setAll(f); } }
        setChFont(f === chBase ? null : f);
        return;
      }
      // Formule op één regel, alles of niets: eerst alle formule-knoppen nowrap, kleiner tot de drempel
      var bs      = buttons();
      var nw      = bs.map(function(b, i) { return isFormuleKeuze(vraag.choices[i]); });
      var drempel = Math.max(chMin, chSmall ? CH_SMALL_EEN_REGEL_MIN : CH_EEN_REGEL_MIN);
      bs.forEach(function(b, i) { b.style.whiteSpace = nw[i] ? "nowrap" : ""; });
      setAll(chBase);
      var g = chBase;
      while (g > drempel && tooWide()) { g -= 1; setAll(g); }
      if (tooWide() || !nw.some(Boolean)) {
        // Past niet (of geen formule): de hele set terug naar de gewone meting
        bs.forEach(function(b) { b.style.whiteSpace = ""; });
        nw = nw.map(function() { return false; });
        setAll(chBase);
        g = chBase;
        while (g > chMin && tooWide()) { g -= 1; setAll(g); }
      }
      setChFont(g === chBase ? null : g);
      setChNw(nw.some(Boolean) ? nw.map(function(x) { return x ? "1" : "0"; }).join("") : null);
    }
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return function() { active = false; window.removeEventListener("resize", fit); };
  }, [chKey, chBase, chMin, formuleEenRegel]);

  return (
    <div ref={chRef} style={{
      display: "grid",
      // minmax(0, 1fr): een brede keuze maakt de kolom nooit breder dan de helft
      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
      gap: tiny ? 8 : compact ? 10 : 12,
    }}>
      {vraag.choices.map(function(choice, ci) {
        var isSelected   = selected === choice;
        var isCorrectAns = choice === vraag.answer;
        var bg     = A.bgCard;
        var border = A.border;
        var color  = A.text;
        var shadow = A.shadow;

        if (feedback) {
          if (isCorrectAns) {
            bg = A.successBg; border = A.successBorder; color = A.successTxt; shadow = "none";
          } else if (isSelected) {
            bg = A.errorBg; border = A.errorBorder; color = A.errorTxt; shadow = "none";
          }
        }

        // vier vlaggen als keuze (vraag.keuzeVlaggen, modus Vlaggen): de knop toont de vlag; de keuze zelf blijft de naam (nakijken).
        // Hoogstens 112 px breed (een vierkante vlag 84 px): zo passen na een fout antwoord de uitleg en "Volgende vraag" nog op het scherm
        var vk = vraag.keuzeVlaggen && vraag.keuzeVlaggen[choice];
        return (
          <button
            key={choice}
            aria-label={vk ? "Vlag " + (ci + 1) : undefined}
            data-vlagkeuze={vk ? choice : undefined}
            onClick={function() { onChoice(choice); }}
            disabled={selected !== null}
            style={{
              padding: tiny ? "10px 8px" : compact ? "12px 10px" : "20px 12px",
              borderRadius: A.r16,
              border: "2.5px solid " + border,
              background: bg,
              color: color,
              // smallChoices en fout-spotters (muntrijen, woorden, hele sommen): 24; anders 38. Kleiner alleen als
              // een keuze niet past (zie Knopgrootte); alle vier de knoppen krijgen dan dezelfde letter
              fontSize: chFont || chBase,
              minWidth: 0,
              fontWeight: 900,
              boxShadow: shadow,
              transition: "background 0.15s, border-color 0.15s, transform 0.1s",
              cursor: selected !== null ? "default" : "pointer",
              WebkitTapHighlightColor: "transparent",
              minHeight: tiny ? 56 : compact ? 64 : 80,
              transform: "scale(1)",
              letterSpacing: -0.5,
              whiteSpace: (formuleEenRegel && chNw && chNw.charAt(ci) === "1") ? "nowrap" : undefined,
            }}
          >
            {vk ? (
              <img src={vlagUri(vk.svg)} alt="" draggable={false}
                style={{ display: "block", margin: "0 auto", width: vk.b >= vk.h ? "100%" : "75%", maxWidth: vk.b >= vk.h ? 112 : 84, aspectRatio: vk.b + " / " + vk.h, border: "1.5px solid " + VLAG_RAND, borderRadius: 4, boxSizing: "border-box" }} />
            ) : formuleEenRegel ? toonGelijkheid(choice) : choice}
          </button>
        );
      })}
    </div>
  );
}
