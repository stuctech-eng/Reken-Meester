// De vaardigheden van de modus Nederlandse geschiedenis (gs_nederland), deel G1-1: gs01 en gs02 (plan G1 par. 4).
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt de motor (motor.js) uit de gegevens (geschiedenis-nl.js); beide
// laden pas bij het openen van de modus (laden.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Zelfde haken als de modus Vlaggen: beheersing per kennisitem (opAntwoord, kennisSleutels, itemVoorwaarde, extraVoorwaarde) en de
// uitleg bij een fout antwoord (uitlegBijFout: de uitleg van de vraag met de bron). Beide vaardigheden zijn Basis (B).

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "./laden.js";

var BRON = "geschiedenis-nl";
export var LADER_GESCHIEDENIS_NL = maakLader(BRON);

// onderdelen: een onderdeel (de vragen van de vaardigheid uit de gegevens); de sessie van Topografie (topo/sessie.js) verwacht het veld
var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "gs01", label: "De tien tijdvakken", desc: "De tijdvakken in volgorde, met hun jaren", minCorrect: 14, onderdelen: VRAGEN },
  { id: "gs02", label: "Tijd van televisie en computer", desc: "De elf vensters van de Canon vanaf 1950", minCorrect: 25, onderdelen: VRAGEN },
];

var HULP = {
  gs01: {
    strategy: "Eeuwen tellen",
    tip: "Van 1500 tot 1900 duurt elk tijdvak precies een eeuw: ontdekkers en hervormers (1500 tot 1600), regenten en vorsten (1600 tot 1700), pruiken en revoluties (1700 tot 1800) en burgers en stoommachines (1800 tot 1900).",
    uitleg: "De tien tijdvakken zijn een indeling van de geschiedenis voor het onderwijs, gemaakt door de commissie-De Rooy. Het zijn afspraken over namen en jaren, geen harde grenzen in de geschiedenis zelf.",
    voorbeeld: "Een gebeurtenis uit 1650 hoort bij de tijd van regenten en vorsten (1600 tot 1700).\nEen gebeurtenis uit 1920 hoort bij de tijd van wereldoorlogen (1900 tot 1950).",
  },
  gs02: {
    strategy: "Venster en tijdvak",
    tip: "De Canon zet elf vensters in de tijd van televisie en computer (vanaf 1950). Een venster staat altijd in een tijdvak, ook als het verhaal eerder begint.",
    uitleg: "De Canon kiest voor elk venster een tijdvak. Soms begint het verhaal eerder: de haven van Rotterdam (vanaf ongeveer 1880) en Marga Klompé (geboren in 1912) staan toch in de tijd van televisie en computer.",
    voorbeeld: "De watersnood (1 februari 1953) en Srebrenica (1995) zijn twee vensters uit dit tijdvak.",
  },
};

var RUW = DEFS.map(function(v) {
  var h = HULP[v.id];
  return {
    id: v.id, label: v.label, desc: v.desc, minCorrect: v.minCorrect,
    strategy: h.strategy, tip: h.tip, uitleg: h.uitleg, voorbeeld: h.voorbeeld,
    deck: true,
    make: function() { return kennis(BRON).maak(v, DEFS); },
  };
});

var GEMAAKT = createSkills("gs_nederland", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return kennis(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return kennis(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return kennis(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return kennis(BRON).itemsOk(def); };
});
export var GESCH_NL_SKILLS = GEMAAKT.list;
export var GESCH_NL_ORDER = DEFS.map(function(v) { return v.id; });
export var GESCH_NL_DEFS = DEFS;
