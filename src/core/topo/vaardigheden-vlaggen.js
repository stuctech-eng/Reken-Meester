// De vaardigheden van de modus Vlaggen (topo_vlaggen), deel V1: vl01 en vl02, de vlaggen van Europa (plan T1 deel 4, par. 4.1).
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt data.js en de vlaggen staan in vlaggen/vlaggen-europa.js; beide laden
// pas bij het openen van de modus (laden.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// vl01: West- en Noord-Europa (19 landen), vl02: Zuid- en Oost-Europa met de grenslanden (25 + 6); de regio's zoals in de modus
// Europa (VN, M49). Per land beide richtingen: vlag -> land en land -> vlag (sjabloon vlag, S4).

import { createSkills } from "../skills/flow.js";
import { topo } from "./laden.js";
import { REGIO, GRENSLANDEN } from "./vaardigheden-europa.js";

export var TOPO_VLAGGEN_KAARTEN = ["vlaggen-europa"];

var WEST_NOORD = REGIO.west.concat(REGIO.noord).sort();
var ZUID_OOST = REGIO.zuid.concat(REGIO.oost, GRENSLANDEN.filter(function(x) { return x !== "RUS"; })).sort();
export var VLAG_LIJSTEN = { vl01: WEST_NOORD, vl02: ZUID_OOST };

function naarLand(ids) { return { sjabloon: "vlag", richting: "land", ids: ids }; }
function naarVlag(ids) { return { sjabloon: "vlag", richting: "vlag", ids: ids }; }

var DEFS = [
  { id: "vl01", label: "Vlaggen van West- en Noord-Europa", desc: "De vlaggen van 19 landen herkennen, in beide richtingen", minCorrect: 38, onderdelen: [
    naarLand(WEST_NOORD), naarVlag(WEST_NOORD) ] },
  { id: "vl02", label: "Vlaggen van Zuid- en Oost-Europa", desc: "De vlaggen van 31 landen herkennen, ook Turkije en de landen van de Kaukasus, in beide richtingen", minCorrect: 62, onderdelen: [
    naarLand(ZUID_OOST), naarVlag(ZUID_OOST) ] },
];

var HULP = {
  vl01: {
    strategy: "Kleur en richting",
    tip: "Kijk eerst naar de kleuren, dan of de banen liggend of staand zijn. Nederland en Luxemburg zijn allebei rood-wit-blauw liggend; bij Luxemburg is het blauw lichter. Duitsland (liggend) en België (staand) hebben dezelfde kleuren.",
    uitleg: "De Scandinavische landen (Denemarken, Noorwegen, Zweden, Finland en IJsland) hebben allemaal een kruis dat iets naar links staat; alleen de kleuren verschillen. Ierland is groen-wit-oranje, staand. Frankrijk is blauw-wit-rood, staand.",
    voorbeeld: "Een geel kruis op blauw: Zweden. Een wit kruis op rood: Denemarken. Een blauw kruis op wit: Finland.",
  },
  vl02: {
    strategy: "Kleur en wapen",
    tip: "Veel vlaggen in het oosten hebben liggende banen in wit, blauw en rood, in een andere volgorde. Kijk dan naar het wapen: Slowakije, Slovenië, Servië en Kroatië hebben elk een ander wapen. Rusland heeft geen wapen.",
    uitleg: "Italië is groen-wit-rood, staand (Ierland is groen-wit-oranje). Roemenië is blauw-geel-rood, staand; Moldavië en Andorra lijken erop, maar hebben een wapen in het midden. Hongarije is rood-wit-groen liggend, Bulgarije wit-groen-rood.",
    voorbeeld: "Een rode vlag met een witte halve maan en ster: Turkije. Een witte vlag met vijf rode kruisen: Georgië.",
  },
};

var RUW = DEFS.map(function(v) {
  var h = HULP[v.id];
  return {
    id: v.id, label: v.label, desc: v.desc, minCorrect: v.minCorrect,
    strategy: h.strategy, tip: h.tip, uitleg: h.uitleg, voorbeeld: h.voorbeeld,
    deck: true,
    make: function() { return topo().maak(v, DEFS); },
  };
});

var GEMAAKT = createSkills("topo_vlaggen", RUW);
// Beheersing per kennisitem (de vlag van een land), zoals in de modus Europa; beide vaardigheden zijn Basis (B)
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return topo().opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q, keuze) { return topo().uitlegBijFout(q, keuze); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return topo().sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return topo().itemsOk(def); };
});
export var TOPO_VLAGGEN_SKILLS = GEMAAKT.list;
export var TOPO_VLAGGEN_ORDER = DEFS.map(function(v) { return v.id; });
export var TOPO_VLAGGEN_DEFS = DEFS;
