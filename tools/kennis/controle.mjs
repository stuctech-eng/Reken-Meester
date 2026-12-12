// Kennis & Geschiedenis (plan G1 par. 8.1): de inhoudelijke regels voor een kennisbron, als een functie die de fouten teruggeeft.
// Gebruikt door test-geschiedenis.mjs (op de echte gegevens en op mutanten).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

export var SOORTEN = { jaartal: 3, feit: 3, tijdvak: 3, eerder: 1 };
export var STATUSSEN = ["concept", "zelf gecontroleerd", "akkoord", "afgekeurd"];
export var DATERINGEN = ["exact", "benaderend", "periode", "leven", "vanaf", "vanaf-benaderend"];
var CANON = "https://www.canonvannederland.nl/nl/";
function datum(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s); }
function url(s) { return typeof s === "string" && /^https:\/\/[^\s]+$/.test(s); }
function tekst(s) { return typeof s === "string" && s.trim().length > 0; }

// G1-2: de jaren van een tijdvak (grenzen tellen mee) en van de looptijd van een venster, voor de regel dat een afleider bij een
// tijdvakvraag niet overlapt met de looptijd van het venster
var GRENZEN = { "jagers-boeren": [-1e9, -3000], "grieken-romeinen": [-3000, 500], "monniken-ridders": [500, 1000], "steden-staten": [1000, 1500], "ontdekkers-hervormers": [1500, 1600], "regenten-vorsten": [1600, 1700], "pruiken-revoluties": [1700, 1800], "burgers-stoommachines": [1800, 1900], "wereldoorlogen": [1900, 1950], "televisie-computer": [1950, 1e9] };
export function jarenVan(looptijd) {
  var getallen = (looptijd.match(/\d+/g) || []).map(Number).filter(function(x) { return x > 31; });
  if (!getallen.length) return null;
  if (/voor Christus/.test(looptijd)) getallen = getallen.map(function(x) { return -x; });
  var van = Math.min.apply(null, getallen), tot = Math.max.apply(null, getallen);
  if (/^vanaf/.test(looptijd)) tot = 1e9;
  return [van, tot];
}

// vaardigheden: de id's van de vaardigheden van de modus
export function controleer(bron, vaardigheden) {
  var f = [];
  function eis(ok, t) { if (!ok) f.push(t); }
  var tv = {}, hl = {};
  bron.tijdvakken.forEach(function(t) { tv[t.sleutel] = t; });
  bron.hoofdlijnen.forEach(function(h) { hl[h.sleutel] = h; });

  // de vensters
  var nrs = {}, slugs = {}, vorigTv = 0;
  bron.vensters.forEach(function(w) {
    var naam = "venster " + w.nr;
    eis(!nrs[w.nr], naam + ": dubbel nummer"); nrs[w.nr] = w;
    eis(!slugs[w.slug], naam + ": dubbele slug"); slugs[w.slug] = 1;
    eis(w.canonUrl === CANON + w.slug, naam + ": canonUrl is de Nederlandse vensterpagina");
    eis(datum(w.geraadpleegd) && datum(w.paginaDatum), naam + ": geraadpleegd en paginaDatum zijn datums");
    eis(w.paginaStand === "live" || w.paginaStand === "cache", naam + ": paginaStand live of cache");
    eis(w.paginaStand !== "live" || w.paginaDatum === w.geraadpleegd, naam + ": live, dan paginaDatum = geraadpleegd");
    eis(tekst(w.naam) && tekst(w.looptijd), naam + ": naam en looptijd");
    eis(DATERINGEN.indexOf(w.dateringSoort) >= 0, naam + ": soort datering");
    eis(!!tv[w.tijdvak], naam + ": bekend tijdvak");
    eis(Array.isArray(w.hoofdlijnen) && w.hoofdlijnen.length > 0 && w.hoofdlijnen.every(function(h) { return !!hl[h]; }), naam + ": bekende hoofdlijnen");
    var t = tv[w.tijdvak] ? tv[w.tijdvak].nr : 0;
    eis(t >= vorigTv, naam + ": de tijdvakken lopen op met de nummers");
    vorigTv = t;
  });

  // de vragen
  var ids = {};
  (bron.vragen || []).forEach(function(v) {
    var naam = "vraag " + v.id;
    eis(tekst(v.id) && !ids[v.id], naam + ": unieke id"); ids[v.id] = 1;
    eis(STATUSSEN.indexOf(v.status) >= 0, naam + ": bekende status");
    eis(!vaardigheden || vaardigheden.indexOf(v.vaardigheid) >= 0, naam + ": bekende vaardigheid");
    eis(SOORTEN[v.soort] !== undefined, naam + ": bekende soort");
    eis(v.venster === null || !!nrs[v.venster], naam + ": bestaand venster of geen");
    eis(tekst(v.vraag) && tekst(v.antwoord) && tekst(v.feit), naam + ": vraag, antwoord en feit");
    var af = v.afleiders || [];
    eis(af.length === SOORTEN[v.soort], naam + ": " + SOORTEN[v.soort] + " afleiders");
    eis(af.every(function(a) { return tekst(a.tekst) && tekst(a.reden); }), naam + ": elke afleider met een reden");
    var keuzes = [v.antwoord].concat(af.map(function(a) { return a.tekst; }));
    eis(new Set(keuzes).size === keuzes.length, naam + ": geen afleider gelijk aan het antwoord, geen dubbele keuzes");
    if (v.status === "afgekeurd") { eis(tekst(v.reden), naam + ": afgekeurd met reden"); return; }
    if (v.status === "concept") return;
    // zelf gecontroleerd en akkoord: uitleg, bronnen en datering volledig
    eis(tekst(v.uitleg), naam + ": uitleg");
    var br = v.bronnen || [];
    eis(br.length >= 2 && br.every(function(b) { return tekst(b.naam) && url(b.url) && datum(b.geraadpleegd); }), naam + ": minstens twee bronnen, met URL en datum");
    var w = v.venster ? nrs[v.venster] : null;
    eis(br.some(function(b) { return b.url.indexOf("canonvannederland.nl") >= 0; }), naam + ": de Canon als bron");
    eis(br.some(function(b) { return b.url.indexOf("canonvannederland.nl") < 0; }), naam + ": een onafhankelijke bron");
    eis(!w || br.some(function(b) { return b.url === w.canonUrl; }), naam + ": de canonUrl van het venster als bron");
    if (v.soort === "jaartal") {
      var d = v.datering || {};
      eis(d.soort === "exact" || d.soort === "vanaf", naam + ": een jaartalvraag alleen op een exact jaar of een bevestigd begin (par. 5.1)");
      eis(url(d.bron) && d.bron.indexOf("canonvannederland.nl") < 0, naam + ": het jaar onafhankelijk bevestigd (datering.bron)");
      eis(!w || (w.dateringSoort !== "benaderend" && w.dateringSoort !== "vanaf-benaderend") || d.soort === "exact", naam + ": geen jaartal op een benaderende datering");
      eis(/^\d{3,4}$/.test(v.antwoord) && af.every(function(a) { return /^\d{3,4}$/.test(a.tekst); }), naam + ": jaartallen als keuzes");
    }
    if (v.soort === "eerder") {
      // G1-3: twee gebeurtenissen met elk een goedgekeurde jaartalvraag (exact, onafhankelijk bevestigd), eerst de vroegste
      var ws = v.vensters || [], paar = (v.paar || []).map(function(id) { return (bron.vragen || []).find(function(x) { return x.id === id; }); });
      eis(v.venster === null && ws.length === 2 && ws.every(function(nr) { return !!nrs[nr]; }), naam + ": twee bestaande vensters (venster null)");
      eis(ws.every(function(nr) { return !nrs[nr] || br.some(function(b) { return b.url === nrs[nr].canonUrl; }); }), naam + ": de canonUrl van beide vensters als bron");
      eis(paar.length === 2 && paar.every(function(x) { return x && x.soort === "jaartal" && x.status === "akkoord"; }), naam + ": paar van twee goedgekeurde jaartalvragen");
      if (paar.length === 2 && paar[0] && paar[1]) {
        eis(Number(paar[0].antwoord) < Number(paar[1].antwoord), naam + ": de eerste van het paar is echt eerder (" + paar[0].antwoord + ", " + paar[1].antwoord + ")");
        eis(ws[0] === paar[0].venster && ws[1] === paar[1].venster, naam + ": de vensters horen bij het paar");
        eis(v.uitleg.indexOf(paar[0].antwoord) >= 0 && v.uitleg.indexOf(paar[1].antwoord) >= 0, naam + ": de uitleg noemt beide jaren");
      }
    }
    if (v.soort === "tijdvak" && w) {
      eis(v.antwoord === tv[w.tijdvak].naam, naam + ": het tijdvak volgens de Canon");
      var jr = jarenVan(w.looptijd), opNaam = {};
      bron.tijdvakken.forEach(function(t) { opNaam[t.naam] = t.sleutel; });
      af.forEach(function(a) {
        var g = GRENZEN[opNaam[a.tekst]];
        eis(!!g, naam + ": afleider " + a.tekst + " is een tijdvak");
        eis(!g || !jr || jr[0] > g[1] || jr[1] < g[0], naam + ": afleider " + a.tekst + " overlapt niet met de looptijd van het venster (" + w.looptijd + ")");
      });
    }
    if (v.status === "akkoord") {
      var c = v.controle || {};
      eis(tekst(c.eigenAntwoord) && Array.isArray(c.eigenBronnen) && c.eigenBronnen.length > 0 && c.eigenBronnen.every(url), naam + ": het eigen antwoord en de eigen bronnen van de controleur");
      eis(tekst(c.redenering) && (c.uitkomst === "gelijk" || c.uitkomst === "verschil"), naam + ": redenering en uitkomst");
      eis(c.uitkomst === "gelijk" ? c.eigenAntwoord === v.antwoord : tekst(c.afhandeling), naam + ": gelijk antwoord, of een afgehandeld verschil");
      eis(datum(v.statusDatum), naam + ": datum van akkoord");
    }
  });
  return f;
}
