// De vaardigheden van de modus Woordenschat (nl_woordenschat), groep Nederlandse taal (plan NT1 par. 2, 9 en 12, fase NT4): wat
// betekent dit woord, synoniem in de zin, uitdrukkingen, en het woord bij de omschrijving (Meesterschap, typen).
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt de kennis-motor (kennis/motor.js) uit de gegevens
// (woordenschat.js); beide laden pas bij het openen van de modus (kennis/laden.js, bron "woordenschat-nl").
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Niveaus: wb01 en wb02 Basis, wb03 Gevorderd, wb04 Meesterschap. wb04 is altijd typen (alleenTypen in de gegevens), zoals
// Meesterschap bij Spelling; daarom heeft deze modus geen schakelaar Kiezen | Typen.

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "../kennis/laden.js";

var BRON = "woordenschat-nl";
export var LADER_WOORDENSCHAT = maakLader(BRON);

var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "wb01", label: "Wat betekent dit woord?", desc: "Bijna vergeten woorden in een zin", minCorrect: 12, onderdelen: VRAGEN },
  { id: "wb02", label: "Ander woord", desc: "Welk gewoon woord past in de zin?", minCorrect: 10, onderdelen: VRAGEN },
  { id: "wb03", niveau: "G", label: "Uitdrukkingen", desc: "Wat betekent de uitdrukking?", minCorrect: 10, onderdelen: VRAGEN },
  { id: "wb04", niveau: "M", label: "Typ het woord", desc: "Het woord bij de omschrijving zelf schrijven", minCorrect: 12, onderdelen: VRAGEN },
];

var HULP = {
  wb01: {
    strategy: "Lees de zin",
    tip: "De zin geeft een hint. Een stoel die je beter niet kunt gebruiken, is waarschijnlijk gammel. Vervang het woord door elke keuze en kijk welke zin klopt.",
    uitleg: "Veel woorden zijn bijna vergeten, maar je komt ze nog tegen in boeken, kranten en gesprekken. Leer ze in een zin: dan onthoud je ook hoe je ze gebruikt.",
    voorbeeld: "krakkemikkig: gammel, bijna uit elkaar vallend\nkuieren: rustig wandelen",
  },
  wb02: {
    strategy: "Vervang en lees opnieuw",
    tip: "Zet elke keuze op de plaats van het oude woord en lees de zin opnieuw. Het goede woord laat de betekenis precies hetzelfde.",
    uitleg: "Een synoniem is een woord met dezelfde betekenis. Vaak geldt dat alleen in een bepaalde zin; daarom staat het woord hier altijd in een zin.",
    voorbeeld: "een kiekje maken = een foto maken\nje ziet er pips uit = je ziet er bleek uit",
  },
  wb03: {
    strategy: "Denk aan het beeld",
    tip: "Veel uitdrukkingen komen van een oud beeld: een ridder met een schild, een worstelaar met zijn knie op de tegenstander. Het beeld helpt om de betekenis te onthouden.",
    uitleg: "Een uitdrukking betekent iets anders dan de losse woorden. Wie iets in zijn schild voert, heeft geen schild maar een geheim plan.",
    voorbeeld: "een uiltje knappen: een dutje doen\nveel voeten in de aarde hebben: veel moeite kosten",
  },
  wb04: {
    strategy: "Eerst zeggen, dan schrijven",
    tip: "Zeg het woord in gedachten en schrijf het dan klank voor klank. Let op dubbele medeklinkers, zoals in krakkemikkig en kattebelletje. Gevraagd wordt het bijna vergeten woord, niet een gewoon woord met dezelfde betekenis.",
    uitleg: "Bij Meesterschap schrijf je het woord zelf. Hoofdletters tellen niet mee. Een klein schrijffoutje telt als fout, maar de app zegt dan: bijna goed, let op de spelling.",
    voorbeeld: "omslachtig gedoe: rompslomp\nrustig wandelen: kuieren",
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

var GEMAAKT = createSkills("nl_woordenschat", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return kennis(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return kennis(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return kennis(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return kennis(BRON).itemsOk(def); };
});
export var WOORDENSCHAT_SKILLS = GEMAAKT.list;
export var WOORDENSCHAT_ORDER = DEFS.map(function(v) { return v.id; });
export var WOORDENSCHAT_DEFS = DEFS;
