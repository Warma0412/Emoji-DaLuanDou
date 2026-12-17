/* 同一台设备轮流选队，交接期间不暴露已确认的阵容。每场系列赛仅在当前页面内有效。 */
(() => {
  'use strict';
  const { stages, createRoster } = EmojiDaLuanDou;
  function createLocal(budget) {
    if (!Number.isInteger(budget) || budget < 1 || budget > EmojiDaLuanDou.maxBudget)
      throw new RangeError(`请选择 1 到 ${EmojiDaLuanDou.maxBudget} 枚整数金币`);
    const score = [0, 0];
    let round = 0,
      stage,
      active,
      phase,
      roster,
      locked;
    function draft() {
      const p = { stage, budget, gold: budget, team: [], enemy: [] };
      roster = { p, ...createRoster(p) };
      phase = 'draft';
    }
    function next() {
      if (round && phase !== 'result') return false;
      active = round++ % 2;
      stage = Math.floor(Math.random() * stages.length);
      locked = [null, null];
      draft();
      return true;
    }
    function seal() {
      if (phase !== 'draft' || !roster.p.team.length) return false;
      locked[active] = roster.p.team.map((unit) => ({ ...unit }));
      roster = null;
      if (!locked[1 - active]) {
        active = 1 - active;
        phase = 'pass';
      } else {
        phase = 'reveal';
        roster = { p: { stage, budget, gold: 0, team: locked[0], enemy: locked[1] } };
        active = null;
      }
      return true;
    }
    function receive() {
      if (phase !== 'pass') return false;
      draft();
      return true;
    }
    function settle(winner) {
      if (phase !== 'reveal' || !['mine', 'theirs', 'draw'].includes(winner)) return false;
      if (winner !== 'draw') score[winner === 'mine' ? 0 : 1]++;
      phase = 'result';
      return true;
    }
    next();
    return {
      get phase() {
        return phase;
      },
      get active() {
        return active;
      },
      get roster() {
        return roster;
      },
      get round() {
        return round;
      },
      get score() {
        return score.slice();
      },
      budget,
      seal,
      receive,
      settle,
      next,
    };
  }
  EmojiDaLuanDou.createLocal = createLocal;
})();
