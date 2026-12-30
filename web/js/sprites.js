/* Nevadinhos — píxel-art, toda desenhada em código. */
(function (root) {
  'use strict';
  const PAL = {
    k: '#1b1430', w: '#ffffff', W: '#d5e6f7', s: '#ffcf9f', S: '#eaa878', g: '#2fa85a', G: '#1f7d45', b: '#5a3324', y: '#ffd44d', Y: '#d99a1f',
    r: '#e8293f', R: '#a81a34', o: '#ff8a2b', c: '#a9e4fb', C: '#63b5e0', n: '#8a5a3a', N: '#63402a', m: '#9aa8c4', M: '#5d6b8c', p: '#f598b4', d: '#3a2c58',
  };
  const HATS = [['#e8293f', '#a81a34'], ['#ff8a2b', '#c25a12'], ['#8d5cf0', '#5f38b8'], ['#2f9be8', '#1b69ad'], ['#f0579a', '#b52f6d']];

  const BODY = [
    '...hhh....',
    '..hhhhh...',
    '.whhhhhh..',
    '.wwwwwwww.',
    '...ssskS..',
    '..Sssssss.',
    '...ssss...',
    '..gggggg..',
    '..GgggggS.',
    '..GyyyyG..',
    '..gggggg..',
  ];
  const LEGS = [
    ['..gg..gg..', '..gg...gg.', '..bbb..bbb'],
    ['...ggggg..', '...gg.gg..', '...bbbbbb.'],
    ['...gggg...', '....ggg...', '....bbbb..'],
    ['...ggggg..', '..gg..gg..', '..bbb.bbb.'],
  ];
  const ARMS_UP = [...BODY]; ARMS_UP[4] = 'S..ssskS.S'; ARMS_UP[5] = 'g.Sssssssg'; ARMS_UP[6] = 'gg.ssss.gg'; ARMS_UP[7] = '.gggggggg.';

  const SNOWMAN = [
    '....hhh.....',
    '...hhhhh....',
    '..whhhhhh...',
    '..wwwwwwww..',
    '...wwwwkw...',
    '..wwwwwwooo.',
    '...wwwwwW...',
    '..rrrrrrrr..',
    '.wwwwwwrrW..',
    'wwwwwkwrrWW.',
    'wwwwwwwwwWW.',
    'wwwwwkwwwWW.',
    'wwwwwwwwwWW.',
    '.wwwwwwwWW..',
  ];

  const ICONS = {
    climb: ['....mmmmm...', '..mmm..nmmm.', '.mm...nn..mm', '.m....nn...m', '.....nn.....', '.....nn.....', '....nn......', '....nn......', '...nn.......', '...nn.......', '..rr........', '..rr........'],
    float: ['.....y......', '...rrwwr....', '..rrrwwrrr..', '.wrrrwwrrrw.', 'wwrrrwwrrrww', 'w.r..ww..r.w', '.....n......', '.....n......', '.....n......', '.....n..n...', '.....n..n...', '......nn....'],
    block: ['....rrr.....', '...rrrrr....', '..wwwwwww...', '...wkwkw....', '...wwoow....', '..gggggggg..', '.wwwwwggww..', '.wwwkwggww..', '.wwwwwwwwW..', '.wwwkwwwWW..', '.wwwwwwwWW..', '..wwwwwWW...'],
    build: ['.........rrw', '.........wrr', '.........rrw', '......rwwrww', '......wrrwrr', '......rrwrrw', '...rwwrrwwrr', '...wrrwwrrww', '...rrwrrwrrw', 'wrrwwrrwwrrw', 'rrwwrrwwrrww', 'wwrrwwrrwwrr'],
    bash: ['............', '.rrrrrr.....', '.rrrrrrmm...', '.rRRRRrmmm..', '.rrrrrrmMmm.', '.rrrrrrmmMmm', '.RRRRRRmMmm.', '...rR..mmm..', '...rR..mm...', '...rR.......', '..rrRR......', '..RRRR......'],
    dig: ['....SSSS....', '....S..S....', '....SSSS....', '.....SS.....', '.....SS.....', '.....SS.....', '..mmmSSmmm..', '..mmmmmmmM..', '..mmmmmmmM..', '..mmmmmmMM..', '...mmmmMM...', '.....mM.....'],
    bomb: ['.......o.y..', '......n.oy..', '..yy.n.yy...', '.y..yy..y...', '..yyyyyy....', '.rrrryyrrrr.', '.RRRRYYRRRR.', '.rrrryyrrrr.', '.yyyyyyyyyy.', '.rrrryyrrrr.', '.rrrryyrrrr.', '.RRRRYYRRRR.'],
    snow: ['....www.....', '..wwwwwww...', '.wwwwwwwwww.', 'wwwwwwwwwwww', 'wWWwwwWWWwwW', '.WWWWWWWWWW.', '............', '.w...w...w..', '...w...w....', '.w...w...w..', '...w...w...w', '.w...w...w..'],
  };

  const cache = new Map();
  function make(rows, map) {
    const c = document.createElement('canvas');
    c.width = Math.max(...rows.map(r => r.length)); c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((ch, x) => { const f = map && map[ch] || PAL[ch]; if (f) { g.fillStyle = f; g.fillRect(x, y, 1, 1); } }));
    return c;
  }
  function flip(c) {
    const f = document.createElement('canvas'); f.width = c.width; f.height = c.height;
    const g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f;
  }
  function get(key, rows, hat, dir) {
    const id = key + hat + dir;
    if (!cache.has(id)) { const [h, H] = HATS[hat]; const c = make(rows, { h, H }); cache.set(id, dir < 0 ? flip(c) : c); }
    return cache.get(id);
  }

  root.Sprites = {
    PAL, HATS, ICONS, make,
    elf: (frame, id, dir, up) => get((up ? 'u' : 'e') + frame, [...(up ? ARMS_UP : BODY), ...LEGS[frame]], id % HATS.length, dir),
    snowman: (id, dir) => get('snowman', SNOWMAN, id % HATS.length, dir),
    icon: name => { const id = 'i' + name; if (!cache.has(id)) cache.set(id, make(ICONS[name])); return cache.get(id); },
  };
})(globalThis);
