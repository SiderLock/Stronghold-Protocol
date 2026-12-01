// server/match/match/prep.js — Match methods: the PREP phase — its start (deferred item merges, onPrepStart), the AI
// seats' sliced preps (scheduleBotPrep: economy + layout, rehearsal, Ready), Ready and the deadline, and its end
// (onPrepEnd, PlayerState.endPrep, then COMBAT or the Final Assault / Hidden Core).
// Installed on Match.prototype by server/match/Match.js (a method container: never instantiated; `this` is the match).

import { PHASE } from '../../../shared/constants.js';
import { testSlice } from '../testTrace.js';
import { DELAYS } from './common.js';
import { beginCommandPrep } from '../bandCommands.js';

/**
 * §37.72 [ASSUMED] Wall-clock ms the built-in bot's prep may still need once an external plan seat's decision ends (its
 * plan arrives or its budget runs out): server/match/externalAI.js keeps this much of a timed prep out of the plan's
 * budget (planReserveMs, never more than half of what is left). Measured in the round-62 coop4 终极 botbench (480
 * matches, about 9 busy threads; handoff/round65 diag coop-timing §4): 1.5 × the p99 of the four seats' summed prep wall
 * time — four plans can land together and then share one event loop — is at most 3.9 s in R1–R5, 8.0 s in R6–R8, 10.7 s
 * in R9–R13, 35.4 s at the Final Assault prep and 23.7 s at the Hidden Core prep. `rounds` lists [last round, ms] (a
 * later normal round takes the last entry), `boss` / `hidden` are gd.bossRound / gd.hiddenRound, `choice` a band, 机变
 * or offer decision (a weighted draw or the window's default, far below a millisecond; the second keeps the pick ahead
 * of the turn timer). Revisit when the prep gets heavier (§37.47 doubled the rehearsal candidates).
 */
export const BOT_PREP_RESERVE_MS = Object.freeze({
  rounds: Object.freeze([Object.freeze([5, 5000]), Object.freeze([8, 9000]), Object.freeze([13, 12000])]),
  boss: 36000,
  hidden: 24000,
  choice: 1000,
});

/**
 * 固定分组房间（本分支 6 人以上的容量扩展）里，真人全部准备后留给 AI 完成本轮准备的时间。这些房间常坐十几个
 * AI 队友，AI 的准备按 8 ms 分片、带整场预演，跑完才 Ready；真人早早点完准备也要陪整轮等到倒计时结束。超过
 * 这段宽限就按 prepDeadline 的收尾方式替剩下的 AI 收尾（自动选指令 / 个人选择、清掉到期临时整备区、置 Ready），
 * 本轮随即开始。纯 AI 局、全员托管的局和 ≤5 人的单组房间不在这里处理，保持原来的准备节奏（golden 全在单组）。
 */
export const BOT_READY_GRACE_MS = 1500;

const seatedHuman = ps => ps.connected && !ps.botControlled;

export class MatchPrep {
  enterPrep() {
    this.cancel(this._botReadyGrace);
    this._botReadyGrace = null;
    this.phase = PHASE.PREP;
    this.sp = null;
    const alive = this.alivePlayers();
    for (const ps of alive) {
      ps.ready = false;
      beginCommandPrep(ps);
      // Items gained as the previous prep ended waited unmerged (acquireItem deferMerge), including a fusion
      // component. Merge them now, before this prep's onPrepStart grants and before the player acts — not in
      // endPrep, which runs in the same prep that granted them and would take an equipped copy off for the fight
      // about to start. releaseDeferred is this call only: a scroll's equipDirect must still see the mark.
      ps.checkItemMerges({ releaseDeferred: true });
      ps.recompute();
      try {
        this.dispatch(ps, 'onPrepStart', { round: this.round });
      } finally {
        delete ps.tempLayers;
      }
      ps.recompute();
    }
    // solo / single-human matches: untimed (soloUntimed); co-op: the round's prepTime
    const secs = this.soloUntimed ? null : this.gd.prepTime(this.round);
    this.setDeadline(secs, () => this.prepDeadline());
    let i = 0;
    for (const ps of alive) if (ps.botControlled) this.scheduleBotPrep(ps, i++);
    this.markPublic();
    this.maybeEndPrep();
  }

  /**
   * The bot plays a prep in three stages, every one in slices of ≤ botSliceMs wall-clock ms (one scheduler callback
   * each, so other rooms' battles and every player's requests keep flowing): economy + the default layout
   * (bot.js botPrepBeginSteps — shop decisions and layout planning, 50–120 ms late in a 4-bot match), the layout
   * rehearsal (whole simulated battles, 0.2–1 s of CPU per bot late in a match), then botPrepEndSteps (the rehearsed
   * layout, temp, Ready). The step generators run the same actions in the same order as the one-shot routine (same
   * rng draws, same decisions); in virtual time (botSliceMs unbounded) each stage runs at once. The prep ending first
   * (deadline) or a newer schedule for the seat drops the job (a step never leaves a transient board behind).
   * A rehearsal offered to the host's browser (botRehearsalDelegate, DESIGN §14 — AI teammates only) is not stepped
   * here: the job stays `pending` until MatchRehearsal accepts the host's pick (`done`, the layout ready to apply) or
   * takes it over, and only a takeover runs `job.run` — the server's slices, never a second simulation of what the host
   * already ran; a pick accepted before this driver subscribed to the job is applied just the same (`job.done`). Either
   * outcome is applied once the generator that offered the task has finished — it still places the default layout after
   * the delegation — which is why the continuation is installed here and not with the frame.
   */
  scheduleBotPrep(ps, i = 0) {
    const round = this.round;
    this.cancel(ps._botPrepStart);
    const token = (ps._botPrepToken = (ps._botPrepToken || 0) + 1);
    this.cancelSeatRehearsal(ps.playerId);
    const valid = () => this.phase === PHASE.PREP && this.round === round && ps.alive && !ps.ready && ps.botControlled && ps._botPrepToken === token;
    const bounded = Number.isFinite(this.botSliceMs);
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    // Test replay ignores the wall clock and stops after the journalled step count (testSlice).
    const sliceCtl = testSlice(this);
    /** Step a generator until done or the slice budget is used; `then(value)` once it is done (null on an error). */
    const drive = (gen, label, then) => {
      const t0 = now();
      let r = null;
      try {
        do {
          r = gen.next();
          if (!r || typeof r.done !== 'boolean') throw new TypeError('Bot prep hooks must return a synchronous iterator');
          if (sliceCtl) sliceCtl.note(1);
        } while (!r.done && !(sliceCtl ? sliceCtl.wall(now() - t0, this.botSliceMs) : (bounded && now() - t0 >= this.botSliceMs))); // loop-cap: generator and the bot time slice
      } catch (e) {
        this.reportError(`bot ${ps.playerId}${label}`, e);
        then(null);
        return;
      }
      if (r.done) { then(r.value); return; }
      this.later(0, () => { if (valid()) drive(gen, label, then); }, { work: 'bot' });
    };
    const ready = () => {
      if (!ps.ready) {
        ps.autoPickCommands();
        this.autoPickPersonalChoice(ps, 'random');
        ps.resolveTemp();
        ps.setReady(true);
      }
    };
    const end = (job) => {
      let gen = null;
      try { gen = this.botFor(ps).prepEnd(this, ps, job); } catch (e) { this.reportError(`bot ${ps.playerId}`, e); }
      if (!gen) { ready(); return; }
      drive(gen, '', ready);
    };
    /** The layout the finished job chose is applied in a callback of its own (bounded slices end one stage per call). */
    const finish = (job) => {
      if (bounded) this.later(0, () => { if (valid()) end(job); }, { work: 'bot' });
      else end(job);
    };
    /** The rehearsal's slices, once the job simulates locally (nobody answered, or the server took it over). */
    const runJob = (job) => {
      // The baseline layout is already on the board. Under the grouped-room Ready deadline,
      // leave the computation slots to seats that still need to shop or deploy.
      if (this._botReadyGrace) { finish(null); return; }
      if (this.rehearsalPool && !sliceCtl && !job.limits?.tickBudget && !job.workerTried) {
        job.workerTried = true;
        const task = this.rehearsalPool.submit({ inputs: job.inputs, cap: job.cap, limits: job.limits,
          playerId: ps.playerId, content: this.battleContent, rules: this.rules });
        if (task) {
          const release = () => this._workerRehearsals.get(ps.playerId) === cancelPreview
            && this._workerRehearsals.delete(ps.playerId);
          const cancelPreview = (resumePrep = false) => {
            if (!release()) return;
            task.cancel();
            if (resumePrep) {
              // Re-check the Ready grace in the next prep slice. A human can un-ready in between,
              // in which case this same seat resumes its existing job without shopping again.
              this.later(0, () => {
                if (!valid()) return;
                if (this._botReadyGrace) end(null);
                else { job.workerTried = false; runJob(job); }
              }, { work: 'bot' });
            }
          };
          this._workerRehearsals.set(ps.playerId, cancelPreview);
          task.promise.then((index) => {
            if (!release() || !valid()) return;
            this.later(0, () => {
              if (!valid()) return;
              job.best = job.plans[index] || job.best;
              job.done = true;
              finish(job);
            }, { work: 'bot' });
          }, (error) => {
            if (!release() || !valid()) return;
            this.log.warn?.(`[match ${this.roomCode}] bot rehearsal fallback: ${error.message}`);
            this.later(0, () => { if (valid()) runJob(job); }, { work: 'bot' });
          });
          return;
        }
      }
      const slice = () => {
        if (!valid()) return;
        if (this._botReadyGrace) { finish(null); return; }
        let done = true;
        try { done = job.run(this.botSliceMs, sliceCtl); } catch (e) { this.reportError(`bot ${ps.playerId} rehearsal`, e); }
        if (done) finish(job);
        else this.later(0, slice, { work: 'bot' });
      };
      // bounded slices start in a callback of their own (the economy + default layout above already used this one)
      if (bounded) this.later(0, slice, { work: 'bot' });
      else slice();
    };
    const begin = () => {
      if (!valid()) return;
      let gen;
      try { gen = this.botFor(ps).prepBegin(this, ps, { delegate: this.botRehearsalDelegate, pooled: !!this.simPool }); }
      catch (e) { this.reportError(`bot ${ps.playerId}`, e); end(null); return; }
      drive(gen, '', (job) => {
        if (!job) { end(null); return; }
        // A job is finished when it has nothing left to simulate: the server's own run over the candidates, or — with a
        // delegated one — the host's pick, which MatchRehearsal accepts as soon as it arrives, possibly while the
        // generator above was still placing the default layout (its `done` is already true here). Either way the layout
        // is ready: it is applied, never simulated again, and a later local run cannot overwrite the accepted pick.
        if (job.done) { finish(job); return; }
        // delegated and unanswered: MatchRehearsal calls back here — `done`, the pick already in `job.best`, nothing
        // left to simulate — or after the server took the job over, whose own slices follow; never once the prep ended.
        // The continuation is installed here rather than when the frame went out: the generator that offered the task
        // still places the default layout after the delegation returns (`applyPlanSteps`), so an outcome applied earlier
        // would set the seat Ready and drop those steps — an answer that arrived in the meantime is the `done` above.
        if (job.pending) {
          job.onSettled = () => {
            if (!valid()) return;
            if (job.done) finish(job);
            else { job.takeOver(); runJob(job); }
          };
          return;
        }
        runJob(job);
      });
    };
    const delay = this._botReadyGrace ? 0 : this.scaled(DELAYS.BOT_ACTION + i * DELAYS.BOT_STAGGER);
    ps._botPrepStart = this.later(delay, () => {
      ps._botPrepStart = null;
      if (!valid()) return;
      if (this.botFor(ps).decide?.(this, ps, { kind: 'prep', valid, complete: () => ps.ready,
        fallback: () => this.later(0, begin, { work: 'bot' }) })) return;
      begin();
    }, { work: 'bot' });
  }

  onReadyChanged() {
    this.markPublic();
    this.maybeEndPrep();
  }

  maybeEndPrep() {
    if (this.emergencyFrozen) return;
    if (this.phase !== PHASE.PREP) return;
    const alive = this.alivePlayers();
    if (!alive.length) return;
    if (alive.every((p) => p.ready)) { this.queuePrepEnd(); return; }
    // 固定分组房间：真人全部准备后，不再让整轮等 AI 的分片预演走完倒计时。给 AI 一小段宽限，然后按 prepDeadline
    // 的收尾方式结束本轮。只有真正的多组对局（6 人以上）且至少有一名未托管的真人在座时才这样；纯 AI 局、全员
    // 托管的局和官方 golden 覆盖的单组房间保持原节奏。
    if ((this.poolGroups?.length || 0) < 2) return;
    const humans = alive.filter(seatedHuman);
    if (!humans.length || !humans.every((p) => p.ready)) {
      this.cancel(this._botReadyGrace);
      this._botReadyGrace = null;
      return;
    }
    if (this._botReadyGrace) return;
    const round = this.round;
    this._botReadyGrace = this.later(BOT_READY_GRACE_MS, () => {
      this._botReadyGrace = null;
      if (this.phase !== PHASE.PREP || this.round !== round) return;
      const cur = this.alivePlayers();
      const seated = cur.filter(seatedHuman);
      if (!seated.length || !seated.every((p) => p.ready)) return;
      for (const ps of cur) {
        if (ps.ready) continue;
        ps.autoPickCommands();
        this.autoPickPersonalChoice(ps, 'random');
        ps.resolveTemp();
        ps.ready = true;
        ps.dirty();
      }
      this.queuePrepEnd();
    });
    // The baseline is already placed for seats waiting on the child. Free the pool and wake their prep-end steps.
    for (const cancelPreview of this._workerRehearsals.values()) cancelPreview(true);
    // The last bot's presentation delay can exceed the whole grace period. Queue each pending start
    // immediately through the same sliced scheduler. A seat already shopping keeps its job.
    for (const ps of alive) {
      if (ps.botControlled && !ps.ready && ps._botPrepStart) this.scheduleBotPrep(ps);
    }
  }

  /** End the prep once every alive seat is Ready (the deadline stays armed until the phase really ends). */
  queuePrepEnd() {
    if (this._prepEndQueued) return;
    const round = this.round;
    this._prepEndQueued = true;
    // the prep deadline stays armed until the phase really ends: a player may un-ready before this runs
    this.later(0, () => {
      this._prepEndQueued = false;
      if (this.phase === PHASE.PREP && this.round === round && this.alivePlayers().every((p) => p.ready)) this.endPrep();
    });
  }

  prepDeadline() {
    if (this.phase !== PHASE.PREP) return;
    for (const ps of this.alivePlayers()) {
      if (ps.ready) continue;
      ps.autoPickCommands();
      this.autoPickPersonalChoice(ps, 'random');
      ps.resolveTemp();
      ps.ready = true;
      ps.dirty();
    }
    this.endPrep();
  }

  endPrep() {
    if (this.phase !== PHASE.PREP) return;
    this.cancel(this._botReadyGrace);
    this._botReadyGrace = null;
    // rehearsals still waiting for a host's answer die with the prep: their bots place the default layout, a late answer
    // is ignored (Match._takeOverRehearsal / MatchRehearsal) and nothing of them runs after the phase ended
    this._cancelRehearsal();
    this.setDeadline(0);
    const alive = this.alivePlayers();
    // The temp pieces due at this prep go before the <休整期结束时> effects however the prep ends (§37.356): the
    // deadline already resolved every seat that was not ready, and a 规程 seat that readied with overflow after the
    // cleanup confirmation must not carry them into a prep-end merge, a carried item's prep-end grant or a hand-count
    // gate. What arrives during the effects is due at the next prep (_tempDueNow) and stays.
    for (const ps of alive) ps.resolveTemp();
    for (const ps of alive) this.dispatch(ps, 'onPrepEnd', { round: this.round });
    for (const ps of alive) ps.endPrep();
    const r = this.round;
    if (r === this.gd.bossRound) {
      this.hiddenLayerSum = alive.reduce((s, p) => s + p.activatedLayers(), 0);
      this.startFinalAssault(false);
    } else if (r === this.gd.hiddenRound) {
      this.startFinalAssault(true);
    } else {
      this.startCombat();
    }
  }
}
