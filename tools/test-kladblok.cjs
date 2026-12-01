// Test van het kladblok (plan K1) in Chromium. Vervangt de iPhone-controle niet.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: NODE_PATH=$(npm root -g) node tools/test-kladblok.cjs <url build> [url build van main] [map voor schermafbeeldingen]
// Controles:
//   - leesSom en het rooster (zonder browser): sommen met hele getallen onder elkaar, al het andere niet;
//   - het homescherm is pixel voor pixel gelijk aan dat van main (als die url er is), op 320 x 568, 375 x 667 en 428 x 746;
//   - het oefenscherm (Kiezen en Typen, drie schermmaten): de lip "Kladblok" onderaan in beeld; de knoppen van het antwoord
//     (de keuzes, of Controleer) staan boven de lip;
//   - openen (tikken op de lip): het kladblok bedekt niet de vraag; het kladblok laadt pas dan (eigen bestand);
//   - keer (25 × 32): de getallen staan er rechts uitgelijnd in, met tussenrijen en "samen"; typen gaat van rechts naar links;
//   - kolomsom aftrekken: de getallen onder elkaar; Vrij: typen gaat van links naar rechts, met tekens; Wissen maakt leeg;
//   - Klaar sluit; bij de volgende vraag is het kladblok weer dicht en leeg;
//   - aanwijzen op de kaart (Topografie): geen kladblok (de kaart heeft de hele hoogte nodig); benoemen wel;
//   - de instelling "Kladblok tonen" (standaard aan): uit = geen lip, ook na opnieuw laden; weer aan = lip terug;
//   - geen fout van de pagina.

var playwright = require("playwright");
var path = require("path");
var URL = process.argv[2], MAIN = process.argv[3] && process.argv[3] !== "-" ? process.argv[3] : null, MAP = process.argv[4];
var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }
var MATEN = [[320, 568], [375, 667], [428, 746]];

(async function() {
  // 0 zonder browser: leesSom en roosterOnder
  var K = await import(path.resolve(__dirname, "..", "src", "components", "kladblokModel.js"));
  var goedeSommen = { "47 × 36 =": "×|47,36", "386 + 457 =": "+|386,457", "12 + 8 + 4 =": "+|12,8,4", "99 − 34 =": "−|99,34",
    "97\n− 48": "−|97,48", "84 − 20 − 8 =": "−|84,20,8", "13463\n− 2854": "−|13463,2854" };
  Object.keys(goedeSommen).forEach(function(v) { var s = K.leesSom(v); eis(!!s && s.op + "|" + s.termen.join() === goedeSommen[v], "leesSom " + JSON.stringify(v) + ": " + JSON.stringify(s)); });
  ["2 × 3 × 4 =", "4,5 + 2,3 =", "56 : 7 =", "? + 5 = 9", "Schat: 64 × 38 ≈ ?", "12 + 8 − 4 =", "€ 4,50 + € 2 =", "Rond 22 af op tientallen.", "3/4 + 1/4 =", "2x + 3 = 7"].forEach(function(v) {
    eis(K.leesSom(v) === null, "leesSom " + JSON.stringify(v) + " geeft geen som");
  });
  var r1 = K.roosterOnder(K.leesSom("47 × 36 ="));
  eis(r1.W === 5 && r1.rijen.length === 6 && r1.rijen[1].tekens.join("") === "47" && r1.rijen[2].tekens.join("") === "×36" &&
    r1.rijen[3].label === "6 × 47" && r1.rijen[4].label === "30 × 47" && r1.rijen[4].streep && r1.rijen[5].label === "samen" && r1.start.r === 3 && r1.start.c === 4,
    "rooster 47 × 36: " + JSON.stringify(r1.rijen.map(function(x) { return x.label || (x.tekens || []).join(""); })));
  var r2 = K.roosterOnder(K.leesSom("386 + 457 ="));
  eis(r2.W === 5 && r2.rijen[2].tekens.join("") === "+457" && r2.rijen[2].streep && r2.start.r === 3, "rooster 386 + 457");
  var r3 = K.roosterOnder(K.leesSom("7 × 8 ="));
  eis(r3.rijen.length === 4 && !r3.labels, "rooster 7 × 8: geen tussenrijen");
  eis(K.roosterOnder(null).rijen.length === 4, "rooster zonder som: leeg, onder elkaar");

  var b = await playwright.chromium.launch(), paginaFouten = [];
  async function nieuw(url, w, h) {
    var p = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    p.on("pageerror", function(e) { paginaFouten.push(e.message); });
    p.kladblokGeladen = false;
    p.on("request", function(r) { if (/\/assets\/Kladblok-/.test(r.url())) p.kladblokGeladen = true; });
    await p.goto(url); await p.waitForTimeout(800);
    return p;
  }
  async function naarModus(p, modus) {
    await p.getByText(/^\W*Rekenen$/).locator("visible=true").first().click(); await p.waitForTimeout(300);
    await p.getByText(modus, { exact: true }).locator("visible=true").first().click(); await p.waitForTimeout(300);
  }
  async function naarInstellingen(p) {
    await p.evaluate(function() { Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(x) { return /^[A-Z?]{1,3}$/.test(x.textContent.trim()); })[0].click(); });
    await p.waitForTimeout(400);
  }
  async function los(p, modus, label) {
    await naarModus(p, modus);
    await p.getByText(label, { exact: true }).first().click(); await p.waitForTimeout(600);
  }
  async function lip(p) {
    return p.evaluate(function() {
      var r = document.querySelector("[role=region][aria-label=Kladblok]");
      if (!r) return null;
      var b = r.getBoundingClientRect();
      return { top: b.top, h: window.innerHeight };
    });
  }
  async function vakje(p, r, c) { return p.evaluate(function(a) { var e = document.querySelector("[data-rij='" + a[0] + "'][data-kol='" + a[1] + "']"); return e ? e.textContent : null; }, [r, c]); }
  async function toets(p, t) { await p.locator("[role=region][aria-label=Kladblok] button[aria-label='" + t + "']").click(); await p.waitForTimeout(60); }

  // 1 het homescherm, gelijk aan main
  if (MAIN) {
    for (var m of MATEN) {
      var a = await nieuw(URL, m[0], m[1]), z = await nieuw(MAIN, m[0], m[1]);
      await a.waitForTimeout(700); await z.waitForTimeout(700);
      var ba = await a.screenshot(), bz = await z.screenshot();
      eis(ba.equals(bz), "homescherm " + m[0] + " x " + m[1] + " gelijk aan main");
      await a.close(); await z.close();
    }
  }

  // 2 per schermmaat, Kiezen en Typen: lip in beeld, antwoord boven de lip
  for (var m2 of MATEN) {
    for (var typen of [false, true]) {
      var p = await nieuw(URL, m2[0], m2[1]);
      await naarModus(p, "Vermenigvuldigen");
      if (typen) { await p.getByRole("radio", { name: "Typen" }).click(); await p.waitForTimeout(200); }
      await p.getByText("Verdubbelen en halveren", { exact: true }).first().click(); await p.waitForTimeout(700);
      var naam = m2[0] + " x " + m2[1] + (typen ? " Typen" : " Kiezen");
      var l = await lip(p);
      eis(!!l && l.h - l.top >= 51 && l.h - l.top <= 54, naam + ": de lip onderaan in beeld (" + JSON.stringify(l) + ")");
      var onder = await p.evaluate(function(t) {
        var knoppen = t ? [document.querySelector("[aria-label='Controleer']")] : Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(x) { return /^\d+$/.test(x.textContent.trim()) && !x.closest("[role=region]"); });
        var m = 0; knoppen.forEach(function(x) { if (x) m = Math.max(m, x.getBoundingClientRect().bottom); });
        return { onder: m, aantal: knoppen.filter(Boolean).length };
      }, typen);
      eis(onder.aantal > 0 && onder.onder <= l.top + 0.5, naam + ": het antwoord boven de lip (" + JSON.stringify(onder) + ", lip " + l.top + ")");
      eis(!p.kladblokGeladen, naam + ": het kladblok nog niet geladen");
      if (MAP) await p.screenshot({ path: MAP + "/kladblok-" + m2[0] + (typen ? "-typen" : "-kiezen") + ".png" });

      // openen: bedekt de vraag niet
      await p.getByText("Kladblok", { exact: true }).click(); await p.waitForTimeout(700);
      var open = await lip(p);
      var vraag = await p.evaluate(function() { var e = Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return /^\d+ × \d+ =$/.test(x.textContent.trim()) && !x.children.length; })[0]; return e ? e.getBoundingClientRect().bottom : null; });
      eis(vraag !== null && open.top >= vraag, naam + ": open bedekt de vraag niet (vraag tot " + vraag + ", kladblok vanaf " + open.top + ")");
      eis(p.kladblokGeladen, naam + ": het kladblok geladen bij openen");
      if (MAP) await p.screenshot({ path: MAP + "/kladblok-" + m2[0] + (typen ? "-typen" : "-kiezen") + "-open.png" });
      await p.close();
    }
  }

  // 3 keer, typen in het rooster, Vrij, Wissen, Klaar, volgende vraag
  var q = await nieuw(URL, 390, 844);
  await los(q, "Vermenigvuldigen", "Verdubbelen en halveren");
  await q.getByText("Kladblok", { exact: true }).click(); await q.waitForTimeout(700);
  var som = await q.evaluate(function() { var e = Array.prototype.slice.call(document.querySelectorAll("div")).filter(function(x) { return /^\d+ × \d+ =$/.test(x.textContent.trim()) && !x.children.length; })[0]; return e.textContent.trim(); });
  var verwacht = K.roosterOnder(K.leesSom(som));
  var tekst = await q.evaluate(function() { return document.querySelector("[role=region][aria-label=Kladblok]").innerText; });
  eis(verwacht.rijen.filter(function(x) { return x.label; }).every(function(x) { return tekst.indexOf(x.label) >= 0; }), "keer " + som + ": de tussenrijen en samen");
  eis(await q.getByRole("radio", { name: "Onder elkaar" }).getAttribute("aria-checked") === "true", "keer: standaard Onder elkaar");
  var st = verwacht.start;
  await toets(q, "8"); await toets(q, "0"); await toets(q, "6");
  eis(await vakje(q, st.r, st.c) === "8" && await vakje(q, st.r, st.c - 1) === "0" && await vakje(q, st.r, st.c - 2) === "6", "onder elkaar: typen van rechts naar links");
  await toets(q, "Wis vakje"); await toets(q, "Wis vakje");
  eis(await vakje(q, st.r, st.c - 2) === "" && await vakje(q, st.r, st.c - 3) === "", "wissen van een vakje");
  await q.locator("[data-rij='0'][data-kol='" + (st.c - 1) + "']").click(); await toets(q, "1");
  eis(await vakje(q, 0, st.c - 1) === "1", "onthouden: tik een vakje bovenaan en typ");
  await q.getByRole("radio", { name: "Vrij" }).click(); await q.waitForTimeout(100);
  await toets(q, "1"); await toets(q, "+"); await toets(q, "2");
  eis(await vakje(q, 0, 0) === "1" && await vakje(q, 0, 1) === "+" && await vakje(q, 0, 2) === "2", "vrij: van links naar rechts, met tekens");
  await q.getByRole("button", { name: "Wissen" }).click(); await q.waitForTimeout(100);
  eis(await vakje(q, 0, 0) === "", "Wissen maakt Vrij leeg");
  await q.getByRole("radio", { name: "Onder elkaar" }).click(); await q.waitForTimeout(100);
  eis(await vakje(q, st.r, st.c) === "8", "Onder elkaar houdt zijn eigen vakjes");
  await q.getByRole("button", { name: "Klaar" }).click(); await q.waitForTimeout(700);
  var dicht = await lip(q);
  eis(dicht.h - dicht.top <= 54, "Klaar sluit het kladblok");
  if (MAP) await q.screenshot({ path: MAP + "/kladblok-na-klaar.png" });
  // antwoorden en de volgende vraag
  await q.locator("button").filter({ hasText: /^\d+$/ }).first().click(); await q.waitForTimeout(400);
  if (await q.getByText("Volgende vraag →").count()) await q.getByText("Volgende vraag →").click();
  await q.waitForTimeout(1500);
  var l2 = await lip(q);
  eis(l2.h - l2.top <= 54, "volgende vraag: het kladblok dicht");
  await q.getByText("Kladblok", { exact: true }).click(); await q.waitForTimeout(700);
  var leeg = await q.evaluate(function() { return Array.prototype.slice.call(document.querySelectorAll("[data-rij]")).every(function(x) { return x.textContent === ""; }); });
  eis(leeg, "volgende vraag: het kladblok leeg");
  await q.close();

  // 4 kolomsom aftrekken
  var a2 = await nieuw(URL, 375, 667);
  await los(a2, "Aftrekken", "Kolomsgewijs, één keer lenen");
  await a2.getByText("Kladblok", { exact: true }).click(); await a2.waitForTimeout(700);
  var t2 = await a2.evaluate(function() { return document.querySelector("[role=region][aria-label=Kladblok]").innerText.replace(/\s+/g, ""); });
  eis(/\d{3}−\d{3}/.test(t2), "kolomsom aftrekken: de getallen onder elkaar (" + t2.slice(0, 60) + ")");
  if (MAP) await a2.screenshot({ path: MAP + "/kladblok-aftrekken-open.png" });
  await a2.close();

  // 5 de instelling
  var s = await nieuw(URL, 375, 667);
  await naarInstellingen(s);
  var sw = s.getByRole("switch", { name: /Kladblok tonen/ });
  eis(await sw.getAttribute("aria-checked") === "true", "instelling: standaard aan");
  await sw.click(); await s.waitForTimeout(300);
  eis(await sw.getAttribute("aria-checked") === "false", "instelling: uit");
  await s.reload(); await s.waitForTimeout(800);
  await los(s, "Vermenigvuldigen", "Verdubbelen en halveren");
  eis((await lip(s)) === null, "uit: geen kladblok in het oefenscherm (ook na opnieuw laden)");
  await s.goto(URL); await s.waitForTimeout(800);
  await naarInstellingen(s);
  await s.getByRole("switch", { name: /Kladblok tonen/ }).click(); await s.waitForTimeout(300);
  await s.goto(URL); await s.waitForTimeout(800);
  await los(s, "Vermenigvuldigen", "Verdubbelen en halveren");
  eis((await lip(s)) !== null, "weer aan: het kladblok terug");
  await s.close();

  // 6 aanwijzen op de kaart (Topografie): geen kladblok; benoemen wel
  var t = await nieuw(URL, 428, 746);
  await t.getByText(/Topografie/).first().click(); await t.waitForTimeout(200);
  await t.getByText(/Nederland en België/).first().click(); await t.waitForTimeout(300);
  await t.getByText("Provincies aanwijzen", { exact: true }).click(); await t.waitForSelector("svg[aria-label^='Kaart']", { timeout: 20000 });
  eis((await lip(t)) === null, "aanwijzen op de kaart: geen kladblok");
  await t.goto(URL); await t.waitForTimeout(800);
  await t.getByText(/Topografie/).first().click(); await t.waitForTimeout(200);
  await t.getByText(/Nederland en België/).first().click(); await t.waitForTimeout(300);
  await t.getByText("Provincies benoemen", { exact: true }).click(); await t.waitForTimeout(2500);
  eis((await lip(t)) !== null, "benoemen (Topografie): wel het kladblok");
  await t.close();

  eis(paginaFouten.length === 0, "geen fout van de pagina (" + paginaFouten.join(" | ") + ")");
  await b.close();
  console.log("test-kladblok: " + (fouten.length ? "FOUT" : "GOED") + ": " + (n - fouten.length) + " controles geslaagd, " + fouten.length + " mislukt");
  fouten.forEach(function(f) { console.log("  - " + f); });
  if (fouten.length) process.exit(1);
})().catch(function(e) { console.log("test-kladblok: FOUT: " + e.stack); process.exit(1); });
