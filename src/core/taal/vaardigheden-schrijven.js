// De vaardigheden van de modus Schrijven (nl_schrijven), groep Nederlandse taal (plan NT1 par. 2, 7.4 en 12, fase NT6): aanhef,
// slotgroet, u of je, en briefregels, als keuzevragen. Daarbij het schrijfblok (subject.schrijfblok): zelf schrijven, met tips.
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt de kennis-motor (kennis/motor.js) uit de gegevens
// (schrijven.js); beide laden pas bij het openen van de modus (kennis/laden.js, bron "schrijven-nl").
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Niveaus: sc01 en sc02 Basis, sc03 en sc04 Gevorderd. Alles kiezen (de schrijfvorm zelf oefen je op het schrijfblok); geen
// schakelaar Kiezen | Typen.

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "../kennis/laden.js";

var BRON = "schrijven-nl";
export var LADER_SCHRIJVEN = maakLader(BRON);

var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "sc01", label: "Aanhef", desc: "Hoe begin je een brief of e-mail?", minCorrect: 7, onderdelen: VRAGEN },
  { id: "sc02", label: "Slotgroet", desc: "Hoe sluit je netjes af?", minCorrect: 5, onderdelen: VRAGEN },
  { id: "sc03", niveau: "G", label: "U of je", desc: "De juiste toon, en die volhouden", minCorrect: 5, onderdelen: VRAGEN },
  { id: "sc04", niveau: "G", label: "Briefregels", desc: "Komma, kleine letters en geen afkortingen", minCorrect: 6, onderdelen: VRAGEN },
];

var HULP = {
  sc01: {
    strategy: "Wie leest het?",
    tip: "Denk aan de lezer. Officieel of onbekend: Geachte. Beleefd maar persoonlijk: Beste. Familie en vrienden: Hoi of Hallo met de voornaam. Een groep: een verzamelnaam, zoals Beste buren.",
    uitleg: "De aanhef zet de toon van je brief. Ken je de naam, noem die dan. Een functie schrijf je met een kleine letter: Geachte burgemeester. In Nederland komt er een komma achter.",
    voorbeeld: "Geachte heer Janssen,\nBeste mevrouw Peeters,\nHoi Marja,",
  },
  sc02: {
    strategy: "Past bij de aanhef",
    tip: "Begon je met Geachte of Beste, sluit dan af met Met vriendelijke groet. Begon je met Hoi, dan past Groetjes of Tot binnenkort. Schrijf de groet altijd voluit.",
    uitleg: "De slotgroet past bij de toon van de brief. Afkortingen als mvg of gr geven een slordige en respectloze indruk.",
    voorbeeld: "zakelijk: Met vriendelijke groet\ninformeel: Groetjes, Prettig weekend",
  },
  sc03: {
    strategy: "Kies en houd vol",
    tip: "Klacht, bezwaar of officiële brief: u. Vacature of iets leuks en persoonlijks: vaak je. Kies één vorm en gebruik die in de hele tekst.",
    uitleg: "Met u bewaar je afstand, met je klink je persoonlijker. Een mix van u en je is verwarrend. U en uw schrijf je met een kleine letter.",
    voorbeeld: "Kunt u mij laten weten of u mijn brief hebt ontvangen?",
  },
  sc04: {
    strategy: "Klein waar het kan",
    tip: "Maanden, functies en u krijgen een kleine letter. Na de aanhef een komma. De slotgroet voluit.",
    uitleg: "Een paar vaste afspraken maken een brief verzorgd. Het schrijfblok onderaan geeft tips volgens dezelfde regels.",
    voorbeeld: "12 december 2026\nGeachte burgemeester,\nHartelijk dank voor uw brief.",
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

var GEMAAKT = createSkills("nl_schrijven", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return kennis(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return kennis(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return kennis(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return kennis(BRON).itemsOk(def); };
});
export var SCHRIJF_SKILLS = GEMAAKT.list;
export var SCHRIJF_ORDER = DEFS.map(function(v) { return v.id; });
export var SCHRIJF_DEFS = DEFS;
