// Test van de modus Woordpuzzels (Nederlandse taal, fase NT5) in Chromium. Vervangt de iPhone-proef in Safari niet.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: NODE_PATH=$(npm root -g) node tools/taal/test-puzzels-chromium.cjs <url build> [map voor schermafbeeldingen]
// Controles:
//   - Home, groep Nederlandse taal: de vier modi, met Woordpuzzels;
//   - het modusscherm: de drie vaardigheden, de kopjes Basis, Gevorderd en Meesterschap, de schakelaar Kiezen | Typen; het laadt
//     alleen de gegevens van de puzzels (en de kennis-motor), geen woordenschat, geschiedenis, stijl, werkwoorden of kaart;
//   - op Typen: Husselwoord en Maak af worden getypt;
//   - per vaardigheid (390 x 844, Kiezen): alle vragen goed ("Goed zo"), keuzes in beeld; een fout antwoord: "Antwoord: ..." in tekst,
//     de uitleg met "Bron:" en zonder Canon, "Volgende vraag" in beeld;
//   - Meesterschap Kruiswoord: altijd typen (tekstvak "Typ het woord", hoofdletters tellen niet mee; een ander woord is fout
//     zonder "bijna goed");
//   - op 320 x 568 en 428 x 926: 6 vragen goed, de keuzes in beeld; geen kladblok; geen fout van de pagina.

var playwright = require("playwright");
var path = require("path");
var URL = process.argv[2], MAP = process.argv[3];
var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }
var LIJST = [["Husselwoord", "wp01"], ["Maak af", "wp02"], ["Kruiswoord", "wp03"]];

(async function() {
  var root = path.resolve(__dirname, "..", "..");
  var S = (await import(path.join(root, "src/core/taal/puzzels.js"))).default;
  var ANTWOORD = {}, AFL = {}, AANTAL = {};
  S.vragen.forEach(function(v) { if (v.status === "akkoord") { ANTWOORD[v.vraag] = v.antwoord; AFL[v.vraag] = v.afleiders[0].tekst; AANTAL[v.vaardigheid] = (AANTAL[v.vaardigheid] || 0) + 1; } });
  eis(Object.keys(ANTWOORD).length === S.vragen.length, "alle vragen akkoord (" + Object.keys(ANTWOORD).length + " van " + S.vragen.length + ")");

  var b = await playwright.chromium.launch(), paginaFouten = [];
  async function nieuw(w, h) {
    var p = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    p.on("pageerror", function(e) { paginaFouten.push(e.message); });
    p.stukken = [];
    p.on("request", function(r) { var m = /\/assets\/(puzzels|woordenschat|stijl|werkwoorden|motor|regels|geschiedenis-nl|vlaggen-europa|europa|wereld|nlbe-[a-z]+|koninkrijk|data)-/.exec(r.url()); if (m && p.stukken.indexOf(m[1]) < 0) p.stukken.push(m[1]); });
    return p;
  }
  async function modus(p) {
    await p.goto(URL); await p.waitForTimeout(800);
    await p.getByText(/Nederlandse taal/).first().click(); await p.waitForTimeout(300);
    await p.getByText("Woordpuzzels", { exact: true }).first().click(); await p.waitForTimeout(1500);
  }
  // de vraag: een tekst zonder kinderen die een bekende vraag is (de namen van de vaardigheden eindigen ook op ?)
  async function vraagTekst(p) {
    var ts = await p.evaluate(function() { return Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return !x.children.length; }).map(function(x) { return x.textContent.trim(); }); });
    return ts.filter(function(t) { return ANTWOORD[t] !== undefined; })[0] || "";
  }
  async function beantwoord(p, goed) {
    var t = await vraagTekst(p), juist = ANTWOORD[t], info = { tekst: t, antwoord: juist };
    if (!juist) return info;
    var vak = p.locator("input[aria-label='Typ het woord']");
    info.typen = (await vak.count()) > 0;
    if (info.typen) {
      await vak.fill(goed ? juist.toUpperCase() : AFL[t]);
      await p.locator("button[aria-label=Controleer]").click();
    } else {
      info.keuzes = await p.evaluate(function(j) {
        var bs = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(x) { return x.textContent.trim() === j; });
        var alle = bs.length ? Array.prototype.slice.call(bs[0].parentNode.querySelectorAll("button")) : [];
        return { aantal: alle.length, inBeeld: alle.every(function(x) { var r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 0.5; }) };
      }, juist);
      await p.getByRole("button", { name: goed ? juist : AFL[t], exact: true }).first().click();
    }
    await p.waitForTimeout(300);
    info.goed = (await p.getByText(/Goed zo/).count()) > 0;
    if (!goed) {
      await p.waitForTimeout(900);
      info.fout = await p.evaluate(function(j) {
        var body = document.body.innerText, u = document.querySelector("[data-foutuitleg]");
        var v = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(x) { return /Volgende vraag/.test(x.textContent); })[0], r = v ? v.getBoundingClientRect() : null;
        return { antwoordTekst: body.indexOf("Antwoord: " + j) >= 0, uitleg: u ? u.textContent : "", bijna: /bijna goed/i.test(body), volgendeInBeeld: !!r && r.top >= 0 && r.bottom <= window.innerHeight + 0.5 };
      }, juist);
    }
    if (await p.getByText(/Volgende vraag/).count()) await p.getByText(/Volgende vraag/).click();
    await p.waitForTimeout(1200);
    return info;
  }

  // 1 Home en het modusscherm
  var h = await nieuw(390, 844);
  await h.goto(URL); await h.waitForTimeout(800);
  await h.getByText(/Nederlandse taal/).first().click(); await h.waitForTimeout(300);
  var groep = await h.evaluate(function() { return document.body.innerText; });
  eis(["Spelling", "Taalgebruik en stijl", "Woordenschat", "Woordpuzzels"].every(function(x) { return groep.indexOf(x) >= 0; }), "groep Nederlandse taal: de vier modi");
  if (MAP) await h.screenshot({ path: MAP + "/puzzels-groep.png", fullPage: true });
  await h.close();
  var m = await nieuw(390, 844);
  await modus(m);
  var tekst = await m.evaluate(function() { return document.body.innerText; });
  eis(LIJST.every(function(v) { return tekst.indexOf(v[0]) >= 0; }), "modusscherm: de drie vaardigheden");
  eis(/Basis/i.test(tekst) && /Gevorderd/i.test(tekst) && /Meesterschap/i.test(tekst), "modusscherm: de kopjes Basis, Gevorderd en Meesterschap");
  eis((await m.locator("[role=radiogroup][aria-label='Antwoord geven'] [role=radio]").count()) === 2, "modusscherm: de schakelaar Kiezen | Typen");
  eis(m.stukken.indexOf("puzzels") >= 0 && m.stukken.every(function(k) { return k === "puzzels" || k === "motor"; }), "modusscherm: alleen de gegevens van de puzzels geladen (" + m.stukken.join(", ") + ")");
  if (MAP) await m.screenshot({ path: MAP + "/puzzels-modus.png", fullPage: true });
  await m.close();

  // 2 per vaardigheid, op Kiezen
  for (var vi = 0; vi < 2; vi++) {
    var naamV = LIJST[vi][0], p = await nieuw(390, 844), aantal = AANTAL[LIJST[vi][1]];
    await modus(p);
    await p.getByText(naamV, { exact: true }).last().click(); await p.waitForTimeout(1500);
    eis(!(await p.getByText("Kladblok", { exact: true }).count()), naamV + ": geen kladblok");
    var goed = 0, mis = [], kf = [], getypt = 0;
    for (var i = 0; i < aantal; i++) {
      var r = await beantwoord(p, true);
      if (r.goed) goed++; else mis.push(r.tekst + " (" + (r.antwoord || "onbekend") + ")");
      if (r.typen) getypt++;
      if (r.keuzes && (r.keuzes.aantal < 2 || !r.keuzes.inBeeld)) kf.push(r.tekst);
      if (MAP && i < 1) await p.screenshot({ path: MAP + "/" + LIJST[vi][1] + "-" + i + ".png" });
    }
    eis(goed === aantal, naamV + ": " + aantal + " vragen goed (" + goed + "; " + mis.join(" | ") + ")");
    eis(getypt === 0, naamV + ": op Kiezen niets getypt");
    eis(kf.length === 0, naamV + ": de keuzes in beeld (" + kf.join(" | ") + ")");
    var f = await beantwoord(p, false);
    if (MAP) await p.screenshot({ path: MAP + "/" + LIJST[vi][1] + "-fout.png" });
    var fo = f.fout || {};
    eis(f.goed === false && fo.antwoordTekst && /Bron: /.test(fo.uitleg) && fo.uitleg.indexOf("Canon") < 0 && fo.volgendeInBeeld, naamV + ": een fout antwoord: het goede antwoord in tekst, uitleg met bron, Volgende vraag in beeld (" + JSON.stringify(fo) + ")");
    await p.close();
  }

  // 3 Meesterschap: Kruiswoord is altijd typen; daarna op Typen: Husselwoord en Maak af getypt
  var t = await nieuw(390, 844);
  await modus(t);
  await t.getByText("Kruiswoord", { exact: true }).last().click(); await t.waitForTimeout(1500);
  var WB04 = {};
  S.vragen.forEach(function(v) { if (v.vaardigheid === "wp03") WB04[v.vraag] = 1; });
  var gt = 0, nt = [];
  for (var ti = 0; ti < AANTAL.wp03 + 8 && gt < AANTAL.wp03; ti++) {
    var rt = await beantwoord(t, true);
    if (WB04[rt.tekst] && rt.goed && rt.typen) gt++;
    else if (WB04[rt.tekst] || rt.typen || !rt.goed) nt.push(rt.tekst);
  }
  if (MAP) await t.screenshot({ path: MAP + "/puzzels-kruiswoord.png" });
  eis(gt === AANTAL.wp03, "Kruiswoord: alles getypt en goed, hoofdletters tellen niet mee (" + gt + "; " + nt.join(" | ") + ")");
  // tot er weer een vraag van Typ het woord staat (herhaling uit eerdere vaardigheden mag tussendoor komen)
  for (var hi = 0; hi < 8 && !WB04[await vraagTekst(t)]; hi++) await beantwoord(t, true);
  var ft = await beantwoord(t, false), fto = ft.fout || {};
  eis(ft.typen && ft.goed === false && fto.antwoordTekst && !fto.bijna && /Bron: /.test(fto.uitleg), "Kruiswoord: een ander woord typen is fout, zonder bijna goed, met uitleg (" + JSON.stringify(fto) + ")");
  // op Typen: Husselwoord en Maak af getypt
  await modus(t);
  await t.getByRole("radio", { name: "Typen" }).click(); await t.waitForTimeout(300);
  eis((await t.getByText(/Husselwoord en Maak af typ je/).count()) > 0, "Typen: de uitleg onder de schakelaar");
  for (var ki = 0; ki < 2; ki++) {
    await modus(t);
    await t.getByText(LIJST[ki][0], { exact: true }).last().click(); await t.waitForTimeout(1500);
    var r3 = await beantwoord(t, true);
    eis(r3.typen && r3.goed, LIJST[ki][0] + " op Typen: getypt en goed (" + r3.tekst + ")");
    if (MAP) await t.screenshot({ path: MAP + "/puzzels-typen-" + LIJST[ki][1] + ".png" });
  }
  await modus(t);
  await t.getByRole("radio", { name: "Kiezen" }).click(); await t.waitForTimeout(300);
  await t.close();

  // 4 andere schermmaten
  var maten = [[320, 568], [428, 926]];
  for (var mi = 0; mi < maten.length; mi++) {
    var s = await nieuw(maten[mi][0], maten[mi][1]);
    await modus(s);
    await s.getByText(LIJST[mi][0], { exact: true }).last().click(); await s.waitForTimeout(1500);
    var g2 = 0, kf2 = [];
    for (var j = 0; j < 6; j++) { var r2 = await beantwoord(s, true); if (r2.goed) g2++; if (r2.keuzes && !r2.keuzes.inBeeld) kf2.push(r2.tekst); }
    if (MAP) await s.screenshot({ path: MAP + "/puzzels-" + maten[mi][0] + ".png" });
    eis(g2 === 6 && kf2.length === 0, maten[mi].join(" x ") + ": 6 vragen goed, de keuzes in beeld (" + g2 + "; " + kf2.join(" | ") + ")");
    await s.close();
  }

  eis(paginaFouten.length === 0, "geen fout van de pagina (" + paginaFouten.join(" | ") + ")");
  await b.close();
  if (fouten.length) { console.log("test-puzzels-chromium: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.forEach(function(x) { console.log("  - " + x); }); process.exit(1); }
  console.log("test-puzzels-chromium: GOED: " + n + " controles geslaagd, 0 mislukt");
})();
