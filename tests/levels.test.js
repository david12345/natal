// Corre com: node --test tests/
// Prova que cada nível tem solução, e que não se resolve sozinho.
const test = require('node:test');
const assert = require('node:assert');
for (const f of ['paint', 'engine', 'levels']) require('../web/js/' + f + '.js');
const { Sim } = globalThis.Engine;

function play(level, script, max = 9000) {
  const sim = new Sim(level), log = [];
  while (!sim.over && sim.t < max) {
    if (script) sim.runScript(script);
    sim.step();
    for (const e of sim.events) if (e.type === 'lost') log.push(`#${e.id} ${e.how} @${e.x},${e.y} t${sim.t}`);
    sim.events.length = 0;
  }
  return { sim, log };
}

globalThis.LEVELS.forEach((level, i) => {
  test(`${i + 1}. ${level.name}`, () => {
    const { sim, log } = play(level, level.sol);
    const where = sim.elves.slice(0, 5).map(e => `#${e.id} ${e.state} ${e.x},${e.y}`).join(' | ');
    assert.equal(sim.saved, level.best, `salvos ${sim.saved}/${level.best}; perdas: ${log.slice(0, 5)}; ficaram: ${where}`);
    assert.ok(sim.over, 'o nível devia terminar');
    assert.equal(play(level, level.sol).sim.t, sim.t, 'a simulação devia ser determinística');
    const idle = play(level, null, 4000).sim;
    assert.ok(idle.saved < level.need, `sem jogar salvam-se ${idle.saved}`);
    console.log(`   ${sim.saved}/${level.total} em ${(sim.t / 30).toFixed(0)} s, neve restante ${sim.snow}/${level.snow}`);
  });
});
