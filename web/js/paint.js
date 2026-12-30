/* Nevadinhos — constrói e pinta o terreno de cada nível, píxel a píxel. */
(function (root) {
  'use strict';
  const W = 480, H = 200;
  const rgb = h => (255 << 24 | (h & 255) << 16 | (h >> 8 & 255) << 8 | h >> 16) >>> 0; // 0xRRGGBB -> ABGR
  const hash = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  };

  const THEMES = {
    monte: { base: 0x4a3a6b, dark: 0x3a2c58, light: 0x5f4d85, spot: 0x7f6ba6, edge: 0x271d40, cap: [0xa9d8f5, 0x7cb8e4, 0x568fc4] },
    casa: { base: 0x8a4a34, dark: 0x6f3728, light: 0xa55e40, spot: 0x5b2b22, edge: 0x3a1a18, cap: [0xe8b06a, 0xc98a4c, 0xa96b3a], brick: true },
    doce: { base: 0xb8743a, dark: 0x9c5d2c, light: 0xcb8a4b, spot: 0x8a4e24, edge: 0x5e3216, cap: [0xffc7d6, 0xf598b4, 0xd96b8e], sweet: true },
  };
  for (const t of Object.values(THEMES)) for (const k in t)
    t[k] = Array.isArray(t[k]) ? t[k].map(rgb) : typeof t[k] === 'number' ? rgb(t[k]) : t[k];

  const SNOW = [0xffffff, 0xf4faff, 0xe3f1fd].map(rgb);
  const ICE = [0xd8f6ff, 0xa9e4fb, 0x86cdf0].map(rgb);
  const CANDY = [0xf2344b, 0xffffff].map(rgb), CANDY_D = [0xb81f38, 0xcfd9ea].map(rgb);
  const ST = { a: rgb(0x5d6b8c), b: rgb(0x4a5674), hi: rgb(0x8b9ab8), lo: rgb(0x2f3850), riv: rgb(0xc3cee2) };
  const SWEETS = [0xf2344b, 0x44c26b, 0xffd44d, 0xffffff].map(rgb);

  function color(m, x, y, theme) {
    const h = hash(x, y);
    switch (m) {
      case 0: case 5: return 0;
      case 2: {
        const u = x % 16, v = y % 16;
        if (u === 0 || v === 0) return ST.hi;
        if (u === 15 || v === 15) return ST.lo;
        if ((u === 3 || u === 12) && (v === 3 || v === 12)) return ST.riv;
        return (u + v) % 16 < 8 ? ST.a : ST.b;
      }
      case 3: return SNOW[h < .7 ? 0 : h < .92 ? 1 : 2];
      case 4: { const s = (x + 1000 >> 1) + (y >> 1) & 2 ? 1 : 0; return y & 1 ? CANDY[s] : CANDY_D[s]; }
      case 6: return ICE[(x + y * 2) % 11 < 2 ? 0 : h < .5 ? 1 : 2];
    }
    const t = THEMES[theme] || THEMES.monte;
    if (t.brick) {
      const row = y >> 3, off = row & 1 ? 8 : 0;
      if (y % 8 === 0 || (x + off) % 16 === 0) return t.spot;
      const b = hash((x + off >> 4) + 7, row);
      return y % 8 === 1 ? t.light : b < .33 ? t.dark : t.base;
    }
    if (t.sweet) {
      const cx = Math.floor(x / 22), cy = Math.floor(y / 18), q = hash(cx, cy + 90);
      const dx = x - (cx * 22 + 5 + q * 11), dy = y - (cy * 18 + 5 + hash(cx + 40, cy) * 8);
      const d = dx * dx + dy * dy;
      if (q < .45 && d < 6) return d < 1.5 && dx < 0 ? rgb(0xffffff) : SWEETS[Math.floor(q * 100) % 4];
      return h < .06 ? t.spot : h > .93 ? t.light : hash(x >> 3, y >> 2) < .3 ? t.dark : t.base;
    }
    const big = hash(x + (y >> 2) >> 3, y >> 3), sm = hash(x >> 1, y >> 1);
    if (big > .86 && sm > .25) return t.spot;
    return sm < .16 ? t.dark : sm > .88 ? t.light : big < .3 ? t.dark : t.base;
  }

  function build(sim, level) {
    const { mat, col } = sim;
    const inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
    const api = {
      rect(x, y, w, h, m = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inside(i, j)) mat[j * W + i] = m; },
      poly(pts, m = 1) {
        for (let y = 0; y < H; y++) {
          const xs = [];
          pts.forEach(([x1, y1], i) => {
            const [x2, y2] = pts[(i + 1) % pts.length];
            if (y1 <= y !== y2 <= y) xs.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1));
          });
          xs.sort((a, b) => a - b);
          for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k]); x < xs[k + 1]; x++) if (inside(x, y)) mat[y * W + x] = m;
        }
      },
      text(rows, x, y, s) { rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') api.rect(x + i * s, y + j * s, s, s, 1); })); },
    };
    level.draw(api);
    for (const w of sim.waters) api.rect(w.x, w.y, w.w, w.h, 5);

    const t = THEMES[level.theme] || THEMES.monte;
    const solid = (x, y) => !inside(x, y) || (mat[y * W + x] !== 0 && mat[y * W + x] !== 5);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, m = mat[i];
      let c = color(m, x, y, level.theme);
      if (m === 1) {
        let up = 0;                                   // distância à superfície
        while (up < 5 && solid(x, y - up - 1)) up++;
        const thick = 2 + (hash(x >> 1, 5) * 3 | 0);
        const logo = level.logo && y < 110;
        if (logo) c = (x + y >> 3) % 2 ? CANDY[0] : (x + y >> 3) % 4 === 0 ? CANDY[1] : rgb(0xffe3e6);
        if (logo && (!solid(x + 1, y) || !solid(x, y + 1))) c = CANDY_D[0];
        else if (logo) { /* só riscas */ }
        else if (up < thick) c = t.cap[up === 0 ? 0 : up < thick - 1 ? 1 : 2];
        else if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y + 1)) c = t.edge;
      }
      col[i] = c;
    }
  }

  root.Paint = { build, color, hash };
})(globalThis);
