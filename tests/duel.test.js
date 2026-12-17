'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { Script } = require('node:vm');
require('../js/config.js');
require('../js/formation.js');

const { animals, stages } = globalThis.EmojiDaLuanDou;
const ids = Object.keys(animals);
const scripts = ['journey', 'duel'].map(
  (name) => new Script(readFileSync(require.resolve('../js/' + name + '.js'), 'utf8'))
);

function load(random) {
  let seed = 214;
  const math = Object.create(Math);
  math.random = random || (() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const context = {
    EmojiDaLuanDou: { ...globalThis.EmojiDaLuanDou },
    Math: math,
    window: {},
    localStorage: { getItem: () => null, setItem() {} },
  };
  for (const script of scripts) script.runInNewContext(context);
  return context.window;
}

const value = (team) => team.reduce((sum, u) => sum + animals[u.id].cost, 0);

test('等额对战默认 40 金币，支持全部整数档位，拒绝错误输入且不破坏当前对局', () => {
  const {
    Duel: { p, start },
  } = load();
  assert.equal(start(), p);
  assert.equal(p.budget, 40);
  for (let budget = 1; budget <= 500; budget++) {
    assert.equal(start(budget), p);
    assert.equal(p.gold, budget);
    assert.equal(p.budget, budget);
    assert.equal(p.team.length, 0);
    assert.ok(stages[p.stage]);
    assert.equal(value(p.enemy), budget);
    assert.equal(new Set(p.enemy).size, p.enemy.length);
    assert.ok(p.enemy.every((u) => Object.keys(u).length === 1 && animals[u.id]));
    if (budget >= 9) {
      const roles = p.enemy.map(({ id }) => animals[id].role);
      for (const required of ['战士', '坦克', '射手']) assert.ok(roles.includes(required), budget);
      const back = p.enemy.filter(({ id }) => animals[id].projectile).length;
      assert.ok(back <= roles.filter((r) => r === '战士' || r === '坦克').length);
    }
    if (budget >= 5) {
      assert.ok(p.enemy.some((u) => animals[u.id].projectile));
      assert.ok(p.enemy.some((u) => !animals[u.id].projectile));
    }
  }
  const before = structuredClone(p);
  for (const n of [0, -1, 501, '20', 9.5, NaN, Infinity, null]) assert.throws(() => start(n), /请选择/);
  assert.deepEqual(structuredClone(p), before);
});

test('三档机器人有不同阵容，配齐高低费和远近战，大额预算允许重复招募', () => {
  const {
    Duel: { start },
  } = load();
  for (const budget of [20, 40, 80]) {
    const opponents = new Set();
    const seen = new Set();
    let ambushes = 0;
    for (let i = 0; i < 150; i++) {
      const { enemy } = start(budget);
      assert.equal(value(enemy), budget);
      assert.ok(enemy.some(({ id }) => animals[id].cost >= 8));
      assert.ok(enemy.some(({ id }) => animals[id].cost <= 4));
      assert.ok(enemy.some(({ id }) => animals[id].projectile));
      assert.ok(enemy.some(({ id }) => !animals[id].projectile));
      for (const { id } of enemy) seen.add(id);
      if (enemy.some(({ id }) => animals[id].role === '刺客')) ambushes++;
      opponents.add(JSON.stringify(enemy));
    }
    assert.ok(opponents.size > 30);
    assert.ok(seen.has('crab'));
    // 保留坦克、战士和射手后才有预算派龙虾绕后。
    if (budget >= animals.lobster.cost + animals.pig.cost + animals.hamster.cost + animals.cat.cost)
      assert.ok(seen.has('lobster'));
    assert.ok(ambushes > 0 && ambushes < 100);
    if (budget > 20) assert.ok(seen.has('dragon') && seen.has('unicorn'));
  }
  const { enemy } = start(500);
  assert.ok(enemy.length > 5);
  assert.ok(enemy.length > new Set(enemy.map((u) => u.id)).size);
});

test('随机数固定也能花完任意预算', () => {
  for (const r of [0, 0.5, 0.999999]) {
    const {
      Duel: { start },
    } = load(() => r);
    for (let budget = 1; budget <= 500; budget++) assert.equal(value(start(budget).enemy), budget);
  }
});

test('两种模式一次列出全部 26 种伙伴，按费用稳定排序，购买、退款与重开不影响商店', () => {
  const { Duel, Journey } = load();
  const sorted = ids.slice().sort((a, b) => animals[a].cost - animals[b].cost || animals[a].unlock - animals[b].unlock);
  assert.equal(sorted.length, 26);
  assert.equal(sorted[0], 'chick');
  assert.equal(sorted.at(-1), 'dragon');
  for (const mode of [Journey, Duel]) {
    const { p, buy, clear } = mode;
    assert.deepEqual(Array.from(p.shop), sorted);
    assert.equal('page' in p, false);
    assert.equal('turn' in mode, false);
    if (mode === Duel) Duel.start();
    else while (p.stage < 3) Journey.settle('mine');
    assert.equal(buy(p.shop.indexOf('crab')), 'buy');
    clear();
    assert.deepEqual(Array.from(p.shop), sorted);
    if (mode === Journey) Journey.restart();
    else Duel.start(20);
    assert.deepEqual(Array.from(p.shop), sorted);
  }
});

test('所有动物均可多次购买、任意插入、按原价退款，空队可继续招募', () => {
  const { Journey, Duel } = load();
  const story = structuredClone(Journey.p);
  const { p, start, buy, sell, price, refund, clear } = Duel;
  start(80);
  const enemy = p.enemy;
  for (let card = 0; card < p.shop.length; card++) {
    const id = p.shop[card];
    assert.equal(price(id), animals[id].cost);
    for (let j = 0; j < 3; j++) {
      assert.equal(buy(card, 0), 'buy');
      assert.equal(refund(p.team[0]), price(id));
      assert.equal(p.shop[card], id);
      assert.equal(p.gold + value(p.team), p.budget);
    }
    assert.equal(new Set(p.team).size, 3);
    assert.equal(sell(1), true);
    assert.equal(p.gold, 80 - 2 * price(id));
    clear();
    assert.equal(p.team.length, 0);
    assert.equal(p.gold, 80);
    assert.equal(p.enemy, enemy);
  }
  assert.deepEqual(structuredClone(Journey.p), story);
});

test('只有预算限制出场数量，500 只仍能购买、换位和送回，误操作不扣费', () => {
  const {
    Duel: { p, start, buy, sell, swap },
  } = load();
  start(500);
  const card = p.shop.indexOf('chick');
  for (let n = 0; n < 500; n++) assert.equal(buy(card), 'buy');
  assert.equal(p.team.length, 500);
  assert.equal(p.gold, 0);
  assert.equal(buy(card), '金币不够啦');
  const first = p.team[0];
  swap(0, 499);
  assert.equal(p.team[499], first);
  sell(499);
  assert.equal(p.gold, 1);
  const before = structuredClone(p);
  for (const args of [[-1], [p.shop.length], [0.5], [0, -1], [0, 500], [0, '1']])
    assert.match(buy(...args), /找不到/);
  assert.equal(sell(-1), false);
  assert.equal(swap(0, 500), false);
  assert.deepEqual(structuredClone(p), before);
  start(20);
  assert.equal(p.team.length, 0);
  assert.equal(p.gold, 20);
});
