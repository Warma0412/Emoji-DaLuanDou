/* node tools/balance.js [对战数] [随机种子]。同一版本和种子可复现抽样。 */
'use strict';

require('../js/config.js');
require('../js/formation.js');
require('../js/game.js');
const { animals, simulate } = globalThis.EmojiDaLuanDou;
const ids = Object.keys(animals);
const budgets = [24, 40, 66];
const rounds = Number(process.argv[2] ?? 6000);
let seed = Number(process.argv[3] ?? 72626);
if (!Number.isSafeInteger(rounds) || rounds < 1 || !Number.isSafeInteger(seed)) {
  throw new Error('请指定正整数对战数和整数随机种子。');
}
function pick(pool) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return pool[Math.floor((seed / 4294967296) * pool.length)];
}
const shop = Array.from({ length: Math.max(...budgets) + 1 }, (_, i) =>
  ids.filter((id) => animals[id].cost <= i)
);
function recruit(budget) {
  const team = [];
  while (budget > 0) {
    const id = pick(shop[budget]);
    team.push({ id });
    budget -= animals[id].cost;
  }
  return team;
}

const scores = Object.fromEntries(
  ids.map((id) => [id, { n: 0, wins: 0, draws: 0, units: 0, casts: 0, seconds: 0 }])
);
console.log(
  `等额随机对战 ${rounds} 局，预算 ${budgets.join('/')} 循环，种子 ${seed}。每次从买得起的动物中等概率招募，直到花完。`
);
let draws = 0,
  elapsed = 0;
for (let i = 0; i < rounds; i++) {
  const budget = budgets[i % budgets.length];
  const mine = recruit(budget),
    theirs = recruit(budget);
  const activated = new Set();
  const result = simulate(mine, theirs, false, (key, id, at) => {
    if (activated.has(key)) return;
    activated.add(key);
    scores[id].casts++;
    scores[id].seconds += at / 1000;
  });
  if (result.winner === 'draw') draws++;
  elapsed += result.duration;
  const teams = [mine, theirs].map((team) => {
    for (const { id } of team) scores[id].units++;
    return new Set(team.map((u) => u.id));
  });
  for (const [side, team] of teams.entries()) {
    for (const id of team) {
      if (teams[1 - side].has(id)) continue;
      const row = scores[id];
      row.n++;
      if (result.winner === (side ? 'theirs' : 'mine')) row.wins++;
      if (result.winner === 'draw') row.draws++;
    }
  }
}
const pct = (n, total) => (total ? ((100 * n) / total).toFixed(1) + '%' : '—');
console.log(`平均对战 ${(elapsed / rounds / 1000).toFixed(1)} 秒，平局 ${pct(draws, rounds)}。`);
console.log(
  '胜率只统计单方拥有该动物的对局，每队只计一次，平局各算半胜。技能按每只动物至少触发一次计，首发时间仅含触发者。'
);
console.log('名称\t职业\t费用\t对局\t胜率\t出场\t触发率\t首次触发');
for (const id of ids.slice().sort((a, b) => animals[a].cost - animals[b].cost)) {
  const a = animals[id],
    s = scores[id];
  console.log(
    [
      a.name,
      a.role,
      a.cost,
      s.n,
      pct(s.wins + s.draws / 2, s.n),
      s.units,
      pct(s.casts, s.units),
      s.casts ? (s.seconds / s.casts).toFixed(1) + 's' : '—',
    ].join('\t')
  );
}
