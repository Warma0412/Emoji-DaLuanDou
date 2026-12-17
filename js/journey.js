/* 各模式共用一份价目表。故事模式只存准备阶段，中途关页可以从开战前继续。 */
(() => {
  'use strict';
  const { animals, stages, Formation } = EmojiDaLuanDou;
  // 沿用旧版存档键。下方版本号只用于存档格式。
  const key = 'dango.journey.v1';
  const version = 3;
  const price = (id) => animals[id].cost;
  const refund = (unit) => price(unit.id);
  const ids = Object.keys(animals).sort((a, b) => price(a) - price(b) || animals[a].unlock - animals[b].unlock);
  const indexIn = (n, list) => Number.isInteger(n) && n >= 0 && n < list.length;

  function fitLayout(team) {
    if (team.some((u) => Number.isInteger(u.slot))) Formation.assign(team, Formation.slots(team));
  }

  function createRoster(p, changed = () => {}, story = false) {
    p.shop = ids.slice();
    const locked = (id) => story && animals[id].unlock > p.stage + 1;
    const member = (id) => p.team.find((u) => u.id === id);
    function buy(index, position = p.team.length) {
      if (p.won) return '这一程已经结束啦';
      if (!indexIn(index, p.shop)) return '找不到这位伙伴';
      if (!Number.isInteger(position) || position < 0 || position > p.team.length) return '找不到这个位置';
      const id = p.shop[index];
      if (locked(id)) return '第 ' + animals[id].unlock + ' 关解锁';
      if (p.gold < price(id)) return '金币不够啦';
      p.gold -= price(id);
      p.team.splice(position, 0, { id });
      fitLayout(p.team);
      if (p.album) p.album[id] = true;
      changed();
      return 'buy';
    }
    function sell(i) {
      if (p.won || !indexIn(i, p.team)) return false;
      p.gold += refund(p.team[i]);
      p.team.splice(i, 1);
      fitLayout(p.team);
      changed();
      return true;
    }
    function swap(a, b) {
      if (p.won || !indexIn(a, p.team) || !indexIn(b, p.team) || a === b) return false;
      const x = p.team[a],
        y = p.team[b];
      if (Number.isInteger(x.slot) && Number.isInteger(y.slot)) [x.slot, y.slot] = [y.slot, x.slot];
      [p.team[a], p.team[b]] = [y, x];
      changed();
      return true;
    }
    function clear() {
      if (p.won) return false;
      p.team.length = 0;
      p.gold = p.budget;
      changed();
      return true;
    }
    return { price, member, refund, buy, sell, swap, clear, locked };
  }
  EmojiDaLuanDou.createRoster = createRoster;

  function round(stage) {
    const { budget } = stages[stage];
    return { stage, budget, gold: budget, team: [] };
  }
  const fresh = () => ({ ...round(0), retries: 0, battles: 0, won: false });
  const p = {
    version,
    ...fresh(),
    album: {},
    clears: 0,
    music: true,
    effects: true,
    musicVolume: 80,
    effectsVolume: 70,
    silent: false,
    speed: 1,
  };
  let persistent = true;
  const roster = createRoster(p, save, true);
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(p));
      persistent = true;
    } catch {
      persistent = false;
    }
  }

  // v6 和 v7 的未通关队伍按地名迁移。原八关通关者从第九站继续，保留历次通关数。
  function restore(saved) {
    if (!saved || !indexIn(saved.stage, stages)) return;
    const legacy = saved.version !== version;
    const oldRoute = [
      '风车草甸',
      '雏菊小径',
      '蜜糖果园',
      '橘子山丘',
      '泡泡海岸',
      '贝壳沙滩',
      '星光花田',
      '月亮山谷',
    ];
    const extended = legacy && saved.stage === oldRoute.length - 1 && saved.won === true;
    const station = legacy ? stages.findIndex((s) => s.name === oldRoute[saved.stage]) : saved.stage;
    Object.assign(p, round(extended ? oldRoute.length : Math.max(0, station)));
    for (const k of ['battles', 'retries', 'clears']) {
      if (Number.isSafeInteger(saved[k]) && saved[k] >= 0) p[k] = saved[k];
    }
    for (const k of ['music', 'silent', 'effects']) {
      if (typeof saved[k] === 'boolean') p[k] = saved[k];
    }
    for (const k of ['musicVolume', 'effectsVolume']) {
      if (Number.isInteger(saved[k]) && saved[k] >= 5 && saved[k] <= 100) p[k] = saved[k];
    }
    if ([1, 2, 3].includes(saved.speed)) p.speed = saved.speed;
    p.won = saved.won === true && p.stage === stages.length - 1;
    for (const id of ids) {
      const found = saved.album?.[id];
      if (found === true || [1, 2, 3].includes(found)) p.album[id] = true;
    }
    if (extended || (legacy && saved.version !== 2)) {
      save();
      return;
    }
    if (!Array.isArray(saved.team) || saved.team.length > p.budget) return;
    let gold = p.budget;
    const team = [];
    for (const unit of saved.team) {
      if (!ids.includes(unit?.id)) return;
      // 调价或更改解锁顺序后，按原次序保留仍可上场的伙伴，重新核算可用金币。
      // 通关合照保留当时的阵容，不重新购买。
      if (!p.won && (roster.locked(unit.id) || price(unit.id) > gold)) continue;
      gold = Math.max(0, gold - price(unit.id));
      const copy = { id: unit.id };
      if (Number.isInteger(unit.slot)) copy.slot = unit.slot;
      team.push(copy);
    }
    fitLayout(team);
    for (const { id } of team) p.album[id] = true;
    p.team = team;
    p.gold = gold;
    if (legacy || team.length !== saved.team.length || saved.gold !== gold) save();
  }
  try {
    restore(JSON.parse(localStorage.getItem(key)));
  } catch {
    persistent = false;
  }

  function restart() {
    Object.assign(p, fresh());
    save();
  }
  function settle(winner) {
    if (p.won) return;
    p.battles++;
    if (winner !== 'mine') {
      p.retries++;
      Object.assign(p, round(p.stage));
    } else if (p.stage === stages.length - 1) {
      // 留下最后一战的阵容拍通关合照。
      p.won = true;
      p.clears++;
    } else {
      p.retries = 0;
      Object.assign(p, round(p.stage + 1));
    }
    save();
  }
  function practice(stage) {
    if (!indexIn(stage, stages) || (!p.won && stage >= p.stage)) return null;
    const trial = round(stage);
    return { p: trial, ...createRoster(trial, undefined, true) };
  }
  window.Journey = { p, practice, ...roster, save, restart, settle, isSaved: () => persistent };
})();
