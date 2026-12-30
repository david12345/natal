/* Nevadinhos — ciclo de jogo, interface e progresso. */
(function (root) {
  'use strict';
  const { Sim, TPS, W } = root.Engine, { LEVELS, MENU_LEVEL, BAUBLES, BULBS, Sprites, Sound, View } = root;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('game'), view = new View(canvas);

  const TOOLS = {
    snow: ['Neve', 'Arrasta no cenário para nevar'], dig: ['Pá', 'Cava para baixo'], bash: ['Broca', 'Fura na horizontal'], build: ['Escada', 'Constrói uma escada'],
    block: ['Boneco', 'Trava os outros. Toca outra vez para derreter'], climb: ['Piolets', 'Trepa paredes'], float: ['Chapéu', 'Desce devagar'], bomb: ['Petardo', 'Rebenta o terreno'],
  };
  const FIRST = ['Tó', 'Zé', 'Quim', 'Nela', 'Xana', 'Lena', 'Chico', 'Bia', 'Tina', 'Guida', 'Nando', 'Lili', 'Beto'];
  const LAST = ['Rabanada', 'Filhós', 'Azevia', 'Pinhão', 'Sonho', 'Bolo-Rei', 'Aletria', 'Canela', 'Broinha', 'Coscorão', 'Passas', 'Noz'];
  const nameOf = id => { const n = id * 5 + G.level * 7; return FIRST[n % FIRST.length] + ' ' + LAST[(n * 3 + id) % LAST.length]; };
  const GOODBYE = { splat: 'viu estrelas', water: 'foi dar um mergulho', fire: 'chamuscou o rabo', boom: 'foi de férias às Caraíbas', void: 'caiu no mapa ao lado' };

  /* ---------- progresso (só neste dispositivo) ---------- */
  const KEY = 'nevadinhos.v1';
  const store = { stars: Array(12).fill(0), sound: true };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { store.sound = s.sound !== false; (s.stars || []).slice(0, 12).forEach((n, i) => { store.stars[i] = Math.max(0, Math.min(3, n | 0)); }); } } catch (e) { /* sem armazenamento: joga-se na mesma */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* idem */ } };
  const reached = () => { let m = -1; store.stars.forEach((s, i) => { if (s) m = i; }); return Math.min(11, m + 2); };  // dois níveis de avanço
  const nextLevel = () => { const i = store.stars.indexOf(0); return i < 0 ? -1 : i; };

  const G = { mode: 'menu', level: 0, sim: null, tool: null, paused: false, fast: false, demo: false, hover: null, pressing: false, target: null, card: false, warned: {} };

  /* ---------- ecrã ---------- */
  function resize() {
    const w = innerWidth, h = innerHeight, turn = h > w && w < 700;       // telemóvel ao alto: roda-se o palco
    const sw = turn ? h : w, sh = turn ? w : h;
    stage.classList.toggle('turn', turn);
    stage.style.width = sw + 'px'; stage.style.height = sh + 'px';
    stage.classList.toggle('short', sh < 480);
    const menu = G.mode === 'menu';
    view.resize(sw, sh, menu ? 0 : 26, menu ? 0 : $('bar').offsetHeight);
    layoutMenu();
  }
  function layoutMenu() {
    if (G.mode !== 'menu') return;
    const p = view.toScreen(16, 101);
    $('home').style.left = p.x + 'px'; $('home').style.top = p.y + 'px'; $('home').style.width = 285 * view.scale + 'px';
    BAUBLES.forEach((b, i) => {
      const el = $('tree').children[i], q = view.toScreen(b.x + .5, b.y + .5), s = 28 * view.scale;
      el.style.cssText = `left:${q.x - s / 2}px;top:${q.y - s / 2}px;width:${s}px;height:${s}px;font-size:${10.5 * view.scale}px`;
    });
  }

  /* ---------- menu ---------- */
  const menuUi = { menu: true, progress: store.stars, cloud: null };
  function openMenu() {
    G.mode = 'menu'; G.demo = false; G.paused = false; G.card = false; G.pressing = false;
    stage.dataset.mode = 'menu'; closeCard();
    G.sim = new Sim(MENU_LEVEL); view.parts = []; view.labels = [];
    // deixa nevar sobre o título antes de o mostrar
    for (let i = 0; i < 330; i++) { G.sim.pour = 14 + (i * 37 % 282); G.sim.step(); }
    G.sim.pour = null; for (let i = 0; i < 60; i++) G.sim.step();
    G.sim.events.length = 0;
    menuUi.unlocked = reached(); menuUi.next = nextLevel(); menuUi.party = store.stars.every(s => s > 0);
    LEVELS.forEach((l, i) => {
      const el = $('tree').children[i], open = i <= menuUi.unlocked;
      el.disabled = !open; el.setAttribute('aria-label', `Nível ${i + 1}: ${l.name}${open ? `, ${store.stars[i]} de 3 estrelas` : ', bloqueado'}`);
    });
    const n = nextLevel();
    $('play').textContent = n < 0 ? 'Jogar outra vez' : store.stars.some(s => s) ? `Continuar: nível ${n + 1}` : 'Jogar';
    const now = new Date(), y = now.getFullYear(), today = new Date(y, now.getMonth(), now.getDate());
    let xmas = new Date(y, 11, 25); if (today > xmas) xmas = new Date(y + 1, 11, 25);
    const days = Math.round((xmas - today) / 864e5);
    $('count').textContent = menuUi.party ? 'Todos em casa. Feliz Natal!' : days === 0 ? 'É hoje. Feliz Natal!' : days === 1 ? 'Falta 1 dia para o Natal' : `Faltam ${days} dias para o Natal`;
    Sound.play('silent', 1); Sound.pour(false);
    resize();
  }

  /* ---------- nível ---------- */
  function start(i, demo) {
    const L = LEVELS[i];
    Object.assign(G, { mode: 'play', level: i, demo: !!demo, paused: false, fast: false, pressing: false, target: null, hover: null, warned: {} });
    G.sim = new Sim(L); view.parts = []; view.labels = [];
    stage.dataset.mode = 'play'; stage.classList.toggle('demo', G.demo);
    $('title').textContent = `${i + 1}. ${L.name}`;
    buildBar(L); buildBulbs(L); refresh(); resize();
    Sound.play(L.tune, 0); Sound.pour(false);
    if (demo) { closeCard(); toast('Demonstração. Repara no que acontece e quando.'); }
    else card({
      title: L.name, santa: true, text: L.hint, note: `Salva ${L.need} de ${L.total} duendes.`,
      buttons: [['Começar', closeCard, 'main'], ['Árvore', openMenu]],
    });
  }
  function buildBar(L) {
    const list = Object.keys(TOOLS).filter(k => k === 'snow' ? L.snow : L.tools[k]);
    $('tools').replaceChildren(...list.map((k, i) => {
      const b = document.createElement('button'); b.className = 'tool'; b.dataset.tool = k; b.title = `${TOOLS[k][1]} (tecla ${i + 1})`;
      const ic = document.createElement('canvas'), src = Sprites.icon(k); ic.width = src.width; ic.height = src.height; ic.getContext('2d').drawImage(src, 0, 0);
      const n = document.createElement('b'), t = document.createElement('span'); t.textContent = TOOLS[k][0];
      b.append(ic, t, n); b.onclick = () => { Sound.fx('click'); pick(k); };
      return b;
    }));
    pick(list[0], true);
  }
  function buildBulbs(L) {
    $('bulbs').replaceChildren(...Array.from({ length: L.total }, (_, i) => {
      const s = document.createElement('i'); s.style.setProperty('--c', BULBS[i % 5]); if (i === L.need - 1) s.className = 'need'; return s;
    }));
  }
  function pick(k, quiet) {
    G.tool = k;
    for (const b of $('tools').children) b.setAttribute('aria-pressed', b.dataset.tool === k);
    if (!quiet) toast(TOOLS[k][1] + '.');
  }
  function refresh() {
    const s = G.sim, L = s.level;
    for (const b of $('tools').children) {
      const k = b.dataset.tool, n = k === 'snow' ? Math.ceil(s.snow / L.snow * 100) : s.tools[k];
      const txt = k === 'snow' ? n + '%' : String(n);
      if (b.lastChild.textContent !== txt) { b.lastChild.textContent = txt; b.classList.toggle('empty', !n); }
    }
    [...$('bulbs').children].forEach((el, i) => el.classList.toggle('on', i < s.saved));
    $('score').textContent = `${s.saved} de ${s.total}`;
    $('score').classList.toggle('ok', s.saved >= L.need);
    $('finish').hidden = !(s.saved >= L.need) || G.demo || s.over;
    $('pause').setAttribute('aria-pressed', G.paused); $('fast').setAttribute('aria-pressed', G.fast);
  }

  function events() {
    const s = G.sim, menu = G.mode === 'menu';
    for (const e of s.events) {
      if (menu) { if (e.type === 'saved') view.burst(e.x, e.y - 8, 6, BULBS, .8); continue; }
      Sound.fx(e.type, e);
      switch (e.type) {
        case 'spawn': view.burst(e.x, e.y - 8, 5, ['#ffd44d', '#fff'], .6, 18); break;
        case 'assign': view.label(e.x, e.y - 24, nameOf(e.id), '#ffe9a8'); break;
        case 'saved':
          view.burst(e.x, e.y - 10, 16, BULBS, 1.3); buzz(12);
          Sound.layers(1 + Math.floor(s.saved / s.total * 2.99));
          if (s.saved === s.level.need) toast('Já chegam! Quantos mais, mais estrelas.');
          break;
        case 'lost':
          view.label(e.x, Math.min(e.y, 190) - 20, `${nameOf(e.id)} ${GOODBYE[e.how]}`, '#ffb3bd');
          view.burst(e.x, Math.min(e.y, 196) - 4, 18, e.how === 'water' ? ['#7cc7f0', '#e2f7ff'] : e.how === 'fire' ? ['#ff8a2b', '#555'] : ['#ffd44d', '#fff'], 1.2); buzz(40);
          break;
        case 'boom': view.burst(e.x, e.y, 90, ['#ff8a2b', '#ffd44d', '#e8293f', '#fff', '#5ce08a'], 3, 45); buzz(80); break;
        case 'chip': view.burst(e.x, e.y, 4, ['#cb8a4b', '#7f6ba6', '#fff'], .9, 16); break;
        case 'clang': view.burst(e.x, e.y - 6, 8, ['#fff', '#ffd44d'], 1.4, 14); view.label(e.x, e.y - 22, 'Metal não se fura!', '#c3cee2'); break;
        case 'freeze': view.burst(e.x, e.y, 3, ['#d8f6ff', '#fff'], .5, 14, .01); break;
        case 'sizzle': view.burst(e.x, e.y - 4, 3, ['rgba(230,235,255,.6)'], .5, 26, -.01); break;
        case 'extinguish': view.burst(e.x, e.y, 26, ['rgba(230,235,255,.7)', '#a9e4fb'], 1, 45, -.015); view.label(e.x, e.y - 24, 'Lareira apagada!', '#a9e4fb'); break;
        case 'puff': view.burst(e.x, e.y, 14, ['#fff', '#e3f1fd'], 1.1, 22); break;
        case 'melt': view.burst(e.x, e.y - 6, 14, ['#fff', '#a9e4fb'], .9, 22); break;
        case 'brick': view.burst(e.x, e.y, 2, ['#fff', '#f2344b'], .5, 10); break;
      }
    }
    s.events.length = 0;
  }
  function advise() {
    const s = G.sim, L = s.level, w = G.warned;
    if (G.demo || s.over) return;
    if (!w.few && s.saved + s.elves.length + s.total - s.out < L.need) { w.few = 1; toast('Já não chegam para passar. Abre o menu para recomeçar.'); }
    if (s.out >= s.total && s.elves.length && s.elves.every(e => e.state === 'block')) {
      w.still = (w.still || 0) + 1; if (w.still === 60) toast('Falta derreter o boneco de neve: toca-lhe com a ferramenta Boneco.');
    }
  }
  const buzz = ms => { try { if (navigator.vibrate && store.sound) navigator.vibrate(ms); } catch (e) { /* sem vibração */ } };

  /* ---------- fim do nível ---------- */
  function finished() {
    const s = G.sim, L = s.level, i = G.level, stars = s.stars, last = i === LEVELS.length - 1;
    Sound.pour(false);
    if (G.demo) return card({ title: 'Agora és tu', text: 'Foi uma maneira de o fazer. Há outras.', buttons: [['Tentar', () => start(i), 'main'], ['Árvore', openMenu]] });
    const finale = stars > 0 && !store.stars.every(x => x > 0);
    if (stars > store.stars[i]) { store.stars[i] = stars; save(); }
    const complete = finale && store.stars.every(x => x > 0);
    if (!stars) {
      Sound.fx('fail');
      return card({ title: s.saved ? 'Quase!' : 'Ora bolas', text: `Chegaram ${s.saved} e eram precisos ${L.need}.`, buttons: [['Tentar de novo', () => start(i), 'main'], ['Mostra-me', () => start(i, true)], ['Árvore', openMenu]] });
    }
    card({
      title: complete ? 'Feliz Natal!' : stars === 3 ? 'Todos em casa!' : 'Bom trabalho!', stars, santa: complete,
      text: complete ? 'A árvore está toda acesa e o trenó já pode partir. Vai espreitar o céu.' : last ? 'O trenó já vai no ar com eles a bordo.' : `Chegaram ${s.saved} de ${L.total}, e acendeste mais um pedaço da árvore.`,
      buttons: complete || last ? [['Ver a árvore', openMenu, 'main'], ['Repetir', () => start(i)]] : [['Nível seguinte', () => start(i + 1), 'main'], ['Repetir', () => start(i)], ['Árvore', openMenu]],
    });
    for (let k = 0; k < stars; k++) setTimeout(() => Sound.fx('star', { i: k }), 250 + k * 260);
  }

  /* ---------- cartões ---------- */
  function card({ title, text, note, stars, santa, buttons, esc }) {
    G.card = true; G.pressing = false; G.esc = esc || null; Sound.pour(false);
    $('cardTitle').textContent = title; $('cardText').textContent = text || ''; $('cardText').hidden = !text;
    $('cardNote').textContent = note || ''; $('cardNote').hidden = !note; $('santa').toggleAttribute('hidden', !santa); // num SVG a propriedade .hidden não chega ao atributo
    $('toast').classList.remove('show');
    $('stars').hidden = stars === undefined;
    [...$('stars').children].forEach((el, i) => el.classList.toggle('on', i < stars));
    $('cardButtons').replaceChildren(...buttons.map(([label, fn, cls]) => { const b = document.createElement('button'); b.textContent = label; b.className = 'btn ' + (cls || ''); b.onclick = () => { Sound.init(); Sound.fx('click'); fn(); }; return b; }));
    $('cover').hidden = false; $('cardButtons').firstChild.focus({ preventScroll: true });
  }
  function closeCard() { G.card = false; $('cover').hidden = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  function openPause() {
    if (G.mode !== 'play' || G.card) return;
    const i = G.level;
    card({ title: 'Pausa', text: LEVELS[i].hint, esc: closeCard, buttons: [['Continuar', closeCard, 'main'], ['Recomeçar', () => start(i)], ['Mostra-me', () => start(i, true)], [store.sound ? 'Som: ligado' : 'Som: desligado', () => { toggleSound(); closeCard(); openPause(); }], ['Árvore', openMenu]] });
  }
  function openHelp() {
    card({ title: 'Como se joga', esc: closeCard, text: 'Os duendes só sabem andar em frente. Escolhe uma ferramenta em baixo e toca num duende para lha dar. Com a nuvem é diferente: arrasta no céu e neva a sério. A neve enche buracos, amortece quedas, congela lagos e apaga lareiras. Mas não atravessa telhados.', buttons: [['Percebido', closeCard, 'main']] });
  }
  function toggleSound() { store.sound = !store.sound; Sound.init(); Sound.on = store.sound; save(); soundLabel(); }
  const soundLabel = () => { $('sound').textContent = store.sound ? 'Som: ligado' : 'Som: desligado'; };
  let toastT = 0;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }

  /* ---------- dedo, rato e teclado ---------- */
  const wpos = e => view.toWorld(e.offsetX, e.offsetY); // offsetX já respeita a rotação do palco
  function seek(p, r) {
    if (!p || G.mode !== 'play' || G.demo || G.tool === 'snow' || G.card) return null;
    let best = null, bd = r * r;
    for (const e of G.sim.elves) {
      if (!G.sim.canAssign(e, G.tool)) continue;
      const d = (e.x - p.x) ** 2 + (e.y - 7 - p.y) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  const reach = () => Math.max(14, 30 / view.scale);
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    Sound.init(); if (G.card || G.demo) return;
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro já largado */ }
    G.hover = wpos(e); G.pressing = true; G.touch = e.pointerType !== 'mouse';
  });
  canvas.addEventListener('pointermove', e => { G.hover = wpos(e); G.touch = e.pointerType !== 'mouse'; });
  canvas.addEventListener('pointerup', e => {
    if (!G.pressing) return;
    G.hover = wpos(e); G.pressing = false;
    if (G.mode === 'play' && G.tool !== 'snow' && !G.card) {
      const t = seek(G.hover, reach());
      if (t) { G.sim.assign(t, G.tool); events(); refresh(); }
      else if (!G.sim.tools[G.tool]) toast(`Já não há: ${TOOLS[G.tool][0].toLowerCase()}.`);
      else view.burst(G.hover.x, G.hover.y, 6, ['#fff', '#8d86c9'], .7, 14);
    }
    if (G.touch) G.hover = null;
  });
  canvas.addEventListener('pointercancel', () => { G.pressing = false; G.hover = null; });
  canvas.addEventListener('pointerleave', () => { if (!G.pressing) G.hover = null; });
  document.addEventListener('contextmenu', e => e.preventDefault());

  function back() {
    if (!$('cover').hidden) { if (G.esc) G.esc(); else if (G.mode === 'play') openMenu(); return true; }
    if (G.mode === 'play') { openPause(); return true; }
    return false;
  }
  root.androidBack = back; // botão «voltar» do Android
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { back(); return; }
    if (G.mode !== 'play' || G.card || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), b = $('tools').children[+k - 1];
    if (b) b.click();
    else if (k === ' ' || k === 'p') { e.preventDefault(); $('pause').click(); }
    else if (k === 'f') $('fast').click();
    else if (k === 'r') start(G.level, G.demo);
  });
  const ui = (id, fn) => { $(id).onclick = () => { Sound.init(); Sound.fx('click'); fn(); $(id).blur(); }; };
  ui('pause', () => { G.paused = !G.paused; refresh(); if (G.paused) toast('Tempo parado. Podes dar ferramentas na mesma.'); });
  ui('fast', () => { G.fast = !G.fast; refresh(); });
  ui('menuBtn', () => { if (G.demo) start(G.level); else openPause(); });
  ui('finish', () => G.sim.finish());
  ui('play', () => start(Math.max(0, nextLevel())));
  ui('sound', toggleSound); ui('help', openHelp);
  LEVELS.forEach((l, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.title = l.name; b.onclick = () => { Sound.init(); Sound.fx('click'); start(i); }; $('tree').append(b); });

  const hide = () => { G.pressing = false; Sound.pour(false); Sound.suspend(); if (G.mode === 'play' && !G.card && !G.demo) openPause(); };
  document.addEventListener('visibilitychange', () => document.hidden ? hide() : Sound.resume());
  addEventListener('resize', resize);

  /* ---------- ciclo ---------- */
  function tick() {
    const s = G.sim, menu = G.mode === 'menu';
    if (s.over) return;
    if (G.demo) { s.runScript(s.level.sol); if (s.pour !== null) G.hover = { x: s.pour, y: 0 }; }
    else s.pour = G.pressing && G.hover && (menu || G.tool === 'snow') ? Math.max(0, Math.min(W - 1, G.hover.x)) : null;
    s.step(); events();
    if (menu) {
      // a neve do menu vai derretendo, para o título nunca desaparecer
      for (let i = 0; i < 3; i++) { const x = Math.random() * W | 0; for (let y = 0; y < 200; y++) { const m = s.at(x, y); if (m) { if (m === 3 && s.at(x, y + 7) === 3) s.clear(x, y); break; } } }
    } else { refresh(); advise(); if (s.over) finished(); }
  }
  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const run = G.mode === 'menu' ? !G.card : !G.card && !G.paused;
    if (run) {
      acc += dt * TPS * (G.fast && G.mode === 'play' ? 3 : 1);
      while (acc >= 1) { acc--; tick(); if (G.card) { acc = 0; break; } }
    }
    const s = G.sim, menu = G.mode === 'menu', snowing = G.tool === 'snow' || G.demo;
    const u = menu ? menuUi : { tool: G.tool };
    u.cloud = G.card ? null : menu ? (G.pressing && G.hover ? G.hover.x : null)
      : G.demo ? (s.pour) : snowing && s.level.snow ? (G.hover ? G.hover.x : null) : null;
    u.target = !menu && G.hover && (G.pressing || !G.touch) ? seek(G.hover, reach()) : null;
    canvas.style.cursor = snowing && !menu ? 'none' : 'default';
    Sound.pour(run && s.pour !== null && s.snow > 0);
    view.draw(s, u);
  }

  Sound.on = store.sound; soundLabel();
  root.Nevadinhos = { G, start, openMenu, view }; // para testes
  openMenu();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})(globalThis);
