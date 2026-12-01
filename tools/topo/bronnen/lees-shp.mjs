// Shapefile-lezer (polygonen, met de dbf) voor de bronlaag; plan E1 par. 2 (HydroBASINS). Alleen bouwomgeving, niet in de app.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
// leesShp(shpBuf, dbfBuf, kolommen) geeft { records: [{ kenmerken, ringen }] }: per record alle ringen van het vlak (buiten- en
// binnenringen door elkaar, zoals het shapefile ze geeft; elke ring gesloten, lon/lat). Alleen vormsoort 5 (Polygon) of 0 (leeg).
// De dbf: velden van soort N, F en C; N zonder punt wordt een geheel getal.

function leesDbf(b) {
  var n = b.readUInt32LE(4), kop = b.readUInt16LE(8), lengte = b.readUInt16LE(10), velden = [], o = 32;
  while (b[o] !== 0x0d) {
    var naam = b.toString("latin1", o, o + 11).split("\u0000")[0], soort = String.fromCharCode(b[o + 11]), ln = b[o + 16];
    velden.push({ naam: naam, soort: soort, ln: ln });
    o += 32;
  }
  var uit = [];
  for (var i = 0; i < n; i++) {
    var p = kop + i * lengte + 1, r = {};
    velden.forEach(function(v) {
      var t = b.toString("latin1", p, p + v.ln).trim();
      p += v.ln;
      if (v.soort === "N" || v.soort === "F") r[v.naam] = t === "" ? null : (t.indexOf(".") < 0 && v.soort === "N" ? parseInt(t, 10) : parseFloat(t));
      else r[v.naam] = t;
    });
    uit.push(r);
  }
  return uit;
}

function leesVormen(b) {
  var o = 100, uit = [];
  while (o < b.length) {
    var lengte = b.readInt32BE(o + 4) * 2, s = o + 8, soort = b.readInt32LE(s);
    if (soort === 5) {
      var delen = b.readInt32LE(s + 36), punten = b.readInt32LE(s + 40), start = [], po = s + 44 + 4 * delen, ringen = [];
      for (var d = 0; d < delen; d++) start.push(b.readInt32LE(s + 44 + 4 * d));
      start.push(punten);
      for (var k = 0; k < delen; k++) {
        var ring = [];
        for (var q = start[k]; q < start[k + 1]; q++) ring.push([b.readDoubleLE(po + 16 * q), b.readDoubleLE(po + 16 * q + 8)]);
        var a = ring[0], z = ring[ring.length - 1];
        if (ring.length < 4 || a[0] !== z[0] || a[1] !== z[1]) throw new Error("shapefile: ring niet gesloten");
        ringen.push(ring);
      }
      uit.push(ringen);
    } else if (soort === 0) uit.push([]);
    else throw new Error("shapefile: alleen Polygon, kreeg vormsoort " + soort);
    o = s + lengte;
  }
  return uit;
}

export function leesShp(shpBuf, dbfBuf, kolommen) {
  var vormen = leesVormen(shpBuf), rijen = leesDbf(dbfBuf);
  if (vormen.length !== rijen.length) throw new Error("shapefile: shp en dbf hebben niet evenveel records");
  return {
    records: rijen.map(function(r, i) {
      var kenmerken = {};
      kolommen.forEach(function(k) { if (!(k in r)) throw new Error("kenmerk ontbreekt: " + k); kenmerken[k] = r[k]; });
      return { kenmerken: kenmerken, ringen: vormen[i] };
    })
  };
}
