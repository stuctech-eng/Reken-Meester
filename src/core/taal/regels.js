// Nederlandse taal, Spelling (plan NT1 par. 5): de regels van de werkwoordspelling. Van een werkwoord en een constructie maakt
// vraag() de zin, het antwoord, de keuzes en de uitleg met de regel. Alleen in de bundel die pas bij het openen laadt (laden.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Het antwoord komt altijd uit de gegevens (werkwoorden.js: stam, verleden tijd, voltooid deelwoord) of direct uit de stam
// (tegenwoordige tijd: stam, of stam + t). De regels hieronder geven de uitleg; de tests rekenen met een tweede uitwerking na dat
// de gegevens en de uitleg kloppen.

export var KOFSCHIP = ["t", "k", "f", "s", "ch", "p"];
var VOORVOEGSELS = ["be", "ge", "her", "ont", "ver", "er", "over"];
var NAMEN = ["Anna", "Peter"];
var LEEG = "___";

export function stamT(stam) { return stam.slice(-1) === "t" ? stam : stam + "t"; }

// De persoonsvorm in de tegenwoordige tijd. persoon: "ik", "jij", "hij" (ook een naam, het, dat) of "u"; inversie: het onderwerp
// staat achter de persoonsvorm
export function persoonsvorm(stam, persoon, inversie) {
  if (persoon === "ik") return stam;
  if (persoon === "jij" && inversie) return stam;
  return stamT(stam);
}

// De ruwe stam: de infinitief zonder -en (bij een voorvoegsel blijft dat staan)
export function ruweStam(inf) { return inf.slice(0, -2); }
// 't kofschip: hoort de laatste klank van de ruwe stam bij de stemloze medeklinkers (of de sj-klank)? v en z niet: die blijven
// stemhebbend, ook al staat er in de stam een f of s
export function kofschip(inf, klank) {
  if (klank === "sj") return true;
  var r = ruweStam(inf);
  if (r.slice(-2) === "ch") return true;
  return KOFSCHIP.indexOf(r.slice(-1)) >= 0;
}
// Heeft het werkwoord een voorvoegsel zonder ge- in het voltooid deelwoord?
export function zonderGe(ww) { return ww.vd === ww.stam || ww.vd === ww.stam + "t" || ww.vd === ww.stam + "d"; }

function voorvoegselVan(inf) {
  var lang = VOORVOEGSELS.filter(function(v) { return inf.indexOf(v) === 0; }).sort(function(a, b) { return b.length - a.length; });
  return lang.length ? lang[0] + "-" : "een voorvoegsel";
}
function uniek(lijst) { var u = []; lijst.forEach(function(x) { if (u.indexOf(x) < 0) u.push(x); }); return u; }
function hoofd(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// Van een rij uit werkwoorden.js een object
export function werkwoord(rij, index) {
  var o = rij[7] || {};
  return { inf: rij[0], stam: rij[1], vt: rij[2], vd: rij[3], hulp: rij[4], sterk: rij[5] === 1, aanv: rij[6], vtTijd: o.vtTijd || "Gisteren",
    invWoord: o.invWoord || "Morgen", klank: o.klank || null, zinnen: o.zinnen || {}, naam: NAMEN[index % NAMEN.length], index: index };
}

// De uitleg van de verleden tijd (en daarmee van de -t of -d van het voltooid deelwoord)
function uitlegKofschip(ww) {
  var r = ruweStam(ww.inf), laatste = r.slice(-1);
  if (ww.klank === "sj") return "In " + ww.inf + " eindigt de stam op ch, uitgesproken als sj; ook die klank hoort bij de -te-groep van 't kofschip, dus -te.";
  if ((laatste === "v" || laatste === "z") && ww.stam.slice(-1) !== laatste) {
    return "De stam " + ww.stam + " schrijf je met een " + ww.stam.slice(-1) + ", maar in " + ww.inf + " hoor je een " + laatste + ". Die staat niet in 't kofschip, dus -de.";
  }
  var eind = r.slice(-2) === "ch" ? "ch" : laatste;
  return "De stam " + ww.stam + " eindigt op " + eind + (kofschip(ww.inf, ww.klank) ? "; die staat in 't kofschip, dus -te." : "; die staat niet in 't kofschip, dus -de.");
}

// De vraag van werkwoord ww in constructie c (zonder "typ:"). Geeft { zin, antwoord, keuzes, regel, uitleg }
export function vraag(ww, c) {
  var A = ww.aanv, N = ww.naam, s = ww.stam;
  var eigen = ww.zinnen[c];
  var vraagteken = ww.invWoord === "Waarom" ? "?" : ".";
  var zin, antwoord, keuzes, regel, uitleg;
  if (c.indexOf("pv-") === 0 || c.indexOf("inv-") === 0) {
    var inv = c.indexOf("inv-") === 0, persoon = c.split("-")[1];
    var onderwerp = persoon === "ik" ? "Ik" : persoon === "jij" ? "Jij" : persoon === "u" ? "U" : N;
    if (inv) zin = ww.invWoord + " " + LEEG + " " + (persoon === "hij" ? N : persoon) + (A ? " " + A : "") + vraagteken;
    else zin = onderwerp + " " + LEEG + (A ? " " + A : "") + ".";
    antwoord = persoonsvorm(s, persoon, inv);
    keuzes = uniek([s, s + "t"]);
    if (persoon === "ik") { regel = "stam-ik"; uitleg = "Bij ik schrijf je alleen de stam: " + s + "."; }
    else if (persoon === "jij" && inv) { regel = "stam-inversie-jij"; uitleg = "Staat jij of je achter de persoonsvorm, dan schrijf je alleen de stam: " + s + " jij."; }
    else if (persoon === "u") { regel = "stam-t-u"; uitleg = "Bij u schrijf je de stam + t: u " + antwoord + ". Ook als u achter de persoonsvorm staat: " + antwoord + " u."; }
    else { regel = "stam-t"; uitleg = "Bij " + (persoon === "jij" ? "jij (voor de persoonsvorm)" : "hij, zij, het of een naam") + " schrijf je de stam + t: " + antwoord + "."; }
    if (antwoord !== s && s.slice(-1) === "d") uitleg += " De stam " + s + " eindigt op een d; de t komt er gewoon achter.";
    if (s.slice(-1) === "t" && persoon !== "ik" && !(persoon === "jij" && inv)) uitleg += " De stam " + s + " eindigt al op een t; er komt geen tweede t bij.";
    uitleg = "De stam van " + ww.inf + " is " + s + ". " + uitleg;
  } else if (c === "vt-ev" || c === "vt-mv") {
    var mv = c === "vt-mv";
    zin = eigen || (ww.vtTijd + " " + LEEG + " " + (mv ? "wij" : N) + (A ? " " + A : "") + ".");
    antwoord = mv ? ww.vt + "n" : ww.vt;
    var kz = [s + "te", s + "de"];
    if (/[td]$/.test(s)) kz.push(s + "e");
    keuzes = uniek(kz.map(function(k) { return mv ? k + "n" : k; }));
    regel = "kofschip";
    uitleg = uitlegKofschip(ww) + " " + hoofd(ww.inf) + ": " + (mv ? "wij " : "") + antwoord + ".";
    if (/[td]$/.test(s)) uitleg += " De stam eindigt op een " + s.slice(-1) + ", dus schrijf je twee keer een " + s.slice(-1) + " als je " + (kofschip(ww.inf, ww.klank) ? "-te" : "-de") + " erachter zet.";
  } else if (c === "vd" || c === "pvvd-vd") {
    zin = eigen || (N + " " + (ww.hulp === "z" ? "is" : "heeft") + (A ? " " + A : "") + " " + LEEG + ".");
    antwoord = ww.vd;
    var geen = zonderGe(ww), pre = geen ? "" : "ge";
    if (c === "pvvd-vd") keuzes = [stamT(s), ww.vd];
    else if (/t$/.test(s)) keuzes = [pre + s, pre + s + "t"];
    else if (/d$/.test(s)) keuzes = [pre + s, pre + s + "t"];
    else keuzes = [pre + s + "t", pre + s + "d"];
    keuzes = uniek(keuzes);
    regel = c === "pvvd-vd" ? "voltooid-deelwoord-bij-hulpwerkwoord" : "voltooid-deelwoord";
    uitleg = (c === "pvvd-vd" ? "Bij " + (ww.hulp === "z" ? "is" : "heeft") + " hoort hier een voltooid deelwoord, geen persoonsvorm. " : "") +
      (geen ? "Het voltooid deelwoord is hier stam + t of d, zonder ge-: " + ww.inf + " begint met het vaste voorvoegsel " + voorvoegselVan(ww.inf) + (voorvoegselVan(ww.inf) === "over-" ? " (onscheidbaar: de klemtoon ligt op leg; vergelijk overstappen: overgestapt)" : "") + ". Bij be-, ge-, her-, ont- en ver- komt er geen extra ge- voor." : "Het voltooid deelwoord is ge- + stam + t of d.") + " Kijk naar de verleden tijd: " +
      ww.vt + " eindigt op " + (/te$/.test(ww.vt) ? "-te, dus -t" : "-de, dus -d") + ": " + ww.vd + ".";
    if (/[td]$/.test(s)) uitleg += " De stam " + s + " eindigt al op een " + s.slice(-1) + "; er komt geen tweede letter bij.";
  } else if (c === "pvvd-pv") {
    zin = eigen || (N + " " + LEEG + (A ? " " + A : "") + ".");
    antwoord = stamT(s);
    keuzes = uniek([stamT(s), ww.vd]);
    regel = "persoonsvorm-of-deelwoord";
    uitleg = "Hier is " + antwoord + " de persoonsvorm in de tegenwoordige tijd (" + (eigen ? "dat" : "hij of een naam") + " + stam + t). Het voltooid deelwoord " + ww.vd + " hoort bij " + (ww.hulp === "z" ? "is" : "heeft") + ".";
  } else throw new Error("onbekende constructie: " + c);
  return { zin: zin, antwoord: antwoord, keuzes: keuzes, regel: regel, uitleg: uitleg };
}
