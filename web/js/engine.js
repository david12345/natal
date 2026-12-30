/* Nevadinhos — motor de simulação.
 * Determinístico e sem DOM: o mesmo código corre no browser, no Android e nos testes em Node.
 * Convenções: a posição (x, y) de um duende é o píxel dos pés; o chão está em y + 1. */
(function (root) {
  'use strict';

  const W = 480, H = 200, TPS = 30;
  const M = { EMPTY: 0, EARTH: 1, STEEL: 2, SNOW: 3, CANDY: 4, WATER: 5, ICE: 6 };
  const SKILLS = ['climb', 'float', 'block', 'build', 'bash', 'dig', 'bomb'];

  const STEP_UP = 6, STEP_DOWN = 4;      // desnível que se vence a andar
  const MAX_FALL = 62;                   // queda máxima sem ajuda
  const BRICKS = 14, BRICK_TICKS = 9;    // escada: 42 px para a frente, 28 px para cima
  const TALL = 15;                       // altura de um túnel
  const FUSE = 75, BLAST = 17;
  const POUR = 7;                        // flocos por tique

  class Sim {
    constructor(level) {
      this.level = level;
      this.mat = new Uint8Array(W * H);
      this.col = new Uint32Array(W * H);
      this.dirty = true;
      this.t = 0;
      this.seed = 20241225;
      this.elves = [];
      this.grains = [];
      this.fires = (level.fires || []).map(f => ({ ...f, max: f.hp }));
      this.waters = level.waters || [];
      this.tools = Object.assign(Object.fromEntries(SKILLS.map(s => [s, 0])), level.tools);
      this.snow = level.snow || 0;
      this.total = level.total;
      this.out = 0; this.saved = 0; this.lost = 0;
      this.pour = null;                  // x da nuvem enquanto neva
      this.events = [];                  // consumidos pelo som e pelas partículas
      this.over = false;
      this.scriptState = null;
      root.Paint.build(this, level);
    }

    rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
    emit(type, x, y, extra) { this.events.push({ type, x, y, ...extra }); }

    at(x, y) {
      if (x < 0 || x >= W) return M.STEEL;
      if (y < 0 || y >= H) return M.EMPTY;
      return this.mat[y * W + x];
    }
    solid(x, y) { const m = this.at(x, y); return m !== M.EMPTY && m !== M.WATER; }

    put(x, y, m) {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = y * W + x;
      this.mat[i] = m;
      this.col[i] = root.Paint.color(m, x, y, this.level.theme);
      this.dirty = true;
    }

    /* Remove terreno. A neve que perde o apoio volta a cair. */
    clear(x, y) {
      const m = this.at(x, y);
      if (x < 0 || x >= W || y < 0 || y >= H) return false;
      if (m === M.EMPTY || m === M.STEEL || m === M.WATER) return false;
      this.put(x, y, M.EMPTY);
      this.wake(x, y);
      return true;
    }
    wake(x, y) {
      const stack = [[x, y]];
      while (stack.length) {
        const [cx, cy] = stack.pop();
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, ny = cy - 1;
          if (nx < 0 || nx >= W || this.at(nx, ny) !== M.SNOW || !this.loose(nx, ny)) continue;
          this.put(nx, ny, M.EMPTY);
          this.grains.push({ x: nx, y: ny });
          stack.push([nx, ny]);
        }
      }
    }
    loose(x, y) {
      return !this.solid(x, y + 1) ||
        (!this.solid(x - 1, y + 1) && !this.solid(x - 1, y)) ||
        (!this.solid(x + 1, y + 1) && !this.solid(x + 1, y));
    }

    /* ---------- neve ---------- */
    stepSnow() {
      if (this.pour !== null && this.snow > 0) {
        for (let i = 0; i < POUR && this.snow > 0; i++) {
          const x = Math.round(this.pour + (this.rnd() + this.rnd() - 1) * 7);
          if (x < 0 || x >= W) continue;
          this.grains.push({ x, y: 10 + Math.floor(this.rnd() * 4) });
          this.snow--;
        }
      }
      const keep = [];
      for (const g of this.grains) if (this.stepGrain(g)) keep.push(g);
      this.grains = keep;
    }
    stepGrain(g) {
      for (let n = 0; n < 4; n++) {
        if (g.x < 0 || g.x >= W || g.y + 1 >= H) return false;
        for (const f of this.fires) {
          if (f.hp > 0 && g.x >= f.x && g.x < f.x + f.w && g.y >= f.y - 4 && g.y < f.y + f.h) {
            f.hp--;
            if (f.hp === 0) this.emit('extinguish', f.x + f.w / 2, f.y);
            else if (f.hp % 8 === 0) this.emit('sizzle', g.x, g.y);
            return false;
          }
        }
        const e = this.level.exit;
        if (e && Math.abs(g.x - e.x) < 9 && g.y > e.y - 18 && g.y < e.y) return false; // à porta derrete
        const below = this.at(g.x, g.y + 1);
        if (below === M.WATER) {
          for (let k = 1; k <= 3; k++) if (this.at(g.x, g.y + k) === M.WATER) this.put(g.x, g.y + k, M.ICE);
          if (this.rnd() < 0.15) this.emit('freeze', g.x, g.y);
          return false;
        }
        if (below === M.EMPTY) { g.y++; continue; }
        const s = this.rnd() < 0.5 ? 1 : -1;
        if (this.canRoll(g.x, g.y, s)) { g.x += s; g.y++; continue; }
        if (this.canRoll(g.x, g.y, -s)) { g.x -= s; g.y++; continue; }
        let y = g.y;
        while (y > 0 && this.solid(g.x, y)) y--;
        this.put(g.x, y, M.SNOW);
        return false;
      }
      return true;
    }
    canRoll(x, y, s) {
      if (x + s < 0 || x + s >= W) return false;
      return !this.solid(x + s, y) && this.at(x + s, y + 1) === M.EMPTY ||
        !this.solid(x + s, y) && this.at(x + s, y + 1) === M.WATER;
    }

    /* ---------- duendes ---------- */
    spawn() {
      const d = this.level.door;
      const e = {
        id: this.out, x: d.x, y: d.y, dir: d.dir || 1, state: 'fall', fall: 0, t: 0,
        climb: false, float: !!this.level.immortal, drill: false, fuse: -1, bricks: 0,
      };
      this.elves.push(e);
      this.out++;
      this.emit('spawn', e.x, e.y, { id: e.id });
    }

    canAssign(e, skill) {
      if (!e || !this.tools[skill] && !(skill === 'block' && e.state === 'block')) return false;
      if (e.state === 'exit') return false;
      const free = e.state === 'walk' || e.state === 'build' || e.state === 'bash' || e.state === 'dig' || e.state === 'shrug';
      switch (skill) {
        case 'climb': return !e.climb && e.state !== 'block';
        case 'float': return !e.float && e.state !== 'block';
        case 'block': return e.state === 'block' || free;
        case 'build': return free && e.state !== 'build';
        case 'bash': return free && e.state !== 'bash' && !e.drill;
        case 'dig': return free && e.state !== 'dig';
        case 'bomb': return e.fuse < 0;
      }
      return false;
    }

    assign(e, skill) {
      if (this.over || !this.canAssign(e, skill)) return false;
      if (skill === 'block' && e.state === 'block') { // derreter: volta a ser duende e dá meia-volta
        this.go(e, 'walk'); e.dir = -e.dir;
        this.emit('melt', e.x, e.y);
        return true;
      }
      this.tools[skill]--;
      if (skill === 'climb') e.climb = true;
      else if (skill === 'float') e.float = true;
      else if (skill === 'bomb') e.fuse = FUSE;
      else if (skill === 'bash') { e.drill = true; if (e.state !== 'walk') this.go(e, 'walk'); }
      else { e.drill = false; this.go(e, skill); if (skill === 'build') e.bricks = BRICKS; }
      this.emit('assign', e.x, e.y, { skill, id: e.id });
      return true;
    }

    go(e, state) { e.state = state; e.t = 0; if (state === 'fall') e.fall = 0; }

    lose(e, how) {
      e.gone = true; this.lost++;
      this.emit('lost', e.x, e.y, { how, id: e.id });
    }

    stepElf(e) {
      e.t++;
      if (e.fuse >= 0 && --e.fuse < 0 && e.state !== 'exit') {
        for (let dy = -BLAST; dy <= BLAST; dy++) for (let dx = -BLAST; dx <= BLAST; dx++)
          if (dx * dx + dy * dy <= BLAST * BLAST) this.clear(e.x + dx, e.y - 5 + dy);
        this.emit('boom', e.x, e.y - 5);
        return this.lose(e, 'boom');
      }
      this['do_' + e.state](e);
      if (e.gone || e.state === 'exit') return;

      if (e.y >= H + 12) return this.lose(e, 'void');
      if (this.at(e.x, e.y) === M.WATER) return this.lose(e, 'water');
      for (const f of this.fires)
        if (f.hp > 0 && e.x >= f.x && e.x < f.x + f.w && e.y >= f.y && e.y <= f.y + f.h) return this.lose(e, 'fire');
      const d = this.level.exit;
      if (d && e.state !== 'block' && e.state !== 'fall' && Math.abs(e.x - d.x) <= 3 && e.y <= d.y + 2 && e.y > d.y - 16) this.go(e, 'exit');
    }

    do_walk(e) {
      if (this.solid(e.x, e.y)) { e.y--; return; } // soterrado: trepa pela neve
      if (!this.solid(e.x, e.y + 1)) {
        let k = 1;
        while (k <= STEP_DOWN && !this.solid(e.x, e.y + k + 1)) k++;
        if (k > STEP_DOWN) return this.go(e, 'fall');
        e.y += k;
      }
      for (const b of this.elves) {
        if (b.state === 'block' && !b.gone && b !== e && Math.abs(b.y - e.y) < 13) {
          const gap = (b.x - e.x) * e.dir;
          if (gap > 0 && gap <= 7) { e.dir = -e.dir; return; }
        }
      }
      const nx = e.x + e.dir;
      if (this.solid(nx, e.y)) {
        let k = 1;
        while (k <= STEP_UP && this.solid(nx, e.y - k)) k++;
        if (k <= STEP_UP) { e.x = nx; e.y -= k; return; }
        if (e.drill) { e.drill = false; return this.go(e, 'bash'); }
        if (e.climb) return this.go(e, 'climb');
        e.dir = -e.dir;
        return;
      }
      e.x = nx;
    }

    do_fall(e) {
      const speed = e.float && e.fall > 14 ? 1 : 3;
      for (let i = 0; i < speed; i++) {
        if (this.solid(e.x, e.y + 1)) {
          let soft = 0;
          for (let k = 1; k <= 4; k++) if (this.at(e.x, e.y + k) === M.SNOW) soft++;
          if (e.fall > MAX_FALL && !e.float && soft < 2) return this.lose(e, 'splat');
          if (e.fall > MAX_FALL && soft >= 2) this.emit('puff', e.x, e.y);
          return this.go(e, 'walk');
        }
        e.y++; e.fall++;
        if (this.at(e.x, e.y) === M.WATER) return;
      }
    }

    do_climb(e) {
      const nx = e.x + e.dir;
      if (!this.solid(nx, e.y)) { e.x = nx; return this.go(e, 'walk'); }
      if (this.solid(e.x, e.y - 14) || e.y < 16) { e.dir = -e.dir; e.x += this.solid(e.x + e.dir, e.y) ? 0 : e.dir; return this.go(e, 'fall'); }
      e.y--;
    }

    do_block(e) {
      if (this.solid(e.x, e.y)) { e.y--; return; }
      if (!this.solid(e.x, e.y + 1)) this.go(e, 'fall');
    }

    do_build(e) {
      if (!this.solid(e.x, e.y + 1)) return this.go(e, 'fall');
      if (e.t % BRICK_TICKS) return;
      const nx = e.x + e.dir * 3;
      if (this.solid(nx, e.y - 2)) return this.go(e, 'walk');
      if (this.solid(nx, e.y - 15)) { e.dir = -e.dir; return this.go(e, 'walk'); }
      for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++)
        if (this.at(e.x + e.dir * i, e.y - k) === M.EMPTY) this.put(e.x + e.dir * i, e.y - k, M.CANDY);
      e.x = nx; e.y -= 2; e.bricks--;
      this.emit('brick', e.x, e.y, { left: e.bricks });
      if (e.bricks <= 0) this.go(e, 'shrug');
    }
    do_shrug(e) { if (e.t > 20) this.go(e, 'walk'); }

    do_bash(e) {
      if (!this.solid(e.x, e.y + 1)) {
        let k = 1;
        while (k <= STEP_DOWN && !this.solid(e.x, e.y + k + 1)) k++;
        if (k > STEP_DOWN) return this.go(e, 'fall');
        e.y += k;
      }
      if (e.t % 2) return;
      let found = false;
      for (let i = 1; i <= 9 && !found; i++) for (let k = 0; k < TALL; k++) {
        const m = this.at(e.x + e.dir * i, e.y - k);
        if (m === M.STEEL && i <= 3) { e.dir = -e.dir; this.emit('clang', e.x, e.y); return this.go(e, 'walk'); }
        if (m !== M.EMPTY && m !== M.WATER && m !== M.STEEL && k > 1) { found = true; break; }
      }
      if (!found) return this.go(e, 'walk');
      let dug = 0;
      for (let i = 0; i <= 6; i++) {
        const cut = i > 4 ? (i - 4) * 2 : 0;
        for (let k = cut ? cut - 1 : 0; k < TALL - cut; k++) dug += this.clear(e.x + e.dir * i, e.y - k);
      }
      e.x += e.dir;
      if (dug && e.t % 6 === 0) this.emit('chip', e.x + e.dir * 6, e.y - 6);
    }

    do_dig(e) {
      if (e.t % 3) return;
      for (let i = -5; i <= 5; i++) if (this.at(e.x + i, e.y + 1) === M.STEEL) { this.emit('clang', e.x, e.y); return this.go(e, 'walk'); }
      let dug = 0;
      for (let i = -5; i <= 5; i++) for (let k = -3; k <= 1; k++) dug += this.clear(e.x + i, e.y + k);
      if (!dug) return this.go(e, 'fall');
      e.y++;
      if (e.t % 9 === 0) this.emit('chip', e.x, e.y);
    }

    do_exit(e) {
      if (e.t < 14) return;
      e.gone = true; this.saved++;
      if (this.level.loop) this.total++;
      this.emit('saved', e.x, e.y, { id: e.id, n: this.saved });
    }

    /* ---------- ciclo ---------- */
    step() {
      if (this.over) return;
      if (this.out < this.total && this.t >= 45 && (this.t - 45) % (this.level.every || 45) === 0) this.spawn();
      for (const e of this.elves) if (!e.gone) this.stepElf(e);
      if (this.elves.some(e => e.gone)) this.elves = this.elves.filter(e => !e.gone);
      this.stepSnow();
      this.t++;
      if (this.out >= this.total && !this.elves.length) this.finish();
    }
    finish() { if (!this.over) { this.over = true; this.emit('over', 0, 0); } }

    get stars() {
      const { need, best } = this.level;
      if (this.saved < need) return 0;
      if (this.saved >= best) return 3;
      return this.saved >= Math.ceil((need + best) / 2) ? 2 : 1;
    }

    /* ---------- soluções (testes e «Mostra-me») ----------
     * Passos: { do: ferramenta, id, x?, dir?, state?, t? }  aplica-se quando o duende cumpre a condição
     *         { snow: [de, até], t? | when?: índice, n }     neva n tiques a varrer de…até */
    runScript(steps) {
      if (!this.scriptState) this.scriptState = steps.map(() => ({ done: false, at: -1 }));
      this.pour = null;
      steps.forEach((s, i) => {
        const st = this.scriptState[i];
        if (st.done) return;
        if (s.after !== undefined && !this.scriptState[s.after].done) return;
        if (s.t !== undefined && this.t < s.t) return;
        if (s.wait !== undefined) {
          if (st.at < 0) st.at = this.t;
          if (this.t - st.at < s.wait) return;
        }
        if (s.snow) {
          if (this.pour !== null) return;
          st.k = (st.k || 0) + 1;
          const [a, b] = s.snow, sweep = s.sweep || s.n;
          const p = (st.k % sweep) / sweep;
          this.pour = a + (b - a) * p;
          if (st.k >= s.n) st.done = true;
          return;
        }
        const e = this.elves.find(q => q.id === s.id);
        if (!e) return;
        if (s.dir && e.dir !== s.dir) return;
        if (s.state && e.state !== s.state) return;
        if (s.y !== undefined && Math.abs(e.y - s.y) > 6) return;
        if (s.x !== undefined && (e.dir > 0 ? e.x < s.x : e.x > s.x)) return;
        if (this.assign(e, s.do)) st.done = true;
      });
    }
  }

  root.Engine = { Sim, M, W, H, TPS, SKILLS, FUSE };
})(globalThis);
