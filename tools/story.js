/* 固定关卡对随机采购。每个预算独立设置种子，默认自动站位。 */
'use strict';
require('../js/config.js');
require('../js/formation.js');
require('../js/game.js');
const { stages, chapters, animals, simulate } = EmojiDaLuanDou;
const n = Number(process.argv[2] ?? 1000);
const start = Number(process.argv[3] ?? 1567);
if (!Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(start))
  throw new Error('请提供正整数对局数和整数种子');
const pool = Array.from({ length: Math.max(...stages.map((s) => s.budget)) + 1 }, (_, i) =>
  Object.keys(animals).filter((id) => animals[id].cost <= i)
);
const totals = chapters.map(() => ({ wins: 0, battles: 0 }));
const percent = (w, n) => ((100 * w) / n).toFixed(1) + '%';
console.log(`每关 ${n} 局，种子 ${start}。自动布阵，依次等概率购买预算内的伙伴直到花尽。平局不计为通关。`);
for (const [i, s] of stages.entries()) {
  let seed = start + s.budget;
  const roll = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let w = 0,
    d = 0;
  for (let t = 0; t < n; t++) {
    let gold = s.budget;
    const team = [];
    while (gold) {
      const available = pool[gold].filter((id) => animals[id].unlock <= i + 1);
      const id = available[Math.floor(roll() * available.length)];
      team.push({ id });
      gold -= animals[id].cost;
    }
    const { winner } = simulate(team, s.team, false);
    w += winner === 'mine';
    d += winner === 'draw';
  }
  console.log(`${i + 1} ${s.name}  ${s.budget} 金币  ${percent(w, n)} 胜  ${percent(d, n)} 平`);
  const sum = totals[Math.floor(s.scene / 2)];
  sum.wins += w;
  sum.battles += n;
}
totals.forEach(({ wins, battles }, i) => console.log(chapters[i].name, percent(wins, battles)));
