// KuryeKalkan demosu: kurye_kalkan.py ile aynı kuralları tarayıcıda çalıştırır.
(function () {
  "use strict";

  // ---- Hesap (Python programındaki mantığın aynısı) ----
  function oku(metin) {
    var satirlar = metin.replace(/^﻿/, "").split(/\r\n|\n|\r/);
    if (satirlar[satirlar.length - 1] === "") satirlar.pop();
    var baslik = satirlar[0] || "";
    var ayrac = baslik.indexOf(";") >= 0 ? ";" : baslik.indexOf("\t") >= 0 ? "\t" : ",";
    function sayi(h) {
      h = (h === undefined ? "" : h).trim().replace(/^"|"$/g, "");
      if (ayrac !== ",") h = h.replace(",", ".");
      return h === "" ? NaN : Number(h);
    }
    var veri = { satir: [], zaman: [], ivme: [], toplam: 0, bozuk: 0, zamanli: true };
    for (var i = 1; i < satirlar.length; i++) { // İlk satır başlık
      veri.toplam++;
      var p = satirlar[i].split(ayrac);
      var b = Math.sqrt(Math.pow(sayi(p[1]), 2) + Math.pow(sayi(p[2]), 2) + Math.pow(sayi(p[3]), 2));
      if (!isFinite(b)) { veri.bozuk++; continue; }
      var t = sayi(p[0]), n = veri.zaman.length;
      if (!isFinite(t) || (n && t < veri.zaman[n - 1])) veri.zamanli = false;
      veri.satir.push(i);
      veri.zaman.push(t);
      veri.ivme.push(b);
    }
    // Zaman sütunu kullanılamıyorsa yatay eksende satır numarası göster
    veri.x = veri.zamanli ? veri.zaman : veri.satir;
    return veri;
  }
  function etiketle(b, dusme, fren) {
    return b > dusme ? "dusme" : b > fren ? "fren" : "normal";
  }
  function say(veri, dusme, fren) {
    var s = { dusme: 0, fren: 0, normal: 0 };
    for (var i = 0; i < veri.ivme.length; i++) s[etiketle(veri.ivme[i], dusme, fren)]++;
    return s;
  }
  window.KuryeKalkan = { oku: oku, say: say };

  // ---- Arayüz ----
  var $ = function (id) { return document.getElementById(id); };
  var kutu = $("grafik"), ipucu = $("ipucu"), svg = null;
  if (!kutu) return;
  var AD = { dusme: "Düşme", fren: "Ani fren", normal: "Normal" };
  var sayiYaz = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
  var veri, olaylar = [], olcek, secili = -1;

  function el(ad, ozellik, ana) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", ad);
    for (var k in ozellik) e.setAttribute(k, ozellik[k]);
    if (ana) ana.appendChild(e);
    return e;
  }
  function adim(aralik, hedef) { // Okunaklı eksen aralığı: 1, 2, 5 x 10^n
    var ham = aralik / hedef, us = Math.pow(10, Math.floor(Math.log10(ham))), k = ham / us;
    return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 5 ? 5 : 10) * us;
  }
  function isaret(tur, x, y, ana) {
    if (tur === "dusme") return el("circle", { cx: x, cy: y, r: 5, "class": "isaret dusme" }, ana);
    return el("path", { d: "M" + x + " " + (y - 6) + "l6 6-6 6-6-6z", "class": "isaret fren" }, ana);
  }

  function ciz() {
    var dusme = +$("esik-dusme").value, fren = +$("esik-fren").value;
    $("deger-dusme").textContent = sayiYaz.format(dusme) + " m/s²";
    $("deger-fren").textContent = sayiYaz.format(fren) + " m/s²";

    var s = say(veri, dusme, fren);
    $("say-dusme").textContent = sayiYaz.format(s.dusme);
    $("say-fren").textContent = sayiYaz.format(s.fren);
    $("say-normal").textContent = sayiYaz.format(s.normal);

    var G = kutu.clientWidth, Y = 280, sol = 34, sag = 36, ust = 14, alt = 40;
    var n = veri.ivme.length, x0 = veri.x[0], x1 = veri.x[n - 1], tavan = 40, i;
    if (x1 === x0) x1 = x0 + 1;
    for (i = 0; i < n; i++) if (veri.ivme[i] * 1.05 > tavan) tavan = veri.ivme[i] * 1.05;
    var X = function (v) { return sol + (v - x0) / (x1 - x0) * (G - sol - sag); };
    var D = function (v) { return Y - alt - v / tavan * (Y - ust - alt); };
    olcek = { X: X, D: D, ust: ust, taban: Y - alt, G: G };

    if (svg) svg.remove();
    svg = el("svg", { width: G, height: Y, viewBox: "0 0 " + G + " " + Y, role: "img",
      "aria-label": "Toplam ivme grafiği: " + s.dusme + " düşme, " + s.fren + " ani fren. Olaylar arasında sağ ve sol ok tuşlarıyla gezilebilir.", tabindex: "0" });
    kutu.insertBefore(svg, ipucu);

    var a = adim(tavan, 4), v, t;
    for (v = 0; v <= tavan; v += a) {
      el("line", { x1: sol, x2: G - sag, y1: D(v), y2: D(v), "class": "izgara" }, svg);
      t = el("text", { x: sol - 8, y: D(v) + 4, "text-anchor": "end" }, svg);
      t.textContent = sayiYaz.format(v);
    }
    a = adim(x1 - x0, G < 450 ? 4 : 8);
    for (v = Math.ceil(x0 / a) * a; v <= x1; v += a) {
      t = el("text", { x: Math.min(X(v), G - sag - 8), y: Y - alt + 18, "text-anchor": "middle" }, svg);
      t.textContent = sayiYaz.format(v);
    }
    t = el("text", { x: G - sag, y: Y - 4, "text-anchor": "end" }, svg);
    t.textContent = veri.zamanli ? "Zaman (saniye)" : "Satır numarası";

    // Çok satırlı dosyalarda her piksel sütununun en küçük ve en büyük değerini çiz
    var yol = [], kova = null, px;
    function bosalt() {
      if (!kova) return;
      var q = [[kova.ki, kova.k], [kova.bi, kova.b]].sort(function (m, o) { return m[0] - o[0]; });
      q.forEach(function (w, j) {
        if (j && w[0] === q[0][0]) return;
        yol.push((yol.length ? "L" : "M") + X(veri.x[w[0]]).toFixed(1) + " " + D(w[1]).toFixed(1));
      });
    }
    olaylar = [];
    var enson = {};
    for (i = 0; i < n; i++) {
      var b = veri.ivme[i], tur = etiketle(b, dusme, fren);
      px = n > 2 * G ? Math.floor(X(veri.x[i])) : i;
      if (!kova || kova.px !== px) { bosalt(); kova = { px: px, k: b, ki: i, b: b, bi: i }; }
      else { if (b < kova.k) { kova.k = b; kova.ki = i; } if (b > kova.b) { kova.b = b; kova.bi = i; } }
      if (tur !== "normal") {
        var o = enson[tur];
        if (n > 2 * G && o && o.px === px) { if (b > veri.ivme[o.i]) o.i = i; }
        else olaylar.push(enson[tur] = { i: i, px: px, tur: tur });
      }
    }
    bosalt();
    el("path", { d: yol.join(""), "class": "cizgi" }, svg);

    [["dusme", dusme], ["fren", fren]].forEach(function (e) {
      if (e[1] > tavan) return;
      el("line", { x1: sol, x2: G - sag, y1: D(e[1]), y2: D(e[1]), "class": "esik " + e[0] }, svg);
      t = el("text", { x: G - sag + 5, y: D(e[1]) + 4, "class": "esik-yazi" }, svg);
      t.textContent = sayiYaz.format(e[1]);
      if (e[0] === "fren" && D(fren) - D(dusme) < 15) t.setAttribute("y", D(dusme) + 19);
    });
    olaylar.forEach(function (o) { isaret(o.tur, X(veri.x[o.i]), D(veri.ivme[o.i]), svg); });
    el("line", { "class": "imlec", y1: ust, y2: Y - alt, visibility: "hidden" }, svg);

    svg.addEventListener("pointermove", gez);
    svg.addEventListener("pointerdown", gez);
    svg.addEventListener("pointerleave", gizle);
    svg.addEventListener("blur", gizle);
    svg.addEventListener("keydown", tus);
    secili = -1;
    gizle();
    tablo();
  }

  function tablo() {
    var govde = $("olaylar"), sinir = 100;
    govde.textContent = "";
    olaylar.slice(0, sinir).forEach(function (o) {
      var tr = document.createElement("tr");
      [sayiYaz.format(veri.satir[o.i]), veri.zamanli ? sayiYaz.format(veri.zaman[o.i]) : "–",
        sayiYaz.format(veri.ivme[o.i]), AD[o.tur]].forEach(function (m) {
        var td = document.createElement("td");
        td.textContent = m;
        tr.appendChild(td);
      });
      govde.appendChild(tr);
    });
    $("tablo-not").textContent = olaylar.length === 0 ? "Bu eşiklerle olay bulunmadı."
      : olaylar.length > sinir ? "İlk " + sinir + " olay gösteriliyor." : "";
  }

  function goster(i) {
    var x = olcek.X(veri.x[i]), c = svg.querySelector(".imlec");
    c.setAttribute("x1", x); c.setAttribute("x2", x); c.setAttribute("visibility", "visible");
    ipucu.textContent = "";
    var tur = etiketle(veri.ivme[i], +$("esik-dusme").value, +$("esik-fren").value);
    [["strong", sayiYaz.format(veri.ivme[i]) + " m/s²"], ["span", AD[tur]],
      ["span", veri.zamanli ? sayiYaz.format(veri.zaman[i]) + ". saniye" : "Satır " + veri.satir[i]]].forEach(function (p) {
      var e = document.createElement(p[0]);
      e.textContent = p[1];
      ipucu.appendChild(e);
    });
    ipucu.hidden = false;
    var w = ipucu.offsetWidth;
    ipucu.style.left = (x + 12 + w > olcek.G ? Math.max(0, x - 12 - w) : x + 12) + "px";
  }
  function gizle() {
    ipucu.hidden = true;
    var c = svg && svg.querySelector(".imlec");
    if (c) c.setAttribute("visibility", "hidden");
  }
  function gez(e) {
    var x = e.clientX - svg.getBoundingClientRect().left, en = 13, bulunan = -1;
    // Yakında bir olay varsa ona, yoksa en yakın ölçüme yapış
    olaylar.forEach(function (o) {
      var u = Math.abs(olcek.X(veri.x[o.i]) - x);
      if (u < en) { en = u; bulunan = o.i; }
    });
    if (bulunan < 0) {
      var a = 0, b = veri.x.length - 1;
      while (b - a > 1) { var m = (a + b) >> 1; if (olcek.X(veri.x[m]) < x) a = m; else b = m; }
      bulunan = Math.abs(olcek.X(veri.x[a]) - x) < Math.abs(olcek.X(veri.x[b]) - x) ? a : b;
    }
    goster(bulunan);
  }
  function tus(e) {
    if (e.key === "Escape") return gizle();
    var y = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!y || !olaylar.length) return;
    e.preventDefault();
    secili = secili < 0 ? (y > 0 ? 0 : olaylar.length - 1) : Math.min(olaylar.length - 1, Math.max(0, secili + y));
    goster(olaylar[secili].i);
  }

  function durum(m, hata) {
    $("demo-durum").textContent = m;
    $("demo-durum").classList.toggle("hata", !!hata);
  }
  function ornek() {
    veri = oku(window.ORNEK_CSV);
    $("ornek-don").hidden = true;
    durum("Örnek veri: 1.000 satır, yapay olarak üretildi.");
    ciz();
  }
  function esikler(degisen) {
    var d = $("esik-dusme"), f = $("esik-fren");
    // Fren eşiği düşme eşiğini geçemez
    if (+f.value > +d.value) { if (degisen === f) d.value = f.value; else f.value = d.value; }
    ciz();
  }

  ["esik-dusme", "esik-fren"].forEach(function (id) {
    $(id).addEventListener("input", function () { esikler(this); });
  });
  $("sifirla").addEventListener("click", function () {
    $("esik-dusme").value = 25; $("esik-fren").value = 13; ciz();
  });
  $("ornek-don").addEventListener("click", ornek);
  $("csv").addEventListener("change", function () {
    var f = this.files[0], girdi = this;
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) { durum("Dosya çok büyük. En fazla 50 MB olabilir.", true); girdi.value = ""; return; }
    f.text().then(function (m) {
      var y = oku(m);
      if (!y.ivme.length) {
        durum("Bu dosyada okunabilir ölçüm yok. İlk satır başlık, sütunlar sırayla zaman, x, y, z olmalı.", true);
        return;
      }
      veri = y;
      $("ornek-don").hidden = false;
      var orta = y.ivme.slice().sort(function (a, b) { return a - b; })[y.ivme.length >> 1];
      durum(f.name + ": " + sayiYaz.format(y.toplam) + " satır, " + sayiYaz.format(y.bozuk) + " bozuk satır atlandı." +
        (orta < 4 ? " Değerler çok küçük: dosya g biriminde ya da yerçekimsiz olabilir. Demo, yerçekimi dahil m/s² bekliyor." : ""));
      ciz();
    }).catch(function () {
      durum("Dosya okunamadı. Başka bir CSV dosyası dene.", true);
    }).then(function () { girdi.value = ""; });
  });

  ornek();
  var eski = kutu.clientWidth;
  new ResizeObserver(function () {
    if (kutu.clientWidth !== eski) { eski = kutu.clientWidth; ciz(); }
  }).observe(kutu);
})();
