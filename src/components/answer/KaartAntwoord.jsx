import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { A } from "../../styles/tokens.js";
import { topo } from "../../core/topo/laden.js";
import { beslis, isKlein, STRAAL } from "../../core/topo/kaart/tikregel.js";
import { toonHoogte } from "./kaartMaat.js";
import { randPad, volgendeStap, vorigeStap, dichtsteStap, venster, begrens, ZOOMSTAPPEN, SLEEPGRENS } from "../../core/topo/kaart/beeld.js";

// NO BACKTICKS / TEMPLATE LITERALS anywhere. String concatenation only.

// Aanwijzen op de kaart (Topografie, plan T3 par. 3.2), in het oefenscherm. Dezelfde bediening als de iPhone-proef van T2
// (public/topoproef/topoproef.js): tikken, slepen, knijpen, zoomknoppen, de tikregel en bevestigen met "Dit is mijn antwoord".
// Geen naam vóór het bevestigen (besluit 24-11-2026, na de iPhone-test van Dick): een naam zou het antwoord verraden. Dus:
// - de balk zegt alleen "Gekozen: het groene gebied / de groene stip / de groene lijn";
// - bij twijfel (de tikregel kiest niet) geen lijst met namen, maar de kaart zoomt in rond de tik: "zoom in en tik iets verder";
//   de tikmeting van T2 bewijst dat elk doel binnen x4 een plek heeft waar een tik het meteen kiest;
// - bij een stip in een groter vlak (ingesloten) de knop "Het gebied eromheen", zonder naam;
// - geen lijst met alle gebieden (dat is benoemen, S1). Afwijking van T1 par. 5.3 ("keuzelijst altijd"), op de open lijst.
//
// Identiteit: een tik levert via de tikregel een kennisbank-id op (nooit een plek in het kaartbestand of een tikpositie); de naam
// komt uit de kennisbank (naamVan, data.js) en gaat naar het oefenscherm via onChoice, zoals een keuze. Daarna is alles gelijk aan
// kiezen (nakijken, feedback, opslag).
// Na het antwoord: het juiste gebied groen, een foute keuze rood; tikken kiest dan niets meer, zoomen en slepen blijven.
// Rand (T3a, de spikkels): het vlak tekent alle ringen, de rand alleen de ringen van minstens 1 px2 op het scherm (beeld.js).
//
// Contract (AnswerArea): props vraag (met vraag.kaart = { kaart, laag, antwoordId, focus }), feedback, selected, disabled, onChoice.
// Met props.toon (benoemen, S1): alleen de kaart, met het gevraagde gebied oranje gemarkeerd, in een vaste hoogte (toonHoogte); geen
// balk en geen knoppen behalve zoomen; tikken kiest niets. Het antwoord geeft de leerling onder de kaart (keuzes of tekstvak).

var NS = "http://www.w3.org/2000/svg";
var KLEUR = { zee: "#dbeafe", land: "#e5e7eb", landRand: "#9ca3af", doel: "#fef3c7", doelRand: "#92400e", gekozen: "#16a34a", gekozenRand: "#14532d", goed: "#16a34a", goedRand: "#14532d", fout: "#dc2626", foutRand: "#7f1d1d", gemarkeerd: "#f97316", gemarkeerdRand: "#9a3412", stip: "#b45309", lijn: "#1d4ed8", punt: "#1a1d3a",
  // water (Dick 02-12-2026): een watervlak is altijd blauw; gevraagd (benoemen) blauw met een oranje rand in plaats van oranje
  grens: "#334155", water: "#93c5fd", waterRand: "#1d4ed8", waterStip: "#1d4ed8", waterOnder: "#dbeafe", waterOnderRand: "#93c5fd" };
// Benoemen met keuzes (Dick 02-12-2026): de kaart vult de vrije hoogte tot boven de keuzes, met deze ruimte onderaan (CSS-px)
var VUL_MARGE = 16;
// een uniek nummer per kaart op de pagina, voor de clipPath
var KNIP_TELLER = 0;
var BALK_RUIMTE = 8, MIN_H = 160;

function el(naam, attr) { var e = document.createElementNS(NS, naam); for (var k in attr) e.setAttribute(k, attr[k]); return e; }

var ZOOMKNOP = { fontFamily: "inherit", fontWeight: 800, fontSize: 18, width: 44, height: 44, borderRadius: 12, border: "2px solid " + A.border, background: "rgba(255, 255, 255, 0.92)", color: "#1a1d3a", cursor: "pointer", padding: 0 };
var knopStijl = { fontFamily: "inherit", fontWeight: 800, fontSize: 15, minHeight: 44, minWidth: 44, borderRadius: 12, border: "2px solid " + A.border, background: A.bgCard, color: A.text, padding: "0 10px", cursor: "pointer" };

export default function KaartAntwoord(props) {
  var spec = props.vraag.kaart;
  var KNIP_ID = useRef(++KNIP_TELLER).current;
  var data = topo();
  var K = data.kaart(spec.kaart), L = data.laag(spec.kaart, spec.laag), doelen = L.doelen, paren = L.items.map(function(it, i) { return [it, L.doelen[i]]; });
  // spec.samen (eu01, de grens van Europa; Dick 02-12-2026): de stukken van een geheel uit verschillende lagen (lijnen, rivier, zeeen)
  // samen op de kaart en samen aan te tikken, in de volgorde van spec.samen; zo zie je de hele grens en welk stuk gevraagd wordt
  var samenLagen = {};
  if (spec.samen) {
    paren = [];
    spec.samen.forEach(function(id) {
      K.lagen.forEach(function(l) { l.items.forEach(function(it, i) { if (it.id === id) { samenLagen[l.id] = true; paren.push([it, data.laag(spec.kaart, l.id).doelen[i]]); } }); });
    });
    if (paren.length !== spec.samen.length) throw new Error("kaart: niet alle stukken van spec.samen gevonden");
    doelen = paren.map(function(p) { return p[1]; });
    // het beginbeeld: de omhullende van alle stukken (bij elke vraag dezelfde, dus geen hint)
    var sb = [Infinity, Infinity, -Infinity, -Infinity];
    doelen.forEach(function(d) { (d.soort === "punt" ? [[[d.x, d.y]]] : d.ringen).forEach(function(r) { r.forEach(function(p) { sb[0] = Math.min(sb[0], p[0]); sb[1] = Math.min(sb[1], p[1]); sb[2] = Math.max(sb[2], p[0]); sb[3] = Math.max(sb[3], p[1]); }); }); });
    spec = Object.assign({}, spec, { focus: sb });
  }
  var naamVan = data.naamVan;

  var vakRef = useRef(null), balkRef = useRef(null);
  var S = useRef({ zoom: 1, ox: 0, oy: 0, maxH: 0, svg: null, aanraking: null, knijp: null, vingers: {}, blok: false, begonnen: false }).current;

  var gekState = useState(null), gekozen = gekState[0], setGekozen = gekState[1];        // het gekozen doel (vóór bevestigen)
  var altState = useState(null), alternatief = altState[0], setAlternatief = altState[1]; // het vlak onder een ingesloten tik
  var twijfelState = useState(false), twijfel = twijfelState[0], setTwijfel = twijfelState[1]; // de laatste tik was onduidelijk
  var zoomState = useState(1), zoomNu = zoomState[0], setZoomNu = zoomState[1];
  var tekenState = useState(0), tekenNr = tekenState[0], setTekenNr = tekenState[1];

  var klaar = !!props.feedback;
  var toon = !!props.toon;
  var MARGE_TOON = 40;
  var gekozenNaam = props.selected;

  function breedte() { return vakRef.current ? vakRef.current.clientWidth : 0; }
  function v() { return venster(K, S.zoom, S.ox, S.oy, breedte(), S.maxH); }
  function schaal() { var b = breedte(); return b > 0 ? b / v().w : 1; }
  function zetBegrensd() { var n = begrens(K, v()); S.ox = n.x; S.oy = n.y; }
  function meetRuimte() {
    if (!vakRef.current) return;
    if (toon) {
      // Vaste hoogte (toonHoogte); met keuzes (props.vul) de vrije hoogte tot boven de keuzes (data-kaart-onder, AnswerArea), nooit
      // kleiner. Eenmaal per vraag gemeten (voor het antwoord; daarna blijft de hoogte staan, ook als de uitleg verschijnt), opnieuw na
      // het draaien van het scherm. Steekt de pagina toch uit (ruimte onder het antwoordgebied), dan zoveel lager. Bij typen blijft het
      // de vaste hoogte, zodat het toetsenbord het scherm niet laat verspringen
      var vak = vakRef.current;
      // na het antwoorden blijft de hoogte staan, ook bij een resize (de pagina wordt langer door de uitleg, de balk van Safari)
      if (props.vul && S.vulH && (klaar || !S.vulOpnieuw)) { S.maxH = S.vulH; vak.style.minHeight = S.maxH + "px"; return; }
      S.vulOpnieuw = false;
      S.maxH = toonHoogte();
      var kader = props.vul && vak.closest ? vak.closest("[data-kaart-toon]") : null, onder = kader ? kader.querySelector("[data-kaart-onder]") : null;
      if (onder && !klaar) {
        var boven = vak.getBoundingClientRect().top + (window.scrollY || 0);
        var h = Math.max(S.maxH, Math.floor(window.innerHeight - boven - 10 - onder.offsetHeight - VUL_MARGE));
        vak.innerHTML = ""; vak.style.minHeight = h + "px";
        var se = document.scrollingElement, over = se ? se.scrollHeight - window.innerHeight : 0;
        if (over > 0) h = Math.max(S.maxH, h - over);
        S.maxH = S.vulH = h;
      }
      vak.style.minHeight = S.maxH + "px";
      return;
    }
    var top = vakRef.current.getBoundingClientRect().top, balk = balkRef.current ? balkRef.current.offsetHeight : 0;
    S.maxH = Math.max(MIN_H, Math.floor(window.innerHeight - top - balk - BALK_RUIMTE));
  }
  function zetZoom(z, cx, cy) {
    var w = v();
    if (cx === undefined) { cx = w.x + w.w / 2; cy = w.y + w.h / 2; }
    S.zoom = z;
    var n = v();
    S.ox = cx - n.w / 2; S.oy = cy - n.h / 2;
    zetBegrensd(); setZoomNu(z); setTekenNr(function(t) { return t + 1; });
  }

  // het doel bij de naam die het oefenscherm als antwoord kreeg (na bevestigen)
  function doelVanNaam(naam) { for (var i = 0; i < doelen.length; i++) if (doelen[i].naam === naam) return doelen[i]; return null; }

  function teken() {
    var vak = vakRef.current;
    if (!vak) return;
    meetRuimte();
    // Beginbeeld (bij elke vraag hetzelfde voor een vaardigheid): het midden van de omhullende van de vraagset (spec.focus), anders
    // het midden van de kaart. Zo staat bij "Provincies aanwijzen" heel Nederland in beeld, ook als de kaart niet helemaal past
    if (!S.begonnen && breedte() > 0) {
      // Met spec.inzoomen (E1, Europa): de grootste zoomstap waarin de hele vraagset (de focus, met 5 % ruimte) past; bij elke vraag van
      // het onderdeel dezelfde, dus geen hint. Zonder: x1, zoals altijd.
      if (spec.inzoomen && spec.focus) {
        var fz = spec.focus;
        ZOOMSTAPPEN.forEach(function(z) { var wz = venster(K, z, 0, 0, breedte(), S.maxH); if ((fz[2] - fz[0]) <= wz.w * 0.95 && (fz[3] - fz[1]) <= wz.h * 0.95) S.zoom = z; });
        if (S.zoom !== 1) setZoomNu(S.zoom);
      }
      // Met spec.startZoom (E1-3, benoemen op de wereldkaart): deze zoomstap, met het gemarkeerde gebied in het midden (hieronder)
      if (spec.samen) {
        // het geheel (spec.focus, de omhullende van alle stukken, met 5 % ruimte) in beeld: de grootste zoomstap waarin het past
        var sf = spec.focus;
        S.zoom = 1;
        ZOOMSTAPPEN.forEach(function(z) { var wz = venster(K, z, 0, 0, breedte(), S.maxH); if ((sf[2] - sf[0]) <= wz.w * 0.95 && (sf[3] - sf[1]) <= wz.h * 0.95) S.zoom = z; });
        setZoomNu(S.zoom);
      }
      else if (spec.startZoom) { S.zoom = spec.startZoom; setZoomNu(S.zoom); }
      // Met keuzes (props.vul): is de hele kaart op x1 lager dan het vak (een brede kaart, zoals Europa), dan begint hij op x2, zodat
      // de kaart het vak vult in plaats van een lege band eronder (Dick 02-12-2026); x1 blijft met de knop
      else if (toon && props.vul && breedte() * K.hoogte / K.breedte < S.maxH * 0.98) { S.zoom = 2; setZoomNu(2); }
      var w0 = v(), f = spec.focus;
      var cx = f ? (f[0] + f[2]) / 2 : K.breedte / 2, cy = f ? (f[1] + f[3]) / 2 : K.hoogte / 2;
      S.ox = cx - w0.w / 2; S.oy = cy - w0.h / 2; S.begonnen = true;
      // Benoemen: het gemarkeerde gebied moet in beeld staan; valt zijn midden erbuiten, dan het beeld op dat midden
      if (toon) {
        var dt = doelen.filter(function(x) { return x.id === spec.antwoordId; })[0];
        var tx = dt.soort === "punt" ? dt.x : dt.mx, ty = dt.soort === "punt" ? dt.y : dt.my;
        if (dt.soort === "lijn") { var rr = dt.ringen[0], mid = rr[Math.floor(rr.length / 2)]; tx = mid[0]; ty = mid[1]; }
        // met een marge van MARGE_TOON schermpixels tot de rand: een stip op de rand staat anders half buiten beeld (Dick, 25-11-2026)
        var nb = begrens(K, v()), m = MARGE_TOON * w0.w / breedte();
        if (spec.startZoom || tx < nb.x + m || tx > nb.x + nb.w - m || ty < nb.y + m || ty > nb.y + nb.h - m) { S.ox = tx - w0.w / 2; S.oy = ty - w0.h / 2; }
      }
    }
    zetBegrensd();
    var w = v();
    vak.innerHTML = "";
    var svg = el("svg", { viewBox: w.x + " " + w.y + " " + w.w + " " + w.h, role: "img", "aria-label": "Kaart, zoom " + S.zoom, style: "display:block;width:100%;height:auto;touch-action:none" });
    svg.appendChild(el("rect", { x: 0, y: 0, width: K.breedte, height: K.hoogte, fill: KLEUR.zee }));
    vak.appendChild(svg); S.svg = svg;
    var s = schaal(), px = 1 / s;
    // alles binnen de rand van de kaart: buiten de kaart (een vak hoger dan de kaart op x1) geen losse randjes (Dick 02-12-2026)
    var knip = el("clipPath", { id: "kaartrand-" + KNIP_ID }), defs = el("defs", {});
    knip.appendChild(el("rect", { x: 0, y: 0, width: K.breedte, height: K.hoogte }));
    defs.appendChild(knip); svg.appendChild(defs);
    var groep = el("g", { "clip-path": "url(#kaartrand-" + KNIP_ID + ")" }), cirkels = el("g", {});
    svg.appendChild(groep);
    function vlakPad(item, vul, rand, dikte, doorz) {
      groep.appendChild(el("path", { d: item.d, fill: vul, "fill-opacity": doorz === undefined ? 1 : doorz, stroke: "none", "fill-rule": "evenodd" }));
      var r = randPad(item.delen, s);
      if (r) groep.appendChild(el("path", { d: r, fill: "none", stroke: rand, "stroke-width": dikte * px }));
    }
    K.achtergrond.forEach(function(a) { vlakPad(a, KLEUR.land, KLEUR.landRand, 0.8); });
    // de andere vlakken als land eronder: alleen die van de basis (T5c: een deel van de kaart, zoals water of parken, hoort niet
    // onder een vraag van een andere laag; zo hangt het beeld niet af van welke delen al geladen zijn)
    K.lagen.forEach(function(l) {
      if (l.id === L.id || samenLagen[l.id] || l.soort !== "vlak" || l.deel) return;
      l.items.forEach(function(it) { if (data.isWater(it.id)) vlakPad(it, KLEUR.waterOnder, KLEUR.waterOnderRand, 0.8); else vlakPad(it, KLEUR.land, KLEUR.landRand, 0.8); });
    });
    var goedId = klaar ? spec.antwoordId : null;
    var gekozenD = klaar ? doelVanNaam(gekozenNaam) : gekozen;
    var foutId = klaar && gekozenD && gekozenD.id !== spec.antwoordId ? gekozenD.id : null;
    paren.forEach(function(paar) {
      var item = paar[0], d = paar[1];
      var kleur = toon ? (d.id === spec.antwoordId ? KLEUR.gemarkeerd : null)
        : d.id === goedId ? KLEUR.goed : d.id === foutId ? KLEUR.fout : (!klaar && gekozenD && gekozenD.id === d.id) ? KLEUR.gekozen : null;
      var randKleur = toon ? (kleur ? KLEUR.gemarkeerdRand : KLEUR.doelRand)
        : d.id === goedId ? KLEUR.goedRand : d.id === foutId ? KLEUR.foutRand : kleur ? KLEUR.gekozenRand : KLEUR.doelRand;
      if (d.soort === "vlak") {
        var water = data.isWater(d.id);
        // water: blauw; gevraagd (benoemen) blauw met een dikke oranje rand; gekozen, goed en fout zoals bij land (groen, rood)
        if (water && toon && kleur) { if (d.ringen.length) vlakPad(item, KLEUR.water, KLEUR.gemarkeerd, 4); }
        else if (water && !kleur) { if (d.ringen.length) vlakPad(item, KLEUR.water, KLEUR.waterRand, 1.2); }
        else if (d.ringen.length) vlakPad(item, kleur || KLEUR.doel, randKleur, kleur ? 3 : 1.2, kleur ? 0.85 : 1);
        if (isKlein(d, s)) {
          if (kleur && !toon) cirkels.appendChild(el("circle", { cx: d.mx, cy: d.my, r: STRAAL * px, fill: kleur, "fill-opacity": 0.16, stroke: kleur, "stroke-opacity": 0.7, "stroke-width": 1.5 * px }));
          cirkels.appendChild(el("circle", { cx: d.mx, cy: d.my, r: (kleur ? 6 : 4.5) * px, fill: kleur || (water ? KLEUR.waterStip : KLEUR.stip), stroke: "#fff", "stroke-width": 1.5 * px }));
        }
      } else if (d.soort === "lijn") {
        if (kleur) groep.appendChild(el("path", { d: item.d, fill: "none", stroke: "#fff", "stroke-width": 10 * px, "stroke-linecap": "round", "stroke-linejoin": "round" }));
        // een berekende lijn (soort kaartlijn: een waterscheiding als grens) donker gestreept, zodat hij niet op een rivier lijkt
        var it2 = data.item(d.id), grens = !kleur && it2 && it2.soort === "kaartlijn";
        groep.appendChild(el("path", grens ? { d: item.d, fill: "none", stroke: KLEUR.grens, "stroke-width": 3 * px, "stroke-dasharray": (8 * px) + " " + (5 * px), "stroke-linecap": "round", "stroke-linejoin": "round" }
          : { d: item.d, fill: "none", stroke: kleur || KLEUR.lijn, "stroke-width": (kleur ? 6 : 3) * px, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      } else {
        groep.appendChild(el("circle", { cx: d.x, cy: d.y, r: (kleur ? 10 : 5) * px, fill: kleur || KLEUR.punt, stroke: "#fff", "stroke-width": (kleur ? 3 : 1.5) * px }));
      }
    });
    groep.appendChild(cirkels);
    svg.addEventListener("pointerdown", neer);
    svg.addEventListener("pointermove", beweeg);
    svg.addEventListener("pointerup", op);
    svg.addEventListener("pointercancel", afgebroken);
    ["gesturestart", "gesturechange", "gestureend"].forEach(function(n) { svg.addEventListener(n, function(e) { e.preventDefault(); }); });
  }

  // ── aanraking: dezelfde regels als de proef (een tik tot 10 px verplaatsing; slepen; knijpen naar de dichtstbijzijnde stap) ──
  function zetViewBox(z) { var w = venster(K, z, S.ox, S.oy, breedte(), S.maxH); S.svg.setAttribute("viewBox", w.x + " " + w.y + " " + w.w + " " + w.h); }
  function vang(id) { if (S.svg && S.svg.setPointerCapture) { try { S.svg.setPointerCapture(id); } catch (x) { /* niet nodig voor de werking */ } } }
  function los(id) { delete S.vingers[id]; if (S.blok && !Object.keys(S.vingers).length) S.blok = false; }
  function neer(e) {
    S.vingers[e.pointerId] = true;
    if (S.knijp || S.blok) return;
    var a = S.aanraking;
    if (a && e.pointerId !== a.id) { startKnijp(a, e); return; }
    if (a) return;
    S.aanraking = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, ox: S.ox, oy: S.oy, slepen: false };
    vang(e.pointerId);
  }
  function startKnijp(a, e) {
    vang(e.pointerId);
    var r = S.svg.getBoundingClientRect(), s = schaal();
    var p1 = [a.cx, a.cy], p2 = [e.clientX, e.clientY], mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    S.knijp = { ids: [a.id, e.pointerId], pos: {}, d0: Math.max(1, Math.hypot(p2[0] - p1[0], p2[1] - p1[1])), z0: S.zoom, zv: S.zoom,
      kaartpunt: [S.ox + (mid[0] - r.left) / s, S.oy + (mid[1] - r.top) / s], mid: mid };
    S.knijp.pos[a.id] = p1; S.knijp.pos[e.pointerId] = p2;
    S.aanraking = null;
  }
  function houdOnderVingers(z) {
    var k = S.knijp, r = S.svg.getBoundingClientRect(), sz = r.width / venster(K, z, 0, 0, breedte(), S.maxH).w;
    S.ox = k.kaartpunt[0] - (k.mid[0] - r.left) / sz; S.oy = k.kaartpunt[1] - (k.mid[1] - r.top) / sz;
    var n = begrens(K, venster(K, z, S.ox, S.oy, breedte(), S.maxH)); S.ox = n.x; S.oy = n.y;
  }
  function knijpBeweeg(e) {
    var k = S.knijp;
    if (k.ids.indexOf(e.pointerId) < 0) return;
    k.pos[e.pointerId] = [e.clientX, e.clientY];
    var p1 = k.pos[k.ids[0]], p2 = k.pos[k.ids[1]], d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    k.mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    k.zv = Math.min(ZOOMSTAPPEN[ZOOMSTAPPEN.length - 1], Math.max(ZOOMSTAPPEN[0], k.z0 * d / k.d0));
    houdOnderVingers(k.zv); zetViewBox(k.zv);
  }
  function knijpEinde() {
    var z = dichtsteStap(S.knijp.zv);
    S.zoom = z; houdOnderVingers(z);
    S.knijp = null; S.blok = Object.keys(S.vingers).length > 0;
    setZoomNu(z); setTekenNr(function(t) { return t + 1; });
  }
  function afgebroken(e) {
    if (S.knijp && S.knijp.ids.indexOf(e.pointerId) >= 0) { los(e.pointerId); knijpEinde(); return; }
    if (S.aanraking && e.pointerId === S.aanraking.id) S.aanraking = null;   // nooit een keuze
    los(e.pointerId);
  }
  function beweeg(e) {
    if (S.knijp) { knijpBeweeg(e); return; }
    var a = S.aanraking;
    if (!a || e.pointerId !== a.id) return;
    a.cx = e.clientX; a.cy = e.clientY;
    var dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.slepen && Math.sqrt(dx * dx + dy * dy) > SLEEPGRENS) a.slepen = true;
    if (a.slepen) { var s = schaal(); S.ox = a.ox - dx / s; S.oy = a.oy - dy / s; zetBegrensd(); zetViewBox(S.zoom); }
  }
  function op(e) {
    if (S.knijp && S.knijp.ids.indexOf(e.pointerId) >= 0) { los(e.pointerId); knijpEinde(); return; }
    var a = S.aanraking;
    if (!a || e.pointerId !== a.id) { los(e.pointerId); return; }
    S.aanraking = null; los(e.pointerId);
    var dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (a.slepen || Math.sqrt(dx * dx + dy * dy) > SLEEPGRENS) { setTekenNr(function(t) { return t + 1; }); return; }
    var r = S.svg.getBoundingClientRect();
    tik(e.clientX - r.left, e.clientY - r.top);
  }

  // Een tik op (x, y) in CSS-pixels binnen het beeld; de tikregel rekent op de hele kaart bij deze schaal
  function tik(x, y) {
    if (klaar || props.disabled) return;
    var s = schaal(), b = beslis(doelen, s, S.ox * s + x, S.oy * s + y);
    setAlternatief(null); setTwijfel(false);
    if (b.uitkomst === "geen") { setGekozen(null); return; }
    if (b.uitkomst === "twijfel") {
      setGekozen(null); setTwijfel(true);
      var z = volgendeStap(S.zoom);
      if (z) zetZoom(z, S.ox + x / s, S.oy + y / s);
      return;
    }
    if (b.regel === "ingesloten") {
      var onder = b.kandidaten.filter(function(c) { return c.doel !== b.doel && c.doel.soort === "vlak" && c.afstand === 0; });
      setAlternatief(onder.length ? onder[0].doel : null);
    }
    setGekozen(b.doel);
  }
  function kiesEromheen() { setAlternatief(null); setGekozen(alternatief); }
  function bevestig() { if (gekozen && !klaar && !props.disabled) props.onChoice(naamVan(gekozen.id)); }

  // Testhaak voor de Chromium-tests (lezen en tikken; zoals window.__TOPO in de proef). Alleen als de test hem aanzet
  // (window.__TOPO_TEST), want hij bevat het antwoord
  useEffect(function() {
    if (window.__TOPO_TEST !== true) return;
    window.__TOPO_APP = {
      schaal: schaal, venster: v, breedte: breedte, doelen: doelen, antwoordId: spec.antwoordId, focus: spec.focus, kaartMaat: { b: K.breedte, h: K.hoogte },
      tik: tik, zet: function(z, cx, cy) { zetZoom(z, cx, cy); return v(); },
      uitkomst: function(x, y) { var s = schaal(); return beslis(doelen, s, S.ox * s + x, S.oy * s + y).uitkomst; },
    };
  });

  useLayoutEffect(function() { teken(); });
  // Een nieuwe vraag (dit onderdeel begint per vraag opnieuw) begint bovenaan: na een fout scrolt de leerling naar de tip en
  // "Volgende vraag"; de volgende vraag moet dan weer in beeld staan (Dick, 24-11-2026). Alleen bij de kaart, zodat de andere
  // modi precies gelijk blijven.
  // Na een fout scrolt de pagina naar beneden: de kaart met groen en rood, de tip en onderaan "Volgende vraag" in beeld (Dick,
  // 24-11-2026, foto 2). Na het inschuiven van de tip (de animatie van het oefenscherm), daarom met een korte wachttijd.
  // "Volgende vraag" brengt de volgende vraag weer bovenaan (PracticeScreen.advanceToNext en het effect hieronder)
  useEffect(function() {
    if (!klaar || props.feedback !== "wrong") return undefined;
    function onder() { var h = document.scrollingElement ? document.scrollingElement.scrollHeight : document.body.scrollHeight; window.scrollTo({ top: h, behavior: "smooth" }); }
    var t = setTimeout(onder, 250);
    return function() { clearTimeout(t); };
  }, [klaar]);
  // Het oefenscherm scrolt al bij de tik op "Volgende vraag"; dit is de tweede vangst, ook na het tekenen (requestAnimationFrame).
  useEffect(function() {
    function boven() { if (window.scrollY > 0) { window.scrollTo(0, 0); if (document.scrollingElement) document.scrollingElement.scrollTop = 0; } }
    boven();
    var r = requestAnimationFrame(boven);
    return function() { cancelAnimationFrame(r); };
  }, []);
  useEffect(function() {
    function opnieuw() { S.vulOpnieuw = true; setTekenNr(function(t) { return t + 1; }); }
    window.addEventListener("resize", opnieuw);
    function laat(e) { los(e.pointerId); }
    window.addEventListener("pointerup", laat);
    window.addEventListener("pointercancel", laat);
    return function() { window.removeEventListener("resize", opnieuw); window.removeEventListener("pointerup", laat); window.removeEventListener("pointercancel", laat); };
  }, []);

  var tekst = klaar ? (props.feedback === "correct" ? "Goed: " + gekozenNaam : "Jij koos " + (gekozenNaam || "niets") + ". Groen is " + naamVan(spec.antwoordId) + ".")
    : gekozen ? "Gekozen: " + (gekozen.soort === "punt" ? "de groene stip" : gekozen.soort === "lijn" ? "de groene lijn" : "het groene gebied")
    : twijfel ? "Niet duidelijk: hier liggen stippen of lijnen dicht bij elkaar. Tik iets verder van de andere."
    : "Tik op de kaart.";

  return (
    <div data-tekennr={tekenNr} style={{ position: "relative" }}>
      {/* De kaart is 4 px aan elke kant breder dan het antwoordgebied (dat 20 px van de rand staat): schermbreedte min 32 px, precies de maat van de iPhone-proef en de tikmeting
          van T2 (396 px op 428 px; test: tools/topo/test-topo-chromium) */}
      {/* De zoomknoppen liggen op de kaart (linksboven, bij Nederland en Belgie de zee), zodat de kaart de hele vrije hoogte krijgt */}
      <div style={{ position: "relative", margin: "0 -4px" }}>
        <div ref={vakRef} style={{ background: KLEUR.zee, borderRadius: 12, overflow: "hidden", minHeight: toon ? toonHoogte() : undefined }} />
        <div style={{ position: "absolute", top: 6, left: 6, display: "flex", flexDirection: "column", gap: 6 }}>
          <button type="button" aria-label="Inzoomen" style={ZOOMKNOP} disabled={volgendeStap(zoomNu) === null} onClick={function() { var z = volgendeStap(S.zoom); if (z) zetZoom(z); }}>{"+"}</button>
          <button type="button" aria-label="Uitzoomen" style={ZOOMKNOP} disabled={vorigeStap(zoomNu) === null} onClick={function() { var z = vorigeStap(S.zoom); if (z) zetZoom(z); }}>{"\u2212"}</button>
          <button type="button" aria-label="Zoom x1" style={Object.assign({}, ZOOMKNOP, { fontSize: 14 })} disabled={zoomNu === 1} onClick={function() { zetZoom(1); }}>{"x" + (Math.round(zoomNu * 10) / 10)}</button>
        </div>
      </div>
      {!toon && alternatief && gekozen && !klaar && (
        <div role="status" style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontWeight: 800, fontSize: 15, lineHeight: "20px" }}>
          <span style={{ flex: "1 1 auto" }}>{"Je tikte op een stip. Bedoelde je het gebied eromheen?"}</span>
          <button type="button" style={Object.assign({}, knopStijl, { background: KLEUR.gekozen, borderColor: KLEUR.gekozen, color: "#fff" })} onClick={kiesEromheen}>{"Het gebied eromheen"}</button>
        </div>
      )}
      {!toon && <div ref={balkRef} style={{ marginTop: 6 }}>
        <div aria-live="polite" style={{ fontWeight: 800, fontSize: 15, lineHeight: "20px", minHeight: 20, marginBottom: 6 }}>{tekst}</div>
        {!klaar && (
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" style={Object.assign({}, knopStijl, { flex: "1 1 auto", background: gekozen ? A.primary : A.bgCard, color: gekozen ? "#fff" : A.textSoft, borderColor: gekozen ? A.primary : A.border })} disabled={!gekozen || props.disabled} onClick={bevestig}>{"Dit is mijn antwoord"}</button>
          </div>
        )}
      </div>}
    </div>
  );
}
