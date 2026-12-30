/* Nevadinhos — desenho. Tudo é composto em baixa resolução e ampliado; só as luzes são suaves. */
(function (root) {
  'use strict';
  const { W, H, M } = root.Engine, { hash } = root.Paint, S = root.Sprites;
  const calm = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BULBS = ['#ff4d5e', '#ffd44d', '#5ce08a', '#5cc8ff', '#ff8fd0'];
  const SKY = {
    monte: ['#140f33', '#2b2260', '#5a3f8c', '#b0629a'],
    casa: ['#0f1a3d', '#1c3569', '#3d6399', '#8fb3cf'],
    doce: ['#1d0f38', '#4a1f5e', '#94386f', '#f08a7c'],
  };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

  // baubles da árvore do menu: níveis 1..12, de baixo para cima
  const TREE = { x: 396, top: 26 };
  const BAUBLES = [[-42, 158], [-14, 160], [14, 160], [42, 158], [28, 130], [0, 132], [-28, 130], [-26, 102], [0, 104], [26, 102], [14, 76], [-14, 76]]
    .map(([x, y]) => ({ x: TREE.x + x, y }));

  const DEER = S.make(['.........n.n.', '..........nn.', '.........nnkr', '.nnnnnnnnnn..', '.nnnnnnnnn...', '.nn.....nn...', 'nn.......nn..']);
  const SLEIGH = S.make([
    '.........rrr.....', '........wrrrr....', '..yyr....sskw....', '.yyrryy..wwww....', '.nnnnnnn.rrrrs...', 'rrnnnnnnrrrrrr..r', 'rrrrrrrrrrrrrrrrr', '.rrrrrrrrrrrrrrr.',
    '..RRRRRRRRRRRRR..', '...y........y....', 'y..y........y..y.', '.yyyyyyyyyyyyyy..']);

  class View {
    constructor(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d');
      this.low = mk(1, 1); this.terrain = mk(W, H); this.world = mk(W, H);
      this.img = new ImageData(W, H); this.parts = []; this.labels = []; this.lights = [];
      this.flakes = Array.from({ length: calm ? 20 : 90 }, (_, i) => ({ x: hash(i, 1), y: hash(i, 2), s: .3 + hash(i, 3) * .7 }));
      this.f = 0;
    }
    resize(sw, sh, top, bottom) {
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      this.dpr = dpr; this.sw = sw; this.sh = sh;
      this.scale = Math.max(.4, Math.min(sw / W, (sh - top - bottom) / H));
      this.canvas.width = Math.round(sw * dpr); this.canvas.height = Math.round(sh * dpr);
      this.vw = Math.ceil(sw / this.scale); this.vh = Math.ceil((sh - bottom) / this.scale);
      this.ox = Math.floor((this.vw - W) / 2); this.oy = this.vh - H;
      this.offY = sh - bottom - this.vh * this.scale;
      this.low.width = this.vw; this.low.height = this.vh;
      this.bg = null;
    }
    toWorld(px, py) { return { x: px / this.scale - this.ox, y: (py - this.offY) / this.scale - this.oy }; }
    toScreen(x, y) { return { x: (x + this.ox) * this.scale, y: (y + this.oy) * this.scale + this.offY }; }

    /* ---------- cenário ---------- */
    background(theme) {
      const c = this.bg = mk(this.vw, this.vh), g = c.getContext('2d'), { vw, vh } = this, sky = SKY[theme];
      this.bgTheme = theme;
      const gr = g.createLinearGradient(0, 0, 0, vh);
      sky.forEach((s, i) => gr.addColorStop([0, .35, .7, 1][i], s));
      g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
      for (let i = 0; i < vw * vh / 900; i++) {
        const y = hash(i, 11) ** 1.6 * vh * .75;
        g.fillStyle = `rgba(255,255,255,${.25 + hash(i, 12) * .6})`; g.fillRect(hash(i, 10) * vw | 0, y | 0, 1, 1);
      }
      // aurora
      g.globalCompositeOperation = 'lighter';
      for (let x = 0; x < vw; x++) for (let k = 0; k < 2; k++) {
        const y = vh * (.16 + k * .12) + Math.sin(x / 37 + k * 2) * 10 + Math.sin(x / 13 + k) * 3, h = 26 + Math.sin(x / 9 + k * 3) * 9;
        const a = g.createLinearGradient(0, y, 0, y + h);
        const tint = k ? '120,90,255' : '60,230,170';
        a.addColorStop(0, `rgba(${tint},0)`); a.addColorStop(.7, `rgba(${tint},.17)`); a.addColorStop(1, `rgba(${tint},0)`);
        g.fillStyle = a; g.fillRect(x, y, 1, h);
      }
      g.globalCompositeOperation = 'source-over';
      // lua
      const mx = vw * .62 | 0, my = Math.max(30, vh * .2) | 0;
      const disc = (cx, cy, r, f) => { g.fillStyle = f; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
      this.moon = { x: mx, y: my };
      disc(mx, my, 13, '#fff3d0'); disc(mx - 4, my - 3, 2, '#ecd9ae'); disc(mx + 5, my + 3, 3, '#ecd9ae'); disc(mx + 2, my - 7, 1, '#ecd9ae');
      // serras com neve
      const ridge = (base, amp, seed, fill, cap) => {
        for (let x = 0; x < vw; x++) {
          const u = x + seed * 77;
          const y = base - (Math.abs(Math.sin(u / 61)) * amp + Math.abs(Math.sin(u / 23 + seed)) * amp * .35 + hash(u >> 1, seed) * 2) | 0;
          g.fillStyle = fill; g.fillRect(x, y, 1, vh - y);
          const c2 = (base - y) / amp * 9 + hash(u, 3) * 4 - 3 | 0;
          if (c2 > 0) { g.fillStyle = cap; g.fillRect(x, y, 1, c2); }
        }
      };
      ridge(vh - 70, 58, 1, '#3b2f6e', '#8d86c9');
      ridge(vh - 44, 34, 4, '#2c2356', '#6d66ab');
      // aldeia
      for (let i = 0; i < vw / 34; i++) {
        const x = i * 34 + hash(i, 20) * 18 | 0, y = vh - 48 + hash(i, 21) * 10 | 0, w = 11 + hash(i, 22) * 6 | 0;
        g.fillStyle = '#1d1740'; g.fillRect(x, y, w, 60);
        for (let k = 0; k < 6; k++) { g.fillStyle = k < 2 ? '#cfd8f5' : '#9aa2d6'; g.fillRect(x + w / 2 - k * w / 9 - 1 | 0, y - 6 + k, k * w / 4.5 + 2 | 0, 1); }
        g.fillStyle = '#ffcf5c'; g.fillRect(x + 2, y + 4, 2, 3); if (hash(i, 23) > .4) g.fillRect(x + w - 5, y + 4, 2, 3);
      }
      // pinhal
      for (let i = 0; i < vw / 13; i++) {
        const x = i * 13 + hash(i, 30) * 9 | 0, h = 20 + hash(i, 31) * 22 | 0, y = vh - 18 - hash(i, 32) * 8 | 0;
        for (let k = 0; k < h; k++) { const w = (k % 8) * .7 + k * .22 | 0; g.fillStyle = k % 8 < 2 ? '#4a4790' : '#191338'; g.fillRect(x - w, y - h + k, w * 2 + 1, 1); }
        g.fillStyle = '#191338'; g.fillRect(x - 20, y, 40, 40);
      }
    }

    composeWorld(sim) {
      if (sim.dirty || this.lastSim !== sim) {
        new Uint32Array(this.img.data.buffer).set(sim.col);
        this.terrain.getContext('2d').putImageData(this.img, 0, 0);
        sim.dirty = false; this.lastSim = sim;
      }
      const g = this.world.getContext('2d'), f = calm ? 0 : this.f;
      g.clearRect(0, 0, W, H);
      for (const w of sim.waters) {
        g.fillStyle = '#1f5fa8'; g.fillRect(w.x, w.y, w.w, w.h);
        g.fillStyle = '#2f86cf'; g.fillRect(w.x, w.y, w.w, 7);
        for (let x = w.x; x < w.x + w.w; x++) {
          const k = Math.sin(x / 5 + f / 14) + Math.sin(x / 3 - f / 22);
          g.fillStyle = k > .3 ? '#e2f7ff' : '#7cc7f0'; g.fillRect(x, w.y, 1, 1);
          if (hash(x, f >> 4) > .93) { g.fillStyle = '#5fb4e8'; g.fillRect(x, w.y + 3 + hash(x, 6) * (w.h - 4) | 0, 3, 1); }
        }
      }
      g.drawImage(this.terrain, 0, 0);
    }

    glow(x, y, r, color, a = 1) { this.lights.push({ x, y, r, color, a }); }

    draw(sim, ui) {
      this.f++;
      const theme = sim.level.theme;
      if (!this.bg || this.bgTheme !== theme) this.background(theme);
      this.lights.length = 0;
      const g = this.low.getContext('2d'), { ox, oy, vw, vh, f } = this;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(this.bg, 0, 0);
      this.glow(this.moon.x - ox, this.moon.y - oy, 70, '255,236,190', .35);
      this.drawFlakes(g, 0, .6);
      if (ui.party) this.drawSleighRide(g);

      this.composeWorld(sim);
      g.save(); g.translate(ox, oy);
      for (const x of [0, 2 * W]) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(this.world, 0, 0); g.restore(); }
      g.restore();
      if (ox > 0) { g.fillStyle = 'rgba(16,10,44,.55)'; g.fillRect(0, 0, ox, vh); g.fillRect(ox + W, 0, vw - ox - W, vh); }

      g.save(); g.translate(ox, oy);
      for (const r of sim.level.rooms || []) this.drawRoom(g, r);
      if (ui.menu) this.drawTree(g, ui); else this.drawExit(g, sim);
      g.drawImage(this.world, 0, 0);
      for (const fi of sim.fires) this.drawFire(g, fi);
      this.drawDoor(g, sim);
      for (const e of sim.elves) this.drawElf(g, e, sim, ui);
      g.fillStyle = '#fff'; for (const p of sim.grains) g.fillRect(p.x, p.y, 1, 1);
      this.drawParts(g);
      if (ui.cloud != null) this.drawCloud(g, ui.cloud, sim);
      if (ui.target) this.drawTarget(g, ui.target);
      g.restore();
      this.drawFlakes(g, .6, 1.01);

      const c = this.ctx, k = this.scale * this.dpr;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#140f33'; c.fillRect(0, 0, this.canvas.width, this.canvas.height);
      c.imageSmoothingEnabled = false;
      c.setTransform(k, 0, 0, k, 0, this.offY * this.dpr);
      c.drawImage(this.low, 0, 0);
      c.globalCompositeOperation = 'lighter';
      for (const l of this.lights) {
        const x = l.x + ox, y = l.y + oy, gr = c.createRadialGradient(x, y, 0, x, y, l.r);
        gr.addColorStop(0, `rgba(${l.color},${l.a})`); gr.addColorStop(.35, `rgba(${l.color},${l.a * .35})`); gr.addColorStop(1, `rgba(${l.color},0)`);
        c.fillStyle = gr; c.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
      }
      c.globalCompositeOperation = 'source-over';
      this.drawLabels(c);
    }

    drawFlakes(g, lo, hi) {
      const t = calm ? 0 : this.f;
      for (const [i, p] of this.flakes.entries()) {
        if (p.s < lo || p.s >= hi) continue;
        const y = (p.y * this.vh + t * p.s * .55) % this.vh, x = (p.x * this.vw + Math.sin(t / 60 + i) * 7 + t * .06 + this.vw) % this.vw;
        g.fillStyle = `rgba(255,255,255,${p.s * .65})`; g.fillRect(x | 0, y | 0, 1, 1);
      }
    }

    drawRoom(g, [x, y, w, h]) { // parede de fundo, só decorativa
      g.fillStyle = '#33203c'; g.fillRect(x, y, w, h);
      g.fillStyle = '#3f2947'; for (let i = 0; i < w; i += 8) g.fillRect(x + i, y, 4, h);
      g.fillStyle = '#291931'; g.fillRect(x, y, w, 3); g.fillRect(x, y + h - 4, w, 4);
      for (let i = 34; i < w - 24; i += 92) { // janelas com luar
        const wy = y + Math.max(5, h * .25 | 0);
        g.fillStyle = '#8a5a3a'; g.fillRect(x + i, wy, 15, 13); g.fillStyle = '#6f9ad6'; g.fillRect(x + i + 1, wy + 1, 6, 5); g.fillRect(x + i + 8, wy + 1, 6, 5); g.fillRect(x + i + 1, wy + 7, 6, 5); g.fillRect(x + i + 8, wy + 7, 6, 5);
        g.fillStyle = '#fff'; g.fillRect(x + i, wy + 12, 15, 1);
      }
    }

    drawDoor(g, sim) {
      const d = sim.level.door, bob = calm ? 0 : Math.round(Math.sin(this.f / 28) * 1.5), x = d.x - 13, y = d.y - 34 + bob;
      const open = sim.t > 25 ? Math.min(7, sim.t - 25) : 0;
      g.fillStyle = '#e8293f'; g.fillRect(x, y + 4, 26, 16);
      g.fillStyle = '#a81a34'; g.fillRect(x, y + 17, 26, 3);
      g.fillStyle = '#ffd44d'; g.fillRect(x + 11, y, 4, 20); g.fillRect(x, y + 10, 26, 2);
      g.fillStyle = '#ff6474'; g.fillRect(x - 1, y + 2, 28, 4);
      g.fillStyle = '#ffd44d'; g.fillRect(x + 11, y + 2, 4, 4); g.fillRect(x + 6, y - 3, 6, 4); g.fillRect(x + 14, y - 3, 6, 4);
      g.fillStyle = '#d99a1f'; g.fillRect(x + 8, y - 2, 2, 2); g.fillRect(x + 16, y - 2, 2, 2);
      g.fillStyle = '#a81a34'; g.fillRect(x, y + 20, 2, open); g.fillRect(x + 24, y + 20, 2, open);
      if (open) { g.fillStyle = '#ffe9a8'; g.fillRect(x + 3, y + 18, 20, 2); this.glow(d.x, d.y - 12 + bob, 26, '255,210,110', .4); }
    }

    drawExit(g, sim) {
      const d = sim.level.exit, x = d.x, b = d.y + 1;
      const ratio = sim.total ? sim.saved / sim.total : 0;
      if (d.sleigh) {
        g.drawImage(SLEIGH, 0, 0, 17, 12, x - 17, b - 25, 34, 24);
        this.glow(x, b - 14, 34, '255,200,110', .35 + ratio * .3);
        this.garland(g, x - 34, b - 46, 60, 8, sim.saved, sim.total);
        return;
      }
      g.fillStyle = '#6f3728'; g.fillRect(x - 15, b - 21, 30, 21);
      g.fillStyle = '#8a4a34'; for (let k = 0; k < 5; k++) g.fillRect(x - 15, b - 20 + k * 4, 30, 3);
      g.fillStyle = '#5b2b22'; g.fillRect(x + 7, b - 40, 6, 12); g.fillStyle = '#fff'; g.fillRect(x + 6, b - 41, 8, 2);
      for (let k = 0; k < 13; k++) { g.fillStyle = k < 4 ? '#fff' : k < 11 ? '#eaf4ff' : '#bcd8f0'; g.fillRect(x - 5 - k * 1.1 | 0, b - 34 + k, 11 + k * 2.2 | 0, 1); }
      g.fillStyle = '#ffdf7a'; g.fillRect(x - 5, b - 15, 11, 15);
      g.fillStyle = '#fff3c4'; g.fillRect(x - 3, b - 12, 7, 12);
      g.fillStyle = '#e8293f'; g.fillRect(x - 6, b - 16, 13, 1); g.fillRect(x - 6, b - 16, 1, 16); g.fillRect(x + 6, b - 16, 1, 16);
      g.fillStyle = '#ffcf5c'; g.fillRect(x - 13, b - 13, 5, 5); g.fillRect(x + 9, b - 13, 4, 5);
      if (!calm && this.f % 22 === 0) this.parts.push({ x: x + 10, y: b - 42, vx: .1, vy: -.25, g: 0, life: 70, color: 'rgba(220,225,255,.5)', s: 2 });
      this.garland(g, x - 17, b - 21, 34, 4, sim.saved, sim.total);
      this.glow(x, b - 8, 34, '255,205,110', .55);
    }
    garland(g, x, y, w, sag, lit, n) {
      n = Math.min(n, 20);
      for (let i = 0; i <= w; i++) { const u = i / w; g.fillStyle = '#1f7d45'; g.fillRect(x + i, y + Math.sin(u * Math.PI) * sag | 0, 1, 1); }
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n, bx = x + u * w | 0, by = (y + Math.sin(u * Math.PI) * sag | 0) + 1, on = i < lit;
        g.fillStyle = on ? BULBS[i % 5] : '#3a2c58'; g.fillRect(bx, by, 1, 2);
        if (on) this.glow(bx + .5, by + 1, 7, ['255,77,94', '255,212,77', '92,224,138', '92,200,255', '255,143,208'][i % 5], .7);
      }
    }

    drawTree(g, ui) {
      const { x } = TREE;
      g.fillStyle = '#5a3324'; g.fillRect(x - 6, 168, 12, 12); g.fillStyle = '#7a4a30'; g.fillRect(x - 6, 168, 4, 12);
      const tiers = [[128, 173, 22, 60], [98, 147, 18, 50], [68, 118, 12, 42], [30, 88, 1, 32]];
      for (const [y0, y1, w0, w1] of tiers) for (let y = y0; y <= y1; y++) {
        const u = (y - y0) / (y1 - y0), w = w0 + (w1 - w0) * u + (hash(y, 7) * 3 | 0) - (y > y1 - 2 ? 3 : 0) | 0;
        g.fillStyle = '#1a6b41'; g.fillRect(x - w, y, w * 2 + 1, 1);
        g.fillStyle = '#25874f'; g.fillRect(x - w + 2, y, w * .9 | 0, 1);
        for (let i = -w; i < w; i += 3) { const q = hash(i + 200, y); if (q > .8) { g.fillStyle = q > .93 ? '#45b36c' : '#12502f'; g.fillRect(x + i, y, 2, 1); } }
        g.fillStyle = y > y1 - 3 ? '#0e4127' : '#e6f4ff';
        if (u > .55) { const n = 3 + hash(y, 8) * 5 | 0; g.fillRect(x - w, y, y > y1 - 3 ? w * 2 : n, 1); if (y <= y1 - 3) g.fillRect(x + w - n + 1, y, n, 1); }
      }
      // cordão de luzes: acende até ao progresso
      const done = ui.progress.filter(s => s > 0).length;
      let n = 0;
      for (let r = 0; r < 6; r++) {
        const y0 = 168 - r * 24, w = 56 - r * 8.4;
        for (let i = 0; i <= 10; i++, n++) {
          const u = i / 10, side = r % 2 ? 1 - u : u, bx = x - w + side * w * 2 | 0, by = y0 - u * 9 + Math.sin(u * Math.PI) * 6 | 0;
          const on = n < done / 12 * 66 && (calm || (this.f / 24 + n | 0) % 4 !== 0);
          g.fillStyle = on ? BULBS[n % 5] : '#0e4127'; g.fillRect(bx, by, 2, 2);
          if (on) this.glow(bx + 1, by + 1, 7, ['255,77,94', '255,212,77', '92,224,138', '92,200,255', '255,143,208'][n % 5], .55);
        }
      }
      BAUBLES.forEach((b, i) => {
        const st = ui.progress[i], open = i <= ui.unlocked, r = 8;
        const col = !open ? ['#3d4a63', '#55648a', '#2b3550'] : st ? ['#ffc93d', '#fff0b0', '#c98a18'] : ['#e8293f', '#ff8a96', '#a81a34'];
        for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + 4)); g.fillStyle = y > 4 ? col[2] : col[0]; g.fillRect(b.x - w, b.y + y, w * 2 + 1, 1); }
        g.fillStyle = col[1]; g.fillRect(b.x - 5, b.y - 5, 3, 2); g.fillStyle = '#ffd44d'; g.fillRect(b.x - 1, b.y - r - 3, 3, 2);
        if (st) this.glow(b.x, b.y, 17, '255,200,80', .4);
        for (let k = 0; k < 3; k++) if (open) { g.fillStyle = k < st ? '#ffffff' : 'rgba(27,20,48,.6)'; g.fillRect(b.x - 5 + k * 4, b.y + r + 2, 3, 2); }
        if (i === ui.next) this.glow(b.x, b.y, 20 + (calm ? 0 : Math.sin(this.f / 12) * 4), '255,120,130', .5);
      });
      const all = done === 12, sy = 24;
      g.fillStyle = all ? '#fff3b0' : '#c9a13a';
      for (const [dx, dy, w] of [[0, -8, 1], [0, -7, 1], [-1, -6, 3], [-1, -5, 3], [-2, -4, 5], [-8, -3, 17], [-6, -2, 13], [-4, -1, 9], [-3, 0, 7], [-4, 1, 9], [-4, 2, 9], [-5, 3, 4], [2, 3, 4], [-6, 4, 3], [4, 4, 3]]) g.fillRect(x + dx, sy + dy, w, 1);
      this.glow(x, sy - 1, all ? 60 : 16, '255,225,130', all ? .9 : .3);
    }

    drawSleighRide(g) {
      const t = this.f % 900, x = t * 1.1 - 120, y = 46 + Math.sin(t / 40) * 9;
      const yy = d => Math.round(y + Math.sin((t - d) / 14) * 2);
      g.drawImage(SLEIGH, x | 0, yy(0));
      for (let i = 0; i < 3; i++) { const dx = x + 24 + i * 16 | 0; g.fillStyle = '#d99a1f'; g.fillRect(dx - 6, yy(i * 8) + 6, 10, 1); g.drawImage(DEER, dx, yy(i * 8 + 8)); }
      this.glow(x + 69 - this.ox, yy(24) + 2 - this.oy, 12, '255,60,70', .9);
      if (this.f % 2 === 0 && t < 600) this.parts.push({ x: x - this.ox, y: y + 9 - this.oy, vx: -.2, vy: .15, g: .004, life: 50, color: this.f % 4 ? '#ffe9a8' : '#ffffff', s: 1 });
      if (!calm && this.f % 70 === 0) {
        const fx = Math.random() * 280 + 10, fy = 5 + Math.random() * 30, c = BULBS[Math.random() * 5 | 0];
        for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, v = .5 + Math.random() * .5; this.parts.push({ x: fx, y: fy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .008, life: 45 + Math.random() * 25, color: i % 4 ? c : '#fff', s: 1, lit: i % 5 === 0 ? c : 0 }); }
        root.Sound.fx('firework');
      }
    }

    drawFire(g, fi) {
      const b = fi.y + fi.h, mid = fi.x + fi.w / 2;
      g.fillStyle = '#4a2a1c'; g.fillRect(fi.x + 2, b - 3, fi.w - 4, 3); g.fillStyle = '#6b3f28'; g.fillRect(fi.x + 5, b - 5, fi.w - 10, 2);
      if (fi.hp <= 0) { if (!calm && this.f % 14 === 0) this.parts.push({ x: mid + Math.random() * 8 - 4, y: b - 6, vx: 0, vy: -.3, g: 0, life: 50, color: 'rgba(200,205,225,.45)', s: 2 }); return; }
      const p = .35 + .65 * fi.hp / fi.max;
      for (let i = 0; i < fi.w - 4; i++) {
        const u = 1 - Math.abs(i - (fi.w - 5) / 2) / (fi.w / 2), n = hash(i >> 1, calm ? 1 : this.f >> 2);
        const h = (u * 20 + n * 8) * p;
        g.fillStyle = '#ff5a2b'; g.fillRect(fi.x + 2 + i, b - 3 - h | 0, 1, h | 0);
        g.fillStyle = '#ffb02e'; g.fillRect(fi.x + 2 + i, b - 3 - h * .65 | 0, 1, h * .65 | 0);
        g.fillStyle = '#fff1a8'; g.fillRect(fi.x + 2 + i, b - 3 - h * .3 | 0, 1, h * .3 | 0);
      }
      this.glow(mid, b - 10, 60 * p + (calm ? 0 : hash(this.f >> 2, 9) * 8), '255,130,50', .7);
    }

    drawElf(g, e, sim, ui) {
      const x = e.x, y = e.y, d = e.dir, st = e.state;
      const spr = (frame, up, ox = 0, oy = 0) => g.drawImage(S.elf(frame, e.id, d, up), x - 5 + ox, y - 13 + oy);
      const box = (c, dx, dy, w, h) => { g.fillStyle = c; g.fillRect(d > 0 ? x + dx : x - dx - w + 1, y + dy, w, h); };
      const drill = (dx, dy) => { box('#e8293f', dx, dy, 4, 4); box('#a81a34', dx + 1, dy + 4, 2, 3); box('#9aa8c4', dx + 4, dy, 2, 4); box('#d5e6f7', dx + 6, dy + 1, 3, 2); };
      switch (st) {
        case 'fall':
          spr(2, true);
          if (e.float && e.fall > 8) {
            const o = Math.min(1, (e.fall - 8) / 10), w = 4 + o * 6 | 0;
            g.fillStyle = '#8a5a3a'; g.fillRect(x, y - 21, 1, 9);
            for (let i = -w; i <= w; i++) { const h = Math.round(Math.sqrt(1 - (i / (w + 1)) ** 2) * 6); g.fillStyle = (i + 30) / 4 & 1 ? '#fff' : '#e8293f'; g.fillRect(x + i, y - 20 - h, 1, h); }
          }
          break;
        case 'climb': spr(e.t >> 2 & 1 ? 1 : 3, true, 0, 0); box('#9aa8c4', 4, -13 + (e.t >> 2 & 1) * 3, 3, 1); break;
        case 'block': g.drawImage(S.snowman(e.id, d), x - 6, y - 13); break;
        case 'build': spr(0, false, 0, e.t % 9 < 3 ? 1 : 0); box('#fff', 4, -7 + (e.t % 9 >> 1), 6, 2); box('#e8293f', 5, -7 + (e.t % 9 >> 1), 2, 2); break;
        case 'shrug': spr(0, true); g.fillStyle = '#ffd44d'; g.fillRect(x - 1, y - 21, 3, 1); g.fillRect(x + 1, y - 20, 1, 2); g.fillRect(x, y - 18, 1, 1); g.fillRect(x, y - 16, 1, 1); break;
        case 'bash': spr(e.t >> 2 & 3); drill(3 + (e.t & 1), -8); break;
        case 'dig': spr(0, false, 0, e.t >> 2 & 1); box('#8a5a3a', 3, -10 + (e.t >> 2 & 1) * 3, 1, 8); box('#9aa8c4', 2, -3 + (e.t >> 2 & 1) * 3, 3, 3); break;
        case 'exit': g.globalAlpha = Math.max(0, 1 - e.t / 14); spr(e.t >> 2 & 3, false, 0, 0); g.globalAlpha = 1; break;
        default: spr(e.t >> 2 & 3); if (e.drill) drill(2, -7);
      }
      if (e.fuse >= 0) {
        g.fillStyle = '#e8293f'; g.fillRect(x - 3, y - 22, 7, 6); g.fillStyle = '#ffd44d'; g.fillRect(x, y - 22, 1, 6); g.fillRect(x - 3, y - 20, 7, 1);
        const w = Math.ceil(e.fuse / 75 * 11); g.fillStyle = '#1b1430'; g.fillRect(x - 6, y - 26, 13, 3); g.fillStyle = '#ff8a2b'; g.fillRect(x - 5, y - 25, w, 1);
        if (e.fuse % 4 < 2) this.glow(x, y - 23, 12, '255,180,60', .9);
      }
      if (ui.tool === 'climb' && e.climb || ui.tool === 'float' && e.float && !ui.menu) { g.fillStyle = '#5ce08a'; g.fillRect(x - 1, y - 17, 3, 2); }
    }

    drawTarget(g, e) {
      const y = e.y - 18 - (this.f >> 3 & 1);
      g.fillStyle = '#ffd44d'; for (let i = 0; i < 4; i++) g.fillRect(e.x - 3 + i, y - 3 + i, 7 - i * 2, 1);
      g.fillStyle = '#fff'; const a = 8, t = 15;
      for (const sx of [-1, 1]) for (const sy of [0, 1]) { const cx = e.x + sx * a, cy = e.y + 1 - sy * t; g.fillRect(cx, sy ? cy : cy - 2, 1, 3); g.fillRect(sx < 0 ? cx : cx - 2, cy, 3, 1); }
    }

    drawCloud(g, cx, sim) {
      const x = Math.round(cx), y = 1, dry = sim.snow <= 0, on = sim.pour !== null && !dry;
      const puff = (dx, dy, r, c) => { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r)); g.fillRect(x + dx - w, y + dy + j, w * 2 + 1, 1); } };
      const [a, b] = dry ? ['#8a90b0', '#6c7296'] : ['#ffffff', '#c3d6ef'];
      puff(-10, 8, 4, b); puff(10, 8, 4, b); puff(0, 7, 6, b); puff(-10, 7, 4, a); puff(10, 7, 4, a); puff(-4, 5, 5, a); puff(4, 6, 5, a);
      g.fillStyle = '#1b1430'; g.fillRect(x - 4, y + 6, 1, 2); g.fillRect(x + 4, y + 6, 1, 2);
      if (dry) g.fillRect(x - 1, y + 9, 3, 1); else { g.fillRect(x - 2, y + 9, 1, 1); g.fillRect(x + 2, y + 9, 1, 1); g.fillRect(x - 1, y + 10, 3, on ? 2 : 1); g.fillStyle = '#ff9fb0'; g.fillRect(x - 7, y + 8, 2, 1); g.fillRect(x + 6, y + 8, 2, 1); }
      if (!on && !dry) { g.fillStyle = 'rgba(255,255,255,.22)'; for (let yy = 16; yy < H; yy += 5) { if (sim.solid(x, yy)) break; g.fillRect(x, yy, 1, 2); } }
    }

    /* ---------- partículas e legendas ---------- */
    burst(x, y, n, colors, v = 1, life = 30, grav = .05) {
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = Math.random() * v; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .4, g: grav, life: life * (.5 + Math.random() * .7), color: colors[Math.random() * colors.length | 0], s: Math.random() < .3 ? 2 : 1 }); }
    }
    label(x, y, text, color = '#fff') { this.labels = this.labels.filter(l => Math.abs(l.x - x) > 60 || Math.abs(l.y - y) > 14); this.labels.push({ x, y, text, color, t: 0 }); }
    drawParts(g) {
      for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--; g.globalAlpha = Math.min(1, p.life / 12); g.fillStyle = p.color; g.fillRect(p.x | 0, p.y | 0, p.s, p.s); }
      g.globalAlpha = 1;
      this.parts = this.parts.filter(p => p.life > 0).slice(-600);
    }
    drawLabels(c) {
      const px = Math.max(11, 18 / this.scale); // nunca abaixo de 18 px no ecrã
      c.font = `400 ${px}px "Jersey 15", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round';
      for (const l of this.labels) {
        l.t++;
        const half = c.measureText(l.text).width / 2 + 3, x = Math.max(half, Math.min(this.vw - half, l.x + this.ox)), y = Math.max(px * 2.4, l.y + this.oy - Math.min(8, l.t / 4));
        c.globalAlpha = Math.min(1, (95 - l.t) / 20); c.lineWidth = px / 3.5; c.strokeStyle = '#1b1430'; c.strokeText(l.text, x, y); c.fillStyle = l.color; c.fillText(l.text, x, y);
      }
      c.globalAlpha = 1; this.labels = this.labels.filter(l => l.t < 94);
    }
  }

  root.View = View; root.BAUBLES = BAUBLES; root.BULBS = BULBS;
})(globalThis);
