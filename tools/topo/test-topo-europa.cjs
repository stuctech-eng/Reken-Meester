// Test van de modus Europa (plan E1, eu01 tot en met eu11) in Chromium (plan E1 par. 7). Vervangt de iPhone-controle niet.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: NODE_PATH=$(npm root -g) node tools/topo/test-topo-europa.cjs <url build> [map voor schermafbeeldingen]
// Controles:
//   - het modusscherm Europa: elf vaardigheden (eu01 tot en met eu11); het laadt de kaart Europa en niet die van Nederland en Belgie;
//   - eu01: bij elke grensvraag de zes stukken samen op de kaart (samen); 19 vragen, waaronder Welk werelddeel is oranje (de kleine wereldkaart, E1-3): begint op x2 met het werelddeel in beeld,
//     en slepen verschuift het beeld in beide richtingen;
//   - per vaardigheid (los oefenen, 390 x 844): 12 vragen, elk goed beantwoord (aanwijzen, ook een lijn; kiezen); na elk antwoord "Goed zo";
//     het beginbeeld van een aanwijsvraag toont de hele vraagset; bij West-Europa en de kleine staten ingezoomd (groter dan x1);
//   - op 320 x 568: de kleine staten, 7 vragen goed, en de knop "Dit is mijn antwoord" in beeld;
//   - geen kladblok; geen fout van de pagina.

var playwright = require("playwright");
var path = require("path");
var URL = process.argv[2], MAP = process.argv[3];
var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }
var VAARDIGHEDEN = ["De grens van Europa", "Landen van West-Europa", "Landen van Noord-Europa", "Landen van Zuid-Europa", "Landen van Oost-Europa", "De kleine staten",
  "Hoofdsteden van West-Europa", "Hoofdsteden van Noord-Europa", "Hoofdsteden van Zuid-Europa", "Hoofdsteden van Oost-Europa", "Op de grens van Europa en Azië"];
var LIGGING_TEKST = { europa: "helemaal in Europa", deels: "deels in Europa, deels in Azië", azie: "helemaal in Azië" };

(async function() {
  var root = path.resolve(__dirname, "..", "..");
  var LANDEN = (await import(path.join(root, "src/core/topo/items/landen.js"))).LANDEN;
  var HS = (await import(path.join(root, "src/core/topo/items/hoofdsteden-europa.js"))).STEDEN_EUROPA;
  var landNaam = {}, hoofdstadVan = {}, landVan = {};
  LANDEN.forEach(function(l) { landNaam[l.id] = l.naam.waarde; });
  HS.forEach(function(h) { hoofdstadVan[landNaam[h.relaties[0].naar]] = h.naam.waarde; landVan[h.naam.waarde] = landNaam[h.relaties[0].naar]; });
  hoofdstadVan["België"] = "Brussel"; landVan.Brussel = "België";
  var ligging = {};
  (await import(path.join(root, "src/core/topo/afgeleid/europa-ligging.js"))).LIGGING_EUROPA.forEach(function(x) { ligging[landNaam[x.id]] = LIGGING_TEKST[x.waarde]; });

  var b = await playwright.chromium.launch(), paginaFouten = [];
  async function nieuw(w, h) {
    var p = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await p.addInitScript(function() { window.__TOPO_TEST = true; });
    p.on("pageerror", function(e) { paginaFouten.push(e.message); });
    p.kaarten = [];
    p.on("request", function(r) { var m = /\/assets\/(europa|wereld|nlbe-[a-z]+|koninkrijk)-/.exec(r.url()); if (m && p.kaarten.indexOf(m[1]) < 0) p.kaarten.push(m[1]); });
    return p;
  }
  async function modus(p) {
    await p.goto(URL); await p.waitForTimeout(800);
    await p.getByText(/Topografie/).first().click(); await p.waitForTimeout(300);
    await p.getByText("Europa", { exact: true }).first().click(); await p.waitForTimeout(1500);
  }
  async function vraagTekst(p) { return p.evaluate(function() { var e = Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return /\?$|aan\.$/.test(x.textContent.trim()) && !x.children.length; })[0]; return e ? e.textContent.trim() : ""; }); }
  async function beantwoord(p) {
    var t = await vraagTekst(p), info = { tekst: t, kaart: false };
    if (await p.getByText("Dit is mijn antwoord").count()) {
      info.kaart = true;
      // het beginbeeld bevat de hele vraagset (de focus); met inzoomen de grootste zoomstap waarin die past (KaartAntwoord)
      info.inBeeld = await p.evaluate(function() { var h = window.__TOPO_APP, v = h.venster(), f = h.focus; return !!f && v.x <= f[0] + 0.5 && v.y <= f[1] + 0.5 && v.x + v.w >= f[2] - 0.5 && v.y + v.h >= f[3] - 0.5; });
      info.zoom = await p.evaluate(function() { return document.querySelector("svg[aria-label^='Kaart']").getAttribute("aria-label"); });
      info.knopOnder = await p.evaluate(function() { var x = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) { return /mijn antwoord/.test(b.textContent); })[0]; return x.getBoundingClientRect().bottom <= window.innerHeight + 0.5; });
      // een vlak: het middelpunt (mx, my); een lijn: het middelste punt van het langste stuk
      var naam = await p.evaluate(function() { var h = window.__TOPO_APP, d = h.doelen.filter(function(x) { return x.id === h.antwoordId; })[0]; var m = d.soort === "lijn" ? d.ringen.slice().sort(function(a, b) { return b.length - a.length; })[0] : null; window.__TIKPUNT = m ? m[Math.floor(m.length / 2)] : [d.mx, d.my]; h.zet(8, window.__TIKPUNT[0], window.__TIKPUNT[1]); return d.naam; });
      await p.waitForTimeout(150);
      var pt = await p.evaluate(function() { var h = window.__TOPO_APP, s = h.schaal(), v = h.venster(), q = window.__TIKPUNT; var r = document.querySelector("svg[aria-label^='Kaart']").getBoundingClientRect(); return { x: r.left + (q[0] - v.x) * s, y: r.top + (q[1] - v.y) * s }; });
      await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(250);
      for (var k = 0; k < 3 && await p.getByText("Dit is mijn antwoord").isDisabled(); k++) { var l = p.getByRole("button", { name: naam, exact: true }); if (await l.count()) await l.first().click(); await p.waitForTimeout(200); }
      await p.getByText("Dit is mijn antwoord").click();
    } else {
      var antwoord;
      if (/^Welk (land|werelddeel|stuk van de grens van Europa) (is oranje|heeft een oranje rand)\?$/.test(t)) antwoord = await p.evaluate(function() { var h = window.__TOPO_APP; return h.doelen.filter(function(x) { return x.id === h.antwoordId; })[0].naam; });
      else if (/^Wat is de hoofdstad van (.+)\?$/.test(t)) antwoord = hoofdstadVan[/^Wat is de hoofdstad van (.+)\?$/.exec(t)[1]];
      else if (/^Van welk land is (.+) de hoofdstad\?$/.test(t)) antwoord = landVan[/^Van welk land is (.+) de hoofdstad\?$/.exec(t)[1]];
      else if (/^Waar ligt (.+)\?$/.test(t)) antwoord = ligging[/^Waar ligt (.+)\?$/.exec(t)[1]];
      info.antwoord = antwoord;
      if (!antwoord) return info;
      await p.getByRole("button", { name: antwoord, exact: true }).first().click();
    }
    await p.waitForTimeout(300);
    info.goed = (await p.getByText(/Goed zo/).count()) > 0;
    if (await p.getByText(/Volgende vraag/).count()) await p.getByText(/Volgende vraag/).click();
    await p.waitForTimeout(1300);
    return info;
  }

  // 1 het modusscherm
  var m = await nieuw(390, 844);
  await modus(m);
  var tekst = await m.evaluate(function() { return document.body.innerText; });
  eis(VAARDIGHEDEN.every(function(v) { return tekst.indexOf(v) >= 0; }), "modusscherm: de elf vaardigheden");
  eis(m.kaarten.indexOf("europa") >= 0 && m.kaarten.every(function(k) { return k === "europa" || k === "wereld"; }), "modusscherm: alleen de kaarten Europa en wereld geladen, niet die van Nederland en Belgie (" + m.kaarten.join(", ") + ")");
  if (MAP) await m.screenshot({ path: MAP + "/eu-modus.png" });
  await m.close();

  // 2 per vaardigheid
  for (var vi = 0; vi < VAARDIGHEDEN.length; vi++) {
    var naam = VAARDIGHEDEN[vi], p = await nieuw(390, 844);
    await modus(p);
    await p.getByText(naam, { exact: true }).first().click(); await p.waitForTimeout(2000);
    eis(!(await p.locator("[role=region][aria-label=Kladblok]").count()), naam + ": geen kladblok");
    var goed = 0, buiten = [], zooms = [], mis = [];
    // eu01: alle 19 combinaties (de werelddeelvraag en de grens; E1-3)
    var aantal = naam === "De kleine staten" ? 7 : naam === "De grens van Europa" ? 19 : 12, werelddeel = 0, zesFout = [];
    for (var i = 0; i < aantal; i++) {
      if (/^Welk werelddeel is oranje\?$/.test(await vraagTekst(p))) {
        werelddeel++; if (MAP && werelddeel === 1) await p.screenshot({ path: MAP + "/eu-werelddeel.png" });
        // de wereldkaart begint op x2 met het oranje werelddeel in het midden, en slepen verschuift het beeld (Dick 01-12-2026)
        var wb = await p.evaluate(function() { var h = window.__TOPO_APP, v = h.venster(), d = h.doelen.filter(function(x) { return x.id === h.antwoordId; })[0]; return { zoom: document.querySelector("svg[aria-label^='Kaart']").getAttribute("aria-label"), inBeeld: d.mx >= v.x && d.mx <= v.x + v.w && d.my >= v.y && d.my <= v.y + v.h, v: v, kh: h.kaartMaat.h }; });
        var sr = await p.evaluate(function() { var r = document.querySelector("svg[aria-label^='Kaart']").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        var dxs = wb.v.x > 250 ? 100 : -100, dys = wb.v.y > 10 ? 40 : -40;
        await p.mouse.move(sr[0], sr[1]); await p.mouse.down(); await p.mouse.move(sr[0] + dxs, sr[1] + dys, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(250);
        var nv = await p.evaluate(function() { return window.__TOPO_APP.venster(); });
        if (werelddeel === 1) {
          eis(wb.zoom === "Kaart, zoom 2" && wb.inBeeld, naam + ": de wereldkaart begint op x2 met het oranje werelddeel in beeld (" + wb.zoom + ")");
          // boven-onder alleen als niet de hele hoogte in beeld staat (met het grotere vak bij keuzes past de wereld bij x2 in de hoogte)
          eis(Math.abs(nv.x - wb.v.x) > 1 && (wb.v.h >= wb.kh - 1 || Math.abs(nv.y - wb.v.y) > 1), naam + ": slepen op de wereldkaart, links-rechts en boven-onder (" + JSON.stringify(wb.v) + " naar " + JSON.stringify(nv) + ")");
        }
      }
      // eu01, de grens (Dick 02-12-2026): bij elke grensvraag staan alle zes stukken op de kaart en zijn ze aan te tikken
      if (naam === "De grens van Europa" && !/werelddeel/.test(await vraagTekst(p))) {
        var zes = await p.evaluate(function() { var h = window.__TOPO_APP; return h ? h.doelen.map(function(d) { return d.id; }).sort().join(",") : ""; });
        if (zes !== "grens-kaukasus,grens-oeralgebergte,rivier-oeral,zee-kaspische-zee,zee-zwarte-zee,zeestraat-bosporus-dardanellen") zesFout.push(zes || "geen kaart");
      }
      var r = await beantwoord(p);
      if (r.goed) goed++; else mis.push(r.tekst + " (" + (r.antwoord || "") + ")");
      if (r.kaart) { zooms.push(r.zoom); if (!r.inBeeld) buiten.push(r.tekst); }
      if (MAP && i === 0) await p.screenshot({ path: MAP + "/eu-" + (vi + 1) + ".png" });
    }
    eis(goed === aantal, naam + ": " + aantal + " vragen goed (" + goed + "; " + mis.join(" | ") + ")");
    if (naam === "De grens van Europa") eis(zesFout.length === 0, naam + ": bij elke grensvraag de zes stukken samen op de kaart (" + zesFout.join(" | ") + ")");
    if (naam === "De grens van Europa") eis(werelddeel > 0, naam + ": de vraag Welk werelddeel is oranje komt voor (" + werelddeel + " keer)");
    if (zooms.length) eis(buiten.length === 0, naam + ": het beginbeeld toont de hele vraagset (" + buiten.join(" | ") + "; zoom: " + zooms.join(", ") + ")");
    if (naam === "Landen van West-Europa" || naam === "De kleine staten") eis(zooms.some(function(z) { return z !== "Kaart, zoom 1"; }), naam + ": aanwijzen begint ingezoomd (" + zooms.join(", ") + ")");
    await p.close();
  }

  // 3 klein scherm
  var s = await nieuw(320, 568);
  await modus(s);
  await s.getByText("De kleine staten", { exact: true }).first().click(); await s.waitForTimeout(2000);
  var g2 = 0, knop = true;
  for (var j = 0; j < 7; j++) { var r2 = await beantwoord(s); if (r2.goed) g2++; if (r2.kaart && !r2.knopOnder) knop = false; }
  eis(g2 === 7 && knop, "320 x 568, de kleine staten: 7 goed, de knop in beeld (" + g2 + ")");
  if (MAP) await s.screenshot({ path: MAP + "/eu-klein-320.png" });
  await s.close();

  eis(paginaFouten.length === 0, "geen fout van de pagina (" + paginaFouten.join(" | ") + ")");
  await b.close();
  console.log("test-topo-europa (Chromium): " + (fouten.length ? "FOUT" : "GOED") + ": " + (n - fouten.length) + " controles geslaagd, " + fouten.length + " mislukt");
  fouten.forEach(function(f) { console.log("  - " + f); });
  if (fouten.length) process.exit(1);
})().catch(function(e) { console.log("test-topo-europa (Chromium): FOUT: " + e.stack); process.exit(1); });
