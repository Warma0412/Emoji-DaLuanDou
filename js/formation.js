/* 左列是我方后排，敌方沿战场中线镜像。每只动物独占一格，格号与种类无关。 */
(() => {
  'use strict';
  const { animals } = globalThis.EmojiDaLuanDou;
  const longestRange = Math.max(...Object.values(animals).map((a) => a.range));
  const sizeOf = (count = 0) => Math.max(7, Math.ceil((Math.sqrt(count) - 1) / 2) * 2 + 1);
  const valid = (n, count) => Number.isInteger(n) && n >= 0 && n < sizeOf(count) ** 2;

  // 中心的 7×7 按行编号，扩容只在四周加一圈，手排的格号仍然相邻。
  const boards = new Map();
  function board(count) {
    const size = sizeOf(count);
    if (boards.has(size)) return boards.get(size);
    const mid = (size - 1) / 2;
    const rows = Array.from({ length: size ** 2 }, (_, i) => {
      const x = (i % size) - mid,
        y = Math.floor(i / size) - mid;
      return { x, y, ring: Math.max(3, Math.abs(x), Math.abs(y)) };
    });
    const cells = rows.slice().sort((a, b) => a.ring - b.ring);
    cells.forEach((cell, n) => {
      cell.slot = n;
    });
    const layout = { size, mid, cells, order: rows.map((cell) => cell.slot) };
    boards.set(size, layout);
    return layout;
  }

  function point(slot, side = 0, count) {
    const { mid, cells } = board(count);
    const { x, y } = cells[slot];
    return {
      x: (side ? -1 : 1) * Math.round(-1215 + (335 * x) / mid),
      y: Math.round((360 * y) / mid),
    };
  }
  function label(slot, count) {
    const { mid, cells } = board(count);
    const { x, y } = cells[slot];
    return `第${mid + 1 + y}行第${mid + 1 + x}列 · ${rank(x)}`;
  }
  const rank = (x) => (x > 0 ? '前排' : x < 0 ? '后排' : '中排');
  function mirrorLabel(slot, count) {
    const { x, y } = board(count).cells[slot];
    return (y < 0 ? '上路' : y > 0 ? '下路' : '中路') + rank(x);
  }

  // 远程从射程最长的一档开始安排。尽量独占一列，空间不足时让相邻档共用一列。
  function placeRanged(ranged, free, mid, result) {
    let depth = 0;
    const groups = [];
    for (const { i, range } of ranged) {
      if (groups.at(-1)?.range !== range) {
        depth = Math.min(mid * 2, Math.max(depth + 1, Math.round((mid * 2 * range) / longestRange)));
        groups.push({ range, depth, members: [] });
      }
      groups.at(-1).members.push(i);
    }
    let end = free.length,
      remaining = ranged.length;
    for (const [index, group] of groups.reverse().entries()) {
      remaining -= group.members.length;
      let start = end - group.members.length;
      // 空格按从前到后、从中间向两翼排序。回到目标列的首个空格，同时给较短射程留足空间。
      while (
        start > remaining &&
        (mid - free[start - 1].x >= group.depth || free[start - 1].x === free[start].x)
      )
        start--;
      const stagger =
        index % 2 && group.members.length === 1 && start + 1 < end && free[start].x === free[start + 1].x;
      group.members.forEach((i, j) => {
        result[i] = free[start + j + Number(stagger)].slot;
      });
      end = start;
      while (end > remaining && free[end - 1].x === free[end].x) end--;
    }
  }

  function slots(team) {
    const { mid, cells } = board(team.length);
    const result = [],
      taken = new Set(),
      melee = [],
      assassins = [],
      ranged = [];
    for (const [i, u] of team.entries()) {
      if (valid(u.slot, team.length) && !taken.has(u.slot)) {
        taken.add(u.slot);
        result[i] = u.slot;
      } else {
        const { range, role } = animals[u.id];
        if (role === '刺客') assassins.push(i);
        else if (range < 300) melee.push({ i, range, role });
        else ranged.push({ i, range });
      }
    }
    if (taken.size === team.length) return result;
    const free = cells.filter((c) => !taken.has(c.slot));
    // 刺客直冲对方镜像位置，优先安排在后排两翼。
    if (assassins.length) {
      const flank = ({ x, y }) => 2 * Math.abs(x + Math.round(mid / 4)) + Math.abs(Math.abs(y) - 1);
      free.sort((a, b) => flank(a) - flank(b));
      assassins.forEach((i, j) => {
        result[i] = free[j].slot;
      });
      free.splice(0, assassins.length);
    }
    // 近战先铺满最前列。同列内坦克居中，近战同伴分守两翼。
    free.sort((a, b) => b.x - a.x || Math.abs(a.y) - Math.abs(b.y) || a.y - b.y);
    const tanksFirst = (a, b) => Number(b.role === '坦克') - Number(a.role === '坦克');
    melee.sort((a, b) => a.range - b.range || tanksFirst(a, b));
    for (let i = 0; i < melee.length; ) {
      let end = i + 1;
      while (end < melee.length && free[end].x === free[i].x) end++;
      const column = melee.slice(i, end).sort(tanksFirst);
      for (const u of column) result[u.i] = free[i++].slot;
    }
    ranged.sort((a, b) => a.range - b.range);
    placeRanged(ranged, free.slice(melee.length), mid, result);
    return result;
  }

  function assign(team, positions) {
    team.forEach((u, i) => {
      if (positions) u.slot = positions[i];
      else delete u.slot;
    });
  }
  function move(positions, from, to) {
    if (!valid(from, positions.length) || !valid(to, positions.length) || !positions.includes(from))
      return positions;
    return positions.map((s) => (s === from ? to : s === to ? from : s));
  }
  globalThis.EmojiDaLuanDou.Formation = { point, slots, assign, move, valid, label, mirrorLabel, board, width: 3400 };
})();
