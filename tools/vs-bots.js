/* node tools/vs-bots.js [每档样本数] [种子] [优先购买的动物 ID ...] */
'use strict';
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
require('../js/config.js');
require('../js/formation.js');
require('../js/game.js');

const { animals, simulate } = EmojiDaLuanDou;
const count = Number(process.argv[2] ?? 96);
const seed = Number(process.argv[3] ?? 20261215);
const order = process.argv.slice(4);
if (!order.length) order.push('cat');
if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(seed))
  throw new Error('请指定正整数样本数和整数随机种子。');
if (order.some((id) => !Object.hasOwn(animals, id)))
  throw new Error('可用动物 ID 为 ' + Object.keys(animals).join('、'));

// 每档预算单独设置种子，换队伍时仍会遇到相同的对手。
function makeBots(budget) {
  const math = Object.create(Math);
  let state = seed ^ Math.imul(budget, 0x9e3779b1);
  math.random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const context = {
    EmojiDaLuanDou: { ...EmojiDaLuanDou },
    Math: math,
    window: {},
    localStorage: {
      getItem() {
        return null;
      },
      setItem() {},
    },
  };
  for (const name of ['journey', 'duel']) {
    const file = require.resolve('../js/' + name + '.js');
    runInNewContext(readFileSync(file, 'utf8'), context, { filename: file });
  }
  return Array.from({ length: count }, () => context.window.Duel.start(budget).enemy);
}

console.log('按顺序循环招募，跳过买不起的动物。平局单列，胜率只算获胜局。');
for (const budget of [20, 24, 40, 80]) {
  const team = [];
  let left = budget;
  while (order.some((id) => animals[id].cost <= left)) {
    for (const id of order) {
      if (animals[id].cost > left) continue;
      team.push({ id });
      left -= animals[id].cost;
    }
  }
  if (!team.length) continue;
  const bots = makeBots(budget);
  let wins = 0,
    draws = 0;
  for (const bot of bots) {
    const { winner } = simulate(team, bot, false);
    if (winner === 'mine') wins++;
    if (winner === 'draw') draws++;
  }
  const names = [...new Set(order)].map(
    (id) => animals[id].name + '×' + team.filter((u) => u.id === id).length
  );
  console.log(
    `${budget} 金币  ${names.join(' ')}  余 ${left}  ${wins}/${count} 胜  ${draws} 平  胜率 ${((wins * 100) / count).toFixed(1)}%`
  );
}
