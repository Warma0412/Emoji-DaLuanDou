/* 50 毫秒固定步长。先同时移动，再出手，最后结算本步所有命中与复苏。 */
(() => {
  'use strict';
  const { animals, stats, Formation } = globalThis.EmojiDaLuanDou;
  const tick = 50;
  const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const distance = (a, b) => Math.sqrt(distance2(a, b));
  const alive = (u) => u.hp > 0;
  const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
  function makeTeam(team, side) {
    const slots = Formation.slots(team);
    return team.map(({ id }, index) => {
      const s = stats({ id });
      const origin = Formation.point(slots[index], side, team.length);
      return {
        key: (side ? 't' : 'm') + index,
        id,
        side,
        ...s,
        ...origin,
        hitUntil: 0,
        shotUntil: 0,
        dash: s.role === '刺客' ? { ...origin, duration: id === 'crab' ? 2200 : 1950 } : null,
        chaseUntil: 0,
        clawUntil: 0,
        quickened: false,
        radius: 36 * s.size,
        maxHp: s.hp,
        ready: 0,
        hits: 0,
        frozenUntil: 0,
        rootedUntil: 0,
        webbed: false,
        shieldUntil: 0,
        burn: null,
        knockback: null,
        triggered: false,
        heals: 0,
        cheered: false,
        target: null,
        dx: 0,
        dy: 0,
      };
    });
  }

  function nearest(u, team, needsCheer = false) {
    let min = Infinity,
      pick;
    for (const t of team) {
      if (t === u || (u.side !== t.side && t.dash) || (needsCheer && (t.cheered || t.id === 'chick')))
        continue;
      const d = distance2(u, t);
      if (d < min) {
        min = d;
        pick = t;
      }
    }
    return pick;
  }

  function flank(u, now) {
    // 开场沿侧翼绕到自己的镜像格。抵达前无法选中，也不能出手。
    const { x, y, duration } = u.dash;
    const progress = Math.min(1, now / duration);
    u.x = x * (1 - 2 * progress);
    const bend = (y > 0 ? -1 : 1) * 145;
    u.y = y + bend * Math.sin(Math.PI * progress);
    if (now >= duration) u.dash = null;
  }
  function findBackline(u, team) {
    let closest = 470 ** 2,
      pick;
    for (const t of team) {
      if (!t.projectile) continue;
      const d = distance2(u, t);
      if (d < closest) {
        closest = d;
        pick = t;
      }
    }
    return pick;
  }

  function move(live, teams, now) {
    for (const u of live) {
      if (!u.dash) continue;
      flank(u, now);
      if (!u.dash) {
        u.target = findBackline(u, teams[1 - u.side]);
        if (u.target) u.chaseUntil = now + 2500;
      }
    }
    for (const u of live) {
      if (u.dash) continue;
      // 每 0.2 秒重新评估一次追击目标，退场后立即改追最近的对手。
      if (!u.target || !alive(u.target)) u.target = nearest(u, teams[1 - u.side]);
      else if (now % 200 === 0 && now >= u.chaseUntil) {
        const near = nearest(u, teams[1 - u.side]);
        // 近战伙伴继续迎击正面，只有刺客进入身边时才回防。
        const intercept = u.projectile || near.role !== '刺客' || distance2(near, u) <= 355 ** 2;
        if (near !== u.target && intercept && distance(u, near) + 14 < distance(u, u.target)) u.target = near;
      }
      u.dx = u.dy = 0;
      if (u.knockback) {
        u.dx = u.knockback.dx;
        u.dy = u.knockback.dy;
        if (--u.knockback.left === 0) u.knockback = null;
        continue;
      }
      if (!u.target || now < u.rootedUntil || now < u.frozenUntil || now < u.clawUntil) continue;
      const t = u.target,
        d = distance(u, t);
      const step = Math.min((u.speed * tick) / 1000, Math.max(0, d - u.range + 3)) / Math.max(d, 1);
      u.dx = (t.x - u.x) * step;
      u.dy = (t.y - u.y) * step;
    }
    for (const u of live) {
      u.x += u.dx;
      u.y += u.dy;
      u.dx = u.dy = 0;
    }
    // 大队伍按纵坐标扫描，只检查身边的碰撞。修正量同时应用，防止队列顺序影响镜像对战。
    const ordered = live.length > 16 ? live.slice().sort((a, b) => a.y - b.y) : live;
    for (let i = 0; i < ordered.length; i++) {
      const a = ordered[i];
      if (a.dash) continue;
      for (let j = i - 1; j >= 0; j--) {
        const b = ordered[j],
          dy = a.y - b.y;
        if (ordered !== live && dy > 112) break;
        if (b.dash) continue;
        const dx = a.x - b.x;
        const min = (a.radius + b.radius) * (a.side === b.side ? 1.2 : 1);
        if (Math.abs(dx) >= min || Math.abs(dy) >= min) continue;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= min) continue;
        const push = ((min - d) * 0.45) / Math.max(0.01, d);
        // 各对碰撞的推力按百万分之一单位累加，正负位移完全对称。
        const shiftX = Math.trunc(dx * push * 1e6),
          shiftY = Math.trunc(dy * push * 1e6);
        a.dx += shiftX;
        b.dx -= shiftX;
        a.dy += shiftY;
        b.dy -= shiftY;
      }
    }
    for (const u of live) {
      // 限制拥挤时的弹开距离。
      u.x = clamp(u.x + clamp(u.dx / 1e6, 12), 1630);
      u.y = clamp(u.y + clamp(u.dy / 1e6, 12), 430);
    }
  }

  function status(u, now) {
    if (u.dash) return 'dash';
    if (u.clawUntil > now) return 'claw';
    if (u.shieldUntil > now) return 'guard';
    if (u.frozenUntil > now) return 'snow';
    if (u.rootedUntil > now) return 'ink';
    if (u.burn) return 'burn';
    if (u.webbed) return 'web';
    return null;
  }
  const byHealth = (a, b) => a.hp / a.maxHp - b.hp / b.maxHp;
  function mostHurt(team) {
    return team.reduce((low, t) => (byHealth(t, low) < 0 ? t : low));
  }
  function simulate(mine, theirs, record = true, onSkill) {
    const teams = [makeTeam(mine, 0), makeTeam(theirs, 1)];
    const all = teams.flat();
    const frames = [],
      events = [],
      pending = [];
    const frameStep = all.length > 96 ? 200 : all.length > 32 ? 100 : tick;
    // 大队伍逐排交锋，给慢速前排留足时间，避免按小队的时限过早判平。
    const deadline = Math.max(90000, all.length * 1500);
    let now = 0,
      live = all;

    function emit(type, u, t, data) {
      if (record) events.push({ at: now, type, source: u.key, target: t.key, ...data });
    }
    function snap() {
      if (!record) return;
      frames.push({
        at: now,
        units: all.map((u) => ({
          key: u.key,
          id: u.id,
          x: u.x,
          y: u.y,
          hp: u.hp,
          maxHp: u.maxHp,
          atk: u.atk,
          ready: u.ready,
          interval: u.interval,
          status: status(u, now),
          target: u.target?.key || null,
        })),
      });
    }
    function skill(u, t = u, radius, center) {
      u.triggered = true;
      if (onSkill) onSkill(u.key, u.id, now);
      if (record) emit('skill', u, t, { label: animals[u.id].skill, radius, center });
    }
    function quicken(u) {
      if (!u || u.quickened) return;
      u.quickened = true;
      u.interval = Math.round((u.interval * 0.8) / tick) * tick;
    }
    function opening(team) {
      for (const u of team) {
        if (u.id === 'penguin') {
          const partner = nearest(u, team);
          quicken(u);
          quicken(partner);
          skill(u, partner);
          continue;
        }
        if (u.id !== 'chick' && u.id !== 'koala') continue;
        const partner = nearest(u, team, u.id === 'chick');
        if (!partner) continue;
        if (u.id === 'chick') {
          partner.atk++;
          partner.cheered = true;
        } else {
          partner.maxHp += 16;
          partner.hp += 16;
        }
        skill(u, partner);
      }
    }
    function launch(u) {
      const t = u.target;
      if (!t || u.dash || now < u.ready || distance2(u, t) > u.range ** 2) return;
      const gap = distance(u, t);
      u.hits++;
      u.ready = now + u.interval * (u.webbed ? 2 : 1);
      u.webbed = false;
      if (u.id === 'hamster' && u.hits <= 2) {
        u.atk += 1;
        skill(u);
      }
      let bonus = 0;
      if (u.id === 'dog' && u.hits === 1) bonus = t.projectile ? 7 : 4;
      if (u.id === 'lobster' && u.hits === 1) bonus = t.projectile ? 10 : 6;
      if (u.id === 'cat' && u.hits % 2 === 1) bonus = 3;
      if (u.id === 'horse' && u.hits === 1) bonus = 14;
      if (u.id === 'tiger') bonus = t.hp <= t.maxHp * 0.4 ? 18 : u.hits === 1 ? 6 : 0;
      if (u.id === 'kangaroo' && u.hits % 2 === 0) bonus = t.role === '坦克' ? 16 : 8;
      const boost = bonus > 0 || u.id === 'dragon';
      if (bonus) skill(u, t);
      const amount = u.atk + bonus;
      const duration = u.projectile ? Math.ceil((180 + gap * 0.36) / tick) * tick : 200;
      pending.push({ u, t, arrive: now + duration, amount, number: u.hits, boost });
      if (record) emit('attack', u, t, { duration, amount, projectile: u.projectile, gap, boost });
    }

    function heal(u, t, amount) {
      const restored = Math.min(t.maxHp - t.hp, amount);
      if (restored <= 0) return;
      t.hp += restored;
      if (record) emit('heal', u, t, { amount: restored });
    }
    function recover(team) {
      for (const u of team) {
        if (u.triggered) continue;
        if (u.id === 'bear' && u.hp <= u.maxHp * 0.7) {
          u.atk += 6;
          skill(u);
        } else if (u.id === 'panda' && u.hp <= u.maxHp * 0.6) {
          skill(u);
          // 大队伍也只分四份野餐，优先救助剩余血量比例最低的伙伴。
          const patients = team.filter((ally) => ally.hp < ally.maxHp).sort(byHealth);
          for (const ally of patients.slice(0, 4)) heal(u, ally, 8);
        } else if (u.id === 'bunny') {
          const hurt = mostHurt(team);
          if (hurt.hp < hurt.maxHp * 0.7) {
            skill(u, hurt);
            heal(u, hurt, 18);
          }
        }
      }
    }
    function deal(u, t, amount, burn = false) {
      if (now < t.shieldUntil) return 0;
      const damage = Math.min(t.hp, amount);
      t.hp -= damage;
      if (damage && record) emit('hit', u, t, { amount: damage, projectile: u.projectile, burn });
      return damage;
    }
    function ignite(u, t) {
      if (now < t.shieldUntil) return;
      // 重复命中刷新时长，不重置下一跳的时刻，也不叠加每秒伤害。
      t.burn = { source: u, next: t.burn?.next ?? now + 1000, until: now + 3000 };
    }
    function onImpact({ u, t, number, boost }) {
      if (u.id === 'dragon') {
        skill(u, t, 115, 'target');
        ignite(u, t);
        for (const other of teams[t.side]) {
          if (other === t || distance2(t, other) > 115 ** 2) continue;
          if (deal(u, other, 3)) ignite(u, other);
        }
      } else if (!u.triggered && u.id === 'crab') {
        t.clawUntil = now + 2200;
        t.ready = Math.max(t.ready, t.clawUntil);
        skill(u, t);
      } else if (!u.triggered && u.id === 'frog') {
        t.atk = Math.max(1, t.atk - 3);
        skill(u, t);
      } else if (number === 1 && u.id === 'lion') {
        for (const other of teams[t.side]) {
          if (distance2(u, other) > 315 ** 2 || now < other.shieldUntil) continue;
          other.atk = Math.max(1, other.atk - 3);
          if (other !== t) deal(u, other, 8);
        }
        skill(u, t, 315, 'source');
      } else if (!u.triggered && u.id === 'spider') {
        t.webbed = true;
        skill(u, t);
      } else if (number % 3 === 1 && u.id === 'polar') {
        t.frozenUntil = now + 2000;
        t.ready = Math.max(t.ready, t.frozenUntil);
        skill(u, t);
      } else if (number % 3 === 1 && u.id === 'octopus') {
        for (const other of teams[t.side]) {
          if (distance2(t, other) <= 185 ** 2 && now >= other.shieldUntil) other.rootedUntil = now + 1000;
        }
        skill(u, t, 185, 'target');
      } else if (boost && (u.id === 'horse' || u.id === 'kangaroo')) {
        // 分五个逻辑步退开，击退中的伙伴不能原地反扑。
        const factor = (u.id === 'horse' ? 160 : 125) / 5 / Math.max(distance(u, t), 1);
        t.knockback = { dx: (t.x - u.x) * factor, dy: (t.y - u.y) * factor, left: 5 };
        t.ready = Math.max(t.ready, now + 5 * tick);
      }
    }
    function saveFallen(team) {
      for (const u of team) {
        if (u.hp || u.triggered) continue;
        if (u.id === 'turtle') {
          skill(u);
          u.hp = 1;
          u.shieldUntil = now + 3000;
        }
        if (u.id === 'unicorn') {
          skill(u);
          heal(u, u, u.maxHp);
          const patients = team.filter((ally) => alive(ally) && ally.hp < ally.maxHp).sort(byHealth);
          for (const ally of patients.slice(0, 4)) heal(u, ally, 12);
        }
      }
    }
    function resolve() {
      // 同步命中后统一计算反刺和濒死技能，避免优先处理的一方先击倒对手。
      const spikes = [],
        flowers = [];
      let keep = 0,
        changed = false;
      for (const hit of pending) {
        const { u, t, amount, number } = hit;
        if (hit.arrive > now) {
          pending[keep++] = hit;
          continue;
        }
        if (!alive(t) || now < t.shieldUntil) continue;
        // 同一目标连续受到同类直接攻击时减伤。近战、远程分开计时，溅射、反刺和灼伤不参与。
        let direct = amount;
        const pressure = now < (u.projectile ? t.shotUntil : t.hitUntil);
        if (pressure) direct = Math.max(1, Math.round(0.65 * amount));
        if (u.projectile) t.shotUntil = now + 450;
        else t.hitUntil = now + 450;
        if (t.id === 'pig') {
          const block = t.triggered ? (u.projectile ? 2 : 0) : 4;
          if (!t.triggered) skill(t);
          direct = Math.max(1, direct - block);
        }
        if (t.id === 'fox' && !t.triggered) {
          direct = 1;
          t.interval = t.quickened ? 700 : 850;
          t.ready = Math.max(t.frozenUntil, t.clawUntil, Math.min(t.ready, now + t.interval));
          skill(t);
        }
        const damage = deal(u, t, direct);
        changed = true;
        onImpact(hit);
        if (u.id === 'butterfly' && u.heals < 4) flowers.push(u);
        if (t.id === 'hedgehog' && !u.projectile) spikes.push({ t, u, damage });
      }
      pending.length = keep;
      for (const t of live) {
        const burn = t.burn;
        if (!burn || now < burn.next) continue;
        if (deal(burn.source, t, 2, true)) changed = true;
        burn.next += 1000;
        if (burn.next > burn.until) t.burn = null;
      }
      if (!changed) return;
      for (const { t, u, damage } of spikes) {
        if (deal(t, u, Math.ceil(damage / 2))) skill(t, u);
      }
      teams.forEach(saveFallen);
      for (const t of live) {
        if (!alive(t)) {
          t.burn = null;
          emit('depart', t, t);
        }
      }
      teams[0] = teams[0].filter(alive);
      teams[1] = teams[1].filter(alive);
      live = teams[0].concat(teams[1]);
      for (const u of flowers) {
        if (!alive(u)) continue;
        const hurt = mostHurt(teams[u.side]);
        if (hurt.hp < hurt.maxHp) {
          skill(u, hurt);
          u.heals++;
          heal(u, hurt, 8);
        }
      }
      teams.forEach(recover);
    }
    const ongoing = () => teams[0].length && teams[1].length;
    if (ongoing()) teams.forEach(opening);
    snap();
    while ((ongoing() || pending.length || live.some((u) => u.burn)) && now < deadline) {
      now += tick;
      if (ongoing()) {
        move(live, teams, now);
        for (const u of live) launch(u);
      }
      resolve();
      if (now % frameStep === 0) snap();
    }
    if (now % frameStep) {
      now = Math.ceil(now / frameStep) * frameStep;
      snap();
    }
    const [left, right] = teams.map((team) => team.length > 0);
    const winner = left === right ? 'draw' : left ? 'mine' : 'theirs';
    return { winner, frames, events, duration: now };
  }
  globalThis.EmojiDaLuanDou.simulate = simulate;
})();
