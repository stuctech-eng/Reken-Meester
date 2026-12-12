// Nederlandse taal, Spelling (plan NT1 par. 3 en 5): de werkwoorden van de taalbank, met de vormen en de oefensets per vaardigheid.
// Alleen in de bundel die pas bij het openen van de modus laadt (laden.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Elk werkwoord: [infinitief, stam, verleden tijd enkelvoud, voltooid deelwoord, hulpwerkwoord ("h" hebben, "z" zijn), sterk (1)
// of zwak (0), aanvulling (de rest van de zin, past bij ik, jij, een naam en u), opties]. De vormen staan in de Woordenlijst
// Nederlandse Taal; de tests controleren ze met een tweede, onafhankelijke uitwerking van de regels en met de OpenTaal-lijst.
// opties: vtTijd (het tijdwoord in de zin met de verleden tijd, standaard "Gisteren"), invWoord (het woord voor de persoonsvorm bij
// inversie, standaard "Morgen"; "Waarom" maakt er een vraagzin van), klank ("sj": de sj-klank van 't kofschip),
// zinnen (eigen zinnen per constructie, voor een werkwoord dat niet bij elk onderwerp past).
// Sterke werkwoorden doen alleen mee in de tegenwoordige tijd (NT1); hun verleden tijd en deelwoord staan erbij voor later.

export var BRON = {
  naam: "Woordenlijst Nederlandse Taal (Leidraad); Team Taaladvies (vlaanderen.be/team-taaladvies), Werkwoorden vervoegen",
  geraadpleegd: "2026-12-12",
};

export var WERKWOORDEN = [
  // zwak, gewone stam
  ["werken", "werk", "werkte", "gewerkt", "h", 0, "de hele dag in de tuin"],
  ["maken", "maak", "maakte", "gemaakt", "h", 0, "een lange wandeling"],
  ["koken", "kook", "kookte", "gekookt", "h", 0, "voor de hele familie"],
  ["fietsen", "fiets", "fietste", "gefietst", "h", 0, "elke dag een uur", { vtTijd: "Vroeger" }],
  ["hopen", "hoop", "hoopte", "gehoopt", "h", 0, "op mooi weer"],
  ["missen", "mis", "miste", "gemist", "h", 0, "de trein"],
  ["dansen", "dans", "danste", "gedanst", "h", 0, "de hele avond"],
  ["pakken", "pak", "pakte", "gepakt", "h", 0, "de tas"],
  ["spelen", "speel", "speelde", "gespeeld", "h", 0, "piano"],
  ["bellen", "bel", "belde", "gebeld", "h", 0, "de dokter"],
  ["horen", "hoor", "hoorde", "gehoord", "h", 0, "de vogels in de tuin"],
  ["leren", "leer", "leerde", "geleerd", "h", 0, "Spaans"],
  ["wonen", "woon", "woonde", "gewoond", "h", 0, "in Amersfoort", { vtTijd: "Vroeger" }],
  ["tekenen", "teken", "tekende", "getekend", "h", 0, "een kaart van de buurt"],
  ["zorgen", "zorg", "zorgde", "gezorgd", "h", 0, "voor de kleinkinderen"],
  ["bouwen", "bouw", "bouwde", "gebouwd", "h", 0, "een schuur"],
  // zwak, v of z in de infinitief (f of s in de stam)
  ["leven", "leef", "leefde", "geleefd", "h", 0, "gezond", { vtTijd: "Vroeger" }],
  ["reizen", "reis", "reisde", "gereisd", "h", 0, "met de trein door Europa", { vtTijd: "Vroeger" }],
  ["verven", "verf", "verfde", "geverfd", "h", 0, "de schutting"],
  ["vrezen", "vrees", "vreesde", "gevreesd", "h", 0, "het ergste"],
  // zwak, sj-klank
  ["lunchen", "lunch", "lunchte", "geluncht", "h", 0, "in het park", { klank: "sj" }],
  // zwak, stam op t of d
  ["zetten", "zet", "zette", "gezet", "h", 0, "koffie voor de gasten"],
  ["wachten", "wacht", "wachtte", "gewacht", "h", 0, "op de bus"],
  ["praten", "praat", "praatte", "gepraat", "h", 0, "met de buren"],
  ["rusten", "rust", "rustte", "gerust", "h", 0, "even na het eten"],
  ["groeten", "groet", "groette", "gegroet", "h", 0, "de buren"],
  ["planten", "plant", "plantte", "geplant", "h", 0, "een boom"],
  ["antwoorden", "antwoord", "antwoordde", "geantwoord", "h", 0, "op elke brief", { invWoord: "Waarom" }],
  ["branden", "brand", "brandde", "gebrand", "h", 0, "een kaars voor oma"],
  ["melden", "meld", "meldde", "gemeld", "h", 0, "de schade bij de verzekering"],
  ["leiden", "leid", "leidde", "geleid", "h", 0, "de vergadering"],
  ["wedden", "wed", "wedde", "gewed", "h", 0, "om tien euro"],
  ["redden", "red", "redde", "gered", "h", 0, "een kat uit de sloot"],
  // zwak, met een voorvoegsel (geen ge- in het voltooid deelwoord)
  ["verbranden", "verbrand", "verbrandde", "verbrand", "h", 0, "de oude brieven"],
  ["beantwoorden", "beantwoord", "beantwoordde", "beantwoord", "h", 0, "de brief"],
  ["gebeuren", "gebeur", "gebeurde", "gebeurd", "z", 0, "", { zinnen: { "pvvd-pv": "Dat ___ bijna elke dag.", "pvvd-vd": "Dat is gisteren ___.", "vt-ev": "Dat ___ gisteren ook al.", "vd": "Dat is gisteren ___." } }],
  ["verwachten", "verwacht", "verwachtte", "verwacht", "h", 0, "veel bezoek"],
  ["betalen", "betaal", "betaalde", "betaald", "h", 0, "de rekening"],
  ["bestellen", "bestel", "bestelde", "besteld", "h", 0, "een taxi"],
  ["vertellen", "vertel", "vertelde", "verteld", "h", 0, "een mooi verhaal"],
  ["verdienen", "verdien", "verdiende", "verdiend", "h", 0, "een goed loon"],
  ["herhalen", "herhaal", "herhaalde", "herhaald", "h", 0, "de vraag"],
  ["ontmoeten", "ontmoet", "ontmoette", "ontmoet", "h", 0, "een oude vriend"],
  ["overleggen", "overleg", "overlegde", "overlegd", "h", 0, "met de buren"],
  ["gebruiken", "gebruik", "gebruikte", "gebruikt", "h", 0, "de computer"],
  ["verhuizen", "verhuis", "verhuisde", "verhuisd", "z", 0, "naar Utrecht"],
  ["beloven", "beloof", "beloofde", "beloofd", "h", 0, "beterschap"],
  ["geloven", "geloof", "geloofde", "geloofd", "h", 0, "het verhaal"],
  ["verklaren", "verklaar", "verklaarde", "verklaard", "h", 0, "het probleem"],
  ["herkennen", "herken", "herkende", "herkend", "h", 0, "de stem aan de telefoon"],
  ["verbouwen", "verbouw", "verbouwde", "verbouwd", "h", 0, "de keuken"],
  // sterk: alleen de tegenwoordige tijd
  ["worden", "word", "werd", "geworden", "z", 1, "vijftig jaar"],
  ["vinden", "vind", "vond", "gevonden", "h", 1, "de weg naar het station"],
  ["rijden", "rijd", "reed", "gereden", "h", 1, "naar het werk"],
  ["snijden", "snijd", "sneed", "gesneden", "h", 1, "het brood"],
  ["bieden", "bied", "bood", "geboden", "h", 1, "hulp aan de buren"],
  ["eten", "eet", "at", "gegeten", "h", 1, "een appel"],
  ["lezen", "lees", "las", "gelezen", "h", 1, "de krant"],
  ["lopen", "loop", "liep", "gelopen", "h", 1, "naar de bakker"],
  ["schrijven", "schrijf", "schreef", "geschreven", "h", 1, "een brief"],
  ["zitten", "zit", "zat", "gezeten", "h", 1, "op het bankje"],
  ["weten", "weet", "wist", "geweten", "h", 1, "het antwoord"],
];

// De oefensets: per vaardigheid de combinaties [infinitief, constructie]. Bewust gekozen (plan NT1 par. 4: genoeg goede variatie,
// niet zo veel mogelijk vragen). Constructies: pv-ik, pv-jij, pv-hij, pv-u (tegenwoordige tijd, onderwerp voor de persoonsvorm),
// inv-jij, inv-hij, inv-u (onderwerp achter de persoonsvorm), vt-ev, vt-mv (verleden tijd), vd (voltooid deelwoord), pvvd-pv en
// pvvd-vd (persoonsvorm of voltooid deelwoord, gebeurt of gebeurd); met "typ:" ervoor: dezelfde constructie, maar typen.
export var SETS = {
  ts01: [["werken", "pv-ik"], ["werken", "pv-hij"], ["spelen", "pv-jij"], ["spelen", "pv-u"], ["bellen", "pv-hij"], ["bellen", "pv-ik"],
    ["leren", "pv-jij"], ["koken", "pv-u"], ["lopen", "pv-ik"], ["lopen", "pv-hij"], ["schrijven", "pv-jij"], ["schrijven", "pv-ik"],
    ["leven", "pv-hij"], ["leven", "pv-ik"], ["lezen", "pv-u"], ["lezen", "pv-ik"], ["reizen", "pv-jij"], ["verhuizen", "pv-hij"],
    ["verhuizen", "pv-ik"], ["betalen", "pv-u"], ["horen", "pv-jij"], ["tekenen", "pv-hij"], ["zorgen", "pv-u"], ["dansen", "pv-ik"]],
  ts02: [["worden", "pv-ik"], ["worden", "pv-hij"], ["vinden", "pv-jij"], ["vinden", "pv-ik"], ["rijden", "pv-u"], ["snijden", "pv-hij"],
    ["bieden", "pv-jij"], ["antwoorden", "pv-ik"], ["antwoorden", "pv-hij"], ["branden", "pv-u"], ["melden", "pv-jij"], ["leiden", "pv-hij"],
    ["wedden", "pv-ik"], ["redden", "pv-hij"], ["zetten", "pv-hij"], ["zetten", "pv-ik"], ["wachten", "pv-jij"], ["praten", "pv-u"],
    ["rusten", "pv-hij"], ["eten", "pv-jij"], ["weten", "pv-hij"], ["zitten", "pv-u"], ["verwachten", "pv-hij"], ["ontmoeten", "pv-jij"]],
  ts03: [["worden", "inv-jij"], ["worden", "inv-hij"], ["worden", "inv-u"], ["vinden", "inv-jij"], ["vinden", "inv-hij"], ["vinden", "inv-u"],
    ["rijden", "inv-jij"], ["rijden", "inv-hij"], ["antwoorden", "inv-jij"], ["antwoorden", "inv-u"], ["melden", "inv-jij"], ["melden", "inv-hij"],
    ["werken", "inv-jij"], ["werken", "inv-hij"], ["bellen", "inv-u"], ["verhuizen", "inv-jij"], ["verhuizen", "inv-hij"], ["leiden", "inv-u"],
    ["lezen", "inv-jij"], ["lezen", "inv-hij"], ["zetten", "inv-jij"], ["zetten", "inv-u"], ["wachten", "inv-hij"], ["bieden", "inv-u"]],
  ts04: [["werken", "vt-ev"], ["maken", "vt-mv"], ["fietsen", "vt-ev"], ["missen", "vt-mv"], ["pakken", "vt-ev"], ["spelen", "vt-ev"],
    ["bellen", "vt-mv"], ["wonen", "vt-ev"], ["zorgen", "vt-mv"], ["leven", "vt-ev"], ["reizen", "vt-mv"], ["verven", "vt-ev"],
    ["vrezen", "vt-ev"], ["lunchen", "vt-ev"], ["zetten", "vt-ev"], ["wachten", "vt-mv"], ["praten", "vt-ev"], ["rusten", "vt-mv"],
    ["antwoorden", "vt-ev"], ["branden", "vt-mv"], ["melden", "vt-ev"], ["verwachten", "vt-ev"], ["verhuizen", "vt-ev"], ["beloven", "vt-mv"]],
  ts05: [["werken", "vd"], ["maken", "vd"], ["dansen", "vd"], ["missen", "vd"], ["spelen", "vd"], ["horen", "vd"],
    ["bouwen", "vd"], ["leven", "vd"], ["reizen", "vd"], ["verven", "vd"], ["lunchen", "vd"], ["zetten", "vd"],
    ["wachten", "vd"], ["praten", "vd"], ["planten", "vd"], ["antwoorden", "vd"], ["branden", "vd"], ["redden", "vd"],
    ["verbranden", "vd"], ["beantwoorden", "vd"], ["verwachten", "vd"], ["herhalen", "vd"], ["verhuizen", "vd"], ["gebeuren", "vd"]],
  ts06: [["gebeuren", "pvvd-pv"], ["gebeuren", "pvvd-vd"], ["betalen", "pvvd-pv"], ["betalen", "pvvd-vd"], ["verbranden", "pvvd-pv"], ["verbranden", "pvvd-vd"],
    ["beantwoorden", "pvvd-pv"], ["beantwoorden", "pvvd-vd"], ["verhuizen", "pvvd-pv"], ["verhuizen", "pvvd-vd"], ["vertellen", "pvvd-pv"], ["vertellen", "pvvd-vd"],
    ["bestellen", "pvvd-pv"], ["bestellen", "pvvd-vd"], ["herhalen", "pvvd-pv"], ["herhalen", "pvvd-vd"], ["verdienen", "pvvd-pv"], ["verdienen", "pvvd-vd"],
    ["overleggen", "pvvd-pv"], ["overleggen", "pvvd-vd"], ["beloven", "pvvd-pv"], ["geloven", "pvvd-vd"], ["verklaren", "pvvd-pv"], ["herkennen", "pvvd-vd"]],
  ts07: [["worden", "typ:pv-hij"], ["worden", "typ:inv-jij"], ["vinden", "typ:pv-u"], ["vinden", "typ:inv-jij"], ["antwoorden", "typ:pv-jij"], ["antwoorden", "typ:inv-u"],
    ["rijden", "typ:pv-hij"], ["melden", "typ:pv-ik"], ["zetten", "typ:pv-hij"], ["wachten", "typ:inv-jij"], ["verhuizen", "typ:pv-hij"], ["leven", "typ:pv-jij"],
    ["lezen", "typ:inv-hij"], ["branden", "typ:pv-u"], ["leiden", "typ:inv-jij"], ["redden", "typ:pv-hij"], ["bieden", "typ:pv-u"], ["verwachten", "typ:pv-hij"],
    ["werken", "typ:inv-u"], ["snijden", "typ:inv-jij"]],
  ts08: [["werken", "typ:vt-ev"], ["leven", "typ:vt-ev"], ["reizen", "typ:vt-mv"], ["verhuizen", "typ:vt-ev"], ["lunchen", "typ:vt-ev"], ["zetten", "typ:vt-ev"],
    ["wachten", "typ:vt-mv"], ["antwoorden", "typ:vt-ev"], ["verwachten", "typ:vt-ev"], ["melden", "typ:vt-mv"], ["fietsen", "typ:vd"], ["verven", "typ:vd"],
    ["praten", "typ:vd"], ["branden", "typ:vd"], ["verbranden", "typ:vd"], ["beantwoorden", "typ:vd"], ["gebeuren", "typ:vd"], ["betalen", "typ:vd"],
    ["verhuizen", "typ:vd"], ["herhalen", "typ:vd"]],
};
