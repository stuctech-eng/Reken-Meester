// Test van de modus Spelling (Nederlandse taal, plan NT1 par. 11) in Chromium. Vervangt de iPhone-proef in Safari niet.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: NODE_PATH=$(npm root -g) node tools/taal/test-taal-chromium.cjs <url build> [map voor schermafbeeldingen]
// Controles:
//   - Home: het vak "Nederlandse taal" na Kennis & Geschiedenis; daarin de modus Spelling;
//   - het modusscherm: de vaardigheden ts01 tot en met ts08 en de kopjes van de drie niveaus; het laadt alleen de gegevens van
//     Spelling (werkwoorden en motor), geen kaart en geen geschiedenis;
//   - per vaardigheid (390 x 844): 8 vragen goed ("Goed zo"); kiezen bij ts01 tot en met ts06 (keuzes in beeld), typen bij ts07 en
//     ts08 (het tekstvak "Typ de vorm"; hoofdletters tellen niet mee);
//   - een fout antwoord: "Antwoord: <het goede antwoord>" in tekst, de uitleg met de regel en "Bron: Woordenlijst", en "Volgende vraag"
//     in beeld; bij typen telt een vorm die een letter verschilt als fout, zonder "bijna goed";
//   - op 320 x 568 en 428 x 926: 6 vragen goed; geen kladblok; geen fout van de pagina;
//   - de schakelaar Kiezen | Typen (NT3): standaard Kiezen; op Typen worden de vragen van ts01 tot en met ts06 getypt (tekstvak, eigen
//     uitleg onder de schakelaar); terug op Kiezen weer de keuzes; de keuze blijft bewaard na herladen.

var playwright = require("playwright");
var path = require("path");
var URL = process.argv[2], MAP = process.argv[3];
var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }
var LIJST = [["Ik, jij en hij", "ts01"], ["Stam op d of t", "ts02"], ["Word jij of wordt hij?", "ts03"], ["Verleden tijd", "ts04"], ["Voltooid deelwoord", "ts05"],
  ["Gebeurt of gebeurd?", "ts06"], ["Typ de persoonsvorm", "ts07"], ["Typ verleden tijd en deelwoord", "ts08"]];

(async function() {
  var root = path.resolve(__dirname, "..", "..");
  var W = await import(path.join(root, "src/core/taal/werkwoorden.js"));
  var Mo = await import(path.join(root, "src/core/taal/motor.js"));
  var motor = Mo.maakMotor(W), ANTWOORD = {}, FOUT = {}, KIES = {};
  Object.keys(W.SETS).forEach(function(id) {
    motor.combinaties({ id: id }).forEach(function(c) { var q = motor.oefenvraag(c.id); ANTWOORD[q.question] = q.answer; if (c.id.indexOf("|typ:") < 0) KIES[q.question] = 1; FOUT[q.question] = q.choices.filter(function(k) { return k !== q.answer; })[0]; });
  });

  var b = await playwright.chromium.launch(), paginaFouten = [];
  async function nieuw(w, h) {
    var p = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    p.on("pageerror", function(e) { paginaFouten.push(e.message); });
    p.stukken = [];
    p.on("request", function(r) { var m = /\/assets\/(werkwoorden|motor|regels|geschiedenis-nl|vlaggen-europa|europa|wereld|nlbe-[a-z]+|koninkrijk|data)-/.exec(r.url()); if (m && p.stukken.indexOf(m[1]) < 0) p.stukken.push(m[1]); });
    return p;
  }
  async function modus(p) {
    await p.goto(URL); await p.waitForTimeout(800);
    await p.getByText(/Nederlandse taal/).first().click(); await p.waitForTimeout(300);
    await p.getByText("Spelling", { exact: true }).first().click(); await p.waitForTimeout(1500);
  }
  async function vraagTekst(p) {
    return p.evaluate(function() { var e = Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return x.textContent.indexOf("___") >= 0 && !x.children.length; })[0]; return e ? e.textContent.trim() : ""; });
  }
  // goed: het goede antwoord; anders een fout antwoord (bij typen: het antwoord in hoofdletters bij goed, een foute vorm bij fout)
  async function beantwoord(p, goed) {
    var t = await vraagTekst(p), juist = ANTWOORD[t], info = { tekst: t, antwoord: juist };
    if (!juist) return info;
    var vak = p.locator("input[aria-label='Typ de vorm']");
    info.typen = (await vak.count()) > 0;
    if (info.typen) {
      await vak.fill(goed ? juist.toUpperCase() : FOUT[t]);
      await p.locator("button[aria-label=Controleer]").click();
    } else {
      info.keuzes = await p.evaluate(function(j) {
        var bs = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(x) { return x.textContent.trim() === j; });
        var alle = bs.length ? Array.prototype.slice.call(bs[0].parentNode.querySelectorAll("button")) : [];
        return { aantal: alle.length, inBeeld: alle.every(function(x) { var r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 0.5; }) };
      }, juist);
      await p.getByRole("button", { name: goed ? juist : FOUT[t], exact: true }).first().click();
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
  var home = await h.evaluate(function() { return Array.prototype.slice.call(document.querySelectorAll("[data-vak]")).map(function(x) { return x.getAttribute("data-vak"); }); });
  eis(home.join() === "rekenen,wiskunde,topografie,kennis,taal", "Home: het vak taal na kennis (" + home.join() + ")");
  await h.close();
  var m = await nieuw(390, 844);
  await modus(m);
  var tekst = await m.evaluate(function() { return document.body.innerText; });
  eis(LIJST.every(function(v) { return tekst.indexOf(v[0]) >= 0; }), "modusscherm: de acht vaardigheden");
  eis(/Basis/i.test(tekst) && /Gevorderd/i.test(tekst) && /Meesterschap/i.test(tekst), "modusscherm: de kopjes Basis, Gevorderd en Meesterschap");
  eis(m.stukken.indexOf("werkwoorden") >= 0 && m.stukken.every(function(k) { return k === "werkwoorden" || k === "motor" || k === "regels"; }), "modusscherm: alleen de gegevens van Spelling geladen (" + m.stukken.join(", ") + ")");
  if (MAP) await m.screenshot({ path: MAP + "/taal-modus.png", fullPage: true });
  await m.close();

  // 2 per vaardigheid
  for (var vi = 0; vi < LIJST.length; vi++) {
    var naamV = LIJST[vi][0], typen = vi >= 6, p = await nieuw(390, 844);
    await modus(p);
    await p.getByText(naamV, { exact: true }).first().click(); await p.waitForTimeout(1500);
    eis(!(await p.getByText("Kladblok", { exact: true }).count()), naamV + ": geen kladblok");
    var goed = 0, mis = [], kf = [], soort = [];
    for (var i = 0; i < 8; i++) {
      var r = await beantwoord(p, true);
      if (r.goed) goed++; else mis.push(r.tekst + " (" + (r.antwoord || "onbekend") + ")");
      // herhaling uit een eerdere vaardigheid (sessie, stap 2) wordt gekozen, ook in een typvaardigheid
      if (r.typen !== typen && !(typen && !r.typen && KIES[r.tekst])) soort.push(r.tekst);
      if (r.keuzes && (r.keuzes.aantal < 2 || !r.keuzes.inBeeld)) kf.push(r.tekst);
      if (MAP && i < 1) await p.screenshot({ path: MAP + "/" + LIJST[vi][1] + "-" + i + ".png" });
    }
    eis(goed === 8, naamV + ": 8 vragen goed (" + goed + "; " + mis.join(" | ") + ")");
    eis(soort.length === 0, naamV + ": " + (typen ? "typen" : "kiezen") + " (" + soort.join(" | ") + ")");
    eis(kf.length === 0, naamV + ": de keuzes in beeld (" + kf.join(" | ") + ")");
    var f = await beantwoord(p, false);
    if (MAP) await p.screenshot({ path: MAP + "/" + LIJST[vi][1] + "-fout.png" });
    var fo = f.fout || {};
    eis(f.goed === false && fo.antwoordTekst && /Bron: Woordenlijst/.test(fo.uitleg) && /stam|kofschip|deelwoord|persoonsvorm/.test(fo.uitleg) && !fo.bijna && fo.volgendeInBeeld, naamV + ": een fout antwoord: het goede antwoord in tekst, de regel met bron, geen bijna goed, Volgende vraag in beeld (" + JSON.stringify(fo) + ")");
    await p.close();
  }

  // 3 andere schermmaten
  var maten = [[320, 568], [428, 926]];
  for (var mi = 0; mi < maten.length; mi++) {
    var s = await nieuw(maten[mi][0], maten[mi][1]);
    await modus(s);
    await s.getByText(LIJST[mi * 4][0], { exact: true }).first().click(); await s.waitForTimeout(1500);
    var g2 = 0, kf2 = [];
    for (var j = 0; j < 6; j++) { var r2 = await beantwoord(s, true); if (r2.goed) g2++; if (r2.keuzes && !r2.keuzes.inBeeld) kf2.push(r2.tekst); }
    if (MAP) await s.screenshot({ path: MAP + "/taal-" + maten[mi][0] + ".png" });
    eis(g2 === 6 && kf2.length === 0, maten[mi].join(" x ") + ": 6 vragen goed, de keuzes in beeld (" + g2 + "; " + kf2.join(" | ") + ")");
    await s.close();
  }

  // 4 de schakelaar Kiezen | Typen
  var sw = await nieuw(390, 844);
  await modus(sw);
  var radio = sw.locator("[role=radiogroup][aria-label='Antwoord geven'] [role=radio]");
  eis((await radio.count()) === 2, "schakelaar Kiezen | Typen op het modusscherm");
  eis((await sw.getByRole("radio", { name: "Kiezen" }).getAttribute("aria-checked")) === "true", "standaard Kiezen");
  await sw.getByRole("radio", { name: "Typen" }).click(); await sw.waitForTimeout(300);
  eis((await sw.getByText(/werkwoordsvorm met het toetsenbord/).count()) > 0, "Typen: de uitleg onder de schakelaar");
  if (MAP) await sw.screenshot({ path: MAP + "/taal-schakelaar-typen.png", fullPage: true });
  var naTypen = [["ts01", 0], ["ts04", 3], ["ts06", 5]];
  for (var ti = 0; ti < naTypen.length; ti++) {
    await sw.getByText(LIJST[naTypen[ti][1]][0], { exact: true }).first().click(); await sw.waitForTimeout(1500);
    var gt = 0, nt = [];
    for (var tj = 0; tj < 4; tj++) { var rt = await beantwoord(sw, true); if (rt.goed) gt++; if (!rt.typen) nt.push(rt.tekst); }
    if (MAP && ti === 0) await sw.screenshot({ path: MAP + "/taal-typen-ts01.png" });
    var ft = await beantwoord(sw, false), fto = ft.fout || {};
    eis(gt === 4 && nt.length === 0, LIJST[naTypen[ti][1]][0] + " op Typen: 4 vragen getypt en goed (" + gt + "; " + nt.join(" | ") + ")");
    eis(ft.typen && ft.goed === false && fto.antwoordTekst && !fto.bijna && /Bron: Woordenlijst/.test(fto.uitleg), LIJST[naTypen[ti][1]][0] + " op Typen: een foute vorm is fout, zonder bijna goed, met uitleg (" + JSON.stringify(fto) + ")");
    await modus(sw);
  }
  eis((await sw.getByRole("radio", { name: "Typen" }).getAttribute("aria-checked")) === "true", "Typen blijft bewaard na herladen");
  await sw.getByRole("radio", { name: "Kiezen" }).click(); await sw.waitForTimeout(300);
  await sw.getByText(LIJST[0][0], { exact: true }).first().click(); await sw.waitForTimeout(1500);
  var rk = await beantwoord(sw, true);
  eis(!rk.typen && rk.goed, "terug op Kiezen: weer de keuzes");
  await sw.close();

  eis(paginaFouten.length === 0, "geen fout van de pagina (" + paginaFouten.join(" | ") + ")");
  await b.close();
  if (fouten.length) { console.log("test-taal-chromium: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
  console.log("test-taal-chromium: GOED: " + n + " controles geslaagd, 0 mislukt");
})();
