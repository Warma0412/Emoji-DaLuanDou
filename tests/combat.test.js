'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/config.js');
require('../js/formation.js');
require('../js/game.js');

const { animals, stats, stages, simulate, bodyScale, Formation } = globalThis.EmojiDaLuanDou;
const ids = Object.keys(animals);
const team = (names) => names.split(' ').map((id) => ({ id }));
const copies = (id, n) => Array.from({ length: n }, () => ({ id }));
const cost = (team) => team.reduce((sum, u) => sum + animals[u.id].cost, 0);
const fight = (a, b) => simulate(team(a), team(b));
const actions = (run, type, source = 'm0') =>
  run.events.filter((e) => e.type === type && e.source === source);
const unit = (run, at, key = 'm0') => run.frames.find((f) => f.at === at).units.find((u) => u.key === key);
const shots = (run, source) => actions(run, 'attack', source);
const victories = require('./routes.json');

test('20 关各有独立预算，提示伙伴都有实际能通关的搭配，快速模拟与录像一致', () => {
  assert.equal(stages.length, 20);
  assert.equal(stages.length, victories.length);
  assert.equal(new Set(stages.map((s) => s.topic)).size, stages.length);
  assert.equal(new Set(stages.map((s) => s.name)).size, stages.length);
  assert.deepEqual(
    stages.map((s) => Math.floor(s.scene / 2)),
    Array.from({ length: 20 }, (_, i) => Math.floor(i / 5))
  );
  assert.equal(stages.filter((s) => new Set(s.team.map((u) => u.id)).size === 1).length, 2);
  assert.equal(stages.filter((s) => s.team.every((u) => animals[u.id].role === '刺客')).length, 1);
  for (const [i, stage] of stages.entries()) {
    const mine = team(victories[i]),
      sides = [mine, stage.team];
    const original = structuredClone(sides);
    assert.ok(stage.budget > (stages[i - 1]?.budget || 0));
    assert.equal(cost(mine), stage.budget);
    assert.ok(mine.every(({ id }) => animals[id].unlock <= i + 1), stage.name);
    assert.ok(stage.team.every(({ id }) => animals[id].unlock <= i + 2), stage.name);
    assert.equal(stage.picks.length, 2);
    assert.ok(stage.picks.every((id) => mine.some((u) => u.id === id)));
    assert.ok(stage.hint.length > 0);
    assert.ok(cost(stage.team) <= stage.budget);
    assert.ok(stage.team.every((u) => Object.keys(u).length === 1 && animals[u.id]));
    const result = simulate(...sides);
    assert.equal(result.winner, 'mine', stage.name);
    assert.deepEqual(simulate(...sides, false), {
      winner: 'mine',
      duration: result.duration,
      frames: [],
      events: [],
    });
    assert.deepEqual(sides, original);
    assert.equal(result.frames.at(-1).at, result.duration);
  }
});

test('26 种伙伴拥有独立技能，体型按费用渐增，高价伙伴保持单挑实力', () => {
  assert.equal(ids.length, 26);
  assert.equal(new Set(ids.map((id) => animals[id].skill)).size, 26);
  assert.equal(animals.chick.cost, 1);
  assert.equal(animals.unicorn.cost, 20);
  assert.equal(animals.dragon.cost, 24);
  for (const id of ids) {
    const size = bodyScale({ id });
    assert.equal(stats({ id }).size, size);
    assert.ok(size >= 0.52 && size <= 1.28);
    assert.ok(['射手', '战士', '坦克', '刺客', '辅助'].includes(animals[id].role));
    if (id !== 'dragon') assert.ok(size <= 1.04);
    if (animals[id].projectile) assert.ok(animals[id].range >= 940);
    assert.ok(Number.isInteger(animals[id].cost) && animals[id].tier && animals[id].desc);
    for (const other of ids) {
      if (animals[id].cost < animals[other].cost) assert.ok(size < bodyScale({ id: other }));
    }
  }
  for (const [strong, weak] of [
    ['dragon', 'unicorn'],
    ['unicorn', 'bear'],
    ['polar', 'tiger'],
    ['tiger', 'lion'],
    ['lion', 'bear'],
    ['bear', 'dog'],
  ]) {
    assert.equal(fight(strong, weak).winner, 'mine', strong);
  }
});

test('主定位决定站位，两种定位的伙伴能按任一个职业查到', () => {
  for (const a of Object.values(animals)) {
    assert.equal(a.role, a.roles[0]);
    assert.ok(a.roles.length === 1 || a.roles.length === 2);
    assert.equal(new Set(a.roles).size, a.roles.length);
    for (const role of a.roles) assert.ok(['射手', '战士', '坦克', '刺客', '辅助'].includes(role));
  }
  assert.deepEqual(animals.frog.roles, ['辅助', '射手']);
  assert.deepEqual(animals.panda.roles, ['坦克', '辅助']);
  assert.deepEqual(animals.cat.roles, ['射手']);
});

test('同为 12 金币，刺客克射手、射手克反伤前排、反伤前排克刺客', () => {
  const squads = ['crab crab', 'cat cat cat', 'hedgehog hedgehog hamster'];
  squads.forEach((s, i) => {
    const next = squads[(i + 1) % squads.length];
    assert.equal(cost(team(s)), 12);
    assert.equal(fight(s, next).winner, 'mine');
    assert.equal(fight(next, s).winner, 'theirs');
  });
  assert.equal(fight('pig pig pig pig', 'cat cat cat').winner, 'mine');
});

test('同档坦克更能承伤，袋鼠飞踢对坦克加倍破阵', () => {
  for (const [front, fighter] of [['pig', 'dog'], ['hedgehog', 'koala'], ['panda', 'penguin'],
      ['turtle', 'bear'], ['polar', 'tiger']]) {
    assert.ok(animals[front].hp >= animals[fighter].hp * 1.25);
  }
  assert.equal(shots(fight('kangaroo', 'turtle'))[1].amount, animals.kangaroo.atk + 16);
  assert.equal(fight('kangaroo chick', 'turtle').winner, 'mine');
});

test('自动阵型和手排均使用全宽地图。大队伍按己方数量求每个独立的出生坐标', () => {
  assert.equal(Formation.width, 3400);
  const mine = copies('chick', 100),
    theirs = [
      { id: 'cat', slot: 0 },
      { id: 'dog', slot: 48 },
    ];
  const result = simulate(mine, theirs);
  for (const [side, roster] of [mine, theirs].entries()) {
    const slots = Formation.slots(roster);
    assert.equal(new Set(slots).size, roster.length);
    for (const [i, slot] of slots.entries()) {
      const key = (side ? 't' : 'm') + i;
      const u = unit(result, 0, key);
      const { x, y } = Formation.point(slot, side, roster.length);
      assert.equal(u.x, x);
      assert.equal(u.y, y);
      assert.ok(Math.abs(x) >= 880 && Math.abs(x) <= 1550);
      assert.equal(u.maxHp, animals[u.id].hp);
    }
  }
  assert.equal(result.frames[0].units.length, 102);
  assert.equal(result.winner, 'mine');
});

test('双方按移速相向前进，近战约 6 至 9 秒接敌，长射程比前排早 2 至 4 秒出手', () => {
  const run = fight('panda cat', 'panda cat');
  for (const key of ['m0', 'm1', 't0', 't1']) {
    const a = unit(run, 0, key),
      b = unit(run, 50, key);
    const advance = Math.abs(a.x) - Math.abs(b.x);
    assert.ok(advance > 0);
    assert.ok(Math.abs(advance - animals[a.id].speed * 0.05) < 1e-6);
  }
  const close = shots(run)[0],
    far = shots(run, 'm1')[0];
  assert.ok(close.at >= 6000 && close.at <= 9000);
  assert.ok(close.at - far.at >= 2000 && close.at - far.at <= 4000);
  assert.ok(unit(run, far.at + 50, 'm1').x === unit(run, far.at + 100, 'm1').x);
  assert.ok(unit(run, far.at, 'm0').x < unit(run, far.at + 100, 'm0').x);
  const impact = actions(run, 'hit', 'm1')[0];
  assert.equal(impact.at, far.at + far.duration);
  assert.equal(unit(run, far.at, 't0').hp, animals.panda.hp);
});

test('全图鉴逐一镜像，出手都在射程内，远攻各有对应的投射物，近战不投掷', () => {
  const projectiles = {
    cat: 'yarn',
    bunny: 'carrot',
    dragon: 'fire',
    octopus: 'drop',
    frog: 'bubble',
    spider: 'web',
    butterfly: 'blossom',
  };
  for (const id of ids) {
    const run = fight(id, id);
    assert.equal(run.winner, 'draw', id);
    assert.equal(actions(run, 'depart').length, 1, id);
    assert.equal(actions(run, 'depart')[0].at, actions(run, 'depart', 't0')[0].at, id);
    assert.ok(shots(run).length >= 2, id);
    for (const shot of shots(run)) {
      const a = unit(run, shot.at),
        b = unit(run, shot.at, 't0');
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= animals[id].range + 1e-6, id);
      assert.equal(shot.projectile, projectiles[id] || null, id);
      assert.ok(shot.duration > 0 && shot.duration <= 700);
    }
  }
});

test('橘猫退场后，在途毛线球仍按时命中', () => {
  const run = fight('cat', 'dog cat');
  const last = shots(run).at(-1);
  assert.ok(actions(run, 'depart')[0].at < last.at + last.duration);
  assert.equal(actions(run, 'hit').at(-1).at, last.at + last.duration);
});

test('小鸡只为同伴打气一次，考拉为身边伙伴加生命上限', () => {
  const run = simulate(
    [
      { id: 'chick', slot: 23 },
      { id: 'dog', slot: 24 },
      { id: 'chick', slot: 25 },
    ],
    team('polar')
  );
  assert.equal(unit(run, 0, 'm1').atk, animals.dog.atk + 1);
  assert.equal(actions(run, 'skill')[0].target, 'm1');
  assert.equal(actions(run, 'skill', 'm2').length, 0);
  const dog = unit(fight('koala dog', 'bear'), 0, 'm1');
  assert.equal(dog.hp, animals.dog.hp + 16);
  assert.equal(dog.hp, dog.maxHp);
});

test('小鸡不会彼此叠加打气，全买小鸡可以过教学关，但无法一路通关', () => {
  const results = stages.map((s) => simulate(copies('chick', s.budget), s.team, false).winner);
  assert.equal(results[0], 'mine');
  assert.ok(results.slice(1).every((winner) => winner === 'theirs'));
});

test('小狗首击、橘猫交替强化和仓鼠前两击蓄力均能立刻生效', () => {
  for (const [id, expected] of [
    ['dog', [8, 4, 4, 4]],
    ['cat', [6, 3, 6, 3]],
    ['hamster', [3, 4, 4, 4]],
  ]) {
    assert.deepEqual(
      shots(fight(id, 'pig'))
        .slice(0, 4)
        .map((e) => e.amount),
      expected,
      id
    );
  }
});

test('投射物遇到小猪减伤，刺猬仅反弹近战且反刺不递归', () => {
  const range = fight('cat', 'pig');
  assert.equal(actions(range, 'hit')[0].amount, shots(range)[0].amount - 4);
  assert.equal(actions(range, 'hit')[1].amount, shots(range)[1].amount - 2);
  const close = fight('dog', 'hedgehog');
  const hit = actions(close, 'hit')[0];
  assert.ok(
    actions(close, 'hit', 't0').some((e) => e.at === hit.at && e.amount === Math.ceil(hit.amount / 2))
  );
  assert.equal(actions(fight('cat', 'hedgehog'), 'skill', 't0').length, 0);
  const both = fight('hedgehog', 'hedgehog');
  assert.ok(actions(both, 'skill').length <= shots(both).length);
});

test('狐狸闪避首击后提速，棕熊受伤强化攻击，企鹅开场为自己和近邻缩短出手间隔', () => {
  const run = fight('fox', 'pig'),
    fox = shots(run);
  assert.equal(actions(run, 'hit', 't0')[0].amount, 1);
  assert.equal(fox.at(-1).at - fox.at(-2).at, 850);
  const bear = fight('bear', 'polar');
  assert.equal(unit(bear, actions(bear, 'skill')[0].at).atk, animals.bear.atk + 6);
  const relay = fight('penguin dog', 'bear'),
    skill = actions(relay, 'skill')[0];
  assert.equal(skill.at, 0);
  assert.equal(skill.target, 'm1');
  for (const key of ['m0', 'm1']) {
    const shot = shots(relay, key)[0];
    const u = unit(relay, shot.at, key);
    assert.equal(u.ready - shot.at, Math.round((animals[u.id].interval * 0.8) / 50) * 50);
  }
});

test('兔子急救、熊猫群疗、蝴蝶每次命中治疗，均不越过生命上限', () => {
  const bunny = fight('bunny pig', 'bear'),
    panda = fight('panda pig', 'lion'),
    butterfly = fight('butterfly pig', 'bear');
  assert.deepEqual(
    actions(bunny, 'heal').map((e) => [e.target, e.amount]),
    [['m1', 18]]
  );
  assert.deepEqual(
    actions(panda, 'heal').map((e) => [e.target, e.amount]),
    [
      ['m0', 8],
      ['m1', 8],
    ]
  );
  const hits = actions(butterfly, 'hit');
  assert.ok(actions(butterfly, 'heal').length > 0);
  for (const heal of actions(butterfly, 'heal')) {
    const i = hits.findIndex((e) => e.at === heal.at);
    assert.ok(i >= 0);
    assert.ok(heal.amount > 0 && heal.amount <= 8);
  }
  const mirror = fight('butterfly', 'butterfly');
  assert.equal(actions(mirror, 'heal').length, 4);
  assert.ok(mirror.duration < 30000);
  for (const run of [bunny, panda, butterfly]) {
    for (const frame of run.frames) assert.ok(frame.units.every((u) => u.hp <= u.maxHp));
  }
});

test('熊猫和独角兽的群疗最多覆盖四位，独角兽给每位存活队友最多恢复 12 点', () => {
  const party = fight('panda pig pig pig pig pig', 'bear bear bear bear bear bear');
  const meals = actions(party, 'heal');
  assert.equal(meals.length, 4);
  const after = party.frames.find((f) => f.at === meals[0].at);
  const hurt = after.units
    .filter((u) => u.key.startsWith('m') && u.hp > 0)
    .map((u) => ({ key: u.key, ratio: (u.hp - (meals.find((h) => h.target === u.key)?.amount ?? 0)) / u.maxHp }))
    .filter((u) => u.ratio < 1)
    .sort((a, b) => a.ratio - b.ratio);
  assert.ok(hurt.length > 4);
  assert.deepEqual(meals.map((e) => e.target), hurt.slice(0, 4).map((u) => u.key));
  assert.ok(meals.every((e) => e.amount === 8));

  const revival = fight('unicorn turtle turtle turtle turtle turtle turtle', 'lion dragon lion dragon');
  const heals = actions(revival, 'heal').filter((e) => e.target !== 'm0');
  assert.equal(heals.length, 4);
  assert.equal(Math.max(...heals.map((e) => e.amount)), 12);
});

test('小马首次冲撞、袋鼠每两次飞踢一次，均有短暂击退', () => {
  for (const [id, enemy, index, bonus, shift] of [
    ['horse', 'bear', 0, 14, 160],
    ['kangaroo', 'bear', 1, 8, 125],
  ]) {
    const run = fight(id, enemy),
      hit = actions(run, 'hit')[index];
    assert.equal(hit.amount, animals[id].atk + bonus);
    const before = unit(run, hit.at, 't0'),
      after = unit(run, hit.at + 250, 't0');
    assert.ok(Math.abs(after.x - before.x - shift) < 1e-6);
    assert.ok(before.ready >= hit.at + 250);
  }
});

test('陆龟仅抵挡一次致命伤，缩壳 3 秒后才会退场', () => {
  const run = fight('turtle', 'tiger'),
    skills = actions(run, 'skill');
  assert.equal(skills.length, 1);
  const at = skills[0].at;
  for (let i = 0; i < 3000; i += 50) {
    assert.equal(unit(run, at + i).status, 'guard');
    assert.equal(unit(run, at + i).hp, 1);
  }
  assert.ok(actions(run, 'depart')[0].at >= at + 3000);
});

test('青蛙只在首颗泡泡命中时减攻，蛛网只延长一次出手间隔', () => {
  const frog = fight('frog', 'bear'),
    at = actions(frog, 'hit')[0].at;
  assert.equal(actions(frog, 'skill').length, 1);
  assert.equal(unit(frog, at - 50, 't0').atk, animals.bear.atk);
  assert.equal(unit(frog, at, 't0').atk, animals.bear.atk - 3);
  const web = fight('spider', 'turtle'),
    attacks = shots(web, 't0');
  assert.equal(unit(web, actions(web, 'skill')[0].at, 't0').status, 'web');
  assert.equal(attacks[1].at - attacks[0].at, animals.turtle.interval * 2);
  assert.equal(attacks[2].at - attacks[1].at, animals.turtle.interval);
});

test('狮吼降低周围敌人的攻击并波及旁边的对手，老虎首击及追击残血目标时有奖励伤害', () => {
  const lion = fight('lion', 'pig pig'),
    at = actions(lion, 'skill')[0].at;
  for (const key of ['t0', 't1']) assert.equal(unit(lion, at, key).atk, 1);
  assert.equal(unit(lion, at).atk, animals.lion.atk);
  assert.deepEqual(
    actions(lion, 'hit')
      .filter((e) => e.at === at)
      .map((e) => e.amount),
    [11, 8]
  );
  const tiger = fight('tiger', 'bear');
  assert.ok(shots(tiger).some((e) => e.boost));
  for (const e of shots(tiger)) {
    const t = unit(tiger, e.at - 50, e.target);
    assert.equal(e.amount, animals.tiger.atk + (t.hp <= t.maxHp * 0.4 ? 18 : shots(tiger)[0] === e ? 6 : 0));
  }
});

test('北极熊周期性冻结，章鱼墨汁能同时定住两名相邻对手', () => {
  const polar = fight('polar', 'bear');
  assert.deepEqual(
    actions(polar, 'skill').map((e) => e.at),
    [0, 3].map((i) => actions(polar, 'hit')[i].at)
  );
  const freeze = actions(polar, 'skill')[0].at;
  assert.equal(unit(polar, freeze, 't0').status, 'snow');
  assert.ok(shots(polar, 't0').every((e) => e.at < freeze || e.at >= freeze + 2000));
  const ink = simulate(team('octopus'), [
    { id: 'pig', slot: 24 },
    { id: 'pig', slot: 25 },
  ]);
  const at = actions(ink, 'skill')[0].at;
  for (const key of ['t0', 't1']) {
    const t = unit(ink, at, key);
    assert.equal(t.status, 'ink');
    assert.equal(unit(ink, at + 950, key).x, t.x);
    assert.ok(unit(ink, at + 1000, key).x < t.x);
  }
});

test('龙息从第一发起就有范围伤害和持续灼烧，分散布阵能避开溅射', () => {
  const duel = (slot) =>
    simulate(team('dragon'), [
      { id: 'polar', slot: 24 },
      { id: 'polar', slot },
    ]);
  const together = duel(25),
    apart = duel(26);
  const hits = actions(together, 'hit'),
    at = hits[0].at;
  assert.deepEqual(
    hits.filter((e) => e.at === at).map((e) => e.amount),
    [20, 3]
  );
  for (const key of ['t0', 't1']) {
    assert.equal(unit(together, at, key).status, 'burn');
    const burns = hits.filter((e) => e.target === key && e.burn);
    assert.deepEqual(
      burns.slice(0, 3).map((e) => [e.at - at, e.amount]),
      [
        [1000, 2],
        [2000, 2],
        [3000, 2],
      ]
    );
  }
  const spread = actions(apart, 'hit');
  assert.equal(spread.filter((e) => e.at === spread[0].at).length, 1);
});

test('独角兽首次倒下满血复活，其他存活伙伴同时回血，第二次才退场', () => {
  const run = fight('unicorn pig', 'lion tiger'),
    skills = actions(run, 'skill');
  assert.equal(skills.length, 1);
  const at = skills[0].at;
  assert.deepEqual(
    actions(run, 'heal').map((e) => [e.target, e.amount]),
    [
      ['m0', animals.unicorn.hp],
      ['m1', 8],
    ]
  );
  assert.equal(unit(run, at).hp, unit(run, at).maxHp);
  assert.equal(actions(run, 'depart').length, 1);
  assert.ok(actions(run, 'depart')[0].at > at);
});

test('同为 24 费，巨龙能清理密集小队，控制和前排掩护能克制巨龙', () => {
  const dragon = team('dragon');
  for (const enemy of [copies('chick', 24), copies('dog', 8), copies('hamster', 12)]) {
    assert.equal(cost(enemy), cost(dragon));
    assert.equal(simulate(dragon, enemy, false).winner, 'mine');
  }
  const mixed = team('octopus pig spider hamster');
  assert.equal(cost(mixed), cost(dragon));
  assert.equal(simulate(mixed, dragon, false).winner, 'mine');
});

test('螃蟹和龙虾按镜像位置绕后，途中不交战。落地后优先袭击附近射手，可被反击', () => {
  for (const [id, duration] of [
    ['crab', 2200],
    ['lobster', 1950],
  ]) {
    const run = fight('dog ' + id, 'cat pig');
    const start = unit(run, 0, 'm1'),
      landed = unit(run, duration, 'm1');
    assert.equal(start.status, 'dash');
    assert.ok(Math.abs(landed.x + start.x) < 25 && Math.abs(landed.y - start.y) < 25);
    assert.notEqual(landed.status, 'dash');
    assert.ok(
      run.events
        .filter((e) => e.type === 'attack' && (e.source === 'm1' || e.target === 'm1'))
        .every((e) => e.at >= duration)
    );
    const hit = actions(run, 'hit', 'm1')[0];
    assert.equal(hit.target, 't0');
    assert.ok(actions(run, 'hit', 't0').some((e) => e.target === 'm1'));
    // 远离刺客的对方前排继续推进，优先攻击正面队友。
    assert.ok(unit(run, 3000, 't1').x < unit(run, 2000, 't1').x);
    assert.equal(shots(run, 't1')[0].target, 'm0');
    if (id === 'crab') {
      assert.equal(unit(run, hit.at, 't0').status, 'claw');
      assert.ok(shots(run, 't0').every((e) => e.at < hit.at || e.at >= hit.at + 2200));
    } else assert.equal(shots(run, 'm1')[0].amount, animals.lobster.atk + 10);
  }
});
test('近战与远程各自计算连续命中减伤，短时间堆叠也至少保留 1 点伤害', () => {
  for (const [id, expected] of [
    ['cat', [6, 4]],
    ['dog', [8, 5]],
  ]) {
    const run = fight(id + ' ' + id, 'turtle');
    const hits = run.events.filter((e) => e.type === 'hit' && e.target === 't0');
    assert.ok(hits[1].at - hits[0].at < 450);
    assert.deepEqual(
      hits.slice(0, 2).map((e) => e.amount),
      expected
    );
    assert.equal(hits[2].amount, animals[id].atk);
  }
  const mixed = fight('panda cat', 'panda cat');
  const hits = mixed.events.filter((e) => e.type === 'hit' && e.target === 't0');
  assert.ok(hits[2].at - hits[1].at < 450);
  // 调整攻速会改变到达顺序，按来源分别核对原额伤害。
  assert.deepEqual(
    Object.fromEntries(hits.slice(1, 3).map((e) => [e.source, e.amount])),
    { m0: animals.panda.atk, m1: animals.cat.atk }
  );
  const swarm = fight('chick chick chick', 'pig');
  assert.ok(swarm.events.filter((e) => e.type === 'hit' && e.target === 't0').every((e) => e.amount === 1));
});

test('快速模拟的技能统计逐只逐次，与完整录像完全一致', () => {
  const mine = team('lobster dog cat dragon bunny panda crab');
  const theirs = team('dragon unicorn pig cat crab');
  const expected = simulate(mine, theirs)
    .events.filter((e) => e.type === 'skill')
    .map((e) => [e.source, e.at]);
  const observed = [];
  simulate(mine, theirs, false, (key, id, at) => observed.push([key, at]));
  assert.deepEqual(observed, expected);
});

test('百只同种伙伴独立交锋，镜像不会卡死，批量录像保持等间隔并包含收尾', () => {
  const roster = copies('chick', 100);
  const run = simulate(roster, roster);
  assert.equal(run.winner, 'draw');
  assert.equal(run.events.filter((e) => e.type === 'depart').length, 200);
  assert.equal(run.frames.at(-1).at, run.duration);
  assert.ok(run.duration < 60000);
  for (const [i, frame] of run.frames.entries()) {
    assert.equal(frame.at, i * run.frames[1].at);
    assert.equal(frame.units.length, 200);
    for (let j = 0; j < 100; j++) {
      const a = frame.units[j],
        b = frame.units[j + 100];
      assert.equal(a.hp, b.hp);
      assert.ok(a.x === -b.x && a.y === b.y);
      assert.ok(Math.abs(a.x) <= 1630 && Math.abs(a.y) <= 430);
    }
  }
});

test('一千组随机编队交换阵营后胜负对称、耗时相同，未触及超时上限', () => {
  let seed = 1234;
  const random = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed * n) / 4294967296);
  };
  const roster = () => Array.from({ length: 1 + random(16) }, () => ({ id: ids[random(ids.length)] }));
  for (let i = 0; i < 1000; i++) {
    const a = roster(),
      b = roster(),
      left = simulate(a, b, false),
      right = simulate(b, a, false);
    assert.equal(left.duration, right.duration);
    assert.equal(left.winner, { draw: 'draw', mine: 'theirs', theirs: 'mine' }[right.winner]);
    assert.ok(left.duration < 90000);
  }
});
