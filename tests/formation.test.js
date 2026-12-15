'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/config.js');
require('../js/formation.js');
const { animals, Formation: F } = globalThis.EmojiDaLuanDou;
const teamOf = (count, ids = ['dog']) =>
  Array.from({ length: count }, (_, i) => ({ id: ids[i % ids.length] }));

test('相同动物逐只上场，场地向外扩展且双方镜像', () => {
  assert.equal(F.width, 3400);
  for (const n of [0, 1, 6, 40, 49, 50, 80, 81, 82, 128, 1000]) {
    const team = teamOf(n);
    const { size, order } = F.board(n);
    assert.ok(size >= 6 && size ** 2 >= n);
    assert.equal(order.length, size ** 2);
    assert.equal(new Set(order).size, order.length);
    const slots = F.slots(team);
    assert.equal(slots.length, n);
    assert.equal(new Set(slots).size, n);
    assert.deepEqual(slots, F.slots(team));
    assert.deepEqual(team, teamOf(n));
    const coords = new Set();
    for (const slot of slots) {
      assert.ok(F.valid(slot, n));
      const { x, y } = F.point(slot, 0, n);
      assert.deepEqual(F.point(slot, 1, n), { x: -x, y });
      assert.ok(x <= -880 && x >= -1550 && Math.abs(y) <= 360);
      coords.add(`${x},${y}`);
    }
    assert.equal(coords.size, n);
    for (const bad of [-1, 1.5, null, undefined, '0', size ** 2]) assert.equal(F.valid(bad, n), false);
  }
});

test('近战从最前一列向两翼铺开，坦克居中，站满后再换列', () => {
  for (const id of ['dog', 'turtle', 'chick']) {
    const [front] = F.slots([{ id }]);
    assert.deepEqual(F.point(front, 0, 1), { x: -880, y: 0 });
  }
  const team = teamOf(7, ['dog', 'dog', 'turtle', 'dog', 'dog', 'dog', 'dog']);
  const line = F.slots(team).map((s) => F.point(s, 0, 7));
  assert.ok(line.every(({ x }) => x === -880));
  assert.equal(line[2].y, 0);
  assert.equal(new Set(line.map(({ y }) => y)).size, 7);
  const second = F.slots(teamOf(8)).map((s) => F.point(s, 0, 8));
  assert.equal(second.filter(({ x }) => x === -880).length, 7);
  assert.ok(second[7].x < -880);
});

test('不同射程的远程优先分列，近战在前，队伍扩容时不倒挂', () => {
  const trio = teamOf(3, ['dog', 'frog', 'cat']);
  assert.ok(new Set(F.slots(trio).map((s) => F.point(s, 0, 3).y)).size > 1);
  const ranks = teamOf(6, ['cat', 'dog', 'bunny', 'frog', 'spider', 'dragon']);
  const xs = F.slots(ranks).map((s) => F.point(s, 0, ranks.length).x);
  ranks.forEach((a, i) =>
    ranks.forEach((b, j) => {
      if (animals[a.id].range < animals[b.id].range) assert.ok(xs[i] > xs[j]);
    })
  );
  for (const n of [6, 40, 80, 150]) {
    const team = teamOf(n, ['cat', 'dog', 'frog', 'turtle', 'dog', 'dragon']);
    const order = F.slots(team).map((s, i) => ({
      ...F.point(s, 0, n),
      range: animals[team[i].id].range,
    }));
    const front = order.filter((u) => u.range < 300);
    const back = order.filter((u) => u.range > 600);
    assert.ok(Math.max(...front.map((u) => u.x)) > Math.min(...back.map((u) => u.x)));
    for (const a of order) {
      for (const b of order) {
        if (a.range < b.range) assert.ok(a.x >= b.x);
      }
    }
  }
  const group = F.slots(teamOf(6, ['cat'])).map((s) => F.point(s, 0, 6));
  assert.equal(new Set(group.map((p) => p.y)).size, 6);
  assert.ok(group.every((p) => p.x < -1215));
});

test('两种刺客优先从后排两翼镜像突袭，手动换位后提示跟随实际位置', () => {
  const team = teamOf(6, ['crab', 'lobster', 'dog', 'turtle', 'cat', 'frog']);
  const slots = F.slots(team);
  const [a, b] = slots.map((s) => F.point(s, 0, team.length));
  assert.ok(a.x < -1215 && b.x < -1215 && a.y < 0 && b.y > 0);
  assert.equal(F.mirrorLabel(slots[0], team.length), '上路后排');
  assert.equal(F.mirrorLabel(slots[1], team.length), '下路后排');
  assert.equal(new Set(slots).size, team.length);
  F.assign(team, F.move(slots, slots[0], slots[3]));
  assert.equal(F.mirrorLabel(F.slots(team)[0], team.length), '中路前排');
});

test('混编满盘时保留手动位置，自动安置剩余成员并维持射程顺序', () => {
  for (const n of [48, 49, 50, 81, 82, 121, 225]) {
    const team = teamOf(n, Object.keys(animals));
    const { order } = F.board(n);
    team.forEach((u, i) => {
      if (i % 5 === 0) u.slot = order[i];
    });
    const slots = F.slots(team);
    assert.equal(new Set(slots).size, n);
    assert.ok(slots.every((s) => F.valid(s, n)));
    const pending = [];
    team.forEach((u, i) => {
      if (u.slot !== undefined) assert.equal(slots[i], u.slot);
      else if (animals[u.id].role !== '刺客') {
        pending.push({ range: animals[u.id].range, x: F.point(slots[i], 0, n).x });
      }
    });
    pending.sort((a, b) => a.range - b.range || b.x - a.x);
    for (let i = 1; i < pending.length; i++) assert.ok(pending[i - 1].x >= pending[i].x);
  }
});

test('点空格移动，点同种伙伴交换，可撤销自定义布阵', () => {
  const team = teamOf(6);
  const auto = F.slots(team);
  const moved = F.move(auto, auto[0], 0);
  assert.deepEqual(moved, [0, ...auto.slice(1)]);
  const swapped = F.move(moved, 0, moved[1]);
  assert.deepEqual(swapped, [moved[1], 0, ...moved.slice(2)]);
  assert.deepEqual(F.move(swapped, -1, 0), swapped);
  assert.deepEqual(F.move(swapped, 0, 500), swapped);
  assert.deepEqual(F.slots(team), auto);
  F.assign(team, swapped);
  assert.deepEqual(F.slots(team), swapped);
  F.assign(team, null);
  assert.deepEqual(team, teamOf(6));
  assert.deepEqual(F.slots(team), auto);
});

test('跨越扩容边界时保留手排，缩容时自动安置越界与冲突的成员', () => {
  const team = teamOf(49);
  const first = F.slots(team);
  F.assign(team, first);
  team.push({ id: 'cat' });
  const expanded = F.slots(team);
  assert.deepEqual(expanded.slice(0, -1), first);
  const outer = F.board(team.length).order[0];
  const moved = F.move(expanded, expanded[0], outer);
  F.assign(team, moved);
  assert.equal(team[0].slot, outer);
  assert.equal(F.point(outer, 0, team.length).x, -1550);
  assert.match(F.label(outer, team.length), /第1行/);
  team.pop();
  team[1].slot = team[2].slot;
  const shrunk = F.slots(team);
  assert.equal(new Set(shrunk).size, team.length);
  assert.equal(shrunk[1], first[2]);
  assert.deepEqual(shrunk.slice(3), first.slice(3));
  assert.ok(shrunk.every((s) => F.valid(s, team.length)));
});
