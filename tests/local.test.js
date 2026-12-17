'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/config.js');
require('../js/formation.js');
require('../js/game.js');
globalThis.window = {};
require('../js/journey.js');
require('../js/local.js');
const { createLocal, Formation, simulate } = EmojiDaLuanDou;
const buy = (match, id) => match.roster.buy(match.roster.p.shop.indexOf(id));

test('双人组队使用同额的独立预算，交接期间无法操作任何一方', () => {
  for (const n of [0, 501, -1, 1.1, '10', NaN]) assert.throws(() => createLocal(n), RangeError);
  for (const n of [1, 20, 37, 80, 500]) {
    const match = createLocal(n);
    assert.equal(match.phase, 'draft');
    assert.equal(match.active, 0);
    assert.equal(match.seal(), false);
    const old = match.roster;
    assert.equal(old.p.gold, n);
    assert.equal(buy(match, 'chick'), 'buy');
    Formation.assign(old.p.team, [14]);
    assert.equal(match.seal(), true);
    assert.equal(match.phase, 'pass');
    assert.equal(match.roster, null);
    old.clear();
    assert.equal(match.next(), false);
    assert.equal(match.seal(), false);
    assert.equal(match.receive(), true);
    assert.equal(match.receive(), false);
    assert.equal(match.active, 1);
    assert.deepEqual(match.roster.p.enemy, []);
    assert.equal(match.roster.p.team.length, 0);
    assert.equal(match.roster.p.gold, n);
    for (let i = 0; i < n; i++) assert.equal(buy(match, 'chick'), 'buy');
    assert.equal(buy(match, 'chick'), '金币不够啦');
    assert.equal(match.seal(), true);
    assert.equal(match.phase, 'reveal');
    assert.deepEqual(match.roster.p.team, [{ id: 'chick', slot: 14 }]);
    assert.equal(match.roster.p.enemy.length, n);
    assert.equal(match.roster.p.stage, old.p.stage);
    assert.equal(match.roster.buy, undefined);
    assert.equal(match.seal(), false);
  }
});

test('连玩轮换先选顺序，固定左右阵营，平局不加分，重复结算不加分', () => {
  const game = createLocal(40);
  const story = structuredClone(window.Journey.p);
  for (const [i, ids] of [
    ['dragon', 'chick'],
    ['dog', 'dragon'],
    ['cat', 'cat'],
  ].entries()) {
    assert.equal(game.active, i % 2);
    assert.equal(game.round, i + 1);
    assert.equal(game.settle('mine'), false);
    buy(game, ids[game.active]);
    game.seal();
    game.receive();
    buy(game, ids[game.active]);
    game.seal();
    const { team, enemy } = game.roster.p;
    assert.deepEqual([team[0].id, enemy[0].id], ids);
    assert.equal(game.settle('???'), false);
    assert.equal(game.settle(simulate(team, enemy, false).winner), true);
    assert.equal(game.settle('theirs'), false);
    assert.deepEqual(game.score, [1, i ? 1 : 0]);
    assert.equal(game.next(), true);
    assert.equal(game.roster.p.gold, 40);
    assert.deepEqual(game.roster.p.team, []);
  }
  assert.deepEqual(window.Journey.p, story);
  assert.deepEqual(createLocal(40).score, [0, 0]);
});
