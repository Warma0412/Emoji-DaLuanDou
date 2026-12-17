/* 准备区和战斗共用一块画布。除界面外，进场、位移、投掷和反馈都跟随对局时间。 */
(() => {
  'use strict';
  const { animals, bodyScale } = EmojiDaLuanDou;
  const el = (id) => document.getElementById(id);
  const canvas = el('fx'),
    ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pictures = {};
  for (const id of Object.keys(Art.emojiMap)) {
    const img = new Image();
    img.src = Art.imageUrl(id);
    pictures[id] = img;
  }
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const blend = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const palette = { m: '#7660ef', t: '#ff697b' };
  let w,
    h,
    clock = 0,
    session = null,
    view = null;
  const leftFacing = new Set(['hedgehog', 'horse', 'kangaroo', 'turtle', 'dragon', 'unicorn']);
  let onHome = false,
    camp = null;
  function drawCamp() {
    if (camp !== null) Scenery.draw(ctx, w, h, camp, 0, true);
  }
  function prepare(scene) {
    reset();
    camp = scene;
    drawCamp();
  }
  function home() {
    reset();
    onHome = true;
    function draw(now) {
      if (!onHome) return;
      Scenery.draw(ctx, w, h, 0, reduced.matches ? 0 : now * 0.52);
      if (!reduced.matches) clock = requestAnimationFrame(draw);
    }
    draw(performance.now());
  }
  function fit() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (session) paint(session);
    else if (onHome) Scenery.draw(ctx, w, h, 0);
    else drawCamp();
  }
  fit();
  window.addEventListener('resize', fit);
  function emoji(id, x, y, size, angle = 0, stretch = 1, flip = false) {
    const img = pictures[id];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale((flip ? -1 : 1) / stretch, stretch);
    if (!Art.native && img?.naturalWidth) ctx.drawImage(img, -size / 2, -size / 2, size, size);
    else {
      ctx.font = `${Math.round(size * 0.85)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",emoji,sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Art.emojiMap[id], 0, size * 0.05);
    }
    ctx.restore();
  }
  function oval(x, y, rx, ry, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function bar(x, y, width, height, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.fill();
  }
  function glitter(x, y, size, t, color) {
    if (t >= 1 || reduced.matches) return;
    ctx.save();
    ctx.globalAlpha *= 1 - t;
    const radius = size * (0.26 + 0.44 * (1 - (1 - t) ** 3));
    for (let i = 0; i < 7; i++) {
      const a = (i * 2 * Math.PI) / 7 + 0.25;
      const r = size * (1 - t * 0.6) * (i % 2 ? 0.04 : 0.028);
      oval(x + Math.cos(a) * radius, y + Math.sin(a) * radius, r, r, i % 2 ? color : '#fff');
    }
    ctx.restore();
  }
  function spark(element) {
    if (reduced.matches || session) return;
    const b = element.querySelector('.pet').getBoundingClientRect();
    const start = performance.now();
    cancelAnimationFrame(clock);
    function frame(now) {
      ctx.clearRect(0, 0, w, h);
      drawCamp();
      const t = clamp((now - start) / 390);
      glitter(b.x + b.width / 2, b.y + b.height / 2, b.width, t, '#ffb62a');
      if (t < 1) clock = requestAnimationFrame(frame);
    }
    clock = requestAnimationFrame(frame);
  }
  // 投影到当前窗口。只在绘制时错开挨得太近的头顶血条，旋转屏幕不会改变胜负。
  function arrange(a, b, f, entry, run) {
    const portrait = w < h;
    // 横向场地始终完整可见。竖屏用静态天空和草地填充，限制战斗区的纵向伸展。
    const sx = Math.min(w, h * 2.48) / EmojiDaLuanDou.Formation.width;
    const sy = Math.min(h * 0.000455, w * 0.00056);
    const crowd = Math.max(0.34, Math.min(1, Math.pow(14 / a.units.length, 0.42)));
    const size = Math.min(w * (portrait ? 0.077 : 0.047), h * 0.079) * crowd;
    const units = a.units.map((u, i) => {
      const n = b.units[i],
        origin = run.origins[u.key];
      const x = w / 2 + blend(u.x, n.x, f) * sx,
        y = h * (portrait ? 0.524 : 0.555) + blend(u.y, n.y, f) * sy;
      const walk = Math.min(1, Math.hypot(n.x - u.x, n.y - u.y) / (0.087 * (b.at - a.at || 50)));
      return {
        ...u,
        x: blend(origin.x, x, entry),
        y: blend(origin.y, y, entry),
        size: blend(origin.size, bodyScale(u) * size, entry),
        walk,
        index: i,
      };
    });
    const live = units.filter((u) => u.hp && u.status !== 'dash');
    const reach = live.reduce((max, u) => Math.max(max, u.size * 1.04), 0);
    const passes = live.length > 80 ? 2 : live.length > 28 ? 3 : 5;
    for (let k = 0; k < passes; k++) {
      live.sort((u, v) => u.x - v.x);
      for (let i = 0; i < live.length; i++) {
        const u = live[i];
        for (let j = i - 1; j >= 0; j--) {
          const v = live[j];
          const dx = u.x - v.x,
            dy = u.y - v.y;
          if (dx > reach) break;
          const span = (u.size + v.size) * 0.494;
          const d = Math.hypot(dx, dy * 0.77);
          if (d < 1 || d >= span) continue;
          const push = ((span - d) * 0.45 * entry) / d;
          u.x += dx * push;
          u.y += dy * push;
          v.x -= dx * push;
          v.y -= dy * push;
        }
      }
      for (const u of live) {
        u.x = Math.min(w - u.size * 0.55, Math.max(u.size * 0.55, u.x));
        if (entry === 1) u.y = Math.max(0.301 * h + u.size * 0.56, Math.min(0.81 * h - u.size * 0.53, u.y));
      }
    }
    return Object.fromEntries(units.map((u) => [u.key, u]));
  }
  function health(u, opacity) {
    const color = palette[u.key[0]];
    const width = u.size * 0.72,
      height = Math.max(1.8, Math.min(8.5, width * 0.118));
    const x = u.x - width / 2,
      y = u.y - u.size * 0.62 - height;
    const edge = Math.max(0.65, height * 0.25);
    ctx.save();
    ctx.globalAlpha *= opacity;
    bar(x - edge, y - edge, width + 2 * edge, height + 2 * edge, '#ffffff');
    bar(x, y, width, height, '#dedeea');
    bar(x, y, Math.max(height * 0.56, (width * u.hp) / u.maxHp), height, color);
    ctx.restore();
  }
  function dashTrail(u, dir, now) {
    if (reduced.matches || now <= 0) return;
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.scale(dir * u.size, u.size);
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.053;
    for (let i = -1; i <= 1; i++) {
      const progress = (now / 290 + (i + 1) * 0.33) % 1;
      ctx.globalAlpha = 0.88 * (1 - progress);
      const start = -0.27 - 0.7 * progress;
      const height = i * 0.18;
      ctx.strokeStyle = i ? '#ffffff' : palette[u.key[0]];
      ctx.beginPath();
      ctx.moveTo(start, height);
      ctx.lineTo(start - (i ? 0.45 : 0.9), height + 0.02);
      ctx.stroke();
    }
    ctx.restore();
  }
  function pose(u, units, now, entry) {
    const { source, hit, exit } = u;
    if (!u.hp && (!exit || now - exit.at > 350)) return;
    const dir = u.key[0] === 'm' ? 1 : -1;
    const dashing = u.status === 'dash';
    const step = now * (dashing ? 0.023 : 0.009 + animals[u.id].speed * 0.000045) + u.index * 3.48;
    const walk = reduced.matches ? 0 : u.walk;
    const bounce = Math.abs(Math.sin(step)) * walk;
    let angle = Math.sin(step) * 0.087 * walk;
    let x = u.x,
      y = u.y - u.size * (bounce * 0.086 + (!reduced.matches ? 0.016 * Math.sin(now * 0.004 + u.index) : 0));
    let stretch = 1 + walk * 0.036 * Math.cos(step * 2),
      size = u.size;
    ctx.save();
    if (dashing && entry >= 1) {
      dashTrail(u, dir, now);
      if (!reduced.matches) angle += dir * 0.16;
    }
    if (exit) {
      const t = clamp((now - exit.at) / 350);
      ctx.globalAlpha *= 1 - t;
      if (!reduced.matches) {
        size *= 1 - t * t * 0.78;
        y -= Math.sin(t * Math.PI * 0.78) * u.size * 0.4;
        angle -= dir * t * 0.42;
      }
    }
    if (source && !reduced.matches) {
      const t = (now - source.at) / 410,
        pulse = Math.sin(t * Math.PI);
      const other = units[source.target];
      if (source.projectile) {
        stretch *= 1 + 0.095 * Math.sin(2 * t * Math.PI);
        angle += dir * pulse * 0.17;
        y -= pulse * size * (source.boost ? 0.14 : 0.073);
        if (u.id === 'dragon') x -= dir * size * pulse * 0.105;
      } else {
        const dx = other.x - u.x,
          dy = other.y - u.y;
        const gap = Math.max(1, Math.hypot(dx, dy));
        const meet = other.source;
        const share =
          meet && !meet.projectile && meet.target === u.key && Math.abs(source.at - meet.at) <= 150 ? 0.5 : 1;
        const jump = pulse * share * Math.min(0.79, Math.max(0.13, 1 - ((size + other.size) * 0.39) / gap));
        x += dx * jump;
        const kick = u.id === 'kangaroo' && source.boost;
        const pounce = source.boost || u.id === 'crab';
        y += dy * jump - pulse * size * (kick ? 0.32 : pounce ? 0.185 : 0.091);
        angle += dir * pulse * (kick ? -0.32 : pounce ? 0.31 : 0.21);
        if (pounce) stretch -= 0.085 * Math.sin(2 * t * Math.PI);
      }
    }
    if (hit && !reduced.matches) {
      const recoil = Math.sin(((now - hit.at) / 245) * Math.PI);
      x -= dir * size * 0.078 * recoil;
      stretch -= 0.077 * recoil;
    }
    u.px = x;
    u.py = y;
    oval(
      x,
      Math.max(y, u.y - size * 0.13) + u.size * 0.43,
      u.size * (0.32 - 0.058 * bounce),
      u.size * 0.066,
      '#37444821'
    );
    emoji(u.id, x, y, size, angle, stretch, dir === 1 && leftFacing.has(u.id));
    if (u.status && u.hp && !dashing) {
      const color = {
        guard: '#68c193',
        snow: '#65bef6',
        ink: '#7456a0',
        web: '#877aa0',
        burn: '#ff8031',
        claw: '#e35773',
      }[u.status];
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.6, size * 0.034);
      ctx.fillStyle = color + '28';
      ctx.beginPath();
      ctx.ellipse(x, y, size * 0.5, size * 0.49, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      if (u.status === 'claw') {
        ctx.lineWidth = Math.max(2, 0.087 * size);
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + side * size * 0.42, y - size * 0.22);
          ctx.lineTo(x + side * size * 0.58, y);
          ctx.lineTo(x + side * size * 0.42, y + size * 0.22);
          ctx.stroke();
        }
      }
      if (u.status === 'burn') emoji('fire', x + size * 0.34, y + size * 0.2, size * 0.38);
      if (u.status === 'web' || u.status === 'snow')
        emoji(u.status, x - size * 0.32, y + size * 0.21, size * 0.36);
    }
    if (u.hp)
      health({ ...u, x: blend(u.x, x, 0.72), y: Math.min(u.y, y + size * 0.13) }, clamp((entry - 0.7) / 0.3));
    ctx.restore();
  }
  const ink = {
    yarn: '#ff8a94',
    carrot: '#ffb453',
    blossom: '#ff92ac',
    web: '#a7afe0',
    fire: '#ff9c41',
    drop: '#6867a6',
    bubble: '#6cbdfc',
  };
  function projectile(e, units, now, shots) {
    const a = units[e.source],
      b = units[e.target];
    const t = (now - e.at) / e.duration;
    if (t < 0 || t >= 1) return;
    const color = ink[e.projectile];
    const size = Math.max(8, Math.min(49, a.size * (e.boost ? 0.59 : 0.45)));
    const fromX = e.x * w,
      fromY = e.y * h;
    const toX = b.px ?? b.x,
      toY = b.py ?? b.y;
    const high = { fire: 0.035, web: 0.065, bubble: 0.115, blossom: 0.19, drop: 0.15 }[e.projectile] ?? 0.19;
    const arc = Math.min(h * 0.13, Math.hypot(fromX - toX, fromY - toY) * high);
    const pos = (q) => ({ x: blend(fromX, toX, q), y: blend(fromY, toY, q) - arc * 4 * q * (1 - q) });
    const { x, y } = pos(t);
    shots.push({
      emoji: e.projectile === 'drop' ? '墨滴' : Art.emojiMap[e.projectile],
      source: e.source,
      target: e.target,
      x: Math.round(x),
      y: Math.round(y),
    });
    ctx.save();
    if (!reduced.matches && shots.length <= 10) {
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const u = pos(Math.max(0, t - 0.026 * i)),
          v = pos(Math.max(0, t - 0.026 * (i + 1)));
        ctx.lineWidth = size * (0.205 - 0.018 * i);
        ctx.globalAlpha = 0.9 - 0.105 * i;
        ctx.strokeStyle = i % 2 === 0 ? color : '#fff';
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(v.x, v.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (e.projectile === 'drop') {
      // 墨滴的尖端指向后方，和青蛙的气泡区分开。
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(toY - fromY + 4 * arc * (2 * t - 1), toX - fromX));
      ctx.scale(size, size);
      ctx.fillStyle = '#554274';
      ctx.beginPath();
      ctx.moveTo(-0.58, 0);
      ctx.quadraticCurveTo(0.31, -0.63, 0.39, 0);
      ctx.quadraticCurveTo(0.31, 0.63, -0.58, 0);
      ctx.fill();
      oval(0.11, -0.105, 0.088, 0.056, '#c0a7f1');
    } else {
      if (e.projectile !== 'fire')
        oval(x, y, size * 0.47, size * 0.47, e.projectile === 'web' ? '#e0dfebc4' : '#ffffff8a');
      const spin = { yarn: 5.8, web: 2.4, blossom: 3.3, fire: 0, carrot: 0.75, bubble: 0.42 };
      const angle =
        e.projectile === 'fire' ? (toX > fromX ? -1.4 : 1.4) : reduced.matches ? 0 : t * spin[e.projectile];
      emoji(e.projectile, x, y, size, angle);
    }
    ctx.restore();
  }
  // 让大范围技能的落点一眼可见，环形波纹与场地用同一比例。
  function ripple(u, t, radius, color) {
    if (t < 0 || t >= 1 || reduced.matches) return;
    ctx.save();
    const span = radius * (1 - (1 - t) ** 3);
    ctx.beginPath();
    ctx.ellipse(
      u.x,
      u.y,
      (span * Math.min(w, h * 2.48)) / EmojiDaLuanDou.Formation.width,
      span * Math.min(h * 0.000455, w * 0.00056),
      0,
      0,
      Math.PI * 2
    );
    ctx.globalAlpha = (1 - t) * 0.19;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, u.size * 0.067 * (1 - t));
    ctx.stroke();
    ctx.restore();
  }
  // 短动作只落在目标周围，按战斗时间取样，暂停或倍速不改变命中时机。
  function impact(e, u, source, t) {
    const x = u.px ?? u.x, y = u.py ?? u.y;
    const id = source.id;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((source.key[0] === 'm' ? 1 : -1) * u.size, u.size);
    ctx.globalAlpha = 1 - t * t;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.048;
    if (e.type === 'heal') {
      ctx.strokeStyle = '#38c48d';
      for (const side of [-1, 1]) {
        const cx = 0.36 * side, cy = side * 0.09 - t * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - 0.084, cy);
        ctx.lineTo(cx + 0.084, cy);
        ctx.moveTo(cx, cy - 0.084);
        ctx.lineTo(cx, cy + 0.084);
        ctx.stroke();
      }
    } else if (id === 'tiger' || id === 'lobster' || id === 'crab') {
      // 虎爪向下划，双钳从两侧合拢。
      const claw = id === 'tiger';
      ctx.strokeStyle = claw ? '#ffb226' : '#ff6964';
      for (let i = -1; i <= 1; i++) {
        if (!claw && !i) continue;
        const offset = i * (claw ? 0.14 : 0.14 + 0.24 * (1 - t) ** 3);
        ctx.beginPath();
        ctx.moveTo(offset + (claw ? 0.25 : 0), -0.39 + t * 0.16);
        ctx.quadraticCurveTo(offset - (claw ? 0 : i * 0.24), -0.04, offset - (claw ? 0.21 : 0), 0.21 + t * 0.17);
        ctx.stroke();
      }
    } else if (id === 'polar' && u.status === 'snow') {
      ctx.rotate(t * 0.55);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.strokeStyle = i % 2 ? '#98e6ff' : '#fff';
        ctx.beginPath();
        ctx.moveTo(0, 0.24 + t * 0.21);
        ctx.lineTo(0, 0.5 + t * 0.15);
        ctx.stroke();
      }
    } else if (id === 'dragon') {
      for (let i = -2; i <= 2; i++) {
        const dx = i * (0.09 + t * 0.16);
        const dy = 0.06 - (0.82 - 0.18 * Math.abs(i)) * t;
        oval(dx, dy, 0.046, 0.072, i % 2 ? '#ff7828' : '#ffda54');
      }
    } else {
      glitter(0, 0, 1, t, ink[e.projectile] || '#ffad52');
    }
    ctx.restore();
  }

  function reactions(recent, units, now) {
    // 列表由新到旧，同一目标的连击合计。为大混战限制同屏标记数量。
    const labels = new Map();
    for (const e of recent) {
      if (now - e.at >= 705 || (e.type !== 'hit' && e.type !== 'heal')) continue;
      const key = e.target + e.type;
      const value = labels.get(key);
      if (value) {
        if (value.at - e.at < 215) value.amount += e.amount;
      } else if (labels.size < 10) labels.set(key, { ...e });
    }
    let marks = 0;
    for (const e of labels.values()) {
      const u = units[e.target],
        t = (now - e.at) / 705,
        heal = e.type === 'heal';
      const font = Math.max(10, Math.min(26, u.size * 0.318));
      if (!reduced.matches && u.size >= 12 && t < 0.55 && marks < 6) {
        impact(e, u, units[e.source], t / 0.55);
        marks++;
      }
      if (u.size < 17) continue;
      ctx.save();
      const x = Math.max(font, Math.min(w - font, (u.px ?? u.x) + u.size * (heal ? -0.42 : 0.44)));
      const y = u.y - u.size * (0.19 + 0.45 * (1 - (1 - t) ** 2));
      ctx.globalAlpha = clamp((1 - t) * 2.1);
      ctx.font = `700 ${font}px EmojiDaLuanDou, sans-serif`;
      ctx.lineWidth = font * 0.23;
      ctx.lineJoin = 'round';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = heal ? '#22a76c' : e.burn ? '#e26b19' : '#ef5261';
      ctx.strokeStyle = 'white';
      const text = (heal ? '+' : '−') + e.amount;
      ctx.strokeText(text, x, y);
      ctx.fillText(text, x, y);
      ctx.restore();
    }
  }

  function score(run, units, recent, t) {
    const values = Object.values(units);
    let weakest = 1;
    for (const [side, id] of [
      ['m', 'home'],
      ['t', 'away'],
    ]) {
      const team = values.filter((u) => u.key[0] === side);
      const hp = team.reduce((sum, u) => sum + u.hp, 0);
      weakest = Math.min(weakest, hp / run.total[side]);
      const n = team.filter((u) => u.hp > 0).length;
      el(id + 'HP').style.transform = 'scaleX(' + hp / run.total[side] + ')';
      if (run.count[side] !== n) {
        run.count[side] = n;
        el(id + 'Count').textContent = n + ' / ' + team.length;
      }
    }
    const remaining = run.result.duration - t;
    // 每局只进入一次决胜段。回血、复活、跳过战斗均不会反复换曲。
    if (!run.climax && t >= 2300 && t >= run.result.duration * 0.5 && remaining > 250 &&
        (weakest <= 0.25 || remaining <= Math.min(6200, run.result.duration * 0.35))) {
      run.climax = true;
      Sound.scene('climax');
    }
    const skill = recent.find((e) => e.type === 'skill');
    let label;
    if (t < 0) label = '小队出发！';
    else if (t >= run.result.duration) label = '对战结束';
    else if (t < 1850 && values.some((u) => u.status === 'dash')) {
      const scout = values.find((u) => u.status === 'dash');
      label = Art.emoji(scout.id) + run.sides[scout.key[0] === 'm' ? 0 : 1] + '刺客 · 镜像突袭';
    } else if (skill) {
      const u = units[skill.source];
      label =
        Art.emoji(u.id) +
        run.sides[skill.source[0] === 'm' ? 0 : 1] +
        animals[u.id].name +
        ' · ' +
        skill.label;
    } else label = run.climax ? '决胜时刻' : '自动对战中';
    if (label !== run.label) {
      run.label = label;
      el('comment').innerHTML = label;
    }
  }
  function paint(run) {
    const { frames, events, duration } = run.result;
    const t = run.time;
    const entry = run.intro ? smooth(clamp(1 + t / run.intro)) : 1;
    const now = Math.min(t, duration);
    const index = Math.floor(Math.max(0, now) / (frames[1]?.at || 50));
    const a = frames[index],
      b = frames[index + 1] || a;
    const f = a === b ? 0 : clamp((now - a.at) / (b.at - a.at));
    const units = arrange(a, b, f, entry, run);
    const heard = new Set();
    while (run.cursor < events.length && events[run.cursor].at <= t) {
      const e = events[run.cursor++],
        u = units[e.source];
      const evt = { ...e, x: u.x / w, y: u.y / h };
      if (t - e.at < 100) {
        const sounds = {
          skill: 'skill',
          heal: 'heal',
          depart: 'depart',
          attack: e.projectile ? 'shoot' : null,
          hit: e.projectile ? 'land' : 'bump',
        };
        const effect = sounds[e.type];
        if (effect && !heard.has(effect)) {
          Sound.play(effect);
          heard.add(effect);
        }
      }
      if (t - e.at < 1300) run.recent.unshift(evt);
    }
    const recent = (run.recent = run.recent.filter((e) => {
      if (e.type === 'skill') return t - e.at < 1300;
      return t - e.at < Math.max(710, e.duration || 0);
    }));
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (t < 0) {
      drawCamp();
      const k = clamp((entry + 0.02) * 1.34);
      ctx.globalAlpha = k;
      ctx.translate(0, -(1 - k) * h * 0.08);
      ctx.scale(1, 1 + (1 - k) * 0.08);
    }
    Scenery.draw(ctx, w, h, run.stage, reduced.matches ? 0 : Math.max(0, t));
    ctx.restore();
    const shots = [];
    let waves = 0;
    const order = Object.values(units).sort((a, b) => a.y - b.y);
    for (const e of recent) {
      const u = units[e.source],
        v = units[e.target],
        age = t - e.at;
      if (e.type === 'attack') {
        if (age < 410) u.source ??= e;
      } else if (e.type === 'depart') v.exit ??= e;
      else if (e.type === 'hit' && age < 245) v.hit ??= e;
      else if (e.type === 'skill' && waves < 3 && age < (e.radius ? 480 : 680)) {
        if (e.radius || u.id === 'unicorn') waves++;
        if (u.id === 'unicorn') ripple(u, age / 680, 370, '#cb96f5');
        if (e.radius) {
          const color = { dragon: '#ff9228', lion: '#f4ac3b', octopus: '#8d77ba' }[u.id] || '#efab44';
          ripple(e.center === 'source' ? u : v, age / 480, e.radius, color);
        }
      }
    }
    for (const u of order) pose(u, units, t, entry);
    for (const e of recent) if (e.type === 'attack' && e.projectile) projectile(e, units, t, shots);
    reactions(recent, units, t);
    score(run, units, recent, t);
    const read = (side) =>
      Object.values(units)
        .filter((u) => u.key[0] === side && u.hp)
        .map((u) => ({
          key: u.key,
          emoji: Art.emojiMap[u.id],
          cost: animals[u.id].cost,
          role: animals[u.id].role,
          roles: animals[u.id].roles,
          skill: animals[u.id].skill,
          hp: u.hp,
          status: u.status,
          maxHp: u.maxHp,
          atk: u.atk,
          speed: u.speed ?? animals[u.id].speed,
          range: animals[u.id].range,
          interval: u.interval ?? animals[u.id].interval,
          cooldown: Math.max(0, Math.round(u.ready - Math.max(0, t))),
          target: u.target,
          size: Math.round(u.size),
          x: Math.round(u.px),
          y: Math.round(u.py),
        }));
    view = {
      phase: t < 0 ? 'entrance' : t < duration ? 'combat' : 'end',
      time: Math.round(Math.max(0, t)),
      mine: read('m'),
      theirs: read('t'),
      shots,
    };
  }
  function finish(run) {
    if (run !== session || run.ended) return;
    run.ended = true;
    cancelAnimationFrame(clock);
    run.finished();
  }
  function play(result, origins, stage, speed, finished, sides = ['我方', '对手']) {
    cancelAnimationFrame(clock);
    const intro = reduced.matches ? 0 : 860;
    const total = { m: 0, t: 0 };
    for (const u of result.frames[0].units) total[u.key[0]] += u.maxHp;
    const run = (session = {
      result,
      origins,
      sides,
      stage,
      speed,
      finished,
      total,
      count: {},
      intro,
      time: -intro,
      paused: false,
      cursor: 0,
      recent: [],
      prev: performance.now(),
      step: 0,
    });
    function frame(now) {
      if (session !== run || run.ended) return;
      if (!run.paused) {
        let dt = run.step || Math.max(0, Math.min(90, now - run.prev));
        run.step = 0;
        if (run.time < 0) {
          const rate = Math.min(1.45, speed());
          const spent = Math.min(dt, -run.time / rate);
          run.time += spent * rate;
          dt -= spent;
        }
        run.time += dt * speed();
        paint(run);
        if (run.time >= result.duration + 880) return finish(run);
      }
      run.prev = now;
      clock = requestAnimationFrame(frame);
    }
    paint(run);
    clock = requestAnimationFrame(frame);
  }
  function pause(value) {
    if (!session) return;
    for (const anim of el('market').getAnimations())
      if (anim.playState !== 'finished') value ? anim.pause() : anim.play();
    session.paused = value;
    session.prev = performance.now();
  }
  function skip() {
    const run = session;
    if (!run || run.ended) return;
    run.time = run.result.duration + 1500;
    run.cursor = run.result.events.length;
    paint(run);
    finish(run);
  }
  function reset() {
    onHome = false;
    camp = null;
    cancelAnimationFrame(clock);
    session = null;
    view = null;
    ctx.clearRect(0, 0, w, h);
  }
  window.advanceTime = async (ms) => {
    if (session && !session.paused && Number.isFinite(ms) && ms > 0) session.step += Math.min(60000, ms);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  };
  window.Effects = { home, prepare, play, pause, skip, reset, spark, view: () => view };
})();
