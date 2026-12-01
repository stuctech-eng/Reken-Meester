// De grens van Europa en Azie (plan E1 par. 2, besluit E1-b): de twee waterscheidingen uit HydroBASINS en het vlak "Azie" voor eu11.
// Alleen bouwomgeving, niet in de app.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// De conventie (E1-b), van noord naar zuid: 1 Oeralgebergte (waterscheiding), 2 de rivier de Oeral, 3 de Kaspische Zee,
// 4 de waterscheiding van de Grote Kaukasus, 5 de Zwarte Zee, 6 de Bosporus, de Zee van Marmara en de Dardanellen.
// - HydroBASINS v1c, Europa, niveau 6 (hybas_eu_lev06_v1c; Lehner en Grill 2013; SHA-256 in het register, id HYB).
// - Oeralgebergte: de oostrand van de regio eu van HydroBASINS (de regio eu eindigt op de waterscheiding van de Oeral: wat oostelijk
//   afwatert, naar de Ob, hoort bij de regio Azie); van de Baidaratsbaai (noord) tot het punt van de rand het dichtst bij de bron
//   van de Oeral (Natural Earth, rivers_lake_centerlines).
// - Kaukasus: per vlak (ring) van niveau 6 de kant van zijn hoofdbekken (MAIN_BAS): zuid = afwatering naar de Zwarte Zee ten zuiden
//   van Anapa (uitmonding west van 44 graden oost en zuid van 44,95 graden noord) of naar de Koera en de Kaspische Zee ten zuiden van
//   Apsjeron (oost van 44 graden oost, zuid van 40,55 graden noord); al het andere noord (Koeban, Terek, Soelak, Samoer, Koema, Don,
//   Wolga). De lijn = de randen tussen een noordvlak en een zuidvlak. Een kustbekken uit losse stukken telt per stuk.
// - Azie (voor eu11): een vlak begrensd door de Oeral-lijn, de rivier, door de Kaspische Zee, de Kaukasus-lijn, door de Zwarte Zee,
//   langs de zeestraten en door de Egeische Zee tussen Turkije en de Griekse eilanden, en verder ruim om Azie heen (WATERPUNTEN; alleen
//   punten op zee, gecontroleerd in de test). Een land is "deels" als meer dan DREMPEL van zijn oppervlak aan elke kant ligt.

import { leesShp } from "./bronnen/lees-shp.mjs";

export var HYB_SHP = "hybas_eu_lev06_v1c.shp", HYB_DBF = "hybas_eu_lev06_v1c.dbf";
export var DREMPEL = 0.01;

function k(p) { return Math.round(p[0] * 1e6) / 1e6 + "," + Math.round(p[1] * 1e6) / 1e6; }
function sleutel(a, b) { var x = k(a), y = k(b); return x < y ? x + "|" + y : y + "|" + x; }
function oppRing(r) { var s = 0; for (var i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return s / 2; }
function midden(r) { var x = 0, y = 0; for (var i = 0; i < r.length; i++) { x += r[i][0]; y += r[i][1]; } return [x / r.length, y / r.length]; }

// losse lijnstukken tot een keten: van het eindpunt het dichtst bij "van" tot het punt het dichtst bij "tot" (kortste pad in de graaf)
function keten(stukken, van, tot) {
  var buren = {}, pt = {};
  stukken.forEach(function(s) {
    var a = k(s[0]), b = k(s[1]); pt[a] = s[0]; pt[b] = s[1];
    (buren[a] = buren[a] || []).push(b); (buren[b] = buren[b] || []).push(a);
  });
  function dichtst(p) { var best = null, d = Infinity; Object.keys(pt).forEach(function(q) { var e = Math.hypot(pt[q][0] - p[0], pt[q][1] - p[1]); if (e < d) { d = e; best = q; } }); return best; }
  var s0 = dichtst(van), s1 = dichtst(tot), vorig = {}, rij = [s0], gezien = {}; gezien[s0] = 1;
  while (rij.length && !gezien[s1]) {
    var nu = rij.shift();
    buren[nu].slice().sort().forEach(function(b) { if (!gezien[b]) { gezien[b] = 1; vorig[b] = nu; rij.push(b); } });
  }
  if (!gezien[s1]) throw new Error("grens-europa: geen keten tussen " + van + " en " + tot);
  var uit = [], c = s1;
  while (c) { uit.push(pt[c]); c = vorig[c]; }
  return uit.reverse();
}

export function leesHyb(shpBuf, dbfBuf) {
  return leesShp(shpBuf, dbfBuf, ["HYBAS_ID", "NEXT_DOWN", "MAIN_BAS"]).records;
}

// 1 Oeralgebergte: noord (Baidaratsbaai) naar zuid (bij de bron van de Oeral)
export var OERAL_NOORD = [67.3, 68.85];
export function oeralLijn(hyb, bronOeral) {
  var tel = {};
  hyb.forEach(function(r) {
    r.ringen.forEach(function(ring) {
      if (!ring.some(function(p) { return p[0] > 52 && p[1] > 50; })) return;
      for (var i = 0; i < ring.length - 1; i++) { var s = sleutel(ring[i], ring[i + 1]); tel[s] = tel[s] ? [tel[s][0] + 1, tel[s][1]] : [1, [ring[i], ring[i + 1]]]; }
    });
  });
  var rand = Object.keys(tel).sort().filter(function(s) { return tel[s][0] === 1; }).map(function(s) { return tel[s][1]; })
    .filter(function(st) { return st.every(function(p) { return p[0] > 55 && p[0] < 68 && p[1] > 50 && p[1] < 70; }); });
  return keten(rand, OERAL_NOORD, bronOeral);
}

// 4 Kaukasus: west (Anapa) naar oost (Apsjeron)
export var KAUKASUS_WEST = [37.3, 45.3], KAUKASUS_OOST = [49.8, 40.5];
function zuid(p) { return p[0] < 44 ? p[1] < 44.95 : p[1] < 40.55; }
export function kaukasusLijn(hyb) {
  var per = {}; hyb.forEach(function(r) { per[r.kenmerken.HYBAS_ID] = r; });
  var eigen = {};
  hyb.forEach(function(r) {
    var kk = r.kenmerken, los = kk.MAIN_BAS === kk.HYBAS_ID && kk.NEXT_DOWN === 0 && r.ringen.length > 1, uitm = null;
    if (!los) { var h = per[kk.MAIN_BAS].ringen.slice().sort(function(a, b) { return Math.abs(oppRing(b)) - Math.abs(oppRing(a)); })[0]; uitm = midden(h); }
    r.ringen.forEach(function(ring) {
      var m = midden(ring);
      if (!(m[0] > 35.5 && m[0] < 51.5 && m[1] > 38.5 && m[1] < 48)) return;
      var kant = zuid(los ? m : uitm) ? "Z" : "N";
      for (var i = 0; i < ring.length - 1; i++) { var s = sleutel(ring[i], ring[i + 1]); eigen[s] = eigen[s] || { kant: {}, st: [ring[i], ring[i + 1]] }; eigen[s].kant[kant] = 1; }
    });
  });
  var lijn = Object.keys(eigen).sort().filter(function(s) { return eigen[s].kant.N && eigen[s].kant.Z; }).map(function(s) { return eigen[s].st; });
  return keten(lijn, KAUKASUS_WEST, KAUKASUS_OOST);
}

// punten op zee die het vlak Azie sluiten (lon, lat); per stuk een toelichting
export var WATERPUNTEN = {
  kaspisch: [[51.0, 45.5], [50.6, 43.0], [50.2, 41.0]],
  zwarteZee: [[36.0, 44.2], [33.0, 43.0], [29.5, 41.6]],
  // Bosporus (noord naar zuid), Zee van Marmara, Dardanellen (NO naar ZW)
  straten: [[29.12, 41.22], [29.072, 41.12], [29.01, 41.02], [28.4, 40.85], [27.5, 40.65], [26.70, 40.38], [26.40, 40.14], [26.18, 40.02]],
  // de Egeische Zee tussen de Turkse kust en de Griekse eilanden (Limnos, Lesbos, Chios, Samos, Kos, Rodos)
  egeisch: [[25.95, 39.75], [26.35, 39.47], [26.66, 39.18], [26.66, 38.95], [26.60, 38.82], [26.25, 38.65], [26.22, 38.30], [26.85, 37.90], [27.09, 37.72], [27.12, 37.40], [27.25, 36.95], [27.30, 36.75], [27.50, 36.60], [28.00, 36.55], [28.35, 36.50], [29.0, 36.3], [29.5, 35.8]],
  // ruim om Azie (zuid, oost, noord) terug naar de Baidaratsbaai, met Nova Zembla aan de kant van Europa
  // (lon tot 200: Tsjoekotka ten oosten van 180 graden telt met lon + 360; zie oostelijk)
  rond: [[29.5, 30.0], [200.0, 30.0], [200.0, 85.0], [70.0, 85.0], [67.6, 70.0]]
};

// een punt van een land ten oosten van de datumgrens (lon < -160) aan de kant van Azie in het vlak
export function oostelijk(p) { return p[0] < -160 ? [p[0] + 360, p[1]] : p; }

// verdicht een ring tot stappen van hoogstens 1 graad (een rechte lijn in lon/lat, ook na projectie ongeveer)
function verdicht(r) {
  var uit = [];
  for (var i = 0; i < r.length - 1; i++) {
    var a = r[i], b = r[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (var j = 0; j < n; j++) uit.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]);
  }
  uit.push(r[r.length - 1]);
  return uit;
}

export function azieVlak(oeral, rivier, kaukasus) {
  var r = [].concat(oeral, rivier, WATERPUNTEN.kaspisch, kaukasus.slice().reverse(), WATERPUNTEN.zwarteZee, WATERPUNTEN.straten, WATERPUNTEN.egeisch, WATERPUNTEN.rond);
  r.push(r[0]);
  return verdicht(r);
}

// de rivier de Oeral als een keten van bron naar monding (de NE-stukken, met de gaten bij het stuwmeer recht overbrugd)
export function rivierKeten(lijnen, bron) {
  var rest = lijnen.map(function(l) { return l.slice(); }), uit = [];
  var p = bron;
  while (rest.length) {
    var best = -1, omgekeerd = false, d = Infinity;
    rest.forEach(function(l, i) {
      var a = Math.hypot(l[0][0] - p[0], l[0][1] - p[1]), b = Math.hypot(l[l.length - 1][0] - p[0], l[l.length - 1][1] - p[1]);
      if (a < d) { d = a; best = i; omgekeerd = false; }
      if (b < d) { d = b; best = i; omgekeerd = true; }
    });
    var l = rest.splice(best, 1)[0]; if (omgekeerd) l.reverse();
    uit = uit.concat(l); p = l[l.length - 1];
  }
  return uit;
}
