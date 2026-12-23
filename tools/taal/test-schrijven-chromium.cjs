// Test van de modus Schrijven en het schrijfblok (Nederlandse taal, fase NT6) in Chromium. Vervangt de iPhone-proef in Safari niet.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: NODE_PATH=$(npm root -g) node tools/taal/test-schrijven-chromium.cjs <url build> [map voor schermafbeeldingen]
// Controles:
//   - Home, groep Nederlandse taal: de vijf modi, met Schrijven;
//   - het modusscherm: de vier vaardigheden, de kopjes Basis en Gevorderd, geen schakelaar Kiezen | Typen; het laadt alleen de
//     gegevens van schrijven (en de kennis-motor);
//   - het schrijfblok: de lip "Schrijfblok" (geen Kladblok), pas geladen bij openen; typen met het toetsenbord; Tips geeft de tips
//     volgens de regels (en "Geen tips" bij een nette tekst); de tekst blijft bewaard bij de volgende vraag en na herladen;
//     Wissen maakt leeg; de vraag blijft in beeld (de instelling Kladblok tonen geldt ook voor het schrijfblok);
//   - per vaardigheid (390 x 844, Kiezen): alle vragen goed ("Goed zo"), keuzes in beeld; een fout antwoord: "Antwoord: ..." in tekst,
//     de uitleg met "Bron:" en zonder Canon, "Volgende vraag" in beeld;
//   - op 320 x 568 en 428 x 926: 6 vragen goed, de keuzes in beeld; geen kladblok; geen fout van de pagina.

var playwright = require("playwright");
var path = require("path");
var URL = process.argv[2], MAP = process.argv[3];
var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }
var LIJST = [["Aanhef", "sc01"], ["Slotgroet", "sc02"], ["U of je", "sc03"], ["Briefregels", "sc04"]];

(async function() {
  var root = path.resolve(__dirname, "..", "..");
  var S = (await import(path.join(root, "src/core/taal/schrijven.js"))).default;
  var ANTWOORD = {}, AFL = {}, AANTAL = {};
  S.vragen.forEach(function(v) { if (v.status === "akkoord") { ANTWOORD[v.vraag] = v.antwoord; AFL[v.vraag] = v.afleiders[0].tekst; AANTAL[v.vaardigheid] = (AANTAL[v.vaardigheid] || 0) + 1; } });
  eis(Object.keys(ANTWOORD).length === S.vragen.length, "alle vragen akkoord (" + Object.keys(ANTWOORD).length + " van " + S.vragen.length + ")");

  var b = await playwright.chromium.launch(), paginaFouten = [];
  async function nieuw(w, h) {
    var p = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    p.on("pageerror", function(e) { paginaFouten.push(e.message); });
    p.stukken = [];
    p.on("request", function(r) { var m = /\/assets\/(schrijven|Schrijfblok|Kladblok|puzzels|woordenschat|stijl|werkwoorden|motor|regels|geschiedenis-nl|vlaggen-europa|europa|wereld|nlbe-[a-z]+|koninkrijk|data)-/.exec(r.url()); if (m && p.stukken.indexOf(m[1]) < 0) p.stukken.push(m[1]); });
    return p;
  }
  async function modus(p) {
    await p.goto(URL); await p.waitForTimeout(800);
    await p.getByText(/Nederlandse taal/).first().click(); await p.waitForTimeout(300);
    await p.getByText("Schrijven", { exact: true }).first().click(); await p.waitForTimeout(1500);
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
  eis(["Spelling", "Taalgebruik en stijl", "Woordenschat", "Woordpuzzels", "Schrijven"].every(function(x) { return groep.indexOf(x) >= 0; }), "groep Nederlandse taal: de vijf modi");
  if (MAP) await h.screenshot({ path: MAP + "/schrijven-groep.png", fullPage: true });
  await h.close();
  var m = await nieuw(390, 844);
  await modus(m);
  var tekst = await m.evaluate(function() { return document.body.innerText; });
  eis(LIJST.every(function(v) { return tekst.indexOf(v[0]) >= 0; }), "modusscherm: de vier vaardigheden");
  eis(/Basis/i.test(tekst) && /Gevorderd/i.test(tekst) && !/Meesterschap/i.test(tekst), "modusscherm: de kopjes Basis en Gevorderd");
  eis((await m.locator("[role=radiogroup][aria-label='Antwoord geven'] [role=radio]").count()) === 0, "modusscherm: geen schakelaar Kiezen | Typen");
  eis(m.stukken.indexOf("schrijven") >= 0 && m.stukken.every(function(k) { return k === "schrijven" || k === "motor"; }), "modusscherm: alleen de gegevens van schrijven geladen (" + m.stukken.join(", ") + ")");
  if (MAP) await m.screenshot({ path: MAP + "/schrijven-modus.png", fullPage: true });
  await m.close();

  // 2 per vaardigheid, op Kiezen
  for (var vi = 0; vi < 4; vi++) {
    var naamV = LIJST[vi][0], p = await nieuw(390, 844), aantal = AANTAL[LIJST[vi][1]];
    await modus(p);
    await p.getByText(naamV, { exact: true }).last().click(); await p.waitForTimeout(1500);
    eis(!(await p.getByText("Kladblok", { exact: true }).count()) && (await p.getByText("Schrijfblok", { exact: true }).count()) > 0, naamV + ": schrijfblok, geen kladblok");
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

  // 3 het schrijfblok
  var t = await nieuw(390, 844);
  await modus(t);
  await t.getByText("Aanhef", { exact: true }).last().click(); await t.waitForTimeout(1500);
  eis(t.stukken.indexOf("Schrijfblok") < 0, "schrijfblok: nog niet geladen voor het openen");
  var vraagVoor = await vraagTekst(t);
  await t.getByText("Schrijfblok", { exact: true }).first().click(); await t.waitForTimeout(1200);
  var vak = t.locator("textarea[aria-label='Schrijfblok']");
  eis((await vak.count()) === 1 && t.stukken.indexOf("Schrijfblok") >= 0, "schrijfblok: open, pas nu geladen (" + t.stukken.join(", ") + ")");
  eis(t.stukken.indexOf("Kladblok") < 0, "schrijfblok: het kladblok wordt niet geladen");
  var kaartZichtbaar = await t.evaluate(function(q) { var e = Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return !x.children.length && x.textContent.trim() === q; })[0]; if (!e) return false; var r = e.getBoundingClientRect(), s = document.querySelector("textarea[aria-label='Schrijfblok']").getBoundingClientRect(); return r.bottom <= s.top && r.top >= 0; }, vraagVoor);
  eis(kaartZichtbaar, "schrijfblok: de vraag blijft in beeld boven het vel");
  await vak.fill("Geachte Burgemeester\nDank voor Uw brief van 3 Mei.\nmvg");
  await t.getByRole("button", { name: "Tips", exact: true }).click(); await t.waitForTimeout(300);
  var tipIds = await t.evaluate(function() { return Array.prototype.slice.call(document.querySelectorAll("[data-tip]")).map(function(x) { return x.getAttribute("data-tip"); }); });
  eis(["aanhef-komma", "functie", "u-hoofdletter", "maand", "afkorting"].every(function(x) { return tipIds.indexOf(x) >= 0; }), "schrijfblok: tips volgens de regels (" + tipIds.join() + ")");
  if (MAP) await t.screenshot({ path: MAP + "/schrijfblok-tips.png" });
  await vak.fill("Geachte burgemeester,\nDank voor uw brief van 3 mei.\nMet vriendelijke groet");
  await t.getByRole("button", { name: "Tips", exact: true }).click(); await t.waitForTimeout(300);
  eis((await t.getByText(/Geen tips: netjes geschreven/).count()) > 0, "schrijfblok: een nette tekst geeft geen tips");
  if (MAP) await t.screenshot({ path: MAP + "/schrijfblok-netjes.png" });
  await t.getByRole("button", { name: "Klaar", exact: true }).click(); await t.waitForTimeout(500);
  await beantwoord(t, true);
  await t.getByText("Schrijfblok", { exact: true }).first().click(); await t.waitForTimeout(800);
  eis((await t.locator("textarea[aria-label='Schrijfblok']").inputValue()).indexOf("Geachte burgemeester,") === 0, "schrijfblok: de tekst blijft bewaard bij de volgende vraag");
  await t.reload(); await t.waitForTimeout(1200);
  await modus(t);
  await t.getByText("Aanhef", { exact: true }).last().click(); await t.waitForTimeout(1500);
  await t.getByText("Schrijfblok", { exact: true }).first().click(); await t.waitForTimeout(800);
  eis((await t.locator("textarea[aria-label='Schrijfblok']").inputValue()).indexOf("Geachte burgemeester,") === 0, "schrijfblok: de tekst blijft bewaard na herladen");
  await t.getByRole("button", { name: "Wissen", exact: true }).click(); await t.waitForTimeout(300);
  eis((await t.locator("textarea[aria-label='Schrijfblok']").inputValue()) === "", "schrijfblok: Wissen maakt leeg");
  await t.close();

  // 4 andere schermmaten
  var maten = [[320, 568], [428, 926]];
  for (var mi = 0; mi < maten.length; mi++) {
    var s = await nieuw(maten[mi][0], maten[mi][1]);
    await modus(s);
    await s.getByText(LIJST[mi * 2][0], { exact: true }).last().click(); await s.waitForTimeout(1500);
    var g2 = 0, kf2 = [];
    for (var j = 0; j < 6; j++) { var r2 = await beantwoord(s, true); if (r2.goed) g2++; if (r2.keuzes && !r2.keuzes.inBeeld) kf2.push(r2.tekst); }
    if (MAP) await s.screenshot({ path: MAP + "/schrijven-" + maten[mi][0] + ".png" });
    eis(g2 === 6 && kf2.length === 0, maten[mi].join(" x ") + ": 6 vragen goed, de keuzes in beeld (" + g2 + "; " + kf2.join(" | ") + ")");
    await s.close();
  }

  eis(paginaFouten.length === 0, "geen fout van de pagina (" + paginaFouten.join(" | ") + ")");
  await b.close();
  if (fouten.length) { console.log("test-schrijven-chromium: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.forEach(function(x) { console.log("  - " + x); }); process.exit(1); }
  console.log("test-schrijven-chromium: GOED: " + n + " controles geslaagd, 0 mislukt");
})();
