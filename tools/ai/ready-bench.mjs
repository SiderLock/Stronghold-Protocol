// Run with --version act3autochess@V3_1 for the lobby default. Only PREP runs on a real clock.
// The six connected human seats vote Ready immediately. The fourteen bots play their real strategy.
import { toolVersion } from '../versions/runtime.mjs';
import { makeMatch } from '../../test/match/harness.js';
import { getData } from '../../server/data.js';
import { FreezeScheduler } from '../../server/match/freezeScheduler.js';
import { RealScheduler } from '../../server/match/scheduler.js';
import { createWorkQueue } from '../../server/match/workQueue.js';

async function measure(seed) {
  const h = makeMatch({ data: getData(), version: toolVersion, humans: 6, bots: 14, difficulty: 'NORMAL',
    seed, botRehearsal: 3, botSliceMs: 8, captureFrames: false });
  const { m } = h;
  const virtual = m.sched;
  const enter = m.enterPrep.bind(m), end = m.endPrep.bind(m);
  const rounds = [];
  let real, readyAt, cpuAt, finishPrep;
  m.enterPrep = () => {
    real = new FreezeScheduler(new RealScheduler({ workQueue: createWorkQueue() }), { ownsSource: true });
    m.sched = real;
    enter();
  };
  m.endPrep = () => {
    const readyMs = performance.now() - readyAt, used = process.cpuUsage(cpuAt);
    const bots = m.alivePlayers().filter(p => p.isBot);
    rounds.push({ round: m.round, readyMs, cpuMs: (used.user + used.system) / 1000,
      deployedSeats: bots.filter(p => p.deployCount > 0).length,
      buys: bots.reduce((sum, p) => sum + p.round.buys, 0), perfect: 0, leaks: 0 });
    real.dispose();
    m.sched = virtual;
    end();
    finishPrep();
  };
  try {
    m.start();
    for (let round = 1; round <= 3; round++) {
      const done = new Promise(resolve => { finishPrep = resolve; });
      if (!h.drive(() => m.phase === 'PREP' && m.round === round, { ready: false })) throw Error('prep did not start');
      for (const p of m.humans()) {
        p.autoPickCommands();
        if (p.personalChoice) m.handle(p.playerId, { t: 'g.choice', idx: 0, choiceId: p.personalChoice.id });
        if (!p.tempEmpty) p.resolveTemp();
        const reply = m.handle(p.playerId, { t: 'g.ready', ready: true });
        if (!reply.ok) throw Error(`human ready failed: ${JSON.stringify(reply)}`);
      }
      readyAt = performance.now();
      cpuAt = process.cpuUsage();
      let timer;
      try {
        const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(Error('prep timed out')), 12000); });
        await Promise.race([done, timeout]);
      } finally { clearTimeout(timer); }
      if (!h.drive(() => m.phase === 'SETTLE' || m.round !== round || h.ended, { ready: false })) throw Error('settlement missing');
      const row = rounds.at(-1);
      for (const p of m.order.filter(p => p.isBot)) {
        const result = m.lastResults.get(p.playerId);
        if (!result) throw Error(`missing R${round} result for ${p.playerId}`);
        if (result.perfect) row.perfect++;
        row.leaks += (result.leaked || []).filter(leak => leak.counted !== false).length;
      }
    }
    if (m.errorCount || m.simErrors) throw Error(`match errors: ${m.errorCount}, battle errors: ${m.simErrors}`);
    return { version: toolVersion, seed, rounds };
  } finally {
    real?.dispose();
    m.sched = virtual;
    m.dispose();
  }
}

for (const seed of [21, 27, 38]) console.log(JSON.stringify(await measure(seed)));
