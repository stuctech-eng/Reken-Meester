// De vaardigheden van de modus Nederlandse geschiedenis (gs_nederland): gs01 en gs02 (G1-1), gs03 tot en met gs07 (G1-2), gs08 (G1-3, Gevorderd), plan G1 par. 4.
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt de motor (motor.js) uit de gegevens (geschiedenis-nl.js); beide
// laden pas bij het openen van de modus (laden.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Zelfde haken als de modus Vlaggen: beheersing per kennisitem (opAntwoord, kennisSleutels, itemVoorwaarde, extraVoorwaarde) en de
// uitleg bij een fout antwoord (uitlegBijFout: de uitleg van de vraag met de bron). gs01 tot en met gs07 zijn Basis (B), gs08 is Gevorderd (G).

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "./laden.js";

var BRON = "geschiedenis-nl";
export var LADER_GESCHIEDENIS_NL = maakLader(BRON);

// onderdelen: een onderdeel (de vragen van de vaardigheid uit de gegevens); de sessie van Topografie (topo/sessie.js) verwacht het veld
var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "gs01", label: "De tien tijdvakken", desc: "De tijdvakken in volgorde, met hun jaren", minCorrect: 14, onderdelen: VRAGEN },
  { id: "gs02", label: "Tijd van televisie en computer", desc: "De elf vensters van de Canon vanaf 1950", minCorrect: 25, onderdelen: VRAGEN },
  { id: "gs03", label: "Tijd van wereldoorlogen", desc: "De vijf vensters van 1900 tot 1950", minCorrect: 9, onderdelen: VRAGEN },
  { id: "gs04", label: "Pruiken en revoluties, burgers en stoommachines", desc: "De elf vensters van 1700 tot 1900", minCorrect: 28, onderdelen: VRAGEN },
  { id: "gs05", label: "Tijd van ontdekkers en hervormers", desc: "De drie vensters van 1500 tot 1600", minCorrect: 6, onderdelen: VRAGEN },
  { id: "gs06", label: "Tijd van regenten en vorsten", desc: "De tien vensters van 1600 tot 1700", minCorrect: 15, onderdelen: VRAGEN },
  { id: "gs07", label: "Van jagers en boeren tot steden en staten", desc: "De tien vensters tot 1500", minCorrect: 23, onderdelen: VRAGEN },
  { id: "gs08", niveau: "G", label: "Wat was eerder?", desc: "Twee gebeurtenissen in de goede volgorde zetten", minCorrect: 17, onderdelen: VRAGEN },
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
  gs03: {
    strategy: "Twee oorlogen",
    tip: "In de Eerste Wereldoorlog (1914 tot 1918) bleef Nederland neutraal. In de Tweede Wereldoorlog werd Nederland bezet, van mei 1940 tot 1945.",
    uitleg: "Het tijdvak van de wereldoorlogen loopt van 1900 tot 1950. De Canon kiest er vijf vensters: de Eerste Wereldoorlog, Anton de Kom, de Tweede Wereldoorlog, Anne Frank en Indonesië.",
    voorbeeld: "Duitsland viel Nederland binnen op 10 mei 1940.\nIndonesië werd op 27 december 1949 officieel onafhankelijk.",
  },
  gs04: {
    strategy: "Voor of na 1800",
    tip: "De achttiende eeuw (1700 tot 1800) is de tijd van pruiken en revoluties; de negentiende eeuw (1800 tot 1900) de tijd van burgers en stoommachines. Kijk naar het jaar of de levensjaren van het venster.",
    uitleg: "Een venster valt in een tijdvak, ook als het verhaal over de grens loopt. Eise Eisinga leefde tot 1828 en Napoleon tot 1821, toch staan ze bij de pruiken en revoluties. Koning Willem I werd in 1772 geboren en staat bij de burgers en stoommachines.",
    voorbeeld: "Sara Burgerhart (1782) hoort bij de tijd van pruiken en revoluties.\nDe eerste spoorlijn (1839) hoort bij de tijd van burgers en stoommachines.",
  },
  gs05: {
    strategy: "De Opstand",
    tip: "In de zestiende eeuw kwamen de Nederlanden in opstand tegen de Spaanse koning Filips II. Willem van Oranje leidde de Opstand.",
    uitleg: "Het tijdvak van ontdekkers en hervormers loopt van 1500 tot 1600. De Canon kiest er drie vensters: de Opstand, Willem van Oranje en Johan van Oldenbarnevelt.",
    voorbeeld: "In 1581 zwoeren de Staten-Generaal Filips II af met het Plakkaat van Verlatinghe.\nIn 1648 erkende Spanje de Republiek met de Vrede van Münster.",
  },
  gs06: {
    strategy: "De Gouden Eeuw",
    tip: "De zeventiende eeuw (1600 tot 1700) was de bloeitijd van de Republiek: handel (VOC), kunst (Rembrandt) en wetenschap (Huygens). Maar ook de slavernij hoort bij dit tijdvak.",
    uitleg: "Het tijdvak van regenten en vorsten loopt van 1600 tot 1700. De Canon kiest er tien vensters, van de VOC tot de slavernij.",
    voorbeeld: "De VOC werd in 1602 opgericht.\nDe Statenbijbel verscheen in 1637.",
  },
  gs07: {
    strategy: "Lange tijdvakken",
    tip: "De eerste vier tijdvakken zijn lang: tot 3000 voor Christus, tot 500, tot 1000 en tot 1500. Kijk of een venster over de prehistorie, de Romeinen, de vroege middeleeuwen of de steden gaat.",
    uitleg: "De Canon kiest tien vensters van Trijntje (rond 5500 voor Christus) tot Erasmus (overleden in 1536). Erasmus en Jeroen Bosch leefden ook na 1500, maar staan toch in de tijd van steden en staten.",
    voorbeeld: "Willibrord (658 tot 739) hoort bij de tijd van monniken en ridders.\nDe Hanze (vanaf 1356) hoort bij de tijd van steden en staten.",
  },
  gs08: {
    strategy: "Ankerjaren",
    tip: "Onthoud een paar vaste ankers, zoals 1602 (de VOC), 1848 (de Grondwet) en 1940 (de Duitse inval). Zet een gebeurtenis eerst voor of na zo'n anker.",
    uitleg: "Elke vraag vergelijkt twee gebeurtenissen waarvan het jaar zeker is: je hebt ze eerder als jaartalvraag gezien. Soms liggen ze ver uit elkaar, soms maar een paar jaar.",
    voorbeeld: "De eerste trein reed in 1839, de nieuwe Grondwet kwam in 1848: de trein was eerder.\nDe watersnoodramp (1953) was eerder dan de ontdekking van het gas bij Slochteren (1959).",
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
