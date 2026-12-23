// Het schrijfblok (Nederlandse taal, fase NT6): tips bij een zelf geschreven tekst, zonder cijfer en zonder taalmodel. Alleen
// vaste regels uit de modus Schrijven en Spelling, zodat elke tip uitlegbaar is en nooit een goede tekst afkeurt op smaak.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// tips(tekst) geeft een lijst van { id, tekst } (leeg = geen tips). Regels (met de bron in de modus Schrijven):
//   aanhef-komma   de aanhef (eerste regel met Geachte, Beste, Hoi, Hallo, Dag of Lieve) eindigt niet op een komma
//   functie        een functie of verzamelnaam in de aanhef met een hoofdletter (Geachte Burgemeester)
//   u-hoofdletter  U of Uw met een hoofdletter midden in een zin
//   maand          een maand met een hoofdletter midden in een zin (3 Mei)
//   afkorting      mvg, gr, vrgr of mvg. als slotgroet
//   u-en-je        u (uw) en je (jij, jouw) door elkaar in dezelfde tekst
//   zinbegin       een zin die na . ? of ! met een kleine letter begint
//   spatie         twee spaties achter elkaar, of een spatie voor . , ? ! : of ;

var AANHEF = /^(geachte|beste|hoi|hallo|dag|lieve)\b/i;
var FUNCTIES = ["Burgemeester", "Wethouder", "Minister", "Directeur", "Voorzitter", "Bestuursleden", "Buren", "Klant", "Klanten", "Collega", "Collega's", "Leden", "Huisarts", "Dokter"];
var MAANDEN = ["Januari", "Februari", "Maart", "April", "Mei", "Juni", "Juli", "Augustus", "September", "Oktober", "November", "December"];
var AFKORTINGEN = /^(m\.?v\.?g\.?|gr\.?|vrgr\.?)$/i;

function regels(tekst) { return String(tekst || "").split(/\r?\n/); }

// woorden die niet aan het begin van een zin staan: vóór het woord staat (na spaties) geen . ? ! of het begin van de regel
function middenInZin(regel, index) {
  var voor = regel.slice(0, index).replace(/\s+$/, "");
  if (!voor) return false;
  var laatste = voor.charAt(voor.length - 1);
  return ".?!:".indexOf(laatste) < 0;
}

export function tips(tekst) {
  var uit = [], gezien = {};
  function tip(id, t) { if (!gezien[id]) { gezien[id] = 1; uit.push({ id: id, tekst: t }); } }
  var rs = regels(tekst);
  var eerste = -1;
  rs.forEach(function(r, i) { if (eerste < 0 && r.trim()) eerste = i; });
  if (eerste >= 0 && AANHEF.test(rs[eerste].trim())) {
    var a = rs[eerste].trim();
    if (a.slice(-1) !== ",") tip("aanhef-komma", "Zet na de aanhef een komma, zoals: Geachte heer Janssen,");
    var woorden = a.replace(/,$/, "").split(/\s+/).slice(1);
    if (woorden.some(function(w) { return FUNCTIES.indexOf(w) >= 0; })) tip("functie", "Een functie of groep in de aanhef krijgt een kleine letter, zoals: Geachte burgemeester,");
  }
  var heeftU = false, heeftJe = false;
  rs.forEach(function(r) {
    var t = r.trim();
    if (AFKORTINGEN.test(t)) tip("afkorting", "Schrijf de slotgroet voluit, zoals: Met vriendelijke groet. Een afkorting als mvg oogt slordig.");
    var m, re = /\b(U|Uw)\b/g;
    while ((m = re.exec(r))) if (middenInZin(r, m.index)) tip("u-hoofdletter", "Schrijf u en uw met een kleine letter, ook in een officiële brief.");
    MAANDEN.forEach(function(mnd) {
      var rm = new RegExp("\\b" + mnd + "\\b", "g"), x;
      while ((x = rm.exec(r))) if (middenInZin(r, x.index)) tip("maand", "Maanden krijgen een kleine letter, zoals: 3 mei.");
    });
    if (/\b(u|uw)\b/i.test(r)) heeftU = true;
    if (/\b(je|jij|jou|jouw)\b/i.test(r)) heeftJe = true;
    var z, rz = /[.?!]\s+([a-zà-ÿ])/g;
    while ((z = rz.exec(r))) if (!/\b(bijv|enz|o\.a|d\.w\.z|ca|nr|blz)\.\s+[a-z]$/i.test(r.slice(0, z.index + z[0].length))) tip("zinbegin", "Begin een nieuwe zin met een hoofdletter.");
    if (/\S  +\S/.test(r)) tip("spatie", "Er staan twee spaties achter elkaar; één is genoeg.");
    if (/\S\s+[.,?!:;]/.test(r)) tip("spatie-leesteken", "Voor een punt, komma, vraagteken of uitroepteken staat geen spatie.");
  });
  if (heeftU && heeftJe) tip("u-en-je", "Je gebruikt u en je door elkaar. Kies één vorm en houd die vol.");
  return uit;
}
