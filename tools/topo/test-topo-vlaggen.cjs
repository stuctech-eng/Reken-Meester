// Test van de modus Vlaggen, deel V1 (vl01, vl02), in Chromium. Vervangt de iPhone-controle niet.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: NODE_PATH=$(npm root -g) node tools/topo/test-topo-vlaggen.cjs <url build> [map voor schermafbeeldingen]
// Controles:
//   - Home, Topografie: de modus Vlaggen; het modusscherm: twee vaardigheden; het laadt het vlaggenbestand en geen kaart;
//   - per vaardigheid (los oefenen, 390 x 844): 16 vragen, elk goed beantwoord, na elk antwoord "Goed zo";
//     vlag -> land: de vlag staat tussen de vraag en de keuzes, minstens 100 px hoog, het is de vlag van het land;
//     land -> vlag: vier knoppen met elk een vlag (een afbeelding), alle vier in beeld;
//   - een fout antwoord: de uitleg en "Volgende vraag" komen in beeld, het goede antwoord groen, de vlag blijft staan;
//   - op 320 x 568: 8 vragen goed, de keuzes in beeld;
//   - geen kladblok; geen fout van de pagina.

var playwright = require("playwright");
var path = require("path");
var URL = process.argv[2], MAP = process.argv[3];
var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }
var VAARDIGHEDEN = ["Vlaggen van West- en Noord-Europa", "Vlaggen van Zuid- en Oost-Europa"];

(async function() {
  var root = path.resolve(__dirname, "..", "..");
  var LANDEN = (await import(path.join(root, "src/core/topo/items/landen.js"))).LANDEN;
  var VL = (await import(path.join(root, "src/core/topo/vlaggen/vlaggen-europa.js"))).default.vlaggen;
  var naamVanSvg = {}, naam = {};
  LANDEN.forEach(function(l) { naam[l.id] = l.naam.waarde; });
  Object.keys(VL).forEach(function(id) { naamVanSvg[VL[id].svg] = naam[id]; });

  var b = await playwright.chromium.launch(), paginaFouten = [];
  async function nieuw(w, h) {
    var p = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    p.on("pageerror", function(e) { paginaFouten.push(e.message); });
    p.stukken = [];
    p.on("request", function(r) { var m = /\/assets\/(vlaggen-europa|europa|wereld|nlbe-[a-z]+|koninkrijk)-/.exec(r.url()); if (m && p.stukken.indexOf(m[1]) < 0) p.stukken.push(m[1]); });
    return p;
  }
  async function modus(p) {
    await p.goto(URL); await p.waitForTimeout(800);
    await p.getByText(/Topografie/).first().click(); await p.waitForTimeout(300);
    await p.getByText("Vlaggen", { exact: true }).first().click(); await p.waitForTimeout(1800);
  }
  async function vraagTekst(p) { return p.evaluate(function() { var e = Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return /\?$/.test(x.textContent.trim()) && !x.children.length; })[0]; return e ? e.textContent.trim() : ""; }); }
  // goed: het goede antwoord; anders een fout antwoord
  async function beantwoord(p, goed) {
    var t = await vraagTekst(p), info = { tekst: t };
    var m = /^Welke vlag hoort bij (.+)\?$/.exec(t), juist;
    if (t === "Van welk land is deze vlag?") {
      var fig = await p.evaluate(function() {
        var f = document.querySelector("[data-vraagfiguur=vlag]"), k = document.querySelector("[data-vraagfiguur=vlag]") && document.querySelector("button");
        if (!f) return null;
        var img = f.querySelector("image"), r = img.getBoundingClientRect(), vraag = Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return x.textContent.trim() === "Van welk land is deze vlag?" && !x.children.length; })[0];
        var knoppen = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) { return b.getBoundingClientRect().top > r.bottom; });
        return { href: img.getAttribute("href"), h: r.height, onderVraag: vraag ? vraag.getBoundingClientRect().bottom <= r.top : false, bovenKeuzes: knoppen.length >= 4 };
      });
      info.figuur = fig;
      if (!fig) return info;
      juist = naamVanSvg[decodeURIComponent(fig.href.replace("data:image/svg+xml;charset=utf-8,", ""))];
      var keuze = goed ? juist : await p.evaluate(function(j) { var f = document.querySelector("[data-vraagfiguur=vlag]").getBoundingClientRect(); return Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) { return b.getBoundingClientRect().top > f.bottom; }).map(function(b) { return b.textContent.trim(); }).filter(function(x) { return x && x !== j; })[0]; }, juist);
      info.antwoord = juist;
      await p.getByRole("button", { name: keuze, exact: true }).first().click();
    } else if (m) {
      juist = m[1];
      info.knoppen = await p.evaluate(function() { return Array.prototype.slice.call(document.querySelectorAll("button[data-vlagkeuze]")).map(function(b) { var r = b.getBoundingClientRect(), i = b.querySelector("img"); return { img: !!i && i.getBoundingClientRect().height > 30, inBeeld: r.bottom <= window.innerHeight + 0.5 && r.top >= 0 }; }); });
      info.antwoord = juist;
      var doel = goed ? "button[data-vlagkeuze=\"" + juist + "\"]" : "button[data-vlagkeuze]:not([data-vlagkeuze=\"" + juist + "\"])";
      await p.locator(doel).first().click();
    } else return info;
    await p.waitForTimeout(300);
    info.goed = (await p.getByText(/Goed zo/).count()) > 0;
    if (!goed) {
      await p.waitForTimeout(900);
      info.volgendeInBeeld = await p.evaluate(function() { var x = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) { return /Volgende vraag/.test(b.textContent); })[0]; if (!x) return false; var r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 0.5; });
      if (info.figuur) info.vlagBlijft = await p.evaluate(function() { return !!document.querySelector("[data-vraagfiguur=vlag]"); });
      info.groen = await p.evaluate(function(j) { var b = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(x) { return x.getAttribute("data-vlagkeuze") === j || x.textContent.trim() === j; })[0]; return !!b && /rgb\(/.test(getComputedStyle(b).backgroundColor) && getComputedStyle(b).backgroundColor !== "rgb(255, 255, 255)"; }, juist);
    }
    if (await p.getByText(/Volgende vraag/).count()) await p.getByText(/Volgende vraag/).click();
    await p.waitForTimeout(1300);
    return info;
  }

  // 1 Home en het modusscherm
  var m = await nieuw(390, 844);
  await modus(m);
  var tekst = await m.evaluate(function() { return document.body.innerText; });
  eis(VAARDIGHEDEN.every(function(v) { return tekst.indexOf(v) >= 0; }), "modusscherm: de twee vaardigheden");
  eis(m.stukken.indexOf("vlaggen-europa") >= 0 && m.stukken.every(function(k) { return k === "vlaggen-europa"; }), "modusscherm: alleen het vlaggenbestand geladen, geen kaart (" + m.stukken.join(", ") + ")");
  if (MAP) await m.screenshot({ path: MAP + "/vl-modus.png" });
  await m.close();

  // 2 per vaardigheid
  for (var vi = 0; vi < VAARDIGHEDEN.length; vi++) {
    var naamV = VAARDIGHEDEN[vi], p = await nieuw(390, 844);
    await modus(p);
    await p.getByText(naamV, { exact: true }).first().click(); await p.waitForTimeout(1500);
    eis(!(await p.locator("[role=region][aria-label=Kladblok]").count()), naamV + ": geen kladblok");
    var goed = 0, mis = [], figFout = [], knopFout = [], soorten = {};
    for (var i = 0; i < 16; i++) {
      var r = await beantwoord(p, true);
      if (r.goed) goed++; else mis.push(r.tekst + " (" + (r.antwoord || "") + ")");
      if (r.figuur !== undefined) { soorten.land = 1; if (!r.figuur || r.figuur.h < 100 || !r.figuur.onderVraag || !r.figuur.bovenKeuzes) figFout.push(JSON.stringify(r.figuur)); }
      if (r.knoppen) { soorten.vlag = 1; if (r.knoppen.length !== 4 || !r.knoppen.every(function(k) { return k.img && k.inBeeld; })) knopFout.push(JSON.stringify(r.knoppen)); }
      if (MAP && i < 2) await p.screenshot({ path: MAP + "/vl" + (vi + 1) + "-" + i + ".png" });
    }
    eis(goed === 16, naamV + ": 16 vragen goed (" + goed + "; " + mis.join(" | ") + ")");
    eis(soorten.land && soorten.vlag, naamV + ": beide richtingen gevraagd");
    eis(figFout.length === 0, naamV + ": de vlag bij de vraag, tussen de vraag en de keuzes, minstens 100 px (" + figFout.join(" | ") + ")");
    eis(knopFout.length === 0, naamV + ": vier knoppen met een vlag, in beeld (" + knopFout.join(" | ") + ")");
    // een fout antwoord
    var f = await beantwoord(p, false);
    eis(f.goed === false && f.volgendeInBeeld && f.groen && f.vlagBlijft !== false, naamV + ": een fout antwoord: Volgende vraag in beeld, het goede antwoord groen, de vlag blijft staan (" + JSON.stringify({ goed: f.goed, v: f.volgendeInBeeld, g: f.groen, vlag: f.vlagBlijft }) + ")");
    await p.close();
  }

  // 3 klein scherm
  var s = await nieuw(320, 568);
  await modus(s);
  await s.getByText(VAARDIGHEDEN[1], { exact: true }).first().click(); await s.waitForTimeout(1500);
  var g2 = 0, kf = [];
  for (var j = 0; j < 8; j++) {
    var r2 = await beantwoord(s, true);
    if (r2.goed) g2++;
    if (r2.knoppen && !r2.knoppen.every(function(k) { return k.inBeeld; })) kf.push("knoppen");
    if (r2.figuur && !r2.figuur.bovenKeuzes) kf.push("tekening");
  }
  eis(g2 === 8 && kf.length === 0, "320 x 568: 8 goed, alles in beeld (" + g2 + "; " + kf.join(", ") + ")");
  if (MAP) await s.screenshot({ path: MAP + "/vl-klein-320.png" });
  await s.close();

  eis(paginaFouten.length === 0, "geen fout van de pagina (" + paginaFouten.join(" | ") + ")");
  await b.close();
  console.log("test-topo-vlaggen (Chromium): " + (fouten.length ? "FOUT" : "GOED") + ": " + (n - fouten.length) + " controles geslaagd, " + fouten.length + " mislukt");
  fouten.forEach(function(f) { console.log("  - " + f); });
  if (fouten.length) process.exit(1);
})().catch(function(e) { console.log("test-topo-vlaggen (Chromium): FOUT: " + e.stack); process.exit(1); });
