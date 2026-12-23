// De vaardigheden van de modus Spreekwoorden (nl_spreekwoorden), groep Nederlandse taal (plan NT1 par. 2 en 12, fase NT9): wat
// betekent het spreekwoord, maak het spreekwoord af, en welk spreekwoord past bij een situatie. De vragen maakt de kennis-motor
// (kennis/motor.js) uit de gegevens (spreekwoorden.js); beide laden pas bij het openen van de modus (kennis/laden.js, bron
// "spreekwoorden-nl").
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Niveaus: sw01 Basis, sw02 en sw03 Gevorderd. sw02 kan gekozen of getypt worden (schakelaar Kiezen | Typen, typenNaam); de rest is
// kiezen.

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "../kennis/laden.js";

var BRON = "spreekwoorden-nl";
export var LADER_SPREEKWOORDEN = maakLader(BRON);

var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "sw01", label: "Wat betekent het?", desc: "De betekenis van een bekend spreekwoord", minCorrect: 12, onderdelen: VRAGEN },
  { id: "sw02", niveau: "G", typen: true, label: "Maak het af", desc: "Welk woord ontbreekt in het spreekwoord?", minCorrect: 12, onderdelen: VRAGEN },
  { id: "sw03", niveau: "G", label: "Welk spreekwoord past?", desc: "Een situatie uit het dagelijks leven", minCorrect: 12, onderdelen: VRAGEN },
];

var HULP = {
  sw01: {
    strategy: "Niet letterlijk nemen",
    tip: "Een spreekwoord is een vaste wijsheid. Het gaat bijna nooit over het paard, de appel of het weer zelf, maar over mensen.",
    uitleg: "Een spreekwoord is een vaste zin met een algemene les, zoals Haastige spoed is zelden goed. De woorden zijn een beeld; de betekenis gaat over hoe mensen zich gedragen.",
    voorbeeld: "Na regen komt zonneschijn: na een moeilijke tijd komt er weer iets beters.",
  },
  sw02: {
    strategy: "Zeg het hardop",
    tip: "Zeg het spreekwoord in je hoofd hardop. Het woord dat je al vaak hebt gehoord, is meestal het goede.",
    uitleg: "Een spreekwoord heeft een vaste vorm. Een ander woord met ongeveer dezelfde betekenis maakt het geen spreekwoord meer.",
    voorbeeld: "De appel valt niet ver van de boom (niet: van de tak).",
  },
  sw03: {
    strategy: "Wat is de les?",
    tip: "Vraag je af wat de les van het verhaal is. Zoek dan het spreekwoord met die betekenis.",
    uitleg: "Elk spreekwoord past bij een eigen soort situatie. Kijk niet naar losse woorden die in de situatie en het spreekwoord voorkomen, maar naar de betekenis.",
    voorbeeld: "Iemand juicht te vroeg en verliest toch: Wie het laatst lacht, lacht het best.",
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

var GEMAAKT = createSkills("nl_spreekwoorden", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return kennis(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return kennis(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return kennis(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return kennis(BRON).itemsOk(def); };
  // De schakelaar Kiezen | Typen (inputResolve.js, typingAvailableFor): bij de vaardigheden die gekozen of getypt kunnen worden
  if (def.typen) sk.typenNaam = true;
});
export var SPREEKWOORDEN_SKILLS = GEMAAKT.list;
export var SPREEKWOORDEN_ORDER = DEFS.map(function(v) { return v.id; });
export var SPREEKWOORDEN_DEFS = DEFS;
