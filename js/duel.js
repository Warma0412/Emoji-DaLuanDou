/* 等额对战只保留这一局。撤回、重新布阵不影响故事存档。 */
(() => {
  'use strict';
  const { animals, stages, createRoster } = EmojiDaLuanDou;
  const p = { team: [], enemy: [], gold: 0, budget: 0, stage: 0 };
  const roster = createRoster(p);
  const { price } = roster;
  const ids = p.shop;
  const role = (name) => ids.filter((id) => animals[id].role === name);
  const fighters = role('战士'),
    tanks = role('坦克'),
    shooters = role('射手');
  const frontline = [...fighters, ...tanks];
  const regular = ids.filter((id) => animals[id].role !== '刺客');
  const specials = [...role('刺客'), ...role('辅助').filter((id) => price(id) > 8)];
  const roll = (n) => Math.floor(Math.random() * n);
  const choose = (pool) => pool[roll(pool.length)];

  // 列出前排、近战和后排的所有搭配。不同预算只需从可负担的组合里选取。
  const cores = [];
  for (const tank of tanks)
    for (const fighter of fighters)
      for (const shooter of shooters) {
        const group = [tank, fighter, shooter];
        const costs = group.map(price);
        cores.push({
          group,
          total: costs.reduce((a, b) => a + b),
          high: Math.max(...costs),
          low: Math.min(...costs),
        });
      }
  const coreCost = Math.min(...cores.map((c) => c.total));

  const coverSquads = [
    ['hamster', 'pig', 'lobster', 'cat'],
    ['hedgehog', 'horse', 'cat', 'hamster'],
    ['pig', 'hamster', 'penguin', 'spider'],
    ['dog', 'panda', 'chick', 'cat', 'cat'],
    ['dog', 'panda', 'cat', 'frog', 'chick'],
    ['pig', 'hamster', 'cat', 'butterfly'],
    ['pig', 'bear', 'cat', 'hamster', 'chick'],
    ['hedgehog', 'pig', 'bear', 'cat', 'chick'],
    ['pig', 'bear', 'spider', 'cat'],
    ['pig', 'bear', 'frog', 'cat', 'chick'],
    ['pig', 'turtle', 'bear', 'cat', 'chick'],
    ['pig', 'lion', 'polar', 'spider', 'chick'],
    ['pig', 'bear', 'unicorn', 'cat', 'hedgehog', 'chick'],
  ].map((group) => ({ group, total: group.reduce((n, id) => n + price(id), 0) }));

  function opponent(budget) {
    let gold = budget,
      front = 0,
      back = 0;
    const team = [],
      counts = new Map();
    const count = (id) => counts.get(id) || 0;
    function add(id) {
      team.push({ id });
      counts.set(id, count(id) + 1);
      gold -= price(id);
      if (frontline.includes(id)) front++;
      if (animals[id].projectile) back++;
    }
    function recruit(pool, reserve = 0) {
      const available = pool.filter((id) => price(id) + reserve <= gold);
      if (!available.length) return false;
      const min = Math.min(...available.map(count));
      add(choose(available.filter((id) => count(id) === min)));
      return true;
    }

    // 招募前就生成机器人。小额局有时用反刺拦截快攻，或让小猪掩护冲阵。
    const covered = coverSquads.filter((squad) => squad.total <= gold);
    if (covered.length && gold < 48 && roll(4) === 0) {
      choose(covered).group.forEach(add);
    } else if (gold >= coreCost) {
      // 偶尔派刺客切后排或带高费辅助，先为三种主力留出预算。
      if (roll(5) < 2) recruit(specials, coreCost);
      const affordable = cores.filter((c) => c.total <= gold && (c.low <= 4 || c.total < gold));
      const strong = affordable.filter((c) => c.high >= 8);
      const core = choose(strong.length ? strong : affordable);
      core.group.forEach(add);
      if (core.low > 4) recruit(regular.filter((id) => price(id) <= 4));
    } else if (gold > price(shooters[0])) {
      // 小额局先给射手配一名前排，只有一枚余钱时改带小鸡。
      if (!recruit(frontline, price(shooters[0]))) add('chick');
      recruit(shooters);
    }
    // 优先补不同种类的队员，远程人数追上前排后补战士或坦克。
    while (gold > 0) {
      if (!recruit(front > back ? regular : frontline)) add('chick');
    }
    return team.sort((a, b) => animals[a.id].range - animals[b.id].range);
  }

  function start(budget = 40) {
    if (!Number.isInteger(budget) || budget < 1 || budget > EmojiDaLuanDou.maxBudget)
      throw new RangeError(`请选择 1 到 ${EmojiDaLuanDou.maxBudget} 枚整数金币`);
    p.enemy = opponent(budget);
    p.stage = roll(stages.length);
    p.budget = budget;
    roster.clear();
    return p;
  }
  window.Duel = { p, start, ...roster };
})();
