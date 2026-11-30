// 固定分组房间（本分支 6 人以上的容量扩展，D010 多组）里，AI 队友不会把整轮拖到倒计时结束：
// 真人全部准备后，剩余的 AI 准备只在 BOT_READY_GRACE_MS 内继续，随后按 prepDeadline 的方式收尾。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PHASE } from '../../shared/constants.js';
import { PlayerState } from '../../server/match/PlayerState.js';
import { BOT_READY_GRACE_MS } from '../../server/match/match/prep.js';
import { makeMatch } from './harness.js';

/** 让每个 AI 自己的 Ready 失败：模拟一轮里跑不完的 AI 准备。 */
function stallAiReady(t) {
  const orig = PlayerState.prototype.setReady;
  PlayerState.prototype.setReady = function setReadyStalled(on) {
    if (on && this.isBot) return { error: 'AI_PREP_NOT_FINISHED' };
    return orig.call(this, on);
  };
  t.after(() => { PlayerState.prototype.setReady = orig; });
}

function readyHuman(m, id) {
  const ps = m.players.get(id);
  if (ps.personalChoice) m.handle(id, { t: 'g.choice', idx: 0, choiceId: ps.personalChoice.id });
  if (!ps.tempEmpty) ps.resolveTemp();
  m.handle(id, { t: 'g.ready', ready: true });
  assert.equal(ps.ready, true, 'the human seat readies');
}

function runUntil(m, pred, maxSteps = 200000) {
  for (let i = 0; i < maxSteps && !pred(); i++) if (!m.sched.runNext()) break;
  return pred();
}

test('多组房间：真人全部准备后 AI 在宽限期内收尾，本轮不再等到倒计时结束', (t) => {
  stallAiReady(t);
  const h = makeMatch({ mode: 'coop', difficulty: 'NORMAL', humans: 1, bots: 5, seed: 21 }).start();
  const m = h.m;
  t.after(() => m.dispose());
  assert.ok(h.drive(() => m.phase === PHASE.PREP && m.round === 1, { ready: false }), 'reaches PREP R1');
  assert.ok(m.poolGroups.length > 1, 'six seats make fixed groups');
  const t0 = m.sched.gameNow();
  readyHuman(m, 'p_0');
  assert.ok(runUntil(m, () => m.phase !== PHASE.PREP), 'the prep ends');
  const waited = m.sched.gameNow() - t0;
  assert.ok(waited <= BOT_READY_GRACE_MS + 2000, `waited ${waited} ms after the humans were ready`);
  for (const ps of m.players.values()) if (ps.isBot) assert.equal(ps.ready, true, `AI ${ps.playerId} was finalized`);
});

test('单组房间（≤5 人）保持原节奏：AI 没准备就等到本轮倒计时', (t) => {
  stallAiReady(t);
  const h = makeMatch({ mode: 'coop', difficulty: 'NORMAL', humans: 2, bots: 1, seed: 22 }).start();
  const m = h.m;
  t.after(() => m.dispose());
  assert.ok(h.drive(() => m.phase === PHASE.PREP && m.round === 1, { ready: false }), 'reaches PREP R1');
  assert.equal(m.poolGroups.length, 1);
  const t0 = m.sched.gameNow();
  readyHuman(m, 'p_0');
  readyHuman(m, 'p_1');
  assert.ok(runUntil(m, () => m.phase !== PHASE.PREP), 'the prep ends');
  assert.ok(m.sched.gameNow() - t0 > BOT_READY_GRACE_MS + 5000, 'no grace in a single-group room');
});

test('纯 AI 房间不提前收尾：仍由本轮倒计时收尾', (t) => {
  stallAiReady(t);
  const h = makeMatch({ mode: 'coop', difficulty: 'NORMAL', humans: 0, bots: 6, seed: 23 }).start();
  const m = h.m;
  t.after(() => m.dispose());
  assert.ok(h.drive(() => m.phase === PHASE.PREP && m.round === 1, { ready: false }), 'reaches PREP R1');
  assert.equal(m.poolGroups.length, 2);
  const t0 = m.sched.gameNow();
  assert.ok(runUntil(m, () => m.phase !== PHASE.PREP), 'the prep ends');
  assert.ok(m.sched.gameNow() - t0 > BOT_READY_GRACE_MS + 5000, 'no grace without a seated human');
  for (const ps of m.players.values()) if (ps.isBot) assert.equal(ps.ready, true, `AI ${ps.playerId} was finalized by the deadline`);
});
