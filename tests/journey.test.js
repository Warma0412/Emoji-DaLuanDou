'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { Script } = require('node:vm');
require('../js/config.js');
require('../js/formation.js');

const { animals, stages, Formation } = globalThis.EmojiDaLuanDou;
const journey = new Script(readFileSync(require.resolve('../js/journey.js'), 'utf8'));
const key = 'dango.journey.v1';
const plain = (value) => structuredClone(value);

function storage() {
  const data = new Map();
  return {
    getItem: (name) => data.get(name) ?? null,
    setItem: (name, value) => data.set(name, value),
  };
}

function load(localStorage = storage()) {
  const window = {};
  journey.runInNewContext({ EmojiDaLuanDou: { animals, stages, Formation }, window, localStorage });
  return window.Journey;
}

test('故事从空队出发，同款各自上场，送回最后一只可全额重新采购', () => {
  const game = load();
  const { p, buy, sell, refund, clear } = game;
  assert.deepEqual(plain(p.team), []);
  assert.deepEqual(plain(p.album), {});
  assert.equal(p.gold, 12);
  const card = p.shop.indexOf('chick');
  for (let i = 0; i < p.budget; i++) {
    assert.equal(buy(card), 'buy');
    assert.deepEqual(plain(p.team[i]), { id: 'chick' });
    assert.equal(p.shop[card], 'chick');
    assert.equal(refund(p.team[i]), 1);
  }
  assert.equal(new Set(p.team).size, 12);
  assert.equal(p.gold, 0);
  assert.equal(buy(card), '金币不够啦');
  for (let i = 0; i < 12; i++) assert.equal(sell(0), true);
  assert.equal(sell(0), false);
  assert.equal(p.gold, p.budget);
  buy(1);
  clear();
  assert.equal(p.gold, p.budget);
  assert.equal(p.team.length, 0);
  assert.deepEqual(plain(p.album), { chick: true, [p.shop[1]]: true });
});

test('故事模式手排增员、换位、卖出和重新打开均保留格位及余额', () => {
  const store = storage();
  const { p, buy, swap, sell } = load(store);
  buy(0);
  buy(1);
  Formation.assign(p.team, [8, 14]);
  const first = p.team[0],
    second = p.team[1];
  buy(0, 1);
  assert.equal(p.team[0], first);
  assert.equal(p.team[2], second);
  assert.equal(new Set(p.team.map((u) => u.slot)).size, 3);
  assert.ok(Formation.valid(p.team[1].slot, 3));
  swap(0, 2);
  assert.equal(p.team[0], second);
  assert.equal(p.team[2], first);
  assert.equal(second.slot, 8);
  assert.equal(first.slot, 14);
  sell(1);
  assert.equal(p.gold, p.budget - animals[first.id].cost - animals[second.id].cost);
  assert.deepEqual(plain(load(store).p), plain(p));
});

test('每次出战独立结算，失利、平局与新关均清空队伍并全额发放当关预算', () => {
  const store = storage();
  const { p, buy, settle } = load(store);
  for (const result of ['theirs', 'draw', 'mine']) {
    buy(0);
    buy(0);
    settle(result);
    assert.equal(p.stage, result === 'mine' ? 1 : 0);
    assert.equal(p.gold, stages[p.stage].budget);
    assert.equal(p.budget, p.gold);
    assert.equal(p.shop.length, 26);
    assert.equal(p.team.length, 0);
    assert.equal(p.album.chick, true);
    assert.equal(p.retries, p.stage === 0 ? p.battles : 0);
    assert.deepEqual(plain(load(store).p), plain(p));
  }
  assert.equal(p.battles, 3);
});

test('二十关预算逐步提高，最后一战保留通关合照，重玩只重置本轮', () => {
  const store = storage();
  const { p, buy, settle } = load(store);
  const budgets = [12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 52, 54, 58, 62, 66, 76];
  assert.equal(budgets.length, stages.length);
  Object.assign(p, { music: false, silent: true, speed: 3 });
  for (const [i, budget] of budgets.entries()) {
    assert.equal(p.stage, i);
    assert.equal(p.won, false);
    assert.equal(p.budget, budget);
    assert.equal(p.gold, budget);
    assert.equal(p.team.length, 0);
    for (let j = 0; j < budget; j++) assert.equal(buy(0), 'buy');
    assert.equal(load(store).p.team.length, budget);
    settle('mine');
    assert.equal(p.battles, i + 1);
  }
  const restored = load(store);
  assert.equal(restored.p.won, true);
  assert.equal(restored.p.clears, 1);
  assert.equal(restored.p.team.length, 76);
  restored.clear();
  restored.sell(0);
  restored.settle('mine');
  assert.deepEqual(plain(restored.p), plain(p));
  restored.restart();
  const expected = {
    ...plain(load().p),
    album: { chick: true },
    clears: 1,
    music: false,
    silent: true,
    speed: 3,
  };
  assert.deepEqual(plain(load(store).p), expected);
});

test('利用原键迁移旧存档，保留关卡、图鉴、设置与记录，舍弃旧队伍、货架和零钱', () => {
  const store = storage();
  const legacy = {
    stage: 6,
    gold: 4,
    battles: 9,
    retries: 2,
    won: false,
    clears: 3,
    team: [
      { id: 'dog', level: 3, slot: 10 },
      { id: 'cat', level: 2 },
    ],
    shop: ['panda', 'fox', 'penguin', null, 'koala'],
    album: { dog: 3, cat: 2, penguin: 1, unknown: 3 },
    music: false,
    silent: true,
    effects: false,
    speed: 3,
  };
  store.setItem(key, JSON.stringify(legacy));
  const { p, buy } = load(store);
  for (const field of ['battles', 'retries', 'won', 'clears', 'music', 'silent', 'effects', 'speed']) {
    assert.equal(p[field], legacy[field]);
  }
  assert.deepEqual(plain(p.team), []);
  assert.deepEqual(plain(p.album), { dog: true, cat: true, penguin: true });
  assert.equal(p.stage, 15);
  assert.equal(stages[p.stage].name, '星光花田');
  assert.equal(p.gold, 54);
  assert.deepEqual(plain(p.shop), plain(load().p.shop));
  assert.deepEqual(JSON.parse(store.getItem(key)), plain(p));
  buy(0);
  buy(0);
  assert.deepEqual(plain(load(store).p), plain(p));
});

test('旧版存档中未解锁的伙伴原价退回，已解锁队员保留格位与图鉴', () => {
  const store = storage();
  const legacy = {
    version: 2,
    stage: 5,
    budget: 44,
    gold: 16,
    retries: 2,
    battles: 9,
    won: false,
    team: [
      { id: 'dragon', slot: 2 },
      { id: 'hamster', slot: 19 },
      { id: 'hamster', slot: 32 },
    ],
    page: 3,
    shop: ['octopus', 'lion', 'tiger', 'polar', 'unicorn', 'dragon'],
    album: { chick: true, dragon: true, hamster: true },
    clears: 4,
    music: false,
    effects: true,
    silent: true,
    speed: 3,
  };
  store.setItem(key, JSON.stringify(legacy));
  const { p, buy } = load(store);
  const { page, shop, ...remaining } = legacy;
  assert.deepEqual(plain(p), {
    ...remaining, version: 3, musicVolume: 80, effectsVolume: 70, stage: 12, shop: plain(load().p.shop), team: legacy.team.slice(1), gold: 40,
  });
  assert.equal(buy(p.shop.indexOf('lobster')), 'buy');
  assert.equal(p.gold, 40 - animals.lobster.cost);
  assert.ok(p.album.lobster && p.album.dragon);
  assert.deepEqual(plain(p.team.slice(0, 2)), legacy.team.slice(1));
  assert.deepEqual(plain(load(store).p), plain(p));
});

test('不信任存档中的余额和货架，跳过超支伙伴，拒绝未知队员', () => {
  const store = storage();
  const fresh = plain(load().p);
  for (const team of [[{ id: 'dragon' }], [{ id: 'chick' }, { id: 'unknown' }], [null]]) {
    store.setItem(key, JSON.stringify({ ...fresh, gold: 300, shop: ['dragon'], team }));
    assert.deepEqual(plain(load(store).p), fresh);
  }
  store.setItem(key, JSON.stringify({ ...fresh, gold: -1, team: [{ id: 'chick' }] }));
  assert.equal(load(store).p.gold, fresh.budget - 1);
  store.setItem(key, '{');
  assert.deepEqual(plain(load(store).p), fresh);
});

test('调价后保留能付费的队员和手排位置，跳过超支和未解锁的同伴', () => {
  const store = storage();
  const saved = plain(load().p);
  const team = ['panda', 'horse', 'panda', 'spider', 'bunny', 'chick'].map((id, slot) => ({id, slot}));
  store.setItem(key, JSON.stringify({ ...saved, stage: 6, team, gold: 0 }));
  const { p } = load(store);
  assert.equal(p.stage, 6);
  assert.deepEqual(plain(p.team), [team[0], team[2], team[3], team[5]]);
  assert.equal(p.gold, 0);
  assert.deepEqual(plain(load(store).p), plain(p));
});

test('通关合照按旧阵容保存，不受调价影响', () => {
  const store = storage();
  const team = Array.from({length: 12}, () => ({ id: 'panda' }));
  store.setItem(key, JSON.stringify({ ...plain(load().p), stage: 19, team, won: true }));
  const { p } = load(store);
  assert.deepEqual(plain(p.team), team);
  assert.equal(p.gold, 0);
  assert.equal(p.won, true);
});

test('前十五关逐次按费用解锁。未开放的卡不能购买或插入，练习和重玩遵守关卡限制', () => {
  const store = storage();
  const game = load(store);
  const { p, buy, settle, locked } = game;
  const ids = Object.keys(animals);
  assert.deepEqual(stages.flatMap((s) => s.unlocks).sort(), ids.sort());
  const prices = stages.flatMap((s) => s.unlocks.map((id) => animals[id].cost));
  assert.deepEqual(prices, prices.slice().sort((a, b) => a - b));
  for (const [i, stage] of stages.entries()) {
    assert.equal(stage.unlocks.length > 0, i < 15);
    const last = p.shop.findLastIndex((id) => !locked(id));
    assert.ok(p.shop.slice(0, last + 1).every((id) => !locked(id)));
    const milestones = { 1: 5, 7: 13, 10: 18, 15: 26 };
    if (milestones[i + 1]) assert.equal(p.shop.filter((id) => !locked(id)).length, milestones[i + 1]);
    assert.equal(p.shop.every((id) => !locked(id)), i >= 14);
    assert.ok(stage.picks.every((id) => !locked(id)));
    for (const id of p.shop) {
      const index = p.shop.indexOf(id);
      if (locked(id)) {
        assert.match(buy(index, 0), /解锁/);
        assert.equal(p.gold, stage.budget);
      } else {
        assert.equal(buy(index), 'buy');
        game.sell(0);
      }
    }
    assert.equal(p.team.length, 0);
    settle('mine');
    assert.equal(load(store).p.stage, p.stage);
  }
  assert.ok(game.practice(0).locked('dragon'));
  game.restart();
  assert.ok(locked('dragon') && p.album.dragon);
});

test('禁用浏览器存储时仍可组队和结算', () => {
  const blocked = () => {
    throw new Error('存储不可用');
  };
  const game = load({ getItem: blocked, setItem: blocked });
  assert.equal(game.isSaved(), false);
  assert.equal(game.buy(0), 'buy');
  assert.equal(game.p.gold, 11);
  game.settle('mine');
  assert.equal(game.p.stage, 1);
  assert.equal(game.isSaved(), false);
});

test('旧版八关已通关的存档从第九关继续，一次性迁移并保留图鉴和记录', () => {
  const store = storage();
  store.setItem(
    key,
    JSON.stringify({
      version: 2,
      stage: 7,
      won: true,
      clears: 3,
      battles: 10,
      team: [{ id: 'dragon' }],
      album: { dragon: true },
    })
  );
  const { p } = load(store);
  assert.equal(p.won, false);
  assert.equal(p.stage, 8);
  assert.equal(p.clears, 3);
  assert.equal(p.battles, 10);
  assert.equal(p.album.dragon, true);
  assert.equal(p.team.length, 0);
  assert.equal(p.gold, stages[8].budget);
  assert.deepEqual(plain(load(store).p), plain(p));
});

test('只能练习已通过的关卡，招募、布阵与清空不影响原队和本轮记录', () => {
  const store = storage();
  const { p, buy, settle, practice } = load(store);
  assert.equal(practice(0), null);
  settle('mine');
  buy(1);
  const before = plain(p);
  for (const i of [1, 2, -1, 20, null, '0']) assert.equal(practice(i), null);
  const game = practice(0);
  assert.equal(game.p.budget, 12);
  game.buy(0);
  Formation.assign(game.p.team, [2]);
  game.clear();
  assert.deepEqual(plain(p), before);
  assert.deepEqual(plain(load(store).p), before);
});
