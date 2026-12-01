// The shared bot layout rehearsal run (server/sim/rehearsal.js): the candidate comparison the server and the host's
// browser both use (DESIGN §14). It is pure ESM with no clock of its own — the caller passes the wall-clock slice —, so
// this file covers the scoring order (fewest counted leaks, then most leader damage, then most kills, then the earlier candidate; a boss
// field ranks leader damage less a leak's cost first), the early stop,
// the tick cap, the candidate boundaries a slice stops on and the candidates that cannot be built. The delegation that
// hands one such run to a browser is test/match/rehearsal-delegate.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RehearsalRun, FA_LEAK_SECONDS, rehearsalLeaks } from '../../server/sim/rehearsal.js';

function screenLeaders(layouts, runInSlices = false) {
  const ticks = layouts.map(() => 0), builds = layouts.map(() => 0), errors = [];
  const candidates = layouts.map((layout, index) => () => {
    builds[index]++;
    if (layout.failBuild) throw new Error('build');
    const pp = { killed: 0, bossDamage: 0, leaked: Array.from({ length: layout.leaks || 0 }, () => ({})) };
    return {
      kind: layout.kind || 'boss', finished: false, _perPlayer: { p: pp },
      step() {
        const tick = ++ticks[index];
        if (layout.failAt === tick) throw new Error('step');
        pp.bossDamage = tick <= 4 ? layout.prefix : layout.final;
        this.finished = tick === layout.endAt;
      },
      forceEnd() { this.finished = true; },
      result() { return { perPlayer: { p: pp }, errors: layout.errors || 0 }; },
    };
  });
  const run = new RehearsalRun(candidates, 'p', 12, {
    bossScreen: { ticks: 4, finalists: 2 }, onError: (e, index) => errors.push([e.message, index]),
  });
  let journalTicks = 0;
  while (!run.run(runInSlices ? () => true : null, { note(n) { journalTicks += n; } })) {
    assert.ok(run.screen.best.length <= 2, 'at most two paused contenders in addition to the active battle');
  }
  assert.equal(run.index, layouts.length);
  assert.deepEqual(builds, layouts.map(() => 1), 'each original candidate is built exactly once');
  assert.equal(run.totalTicks, journalTicks);
  assert.equal(run.screen.best.length, 0);
  assert.equal(run.current, null);
  return { ticks, errors, index: run.score.index, completed: run.completed, totalTicks: run.totalTicks };
}

test('leader prefixes rank net damage, keep the original formation, and resume the same battles across slices', () => {
  const layouts = [
    { prefix: 2, final: 500 }, { prefix: 50, final: 100 }, { prefix: 40, final: 90 },
    { prefix: 30, final: 60 }, { prefix: 65, final: 150, leaks: 75, kind: 'hidden' },
  ];
  const result = screenLeaders(layouts);
  assert.deepEqual(result, screenLeaders(layouts, true));
  assert.equal(result.index, 0, 'the original formation gets to show its late damage');
  assert.deepEqual(result.ticks, [12, 12, 12, 4, 4]);
  assert.equal(result.totalTicks, 44);
});

test('uninformative leader prefixes and cutoff ties get full fights, final ties keep original indices', () => {
  const layouts = [
    { prefix: 5, final: 5 }, { prefix: 10, final: 60 }, { prefix: 10, final: 60 },
    { prefix: 20, final: 50 }, { prefix: 10, final: 60 }, { prefix: 0, final: 60 },
  ];
  const result = screenLeaders(layouts, true);
  assert.equal(result.index, 1);
  assert.deepEqual(result.ticks, [12, 12, 12, 12, 12, 12]);
  const late = screenLeaders([0, 1, 2, 3].map(i => ({ prefix: 0, final: i })));
  assert.equal(late.index, 3);
  assert.deepEqual(late.ticks, [12, 12, 12, 12]);
});

test('a screened run always establishes a valid fallback before pruning, and the fallback still ranks by prefix', () => {
  const failures = [
    { prefix: 3, failAt: 6 }, { prefix: 100, final: 500, errors: 1 }, { prefix: 90, failAt: 7 },
    { prefix: 1, final: 75 }, { prefix: 10, final: 10 }, { prefix: 20, final: 15 }, { prefix: 5, final: 2 },
  ];
  const result = screenLeaders(failures, true);
  assert.equal(result.index, 3, 'the strongest completed fallback survives when misleading leaders fail');
  assert.deepEqual(result.ticks, [6, 12, 7, 12, 12, 12, 4]);
  assert.deepEqual(result, screenLeaders(failures));
  const strongDefault = screenLeaders([50, 40, 30, 20].map(n => ({ prefix: n, final: 2 * n })), true);
  assert.deepEqual(strongDefault.ticks, [12, 12, 4, 4], 'a protected top-two prefix does not open an extra slot');
});

test('near-tied terminal boss results use original order even when their prefixes rank in reverse', () => {
  // 0 beats 1 by leak count within tolerance; 2 beats 0 by more than the tolerance.
  // Comparing 0, 2, 1 instead would let 1 displace 2 on leaks.
  const layouts = [0, 1, 2].map(i => ({
    prefix: 10 + i,
    final: (100 + i * 0.75e-6) / (1 - i / FA_LEAK_SECONDS),
    leaks: i,
  }));
  const result = screenLeaders(layouts, true);
  assert.deepEqual(result.ticks, [12, 12, 12]);
  assert.equal(result.index, 2);
  assert.deepEqual(result, screenLeaders(layouts));
});

test('leader screening scores early finishes and isolates build, resumed-step, and errored final results', () => {
  const layouts = [
    { prefix: 10, final: 10, endAt: 3 }, { prefix: 50, final: 100, failAt: 7 }, { failBuild: true },
    { prefix: 20, final: 90, errors: 1 }, { prefix: 0, final: 19, endAt: 9 },
    { prefix: 5, final: 25, kind: 'normal' },
  ];
  const result = screenLeaders(layouts);
  assert.deepEqual(result, screenLeaders(layouts, true));
  assert.equal(result.index, 5);
  assert.equal(result.completed, 2);
  assert.deepEqual(result.ticks, [3, 7, 0, 12, 9, 12]);
  assert.deepEqual(result.errors, [['build', 2], ['step', 1]]);
  const short = screenLeaders([{ prefix: 1, final: 2 }, { prefix: 10, final: 100, errors: 1 }]);
  assert.equal(short.index, 0, 'a batch already within the limit also skips an errored final result');
  assert.deepEqual(short.ticks, [12, 12]);
});

test('invalid leader screen sizes and combinations with adaptive limits are refused', () => {
  for (const bossScreen of [{}, { ticks: 12, finalists: 2 }, { ticks: 0, finalists: 2 },
    { ticks: 2.5, finalists: 2 }, { ticks: 4, finalists: 0 }, { ticks: 4, finalists: 4 }]) {
    assert.throws(() => new RehearsalRun([], 'p', 12, { bossScreen }), RangeError);
  }
  const bossScreen = { ticks: 4, finalists: 2 };
  for (const extra of [{ stage: 1 }, { tickBudget: 40 }]) {
    assert.throws(() => new RehearsalRun([], 'p', 12, { bossScreen, ...extra }), RangeError);
  }
});

test('early-stop checks use live leaks without building provisional reports, with result-only hosts supported', () => {
  let reports = 0;
  const live = { finished: false, _perPlayer: { p: { leaked: [null, { counted: false }, {}, { counted: true }] } },
    result() { reports++; return { perPlayer: { p: { leaked: [{}] } } }; } };
  assert.equal(rehearsalLeaks(live, 'p'), 2);
  assert.equal(reports, 0);
  live.finished = true;
  assert.equal(rehearsalLeaks(live, 'p'), 1, 'finished battles use their final report');
  assert.equal(reports, 1);
  assert.equal(rehearsalLeaks({ result: live.result }, 'p'), 1, 'result-only stand-ins retain compatibility');
  assert.equal(rehearsalLeaks(null, 'p'), 0);
});

test('the shared comparison scores leaks, then kills, then the earlier candidate', () => {
  const res = (n, killed) => ({ perPlayer: { p: { killed, total: 9, leaked: Array.from({ length: n }, () => ({ enemyKey: 'e', counted: true })) } } });
  const battle = (r) => () => ({ finished: true, result: () => r, forceEnd() {}, step() {} });
  const run = new RehearsalRun([battle(res(2, 5)), battle(res(1, 1)), battle(res(1, 1))], 'p', 10);
  run.run();
  assert.equal(run.score.index, 1, 'the fewest leaks win, the earlier candidate wins the tie');
  assert.equal(run.score.leaks, 1);
  const other = new RehearsalRun([battle({ perPlayer: { p: { killed: 1, total: 3, leaked: [{ enemyKey: 'e', counted: false }] } } })], 'p', 10);
  other.run();
  assert.equal(other.score.leaks, 0, 'a leak that does not count is no leak');
  assert.equal(other.score.score, 1);
  // a candidate that cannot be built (the factory returns nothing, like the stand-in the server never scores either) is
  // skipped, not picked
  const skipped = new RehearsalRun([() => null, battle(res(0, 4))], 'p', 10);
  skipped.run();
  assert.equal(skipped.score.index, 1);
  // a candidate is only built when the slice reaches it — the construction is sliced work
  const built = [];
  const stepping = (r) => ({ finished: false, result: () => r, forceEnd() {}, step() {} });
  const factory = (i) => () => { built.push(i); return stepping(res(0, 5 - i)); };
  const lazy = new RehearsalRun([factory(0), factory(1), factory(2)], 'p', 1);
  assert.equal(lazy.run(() => true), false, 'the budget ran out at the first candidate boundary');
  assert.deepEqual(built, [0], 'nothing beyond the stopped slice was built');
  lazy.run();
  assert.deepEqual(built, [0, 1, 2]);
  assert.equal(lazy.score.index, 0, 'the most kills win');
  // a factory that throws is reported and skipped like one that returns nothing
  const errors = [];
  const failing = new RehearsalRun([() => { throw new Error('no battle'); }, battle(res(0, 3))], 'p', 10, { onError: (e, i) => errors.push([e.message, i]) });
  failing.run();
  assert.deepEqual(errors, [['no battle', 0]]);
  assert.equal(failing.score.index, 1);
  // a candidate a slice stops in the middle of keeps its battle: the factory runs once and the second slice scores it
  const built2 = [];
  const across = new RehearsalRun([() => { built2.push(0); return stepping(res(0, 9)); }], 'p', 8);
  assert.equal(across.run(() => true), false, 'the budget stopped the slice after 4 of the 8 ticks');
  assert.equal(across.run(), true);
  assert.deepEqual(built2, [0], 'the candidate was built once, not once per slice');
  assert.equal(across.score.leaks, 0, 'the candidate was scored by the slice that finished it');
  assert.equal(across.score.score, 9);
});

test('leader damage breaks a leak tie, and one counted leak still beats any leader damage', () => {
  const res = (leaks, killed, bossDamage) => ({ perPlayer: { p: { killed, bossDamage, total: 9, leaked: Array.from({ length: leaks }, () => ({ enemyKey: 'e', counted: true })) } } });
  const battle = (r) => () => ({ finished: true, result: () => r, forceEnd() {}, step() {} });
  const run = new RehearsalRun([battle(res(0, 9, 10)), battle(res(0, 1, 50)), battle(res(1, 99, 1e7))], 'p', 10);
  run.run();
  assert.equal(run.score.index, 1, 'same leaks: more leader damage wins, even with fewer kills');
  assert.equal(run.score.boss, 50);
  assert.equal(run.score.leaks, 0);
  assert.equal(run.score.score, 1 - 0.01, 'the stored score stays the old leaks/kills/position number');
  const leaks = new RehearsalRun([battle(res(0, 1, 10)), battle(res(1, 1, 1e9))], 'p', 10);
  leaks.run();
  assert.equal(leaks.score.index, 0, 'one counted leak loses to a clean layout');
  assert.equal(leaks.score.score, 1);
});

test('§37.61: a boss field ranks leader damage less a leak\'s cost first and stops no candidate early', () => {
  const res = (leaks, bossDamage) => ({ perPlayer: { p: { killed: 0, bossDamage, total: 9, leaked: Array.from({ length: leaks }, () => ({ enemyKey: 'e', counted: true })) } } });
  const field = (r, kind = 'boss') => () => ({ kind, finished: true, result: () => r, forceEnd() {}, step() {} });
  assert.equal(FA_LEAK_SECONDS, 150);
  // value = leader damage × (1 − leaks / 150): 1.0M clean < 1.5M with a leak (1.49M) > 1.8M with 30 leaks (1.44M)
  const run = new RehearsalRun([field(res(0, 1e6)), field(res(1, 1.5e6)), field(res(30, 1.8e6))], 'p', 10);
  run.run();
  assert.equal(run.score.index, 1, 'a leak costs a second of the fight, not the whole ranking');
  assert.equal(run.score.leaks, 1);
  // an equal value falls back to the usual order: the clean one wins
  const tie = new RehearsalRun([field(res(1, 1.5e6)), field(res(0, 1.49e6), 'hidden')], 'p', 10);
  tie.run();
  assert.equal(tie.score.index, 1, 'the Hidden Core counts as a boss field; a tie keeps the fewest leaks');
  // a normal field keeps one counted leak above any leader damage
  const normal = new RehearsalRun([field(res(0, 1e6), 'normal'), field(res(1, 1.5e6), 'normal')], 'p', 10);
  normal.run();
  assert.equal(normal.score.index, 0);
  // no early stop on a boss field: a running candidate with more leaks than the best is stepped to the cap and scored
  const running = (r, kind) => () => ({ kind, finished: false, result: () => r, forceEnd() {}, step() {} });
  const boss = new RehearsalRun([field(res(0, 1e6)), running(res(5, 2e6), 'boss')], 'p', 128);
  boss.run();
  assert.equal(boss.score.index, 1, 'scored at the cap and the better value');
  const stop = new RehearsalRun([field(res(0, 1e6), 'normal'), running(res(5, 2e6), 'normal')], 'p', 128);
  stop.run();
  assert.equal(stop.score.index, 0, 'a normal field still stops a candidate that leaks more');
});

test('a candidate the slice never steps cannot run the whole list past the caller\'s budget', () => {
  const res = (n, killed) => ({ perPlayer: { p: { killed, total: 9, leaked: Array.from({ length: n }, () => ({ enemyKey: 'e', counted: true })) } } });
  const battle = (r) => () => ({ finished: true, result: () => r, forceEnd() {}, step() {} });
  // three candidates that end without a single tick (finished on arrival): no tick, but each one is consumed work, so
  // the budget is asked at the candidate boundary all the same
  let checks = 0;
  const done = new RehearsalRun([battle(res(0, 3)), battle(res(0, 2)), battle(res(0, 1))], 'p', 10);
  assert.equal(done.run(() => { checks++; return true; }), false, 'the slice stops at the first candidate boundary');
  assert.equal(checks, 1, 'the budget was consulted once, though not one tick was stepped');
  assert.equal(done.score.index, 0, 'the candidate the slice did consume counts');
  assert.equal(done.run(() => false), true);
  // the same for candidates that cannot be built at all (nothing, or a factory that threw): they are skipped, the slice
  // still ends on the budget instead of building the rest of the list
  const errors = [];
  let checks2 = 0;
  const unbuilt = new RehearsalRun([() => null, () => { throw new Error('no battle'); }, battle(res(1, 1))], 'p', 10, { onError: (e, i) => errors.push(i) });
  assert.equal(unbuilt.run(() => { checks2++; return true; }), false);
  assert.equal(checks2, 1);
  assert.deepEqual(errors, [], 'nothing of the third candidate ran yet');
  assert.equal(unbuilt.run(() => false), true);
  assert.deepEqual(errors, [1]);
  assert.equal(unbuilt.score.index, 2);
});
