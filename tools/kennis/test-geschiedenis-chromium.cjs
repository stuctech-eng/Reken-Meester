// Test van de modus Nederlandse geschiedenis (Kennis & Geschiedenis, plan G1 par. 8.1) in Chromium. Vervangt de iPhone-proef in
// Safari niet.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: NODE_PATH=$(npm root -g) node tools/kennis/test-geschiedenis-chromium.cjs <url build> [map voor schermafbeeldingen]
// Controles:
//   - Home: het vak "Kennis & Geschiedenis" naast Rekenen, Wiskunde en Topografie; daarin de modus Nederlandse geschiedenis;
//   - het modusscherm: de vaardigheden gs01 tot en met gs08; het laadt de gegevens van Geschiedenis en geen kaart;
//   - per vaardigheid (390 x 844): 12 vragen, elk goed beantwoord ("Goed zo"), alleen vragen met de status akkoord, keuzes in beeld;
//   - een fout antwoord: "Antwoord: <het goede antwoord>" in tekst, de uitleg met "Bron: Canon van Nederland", het goede antwoord
//     groen en "Volgende vraag" in beeld;
//   - op 320 x 568 en 428 x 926: 6 vragen goed, de keuzes in beeld;
//   - geen kladblok; geen fout van de pagina.

var playwright = require("playwright");
var path = require("path");
var URL = process.argv[2], MAP = process.argv[3];
var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }
var LIJST = [["De tien tijdvakken", "gs01"], ["Tijd van televisie en computer", "gs02"], ["Tijd van wereldoorlogen", "gs03"], ["Pruiken en revoluties, burgers en stoommachines", "gs04"], ["Tijd van ontdekkers en hervormers", "gs05"], ["Tijd van regenten en vorsten", "gs06"], ["Van jagers en boeren tot steden en staten", "gs07"], ["Wat was eerder?", "gs08"]];
var VAARDIGHEDEN = LIJST.map(function(x) { return x[0]; });

(async function() {
  var root = path.resolve(__dirname, "..", "..");
  var B = (await import(path.join(root, "src/core/kennis/geschiedenis-nl.js"))).default;
  var ANTWOORD = {}, AANTAL = {};
  B.vragen.forEach(function(v) { if (v.status === "akkoord") { ANTWOORD[v.vraag] = v.antwoord; AANTAL[v.vaardigheid] = (AANTAL[v.vaardigheid] || 0) + 1; } });
  eis(Object.keys(ANTWOORD).length > 0, "er zijn vragen met status akkoord");

  var b = await playwright.chromium.launch(), paginaFouten = [];
  async function nieuw(w, h) {
    var p = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    p.on("pageerror", function(e) { paginaFouten.push(e.message); });
    p.stukken = [];
    p.on("request", function(r) { var m = /\/assets\/(geschiedenis-nl|motor|vlaggen-europa|europa|wereld|nlbe-[a-z]+|koninkrijk|data)-/.exec(r.url()); if (m && p.stukken.indexOf(m[1]) < 0) p.stukken.push(m[1]); });
    return p;
  }
  async function modus(p) {
    await p.goto(URL); await p.waitForTimeout(800);
    await p.getByText(/Kennis & Geschiedenis/).first().click(); await p.waitForTimeout(300);
    await p.getByText(/Nederlandse geschiedenis/).first().click(); await p.waitForTimeout(1500);
  }
  // de vraag: een tekst die op een vraagteken eindigt en een bekende vraag is (de naam "Wat was eerder?" van gs08 eindigt ook op ?)
  async function vraagTekst(p) {
    var ts = await p.evaluate(function() { return Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return /\?$/.test(x.textContent.trim()) && !x.children.length; }).map(function(x) { return x.textContent.trim(); }); });
    return ts.filter(function(t) { return ANTWOORD[t] !== undefined; })[0] || ts[0] || "";
  }
  async function keuzes(p, juist) {
    return p.evaluate(function(j) {
      var bs = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) { return b.textContent.trim() === j; });
      var alle = bs.length ? Array.prototype.slice.call(bs[0].parentNode.querySelectorAll("button")) : [];
      return { aantal: alle.length, inBeeld: alle.every(function(b) { var r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 0.5; }), teksten: alle.map(function(b) { return b.textContent.trim(); }) };
    }, juist);
  }
  // goed: het goede antwoord; anders een fout antwoord
  async function beantwoord(p, goed) {
    var t = await vraagTekst(p), juist = ANTWOORD[t], info = { tekst: t, antwoord: juist };
    if (!juist) return info;
    info.keuzes = await keuzes(p, juist);
    var keuze = goed ? juist : info.keuzes.teksten.filter(function(x) { return x !== juist; })[0];
    await p.getByRole("button", { name: keuze, exact: true }).first().click();
    await p.waitForTimeout(300);
    info.goed = (await p.getByText(/Goed zo/).count()) > 0;
    if (!goed) {
      await p.waitForTimeout(900);
      info.fout = await p.evaluate(function(j) {
        var body = document.body.innerText, u = document.querySelector("[data-foutuitleg]");
        var v = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) { return /Volgende vraag/.test(b.textContent); })[0], r = v ? v.getBoundingClientRect() : null;
        var g = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) { return b.textContent.trim() === j; })[0];
        return { antwoordTekst: body.indexOf("Antwoord: " + j) >= 0, uitleg: u ? u.textContent : "", volgendeInBeeld: !!r && r.top >= 0 && r.bottom <= window.innerHeight + 0.5, groen: !!g && getComputedStyle(g).backgroundColor !== "rgb(255, 255, 255)" };
      }, juist);
    }
    if (await p.getByText(/Volgende vraag/).count()) await p.getByText(/Volgende vraag/).click();
    await p.waitForTimeout(1200);
    return info;
  }

  // 1 Home en het modusscherm
  var h = await nieuw(390, 844);
  await h.goto(URL); await h.waitForTimeout(800);
  var home = await h.evaluate(function() { return Array.prototype.slice.call(document.querySelectorAll("[data-vak]")).map(function(x) { return x.getAttribute("data-vak"); }); });
  eis(home.join() === "rekenen,wiskunde,topografie,kennis,taal", "Home: de vakken rekenen, wiskunde, topografie, kennis en taal (" + home.join() + ")");
  await h.close();
  var m = await nieuw(390, 844);
  await modus(m);
  var tekst = await m.evaluate(function() { return document.body.innerText; });
  eis(VAARDIGHEDEN.every(function(v) { return tekst.indexOf(v) >= 0; }), "modusscherm: de acht vaardigheden");
  eis(m.stukken.indexOf("geschiedenis-nl") >= 0 && m.stukken.every(function(k) { return k === "geschiedenis-nl" || k === "motor"; }), "modusscherm: de gegevens van Geschiedenis geladen, geen kaart (" + m.stukken.join(", ") + ")");
  if (MAP) await m.screenshot({ path: MAP + "/gs-modus.png" });
  await m.close();

  // 2 per vaardigheid
  for (var vi = 0; vi < VAARDIGHEDEN.length; vi++) {
    var naamV = VAARDIGHEDEN[vi], p = await nieuw(390, 844), aantal = Math.min(12, (AANTAL[LIJST[vi][1]] || 0) - 1);
    await modus(p);
    await p.getByText(naamV, { exact: true }).first().click(); await p.waitForTimeout(1500);
    eis(!(await p.locator("[role=region][aria-label=Kladblok]").count()) && !(await p.getByText("Kladblok", { exact: true }).count()), naamV + ": geen kladblok");
    var goed = 0, mis = [], kf = [];
    for (var i = 0; i < aantal; i++) {
      var r = await beantwoord(p, true);
      if (r.goed) goed++; else mis.push(r.tekst + " (" + (r.antwoord || "onbekend of niet akkoord") + ")");
      if (r.keuzes && (r.keuzes.aantal < 2 || !r.keuzes.inBeeld)) kf.push(r.tekst);
      if (MAP && i < 2) await p.screenshot({ path: MAP + "/gs" + (vi + 1) + "-" + i + ".png" });
    }
    eis(aantal > 0 && goed === aantal, naamV + ": " + aantal + " vragen goed, alleen vragen met status akkoord (" + goed + "; " + mis.join(" | ") + ")");
    eis(kf.length === 0, naamV + ": de keuzes in beeld (" + kf.join(" | ") + ")");
    var f = await beantwoord(p, false);
    if (MAP) await p.screenshot({ path: MAP + "/gs" + (vi + 1) + "-fout.png" });
    var fo = f.fout || {};
    eis(f.goed === false && fo.antwoordTekst && /Bron: Canon van Nederland/.test(fo.uitleg) && fo.groen && fo.volgendeInBeeld, naamV + ": een fout antwoord: het goede antwoord in tekst en groen, de uitleg met bron, Volgende vraag in beeld (" + JSON.stringify(fo) + ")");
    await p.close();
  }

  // 3 andere schermmaten
  var maten = [[320, 568], [428, 926]];
  for (var mi = 0; mi < maten.length; mi++) {
    var s = await nieuw(maten[mi][0], maten[mi][1]);
    await modus(s);
    await s.getByText(VAARDIGHEDEN[mi], { exact: true }).first().click(); await s.waitForTimeout(1500);
    var g2 = 0, kf2 = [];
    for (var j = 0; j < 6; j++) {
      var r2 = await beantwoord(s, true);
      if (r2.goed) g2++;
      if (r2.keuzes && !r2.keuzes.inBeeld) kf2.push(r2.tekst);
    }
    if (MAP) await s.screenshot({ path: MAP + "/gs-" + maten[mi][0] + ".png" });
    eis(g2 === 6 && kf2.length === 0, maten[mi].join(" x ") + ": 6 vragen goed, de keuzes in beeld (" + g2 + "; " + kf2.join(" | ") + ")");
    await s.close();
  }

  eis(paginaFouten.length === 0, "geen fout van de pagina (" + paginaFouten.join(" | ") + ")");
  await b.close();
  if (fouten.length) { console.log("test-geschiedenis-chromium: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
  console.log("test-geschiedenis-chromium: GOED: " + n + " controles geslaagd, 0 mislukt");
})();
