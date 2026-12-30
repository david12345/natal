/* Nevadinhos — música e efeitos sintetizados. Não há ficheiros de som.
 * As canções são tradicionais, em domínio público. A orquestra cresce com os duendes salvos. */
(function (root) {
  'use strict';
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 440 * 2 ** ((NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
  const parse = s => s.trim().split(/\s+/).filter(t => t !== '|').map(t => { const [n, d] = t.split(':'); return { n, d: +(d || 1) }; });
  const CH = { C: ['C3', 'E4', 'G4'], G: ['G2', 'D4', 'B4'], F: ['F2', 'F4', 'A4'], D: ['D3', 'F#4', 'A4'], Am: ['A2', 'E4', 'C5'], Dm: ['D3', 'F4', 'A4'], Em: ['E3', 'E4', 'B4'], E: ['E2', 'G#4', 'B4'], A: ['A2', 'E4', 'C#5'] };

  const TUNES = {
    jingle: { bpm: 176, beats: 4, chords: 'C C C C F C D G C C C C F C G C',
      mel: 'E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4 | F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5 | E5 D5 D5 E5 | D5:2 G5:2 | E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4 | F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5 | G5 G5 F5 D5 | C5:4' },
    deck: { bpm: 152, beats: 4, chords: 'C C G C C C G C G C G G C C F C',
      mel: 'G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2 | G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2 | D5:1.5 E5:.5 F5 D5 | E5:1.5 F5:.5 G5 D5 | E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6 | B5 A5 G5:2 | G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 | E5 D5 C5:2' },
    wish: { bpm: 168, beats: 3, chords: 'C F D G E Am F G',
      mel: 'C5 C5:.5 D5:.5 C5:.5 B4:.5 | A4 A4 A4 | D5 D5:.5 E5:.5 D5:.5 C5:.5 | B4 G4 G4 | E5 E5:.5 F5:.5 E5:.5 D5:.5 | C5 A4 G4:.5 G4:.5 | A4 D5 B4 | C5:3' },
    silent: { bpm: 104, beats: 3, soft: true, chords: 'C C C C G G C C F C C C F C C C G G C C C G C C',
      mel: 'G4:1.5 A4:.5 G4 | E4:3 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | B4:3 | C5:2 C5 | G4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | F5:1.5 D5:.5 B4 | C5:3 | E5:3 | C5 G4 E4 | G4:1.5 F4:.5 D4 | C4:3 | C4:3' },
    bells: { bpm: 190, beats: 3, chords: 'Am Am Em Em F F E E Am Am Em Em Dm Dm E E',
      mel: 'C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4 | E5 D5:.5 E5:.5 C5 | E5 D5:.5 E5:.5 C5 | E5 D5:.5 E5:.5 B4 | E5 D5:.5 E5:.5 B4 | A5 A5:.5 G5:.5 F5:.5 E5:.5 | A5 A5:.5 G5:.5 F5:.5 E5:.5 | B4 C5:.5 D5:.5 E5 | B4 C5:.5 D5:.5 E5 | F5 E5:.5 F5:.5 D5 | F5 E5:.5 F5:.5 D5 | E5 D5:.5 E5:.5 B4 | G#4 B4 E5' },
  };
  for (const t of Object.values(TUNES)) { t.notes = parse(t.mel); t.ch = t.chords.split(' '); }

  let ac, master, music, sfx, noiseBuf, pourGain, tune = null, layer = 0, timer = null;
  let nextBeat = 0, beat = 0, noteIx = 0, noteBeat = 0;
  let on = true;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    ac.resume().catch(() => {});
    master = ac.createGain(); master.gain.value = on ? .8 : 0;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    music = ac.createGain(); music.gain.value = .5; music.connect(master);
    sfx = ac.createGain(); sfx.gain.value = .75; sfx.connect(master);
    // eco suave, para soar a caixinha de música numa noite fria
    const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();
    dl.delayTime.value = .27; fb.gain.value = .32; wet.gain.value = .28;
    music.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter();
    n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .5;
    pourGain = ac.createGain(); pourGain.gain.value = 0; n.connect(f); f.connect(pourGain); pourGain.connect(sfx); n.start();
    timer = setInterval(schedule, 60);
    if (tune) restart();
  }
  function tone(out, f, t, dur, vol, type = 'sine', to) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(out, t, dur, vol, fr, type = 'highpass') {
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = noiseBuf; f.type = type; f.frequency.value = fr;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * .5, dur + .05);
  }
  function restart() { beat = 0; noteIx = 0; noteBeat = 0; nextBeat = ac.currentTime + .12; }

  function schedule() {
    if (!tune || !ac || ac.state !== 'running') return;
    const spb = 60 / tune.bpm;
    if (nextBeat < ac.currentTime - .5) nextBeat = ac.currentTime + .05; // o separador esteve a dormir
    while (nextBeat < ac.currentTime + .2) {
      const t = nextBeat, inBar = beat % tune.beats, ch = CH[tune.ch[Math.floor(beat / tune.beats) % tune.ch.length]];
      while (noteBeat < beat + 1 - 1e-6) {
        const n = tune.notes[noteIx], at = t + (noteBeat - beat) * spb, f = freq(n.n);
        tone(music, f, at, Math.max(.5, n.d * spb * 1.5), .26);          // caixinha de música: sempre
        tone(music, f * 4, at, .16, .05);
        if (layer >= 3) tone(music, f / 2, at, n.d * spb * .95, .07, 'triangle');
        noteBeat += n.d; noteIx = (noteIx + 1) % tune.notes.length;
      }
      if (layer >= 1) {
        if (inBar === 0) tone(music, freq(ch[0]), t, spb * 1.7, .24, 'triangle');
        else if (!tune.soft || layer >= 2) for (const c of ch.slice(1)) tone(music, freq(c), t, spb * .7, .06, 'triangle');
      }
      if (layer >= 2) { hiss(music, t, .09, .07, 7500); hiss(music, t + spb / 2, .05, .035, 8500); }
      beat++; nextBeat += spb;
      if (beat % (tune.beats * tune.ch.length) === 0) { noteIx = 0; noteBeat = beat; }
    }
  }

  const FX = {
    spawn: t => tone(sfx, 500 + Math.random() * 240, t, .13, .1, 'triangle', 900),
    assign: t => { tone(sfx, 620, t, .08, .16, 'square', 760); tone(sfx, 930, t + .07, .12, .14, 'square', 1100); },
    saved: (t, e) => { const s = [0, 2, 4, 7, 9][(e.n - 1) % 5] + 12 * Math.min(2, Math.floor((e.n - 1) / 5)); const f = 523.25 * 2 ** (s / 12); tone(sfx, f, t, .6, .25); tone(sfx, f * 2, t + .06, .5, .12); tone(sfx, f * 3, t + .12, .4, .06); },
    lost: (t, e) => e.how === 'water' ? (hiss(sfx, t, .35, .3, 900, 'lowpass'), tone(sfx, 420, t, .3, .14, 'sine', 130)) : e.how === 'boom' ? 0 : tone(sfx, 520, t, .4, .16, 'triangle', 120),
    boom: t => { hiss(sfx, t, .6, .7, 700, 'lowpass'); tone(sfx, 150, t, .5, .5, 'sine', 38); },
    brick: (t, e) => tone(sfx, 440 * 2 ** ((14 - e.left) / 12), t, .07, e.left < 3 ? .2 : .1, 'square'),
    chip: t => hiss(sfx, t, .06, .16, 1500, 'bandpass'),
    clang: t => { tone(sfx, 1250, t, .3, .12, 'square', 1200); tone(sfx, 1830, t, .25, .08, 'square'); },
    freeze: t => tone(sfx, 1700 + Math.random() * 1400, t, .22, .06),
    sizzle: t => hiss(sfx, t, .18, .12, 4500),
    extinguish: t => { hiss(sfx, t, .9, .35, 3000); tone(sfx, 660, t + .1, .5, .15); tone(sfx, 990, t + .22, .6, .15); },
    puff: t => hiss(sfx, t, .16, .2, 1000, 'lowpass'),
    melt: t => tone(sfx, 900, t, .3, .15, 'sine', 420),
    click: t => tone(sfx, 760, t, .06, .14, 'square'),
    star: (t, e) => { const f = [659, 784, 1047][e.i]; tone(sfx, f, t, .8, .3); tone(sfx, f * 2, t, .6, .12); },
    fail: t => [392, 370, 349, 262].forEach((f, i) => tone(sfx, f, t + i * .2, .35, .16, 'triangle')),
    firework: t => { hiss(sfx, t, .7, .13, 1800, 'bandpass'); tone(sfx, 1900, t, .4, .03, 'sine', 700); },
  };

  root.Sound = {
    init,
    get on() { return on; },
    set on(v) { on = v; if (master) master.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .05); },
    play(name, layers = 0) { layer = layers; if (tune === TUNES[name]) return; tune = TUNES[name] || null; if (ac) restart(); },
    layers(n) { layer = n; },
    pour(v) { if (ac) pourGain.gain.setTargetAtTime(v ? .1 : 0, ac.currentTime, .06); },
    fx(type, e = {}) { if (ac && ac.state === 'running' && FX[type]) FX[type](ac.currentTime, e); },
    suspend() { if (ac) ac.suspend().catch(() => {}); },
    resume() { if (ac) ac.resume().catch(() => {}); },
  };
})(globalThis);
