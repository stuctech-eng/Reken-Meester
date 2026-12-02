// De vaardigheden van de modus Europa (topo_europa), deel E1: eu01 tot en met eu11 (plan E1 par. 5; plan T1 deel 3).
// eu11 (op de grens van Europa en Azie): de ligging is berekend uit de grens van besluit E1-b (afgeleid/europa-ligging.js).
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt data.js, dat pas bij het openen van de modus laadt (laden.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// De landen per regio volgens de VN (M49, items/landen.js feit werelddeel.groep); test-topo-europa.mjs controleert de lijsten.
// De kleine staten (Andorra, Liechtenstein, Luxemburg, Malta, Monaco, San Marino, Vaticaanstad) staan alleen in eu06, met een
// ingezoomd beginbeeld; in eu02 tot en met eu05 blijven ze op de kaart en tikbaar, maar worden ze niet gevraagd.
// Namen volgens de Taalunie (Wit-Rusland, Kiev; Belarus en Kyiv zijn goedgekeurde varianten).

import { createSkills } from "../skills/flow.js";
import { topo } from "./laden.js";

export var TOPO_EUROPA_KAARTEN = ["europa", "wereld"];

var K = "europa", L = "landen";
export var REGIO = {
  west: ["AUT", "BEL", "CHE", "DEU", "FRA", "LIE", "LUX", "MCO", "NLD"],
  noord: ["DNK", "EST", "FIN", "GBR", "IRL", "ISL", "LTU", "LVA", "NOR", "SWE"],
  zuid: ["ALB", "AND", "BIH", "ESP", "GRC", "HRV", "ITA", "MKD", "MLT", "MNE", "PRT", "SMR", "SRB", "SVN", "VAT"],
  oost: ["BGR", "BLR", "CZE", "HUN", "MDA", "POL", "ROU", "RUS", "SVK", "UKR"]
};
// De grensgevallen (modusEuropa in items/landen.js) en Rusland
export var GRENSLANDEN = ["ARM", "AZE", "CYP", "GEO", "KAZ", "RUS", "TUR"];
export var KLEINE_STATEN = ["AND", "LIE", "LUX", "MCO", "MLT", "SMR", "VAT"];
function zonderKlein(lijst) { return lijst.filter(function(x) { return KLEINE_STATEN.indexOf(x) < 0; }); }
// Nederland heeft geen gewone hoofdstadvraag (bijzonder geval, T1 par. 3.6; Amsterdam staat in nb05)
function zonderNL(lijst) { return lijst.filter(function(x) { return x !== "NLD"; }); }

function benoemLand(ids) { return { sjabloon: "benoem", kaart: K, laag: L, prefix: "", vraag: "Welk land is oranje?", typen: false, zonder: [], ids: ids }; }
function wijsLand(ids) { return { sjabloon: "wijs-aan", kaart: K, laag: L, prefix: "", soortwoord: "het land", zonder: [], ids: ids, inzoomen: true }; }
// De hoofdsteden van een regio: beide richtingen; de foute keuzes uit dezelfde regio
function hoofdstadVan(landen) {
  return { sjabloon: "relatie", relatie: "hoofdstad-van", gevraagd: "van", prefix: "", zonder: [], doelIds: landen,
    pool: function() { return { ids: topo().relaties("hoofdstad-van").filter(function(r) { return landen.indexOf(r.naar) >= 0; }).map(function(r) { return r.van; }) }; },
    tekst: function(n) { return "Wat is de hoofdstad van " + n + "?"; } };
}
function landVan(landen) {
  return { sjabloon: "relatie", relatie: "hoofdstad-van", gevraagd: "naar", prefix: "", zonder: [], doelIds: landen, pool: { ids: landen.slice() },
    tekst: function(n) { return "Van welk land is " + n + " de hoofdstad?"; } };
}

// eu01: de zes stukken van de grens van Europa en Azie (besluit E1-b), in drie lagen van de kaart europa
var GRENS = ["grens-oeralgebergte", "rivier-oeral", "zee-kaspische-zee", "grens-kaukasus", "zee-zwarte-zee", "zeestraat-bosporus-dardanellen"];
// samen (Dick 02-12-2026): alle zes stukken samen op de kaart en aan te tikken, de hele grens in beeld
function benoemGrens(laag) { return { sjabloon: "benoem", kaart: K, laag: laag, prefix: "", vraag: "Welk stuk van de grens van Europa is oranje?", typen: false, zonder: [], keuzeIds: GRENS.slice(), samen: GRENS.slice() }; }
// eu01 (E1-e): de zeven werelddelen op de kleine wereldkaart (keuze Dick 01-12-2026); Europa en Azie volgens E1-b. De kaart begint op
// x2 rond het oranje werelddeel, zodat je kunt slepen en met x1 het geheel ziet (Dick 01-12-2026: bij x1 kon je niet slepen)
var WERELDDEEL = { sjabloon: "benoem", kaart: "wereld", laag: "werelddelen", prefix: "", vraag: "Welk werelddeel is oranje?", typen: false, zonder: [], startZoom: 2 };
// aanwijzen vanaf de hele kaart (vrijeStart): een beginbeeld rond het gevraagde stuk zou het antwoord verraden
function wijsGrens(laag, ids, soortwoord) { return { sjabloon: "wijs-aan", kaart: K, laag: laag, prefix: "", soortwoord: soortwoord, zonder: [], ids: ids, vrijeStart: true, samen: GRENS.slice() }; }

// eu11: geheel of deels in Europa (sjabloon status met het afgeleide feit inEuropa)
function ligging(ids) {
  return { sjabloon: "status", feit: "inEuropa", kaart: K, laag: L, prefix: "", zonder: [], ids: ids,
    omschrijving: { europa: "helemaal in Europa", deels: "deels in Europa, deels in Azië", azie: "helemaal in Azië" },
    tekst: function(n) { return "Waar ligt " + n + "?"; } };
}

var DEFS = [
  { id: "eu01", label: "De grens van Europa", desc: "Europa tussen de werelddelen, en de zes stukken van de grens tussen Europa en Azië benoemen en aanwijzen", minCorrect: 19, onderdelen: [
    WERELDDEEL, benoemGrens("grens-lijnen"), benoemGrens("grens-rivier"), benoemGrens("grens-zeeen"),
    wijsGrens("grens-lijnen", ["grens-oeralgebergte"], "de grens over het"), wijsGrens("grens-lijnen", ["grens-kaukasus"], "de grens over de"),
    wijsGrens("grens-rivier", ["rivier-oeral"], "de rivier de"), wijsGrens("grens-zeeen", ["zee-kaspische-zee", "zee-zwarte-zee", "zeestraat-bosporus-dardanellen"], "de") ] },
  { id: "eu02", label: "Landen van West-Europa", desc: "Zes landen van West-Europa benoemen en aanwijzen", minCorrect: 12, onderdelen: [
    benoemLand(zonderKlein(REGIO.west)), wijsLand(zonderKlein(REGIO.west)) ] },
  { id: "eu03", label: "Landen van Noord-Europa", desc: "Tien landen van Noord-Europa benoemen en aanwijzen", minCorrect: 20, onderdelen: [
    benoemLand(zonderKlein(REGIO.noord)), wijsLand(zonderKlein(REGIO.noord)) ] },
  { id: "eu04", label: "Landen van Zuid-Europa", desc: "Elf landen van Zuid-Europa benoemen en aanwijzen", minCorrect: 22, onderdelen: [
    benoemLand(zonderKlein(REGIO.zuid)), wijsLand(zonderKlein(REGIO.zuid)) ] },
  { id: "eu05", label: "Landen van Oost-Europa", desc: "Tien landen van Oost-Europa benoemen en aanwijzen", minCorrect: 20, onderdelen: [
    benoemLand(zonderKlein(REGIO.oost)), wijsLand(zonderKlein(REGIO.oost)) ] },
  { id: "eu06", label: "De kleine staten", desc: "Andorra, Liechtenstein, Luxemburg, Malta, Monaco, San Marino en Vaticaanstad aanwijzen", minCorrect: 7, onderdelen: [
    wijsLand(KLEINE_STATEN.slice()) ] },
  { id: "eu07", label: "Hoofdsteden van West-Europa", desc: "De hoofdsteden van West-Europa, in beide richtingen", minCorrect: 16, onderdelen: [
    hoofdstadVan(zonderNL(REGIO.west)), landVan(zonderNL(REGIO.west)) ] },
  { id: "eu08", label: "Hoofdsteden van Noord-Europa", desc: "De hoofdsteden van Noord-Europa, in beide richtingen", minCorrect: 20, onderdelen: [
    hoofdstadVan(REGIO.noord), landVan(REGIO.noord) ] },
  { id: "eu09", label: "Hoofdsteden van Zuid-Europa", desc: "De hoofdsteden van Zuid-Europa, in beide richtingen", minCorrect: 30, onderdelen: [
    hoofdstadVan(REGIO.zuid), landVan(REGIO.zuid) ] },
  { id: "eu10", label: "Hoofdsteden van Oost-Europa", desc: "De hoofdsteden van Oost-Europa, in beide richtingen", minCorrect: 20, onderdelen: [
    hoofdstadVan(REGIO.oost), landVan(REGIO.oost) ] },
  { id: "eu11", label: "Op de grens van Europa en Azië", desc: "Rusland, Turkije, Kazachstan en de landen van de Kaukasus, en Cyprus: waar ze liggen, aanwijzen en hun hoofdstad", minCorrect: 28, onderdelen: [
    ligging(GRENSLANDEN), wijsLand(GRENSLANDEN), hoofdstadVan(GRENSLANDEN), landVan(GRENSLANDEN) ] },
];

var HULP = {
  eu01: {
    strategy: "Van noord naar zuid",
    tip: "Volg de grens van boven naar beneden: het Oeralgebergte, de rivier de Oeral, de Kaspische Zee, de Kaukasus, de Zwarte Zee en dan de Bosporus en de Dardanellen bij Istanbul.",
    uitleg: "Er zijn zeven werelddelen: Europa, Azië, Afrika, Noord-Amerika, Zuid-Amerika, Oceanië en Antarctica. Europa en Azië liggen op hetzelfde stuk land. Daarom is afgesproken waar de grens ligt: over de top van het Oeralgebergte en de Kaukasus (waar het water naar twee kanten wegstroomt), langs de rivier de Oeral en door de zeeën ertussen. Tussen de Bosporus en de Dardanellen ligt de Zee van Marmara.",
    voorbeeld: "Welk stuk van de grens is oranje? Een lange lijn van noord naar zuid, ver in Rusland: dat is de grens over het Oeralgebergte.",
  },
  eu02: {
    strategy: "West-Europa",
    tip: "Frankrijk is het grote land in het westen. Duitsland ligt in het midden, met Nederland en België aan de Noordzee. Zwitserland en Oostenrijk liggen in de Alpen.",
    uitleg: "West-Europa volgens de indeling van de VN: België, Duitsland, Frankrijk, Nederland, Oostenrijk en Zwitserland, en de kleine staten Liechtenstein, Luxemburg en Monaco (die oefen je in De kleine staten).",
    voorbeeld: "Tik het land Oostenrijk aan: ga vanuit Duitsland naar het zuidoosten, het langgerekte land in de Alpen, ten oosten van Zwitserland.",
  },
  eu03: {
    strategy: "Noord-Europa",
    tip: "Noorwegen, Zweden en Finland liggen naast elkaar in het noorden. Denemarken ligt boven Duitsland. Estland, Letland en Litouwen liggen van noord naar zuid aan de Oostzee.",
    uitleg: "Noord-Europa volgens de VN: de Scandinavische landen, Finland, IJsland, de drie Baltische staten, en ook het Verenigd Koninkrijk en Ierland.",
    voorbeeld: "Tik het land Letland aan: van de drie Baltische staten aan de Oostzee is het de middelste, tussen Estland (noord) en Litouwen (zuid).",
  },
  eu04: {
    strategy: "Zuid-Europa",
    tip: "Spanje en Portugal liggen op het Iberisch Schiereiland, Italië is de laars, Griekenland ligt helemaal in het zuidoosten. Daartussen liggen de landen van de Balkan.",
    uitleg: "Zuid-Europa volgens de VN: Spanje, Portugal, Italië, Griekenland en de landen van de westelijke Balkan (Slovenië, Kroatië, Bosnië en Herzegovina, Servië, Montenegro, Albanië, Noord-Macedonië). Andorra, Malta, San Marino en Vaticaanstad oefen je in De kleine staten.",
    voorbeeld: "Tik het land Albanië aan: aan de kust van de Adriatische Zee, tussen Montenegro (noord) en Griekenland (zuid), tegenover de hak van Italië.",
  },
  eu05: {
    strategy: "Oost-Europa",
    tip: "Rusland is het grootste land, in het oosten. Ten westen ervan liggen Wit-Rusland en Oekraïne, en daarnaast Polen, Tsjechië, Slowakije, Hongarije, Roemenië, Moldavië en Bulgarije.",
    uitleg: "Oost-Europa volgens de VN: Rusland, Oekraïne, Wit-Rusland, Moldavië, Polen, Tsjechië, Slowakije, Hongarije, Roemenië en Bulgarije.",
    voorbeeld: "Tik het land Moldavië aan: het kleine land tussen Roemenië (west) en Oekraïne (noord, oost en zuid).",
  },
  eu06: {
    strategy: "Inzoomen",
    tip: "Zoom in met + en kijk goed: deze landen zijn heel klein. Is je tik niet duidelijk, dan kies je uit een lijstje.",
    uitleg: "De zeven kleine staten: Andorra (tussen Frankrijk en Spanje), Liechtenstein (tussen Zwitserland en Oostenrijk), Luxemburg (tussen België, Frankrijk en Duitsland), Malta (eiland onder Sicilië), Monaco (aan de Franse kust bij Italië), San Marino (in Italië) en Vaticaanstad (in Rome).",
    voorbeeld: "Tik Liechtenstein aan: zoom in op de Alpen; het ligt op de grens van Zwitserland en Oostenrijk.",
  },
  eu07: {
    strategy: "Hoofdsteden West-Europa",
    tip: "Leer ze per land: België Brussel, Duitsland Berlijn, Frankrijk Parijs, Oostenrijk Wenen, Zwitserland Bern. Bij Luxemburg en Monaco hebben land en stad dezelfde naam.",
    uitleg: "De hoofdstad van een land volgens de Taalunie. Luxemburg en Monaco zijn stadstaten of hebben een hoofdstad met dezelfde naam als het land. Nederland staat hier niet bij: dat oefen je in Nederland en België.",
    voorbeeld: "Wat is de hoofdstad van Zwitserland? Niet Zürich of Genève (grote steden), maar Bern.",
  },
  eu08: {
    strategy: "Hoofdsteden Noord-Europa",
    tip: "Denemarken Kopenhagen, Noorwegen Oslo, Zweden Stockholm, Finland Helsinki, IJsland Reykjavik. De Baltische staten: Estland Tallinn, Letland Riga, Litouwen Vilnius.",
    uitleg: "De hoofdstad van een land volgens de Taalunie, zoals Kopenhagen (Deens: København) en Londen voor het Verenigd Koninkrijk.",
    voorbeeld: "Van welk land is Vilnius de hoofdstad? Van de drie Baltische staten ligt Litouwen het zuidelijkst; Vilnius is de hoofdstad van Litouwen.",
  },
  eu09: {
    strategy: "Hoofdsteden Zuid-Europa",
    tip: "Spanje Madrid, Portugal Lissabon, Italië Rome, Griekenland Athene. Op de Balkan: Ljubljana, Zagreb, Sarajevo, Belgrado, Podgorica, Tirana en Skopje.",
    uitleg: "De hoofdstad van een land volgens de Taalunie. San Marino en Vaticaanstad zijn stadstaten: land en hoofdstad hebben dezelfde naam. De hoofdstad van Malta is Valletta, die van Andorra Andorra la Vella.",
    voorbeeld: "Wat is de hoofdstad van Noord-Macedonië? Skopje.",
  },
  eu10: {
    strategy: "Hoofdsteden Oost-Europa",
    tip: "Rusland Moskou, Oekraïne Kiev, Wit-Rusland Minsk, Polen Warschau, Tsjechië Praag, Slowakije Bratislava, Hongarije Boedapest, Roemenië Boekarest, Moldavië Chisinau, Bulgarije Sofia.",
    uitleg: "De hoofdstad van een land volgens de Taalunie. De Taalunie schrijft Kiev en Wit-Rusland; Kyiv en Belarus zijn ook goed.",
    voorbeeld: "Van welk land is Bratislava de hoofdstad? Van Slowakije, het buurland van Oostenrijk; Bratislava ligt dicht bij Wenen.",
  },
  eu11: {
    strategy: "De grens van Europa",
    tip: "De grens van Europa loopt over het Oeralgebergte, langs de rivier de Oeral, door de Kaspische Zee, over de top van de Kaukasus, door de Zwarte Zee en door de Bosporus en de Dardanellen.",
    uitleg: "Rusland, Kazachstan, Turkije, Georgië en Azerbeidzjan liggen deels in Europa en deels in Azië. Rusland: het grootste deel van het land ligt in Azië, maar de meeste mensen wonen in Europa. Armenië ligt helemaal in Azië, maar is lid van de Raad van Europa. Cyprus ligt helemaal in Azië (bij Turkije), maar is lid van de Europese Unie.",
    voorbeeld: "Waar ligt Turkije? Het kleine stukje ten westen van de Bosporus, met een deel van Istanbul, ligt in Europa; de rest in Azië. Dus: deels in Europa, deels in Azië.",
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

var GEMAAKT = createSkills("topo_europa", RUW);
// Beheersing per item, zoals bij Nederland en België (vaardigheden-nlbe.js): alle vaardigheden van E1 zijn Basis (B)
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return topo().opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q, keuze) { return topo().uitlegBijFout(q, keuze); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return topo().sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return topo().itemsOk(def); };
});
export var TOPO_EUROPA_SKILLS = GEMAAKT.list;
export var TOPO_EUROPA_ORDER = DEFS.map(function(v) { return v.id; });
export var TOPO_EUROPA_DEFS = DEFS;
