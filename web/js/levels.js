/* Nevadinhos — níveis.
 * need: duendes para passar · best: máximo comprovado pela solução (3 estrelas).
 * sol: solução executável, validada em tests/levels.test.js e usada pelo botão «Mostra-me». */
(function (root) {
  'use strict';
  const S = 2; // aço

  const FONT = {
    N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'], A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], I: ['#', '#', '#', '#', '#', '#', '#'],
    H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  };

  root.MENU_LEVEL = {
    theme: 'monte', logo: true, total: 9, every: 70, need: 0, best: 0, immortal: true, loop: true, snow: 1e9,
    door: { x: 30, y: 14 }, exit: { x: 396, y: 178, hidden: true },
    draw(p) {
      p.rect(0, 179, 480, 21);
      let x = 16;
      for (const c of 'NEVADINHOS') { p.text(FONT[c], x, 58, 5); x += FONT[c][0].length * 5 + 5; }
    },
  };

  root.LEVELS = [
    {
      name: 'Olha que neva!', theme: 'monte', tune: 'jingle',
      hint: 'Escolhe a nuvem e arrasta o dedo por cima do buraco. A neve empilha-se a sério, e os duendes sobem por ela.',
      total: 8, need: 5, best: 8, every: 40, snow: 1800, tools: {},
      door: { x: 60, y: 90 }, exit: { x: 420, y: 139 },
      draw(p) { p.rect(0, 140, 480, 60); p.rect(210, 140, 40, 28, 0); p.rect(200, 168, 60, 8, S); },
      sol: [{ t: 60, snow: [218, 242], n: 220, sweep: 40 }],
    },
    {
      name: 'Pás ao trabalho', theme: 'monte', tune: 'deck',
      hint: 'Este planalto não tem saída a andar. Dá a pá a um duende e os outros seguem-no pelo buraco.',
      total: 10, need: 7, best: 10, every: 35, snow: 0, tools: { dig: 3 },
      door: { x: 150, y: 58 }, exit: { x: 60, y: 159 },
      draw(p) { p.rect(0, 160, 480, 40); p.rect(100, 100, 260, 20); p.rect(100, 60, 12, 60, S); p.rect(348, 60, 12, 60, S); p.poly([[400, 160], [440, 120], [480, 110], [480, 160]]); },
      sol: [{ do: 'dig', id: 0, x: 250 }],
    },
    {
      name: 'Rabanadas pelo caminho', theme: 'doce', tune: 'wish',
      hint: 'A broca abre túneis na horizontal. Dá-a a qualquer duende: ele guarda-a até bater numa parede. O metal não se fura.',
      total: 10, need: 7, best: 10, every: 35, snow: 0, tools: { bash: 2 },
      door: { x: 60, y: 90 }, exit: { x: 430, y: 139 },
      draw(p) { p.rect(0, 140, 480, 60); p.poly([[180, 140], [186, 70], [226, 60], [240, 140]]); p.poly([[296, 140], [300, 84], [340, 84], [352, 140]]); p.rect(300, 60, 40, 24, S); },
      sol: [{ do: 'bash', id: 0, x: 100 }, { do: 'bash', id: 0, x: 255, after: 0 }],
    },
    {
      name: 'Boneco de serviço', theme: 'monte', tune: 'deck',
      hint: 'Um boneco de neve manda toda a gente para trás. No fim, toca-lhe outra vez com a mesma ferramenta para o derreter.',
      total: 10, need: 8, best: 10, every: 40, snow: 0, tools: { block: 1 },
      door: { x: 240, y: 70 }, exit: { x: 50, y: 129 },
      draw(p) { p.rect(0, 130, 370, 70); p.rect(370, 180, 110, 20); p.poly([[110, 130], [130, 122], [150, 130]]); p.rect(440, 110, 40, 90); },
      waters: [{ x: 370, y: 136, w: 70, h: 44 }],
      sol: [{ do: 'block', id: 0, x: 330 }, { do: 'block', id: 0, state: 'block', t: 560 }],
    },
    {
      name: 'Aterragem fofinha', theme: 'monte', tune: 'silent',
      hint: 'Dali abaixo é queda a mais. Mas quem cai em neve fofa levanta-se a rir.',
      total: 10, need: 7, best: 10, every: 40, snow: 700, tools: {},
      door: { x: 40, y: 40 }, exit: { x: 430, y: 169 },
      draw(p) { p.rect(0, 170, 480, 30); p.poly([[0, 70], [170, 70], [176, 90], [168, 200], [0, 200]]); p.poly([[330, 170], [360, 158], [390, 170]]); },
      sol: [{ t: 0, snow: [178, 186], n: 80, sweep: 20 }],
    },
    {
      name: 'Escada de bengala', theme: 'doce', tune: 'jingle',
      hint: 'Uma escada de bengalas doces avança 42 passos e sobe 28. Enquanto constróis, põe um boneco a segurar os outros.',
      total: 10, need: 7, best: 10, every: 45, snow: 0, tools: { build: 3, block: 1 },
      door: { x: 50, y: 100 }, exit: { x: 430, y: 105 },
      draw(p) { p.rect(0, 150, 170, 50); p.rect(170, 180, 310, 20); p.rect(205, 128, 95, 72); p.rect(332, 106, 148, 94); p.rect(170, 172, 35, 8, S); p.rect(300, 172, 32, 8, S); },
      waters: [{ x: 170, y: 162, w: 35, h: 10 }, { x: 300, y: 150, w: 32, h: 22 }],
      sol: [{ do: 'build', id: 0, x: 166 }, { do: 'build', id: 0, x: 293, after: 0 }, { do: 'block', id: 1, x: 130 }, { do: 'block', id: 1, state: 'block', after: 1, wait: 150 }],
    },
    {
      name: 'Lago dos patins', theme: 'monte', tune: 'silent',
      hint: 'Neve em água gelada faz gelo. Passa a nuvem de uma margem à outra, sem deixar falhas.',
      total: 12, need: 8, best: 12, every: 40, snow: 700, tools: { bash: 1 },
      door: { x: 40, y: 80 }, exit: { x: 440, y: 129 },
      draw(p) { p.rect(0, 130, 480, 70); p.rect(130, 130, 200, 44, 0); p.rect(214, 130, 24, 70); p.poly([[356, 130], [362, 84], [392, 84], [398, 130]]); },
      waters: [{ x: 130, y: 134, w: 84, h: 40 }, { x: 238, y: 134, w: 92, h: 40 }],
      sol: [{ t: 0, snow: [126, 334], n: 95, sweep: 95 }, { do: 'bash', id: 0, x: 60 }],
    },
    {
      name: 'O Pai Natal entra por aqui', theme: 'casa', tune: 'bells',
      hint: 'A lareira está acesa e o telhado tapa a neve. Se ao menos houvesse uma chaminé…',
      total: 12, need: 8, best: 12, every: 40, snow: 600, tools: {},
      door: { x: 40, y: 110 }, exit: { x: 430, y: 159 },
      rooms: [[184, 112, 142, 48]],
      fires: [{ x: 238, y: 148, w: 28, h: 12, hp: 160 }],
      draw(p) {
        p.rect(0, 160, 480, 40); p.rect(170, 100, 170, 12); p.poly([[158, 102], [230, 72], [274, 72], [352, 102]]);
        p.rect(236, 44, 32, 60); p.rect(243, 44, 18, 68, 0); p.rect(174, 112, 10, 22); p.rect(326, 112, 10, 22);
      },
      sol: [{ t: 0, snow: [250, 254], n: 60, sweep: 20 }],
    },
    {
      name: 'Neve dentro de casa', theme: 'casa', tune: 'wish',
      hint: 'Lá em baixo há um fosso, e a neve só entra se alguém fizer um buraco no telhado. Mesmo por cima, de preferência.',
      total: 12, need: 8, best: 12, every: 45, snow: 1500, tools: { dig: 1 },
      door: { x: 40, y: 36 }, exit: { x: 420, y: 107 }, rooms: [[12, 84, 456, 24]],
      draw(p) {
        p.rect(0, 70, 480, 14); p.rect(0, 84, 12, 116); p.rect(468, 30, 12, 170, S);
        p.rect(0, 108, 480, 92); p.rect(200, 108, 44, 24, 0); p.rect(190, 132, 64, 8, S); p.rect(190, 108, 10, 32, S); p.rect(244, 108, 10, 32, S);
      },
      sol: [{ do: 'dig', id: 0, x: 222 }, { t: 290, snow: [218, 226], n: 200, sweep: 20 }],
    },
    {
      name: 'Muralha de bolo-rei', theme: 'doce', tune: 'bells',
      hint: 'Piolets para subir, chapéu-de-chuva para descer. Os dois ficam com o duende para sempre.',
      total: 6, need: 4, best: 6, every: 80, snow: 0, tools: { climb: 6, float: 6 },
      door: { x: 50, y: 110 }, exit: { x: 430, y: 159 },
      draw(p) { p.rect(0, 160, 480, 40); p.rect(200, 66, 90, 100); p.rect(200, 110, 90, 24, S); p.rect(190, 160, 110, 8, S); p.poly([[290, 160], [290, 150], [330, 160]]); },
      sol: [0, 1, 2, 3, 4, 5].flatMap(id => [{ do: 'climb', id, x: 60 }, { do: 'float', id, x: 70 }]),
    },
    {
      name: 'Casinha de gengibre', theme: 'doce', tune: 'deck',
      hint: 'Pá, broca e um colchão de neve, por esta ordem. Repara onde acaba o telhado.',
      total: 14, need: 9, best: 14, every: 40, snow: 600, tools: { dig: 1, bash: 1 },
      door: { x: 60, y: 20 }, exit: { x: 60, y: 183 }, rooms: [[10, 64, 330, 36], [10, 114, 344, 70]],
      draw(p) {
        p.rect(0, 0, 10, 200, S); p.rect(10, 50, 330, 14); p.rect(330, 26, 10, 38, S);
        p.rect(10, 100, 350, 14); p.rect(250, 64, 34, 36); p.rect(0, 184, 480, 16); p.rect(420, 60, 60, 140);
        p.rect(24, 114, 8, 40); p.rect(100, 114, 8, 40);
      },
      sol: [{ do: 'dig', id: 0, x: 150 }, { do: 'bash', id: 0, state: 'walk', y: 99, after: 0 }, { t: 0, snow: [361, 369], n: 80, sweep: 20 }],
    },
    {
      name: 'A Grande Noite', theme: 'monte', tune: 'jingle',
      hint: 'O trenó parte à meia-noite. Usa tudo o que aprendeste, e não deixes ninguém para trás.',
      total: 20, need: 13, best: 20, every: 32, snow: 1100, tools: { block: 1, build: 2, bash: 2, dig: 1 },
      door: { x: 30, y: 60 }, exit: { x: 452, y: 77, sleigh: true },
      rooms: [[376, 46, 52, 32]],
      fires: [{ x: 392, y: 66, w: 22, h: 12, hp: 120 }],
      draw(p) {
        p.rect(0, 100, 302, 100); p.rect(110, 100, 66, 40, 0); p.poly([[214, 100], [222, 44], [250, 40], [262, 100]]);
        p.rect(334, 78, 146, 122); p.rect(372, 36, 60, 10); p.rect(396, 20, 4, 16); p.rect(408, 20, 4, 16); p.rect(396, 16, 16, 30, 0);
        p.rect(390, 18, 6, 28); p.rect(412, 18, 6, 28);
      },
      waters: [{ x: 110, y: 104, w: 66, h: 36 }],
      sol: [
        { t: 0, snow: [106, 180], n: 40, sweep: 40 },
        { t: 45, snow: [404, 404], n: 60 },
        { do: 'bash', id: 0, x: 60 },
        { do: 'block', id: 1, x: 190 },
        { do: 'build', id: 0, x: 299 },
        { do: 'block', id: 1, state: 'block', after: 4, wait: 200 },
      ],
    },
  ];
})(globalThis);
