/* Lazer BMP çekirdeği: fotoğraftan 1-bit kazıma görüntüsü. Sayfada ve node testinde aynı dosya. */
(function (kok) {
  const sinir = v => (v < 0 ? 0 : v > 1 ? 1 : v);

  // üç kez kutu bulanıklığı ≈ gauss
  function bulanik(a, w, h, sigma) {
    const r = Math.max(1, Math.round(sigma));
    let s = Float32Array.from(a), t = new Float32Array(a.length);
    const tek = (g, c, n, adim, satir, atla) => {
      for (let j = 0; j < satir; j++) {
        const b = j * atla;
        let top = 0;
        for (let i = -r; i <= r; i++) top += g[b + Math.min(n - 1, Math.max(0, i)) * adim];
        for (let i = 0; i < n; i++) {
          c[b + i * adim] = top / (2 * r + 1);
          top += g[b + Math.min(n - 1, i + r + 1) * adim] - g[b + Math.max(0, i - r) * adim];
        }
      }
    };
    for (let k = 0; k < 3; k++) { tek(s, t, w, 1, h, w); tek(t, s, h, w, w, 1); }
    return s;
  }

  // bölgesel kontrast (CLAHE): 8x8 parça, kırpılmış histogram, parçalar arası geçişli
  function yerelKontrast(gri, w, h) {
    const N = 8, tw = w / N, th = h / N, lut = [];
    for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
      const hist = new Float32Array(256);
      let n = 0;
      for (let y = Math.floor(ty * th); y < Math.floor((ty + 1) * th); y++)
        for (let x = Math.floor(tx * tw); x < Math.floor((tx + 1) * tw); x++) { hist[gri[y * w + x]]++; n++; }
      const ust = Math.max(1, 2 * n / 256);
      let fazla = 0;
      for (let i = 0; i < 256; i++) if (hist[i] > ust) { fazla += hist[i] - ust; hist[i] = ust; }
      const l = new Float32Array(256);
      let top = 0;
      for (let i = 0; i < 256; i++) { top += hist[i] + fazla / 256; l[i] = n ? top / n : i / 255; }
      lut.push(l);
    }
    const c = new Float32Array(w * h), sik = v => Math.min(N - 1, Math.max(0, v));
    for (let y = 0; y < h; y++) {
      const gy = y / th - 0.5, y0 = Math.floor(gy), fy = sinir(gy - y0);
      for (let x = 0; x < w; x++) {
        const gx = x / tw - 0.5, x0 = Math.floor(gx), fx = sinir(gx - x0), v = gri[y * w + x];
        const a = lut[sik(y0) * N + sik(x0)][v], b = lut[sik(y0) * N + sik(x0 + 1)][v];
        const d = lut[sik(y0 + 1) * N + sik(x0)][v], e = lut[sik(y0 + 1) * N + sik(x0 + 1)][v];
        c[y * w + x] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
      }
    }
    return c;
  }

  const keskin = (a, w, h, sigma, k) => {
    const b = bulanik(a, w, h, sigma);
    for (let i = 0; i < a.length; i++) b[i] = sinir(a[i] + k * (a[i] - b[i]));
    return b;
  };

  // gri (0..255) -> kazıma yoğunluğu (0..1). ayar: parlaklik -50..50, kontrast -50..50, keskinlik 0..2
  function tonla(gri, w, h, ayar) {
    let t = yerelKontrast(gri, w, h);
    const k = ayar.keskinlik, kt = 1 + ayar.kontrast / 100, p = ayar.parlaklik / 100;
    t = keskin(keskin(t, w, h, 2, k), w, h, 12, 0.5 * k);
    for (let i = 0; i < t.length; i++) t[i] = sinir(Math.pow(sinir((t[i] - 0.5) * kt + 0.5), 1.25) * 0.9 + 0.04 + p);
    return t;
  }

  // Stucki hata yayılımı. Dönüş: 1 = kazı
  function stucki(seviye, w, h) {
    const c = new Uint8Array(w * h);
    let r0 = new Float32Array(w + 4), r1 = new Float32Array(w + 4), r2 = new Float32Array(w + 4);
    const yukle = (r, y) => { if (y < h) for (let x = 0; x < w; x++) r[x + 2] += seviye[y * w + x]; };
    yukle(r0, 0); yukle(r1, 1); yukle(r2, 2);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = x + 2, v = r0[i], on = v > 0.5 ? 1 : 0, e = (v - on) / 42;
        c[y * w + x] = on;
        r0[i + 1] += 8 * e; r0[i + 2] += 4 * e;
        r1[i - 2] += 2 * e; r1[i - 1] += 4 * e; r1[i] += 8 * e; r1[i + 1] += 4 * e; r1[i + 2] += 2 * e;
        r2[i - 2] += e; r2[i - 1] += 2 * e; r2[i] += 4 * e; r2[i + 1] += 2 * e; r2[i + 2] += e;
      }
      const bos = r0; r0 = r1; r1 = r2; r2 = bos.fill(0); yukle(r2, y + 3);
    }
    return c;
  }

  // 1-bit sıkıştırmasız BMP. Siyah = kazı. ayna: arka yüze kazıma için yatay çevir
  function bmp1(kazi, w, h, dpi, ayna) {
    const satir = Math.ceil(w / 32) * 4, ofs = 62, boy = ofs + satir * h;
    const b = new Uint8Array(boy), d = new DataView(b.buffer), ppm = Math.round(dpi / 0.0254);
    b[0] = 66; b[1] = 77;
    d.setUint32(2, boy, true); d.setUint32(10, ofs, true); d.setUint32(14, 40, true);
    d.setInt32(18, w, true); d.setInt32(22, h, true); d.setUint16(26, 1, true); d.setUint16(28, 1, true);
    d.setUint32(34, satir * h, true); d.setInt32(38, ppm, true); d.setInt32(42, ppm, true);
    d.setUint32(46, 2, true); d.setUint32(50, 2, true);
    d.setUint32(58, 0x00ffffff, true); // palet: 0 siyah, 1 beyaz
    for (let y = 0; y < h; y++) {
      const hedef = ofs + (h - 1 - y) * satir;
      for (let x = 0; x < w; x++)
        if (!kazi[y * w + (ayna ? w - 1 - x : x)]) b[hedef + (x >> 3)] |= 128 >> (x & 7);
    }
    return b;
  }

  // her nokta en az n piksel geniş: cam tüp tek pikseli ateşleyemiyor
  function stuckiKalin(seviye, w, h, n) {
    if (n <= 1) return stucki(seviye, w, h);
    const dw = Math.ceil(w / n), top = new Float32Array(dw * h), say = new Uint8Array(dw * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * dw + Math.floor(x / n); top[i] += seviye[y * w + x]; say[i]++; }
    for (let i = 0; i < top.length; i++) top[i] /= say[i];
    const k = stucki(top, dw, h), c = new Uint8Array(w * h);
    // son sütun tam n genişlikte değilse sola kaydırılır
    for (let y = 0; y < h; y++) for (let dx = 0; dx < dw; dx++) {
      if (!k[y * dw + dx]) continue;
      const bas = Math.max(0, Math.min(dx * n, w - n));
      c.fill(1, y * w + bas, y * w + bas + n);
    }
    return c;
  }

  // r'den dar girintileri (2r genişliğe kadar) ve delikEnCok pikselden küçük delikleri doldurur
  function kapat(maske, w, h, r, delikEnCok) {
    const W = w + 2 * r + 2, H = h + 2 * r + 2, o = r + 1, g = new Uint8Array(W * H);
    for (let y = 0; y < h; y++) g.set(maske.subarray(y * w, (y + 1) * w), (y + o) * W + o);
    const ters = buyut(g, W, H, r, Math.SQRT2).map(v => 1 - v), dis = buyut(ters, W, H, r, Math.SQRT2);
    const c = new Uint8Array(w * h), gor = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c[y * w + x] = maske[y * w + x] || !dis[(y + o) * W + x + o] ? 1 : 0;
    for (let i = 0; i < c.length; i++) {
      if (c[i] || gor[i]) continue;
      const yigin = [i], uye = []; gor[i] = 1;
      let kenar = false;
      while (yigin.length) {
        const j = yigin.pop(), x = j % w, y = (j - x) / w; uye.push(j);
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) kenar = true;
        for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w])
          if (k >= 0 && k < c.length && !c[k] && !gor[k]) { gor[k] = 1; yigin.push(k); }
      }
      if (!kenar && uye.length <= delikEnCok) for (const j of uye) c[j] = 1;
    }
    return c;
  }

  // kesim şekli: figür + pay, ayrık parçaları birleştiren alt bant, tabana giren dil.
  // Ölçüler piksel. Dönen maske disCizgi(maske, w, h, 0) ile çizilir.
  function kesimMaske(maske, w, h, o) {
    const dolu = buyut(maske, w, h, o.pay), gor = new Uint8Array(w * h), parcalar = [];
    for (let i = 0; i < dolu.length; i++) {
      if (!dolu[i] || gor[i]) continue;
      const yigin = [i], uye = []; gor[i] = 1;
      while (yigin.length) {
        const j = yigin.pop(), x = j % w; uye.push(j);
        for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w])
          if (k >= 0 && k < dolu.length && dolu[k] && !gor[k]) { gor[k] = 1; yigin.push(k); }
      }
      parcalar.push(uye);
    }
    const enBuyuk = Math.max(0, ...parcalar.map(u => u.length));
    const c = new Uint8Array(w * h), ayak = [], ayakY = o.ayak || o.bant;
    for (const uye of parcalar) {
      if (uye.length < enBuyuk * 0.05) continue; // leke
      let alt = 0, x0 = w, x1 = -1;
      for (const j of uye) { c[j] = 1; alt = Math.max(alt, Math.floor(j / w)); }
      for (const j of uye) if (Math.floor(j / w) >= alt - ayakY) { x0 = Math.min(x0, j % w); x1 = Math.max(x1, j % w); }
      ayak.push({ alt, x0, x1 });
    }
    if (!ayak.length) return { maske: c, dilUst: 0 };
    const dip = Math.max(...ayak.map(a => a.alt)), bantAlt = Math.min(h - o.dilBoy, dip + o.bant);
    let sol = Math.min(...ayak.map(a => a.x0)), sag = Math.max(...ayak.map(a => a.x1));
    const dilSol = Math.max(0, Math.min(w - o.dilEn, Math.round((sol + sag + 1 - o.dilEn) / 2))), dilSag = Math.min(w, dilSol + o.dilEn);
    const orta = Math.round((dilSol + dilSag) / 2), yari = Math.round((o.bantEn || 0) / 2);
    sol = Math.max(0, Math.min(sol, dilSol, orta - yari)); sag = Math.min(w - 1, Math.max(sag, dilSag - 1, orta + yari - 1));
    const kutu = (xa, xb, ya, yb) => { for (let y = Math.max(0, ya); y < yb; y++) c.fill(1, y * w + xa, y * w + xb); };
    for (const a of ayak) kutu(a.x0, a.x1 + 1, a.alt - ayakY, bantAlt);
    kutu(sol, sag + 1, dip - o.pay, bantAlt);
    kutu(dilSol, dilSag, bantAlt, bantAlt + o.dilBoy);
    return { maske: c, dilUst: bantAlt, orta };
  }

  // en büyük parçanın pay kadar dışından geçen kesim çizgisi: [[x,y],...]
  function buyut(maske, w, h, pay, capraz = 1) { // capraz 1: kare pay, 1.414: yuvarlak
    // pay kadar büyütme: iki geçişli mesafe dönüşümü (kare pay)
    const W = w + 2, uz = new Float32Array(W * (h + 2)).fill(1e9);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (maske[y * w + x]) uz[(y + 1) * W + x + 1] = 0;
    const bak = (i, k, c = 1) => { if (uz[i + k] + c < uz[i]) uz[i] = uz[i + k] + c; };
    for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) { const i = y * W + x; bak(i, -1); bak(i, -W); bak(i, -W - 1, capraz); bak(i, -W + 1, capraz); }
    for (let y = h; y >= 1; y--) for (let x = w; x >= 1; x--) { const i = y * W + x; bak(i, 1); bak(i, W); bak(i, W - 1, capraz); bak(i, W + 1, capraz); }
    const dolu = new Uint8Array(uz.length);
    for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) dolu[y * W + x] = uz[y * W + x] <= pay ? 1 : 0;
    const c = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c[y * w + x] = dolu[(y + 1) * W + x + 1];
    return c;
  }

  function disCizgi(maske, w, h, pay) {
    const ic = buyut(maske, w, h, pay), W = w + 2, dolu = new Uint8Array(W * (h + 2));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dolu[(y + 1) * W + x + 1] = ic[y * w + x];
    // en büyük parçayı bul
    const gor = new Uint8Array(dolu.length);
    let en = 0, bas = -1;
    for (let i = 0; i < dolu.length; i++) {
      if (!dolu[i] || gor[i]) continue;
      const y = [i]; gor[i] = 1; let n = 0;
      while (y.length) {
        const j = y.pop(); n++;
        for (const k of [j - 1, j + 1, j - W, j + W]) if (dolu[k] && !gor[k]) { gor[k] = 1; y.push(k); }
      }
      if (n > en) { en = n; bas = i; }
    }
    if (bas < 0) return [];
    // Moore sınır izleme
    const yon = [-1, -W - 1, -W, -W + 1, 1, W + 1, W, W - 1], yol = [];
    let p = bas, geri = 0, ilk = -1;
    for (let adim = 0; adim < dolu.length * 4; adim++) {
      let k = 0;
      while (k < 8 && !dolu[p + yon[(geri + 1 + k) % 8]]) k++;
      if (k === 8) break;
      const s = (geri + 1 + k) % 8, q = p + yon[s];
      if (p === bas) { if (ilk < 0) ilk = q; else if (q === ilk) break; }
      yol.push([(p % W) - 1, Math.floor(p / W) - 1]);
      geri = (s + 4) % 8; p = q;
    }
    return yol;
  }

  // kenarları koruyan yumuşatma (bilateral): ciltteki gürültü çizgiye dönüşmesin
  function yumusat(a, w, h) {
    const r = 3, c = new Float32Array(a.length), renk = new Float32Array(256), uzak = [];
    for (let i = 0; i < 256; i++) renk[i] = Math.exp(-i * i / (2 * 22 * 22));
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) uzak.push([dx, dy, Math.exp(-(dx * dx + dy * dy) / 12)]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const m = a[y * w + x];
      let t = 0, n = 0;
      for (const [dx, dy, g] of uzak) {
        const v = a[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))];
        const k = g * renk[Math.abs(v - m) | 0];
        t += v * k; n += k;
      }
      c[y * w + x] = t / n;
    }
    return c;
  }

  // enAz pikselden küçük parçaları (leke) siler
  function temizle(c, w, h, enAz) {
    const gor = new Uint8Array(c.length), yigin = [];
    for (let i = 0; i < c.length; i++) {
      if (!c[i] || gor[i]) continue;
      const parca = [i]; yigin.push(i); gor[i] = 1;
      while (yigin.length) {
        const j = yigin.pop(), x = j % w, y = (j - x) / w;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy, k = Y * w + X;
          if (X >= 0 && X < w && Y >= 0 && Y < h && c[k] && !gor[k]) { gor[k] = 1; yigin.push(k); parca.push(k); }
        }
      }
      if (parca.length < enAz) for (const j of parca) c[j] = 0;
    }
    return c;
  }

  // akışı izleyen DoG (FDoG): kenar boyunca yumuşatıldığı için çizgiler kesik kesik olmaz
  function akisDog(a, w, h) {
    const N = w * h, jxx = new Float32Array(N), jyy = new Float32Array(N), jxy = new Float32Array(N);
    const al = (v, x, y) => v[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
    const g = bulanik(a, w, h, 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = (al(g, x + 1, y) - al(g, x - 1, y)) / 2, gy = (al(g, x, y + 1) - al(g, x, y - 1)) / 2, i = y * w + x;
      jxx[i] = gx * gx; jyy[i] = gy * gy; jxy[i] = gx * gy;
    }
    const A = bulanik(jxx, w, h, 4), B = bulanik(jyy, w, h, 4), C = bulanik(jxy, w, h, 4);
    const cs = new Float32Array(N), sn = new Float32Array(N), d = new Float32Array(N), c = new Float32Array(N);
    const agirlik = (s, n) => { const r = []; let t = 0; for (let i = -n; i <= n; i++) { const v = Math.exp(-i * i / (2 * s * s)); r.push(v); t += v; } return r.map(v => v / t); };
    const dar = agirlik(1.4, 6), genis = agirlik(2.24, 6), boy = agirlik(4, 9);
    // 1) kenarı kesen yönde fark
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, t = 0.5 * Math.atan2(2 * C[i], A[i] - B[i]);
      cs[i] = Math.cos(t); sn[i] = Math.sin(t);
      let p = 0, q = 0;
      for (let k = -6; k <= 6; k++) {
        const v = al(g, Math.round(x + k * cs[i]), Math.round(y + k * sn[i]));
        p += v * dar[k + 6]; q += v * genis[k + 6];
      }
      d[i] = p - 0.99 * q;
    }
    // 2) kenar boyunca, akışı izleyerek yumuşatma
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let top = d[i] * boy[9], n = boy[9];
      for (const yon of [1, -1]) {
        let px = x, py = y, vx = -sn[i] * yon, vy = cs[i] * yon;
        for (let k = 1; k <= 9; k++) {
          px += vx; py += vy;
          const X = Math.round(px), Y = Math.round(py);
          if (X < 0 || Y < 0 || X >= w || Y >= h) break;
          const j = Y * w + X;
          top += d[j] * boy[9 + k]; n += boy[9 + k];
          let nx = -sn[j], ny = cs[j];
          if (nx * vx + ny * vy < 0) { nx = -nx; ny = -ny; }
          vx = nx; vy = ny;
        }
      }
      c[i] = top / n;
    }
    return c;
  }

  // çizgi çizim: 1 = kazı. gri yaklaşık 1200 px yükseklikte olmalı. ayrinti 0..2 (yüksek = daha çok çizgi)
  function cizgi(gri, ic, w, h, ayrinti) {
    const a = yumusat(yumusat(Float32Array.from(gri), w, h), w, h);
    const d = akisDog(a, w, h), c = new Uint8Array(w * h);
    const esik = -1.8 + 0.9 * ayrinti; // -0.9 varsayılan
    for (let i = 0; i < c.length; i++) c[i] = ic[i] && d[i] < esik ? 1 : 0;
    temizle(c, w, h, 50);
    // dış hat: figürün kenarı her zaman ışık versin
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!ic[i]) continue;
      for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) {
        const X = x + dx, Y = y + dy;
        if (X >= 0 && X < w && Y >= 0 && Y < h && !ic[Y * w + X]) { c[i] = 1; break; }
      }
    }
    return c;
  }

  // kapalı yolu sadeleştirir (Ramer-Douglas-Peucker): köşeler kalır, düz kenarda ara noktalar atılır
  function sadelestir(yol, tol) {
    const n = yol.length;
    if (n < 4) return yol;
    let uzak = 0, en = -1;
    for (let i = 1; i < n; i++) { const m = Math.hypot(yol[i][0] - yol[0][0], yol[i][1] - yol[0][1]); if (m > en) { en = m; uzak = i; } }
    const tut = new Uint8Array(n + 1), yigin = [[0, uzak], [uzak, n]];
    tut[0] = tut[uzak] = 1;
    while (yigin.length) {
      const [a, b] = yigin.pop(), p = yol[a], q = yol[b % n], dx = q[0] - p[0], dy = q[1] - p[1], boy = Math.hypot(dx, dy) || 1;
      let m = tol, j = -1;
      for (let i = a + 1; i < b; i++) { const u = Math.abs(dx * (yol[i][1] - p[1]) - dy * (yol[i][0] - p[0])) / boy; if (u > m) { m = u; j = i; } }
      if (j >= 0) { tut[j] = 1; yigin.push([a, j], [j, b]); }
    }
    return yol.filter((_, i) => tut[i]);
  }

  // 2r'den ince kalan yerler (kırılabilir): 1 = ince. Küçük köşe artıkları sayılmaz
  function ince(maske, w, h, r) {
    const W = w + 2 * r + 2, H = h + 2 * r + 2, o = r + 1, ters = new Uint8Array(W * H).fill(1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ters[(y + o) * W + x + o] = maske[y * w + x] ? 0 : 1;
    const asinmis = buyut(ters, W, H, r).map(v => 1 - v), acik = buyut(asinmis, W, H, r), c = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c[y * w + x] = maske[y * w + x] && !acik[(y + o) * W + x + o] ? 1 : 0;
    return temizle(c, w, h, r * r);
  }

  // parçaları plakaya raf raf dizer (ölçüler mm). yer[i] = [x,y] ya da sığmadıysa null
  function dizPlaka(parcalar, pW, pH, ara) {
    const sira = parcalar.map((_, i) => i).sort((a, b) => parcalar[b].h - parcalar[a].h), yer = parcalar.map(() => null), raflar = [];
    let dip = 0, en = 0, boy = 0;
    for (const i of sira) {
      const { w, h } = parcalar[i];
      if (w > pW) continue;
      let raf = raflar.find(r => r.x + w <= pW && h <= r.h);
      if (!raf) { if (dip + h > pH) continue; raf = { x: 0, y: dip, h }; raflar.push(raf); dip += h + ara; }
      yer[i] = [raf.x, raf.y]; en = Math.max(en, raf.x + w); boy = Math.max(boy, raf.y + h); raf.x += w + ara;
    }
    return { yer, w: en, h: boy };
  }

  const L = { sadelestir, ince, dizPlaka, bulanik, tonla, stucki, stuckiKalin, kapat, kesimMaske, bmp1, disCizgi, temizle, cizgi };
  if (typeof module !== "undefined") module.exports = L; else kok.Lazer = L;
})(typeof self !== "undefined" ? self : this);
