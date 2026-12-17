(() => {
  'use strict';
  const { stats, animals, stages, simulate } = EmojiDaLuanDou;
  const { animal, icon } = Art;
  const { p: profile, save, price } = Journey;
  const modes = { story: '故事冒险', duel: '人机对战', local: '双人对战' };
  const player = (index) => (index === 0 ? '玩家一' : '玩家二');
  const duo = () => Art.emoji('dog') + Art.emoji('cat');
  let mode = 'story',
    match,
    trial,
    p = profile;
  const { maxBudget } = EmojiDaLuanDou;
  const storyMap = () => mode === 'story' || mode === 'practice';
  const roster = () => match?.roster || trial || (mode === 'duel' ? Duel : Journey);
  const locked = (id) => storyMap() && roster().locked(id);
  const drafting = () => match?.phase === 'draft' || match?.phase === 'pass';
  const names = () =>
    match ? [player(0), player(1)] : ['我的小队', mode === 'duel' ? '机器人' : '对手小队'];
  const refund = (u) => roster().refund(u);
  const F = EmojiDaLuanDou.Formation;
  const manuallyPlaced = () => p.team.some((u) => F.valid(u.slot, p.team.length));
  const $ = (selector) => document.querySelector(selector);
  const field = $('#field'),
    modal = $('#modal'),
    game = $('#game'),
    tip = $('#tooltip');
  const stage = () => (storyMap() ? stages[p.stage] : { ...stages[p.stage], team: p.enemy });
  const chapter = () => EmojiDaLuanDou.chapters[Math.floor(stage().scene / 2)];
  const landmarks = ['seedling', 'clover', 'apple', 'sunflower', 'bubble', 'shell', 'star', 'moon'];
  const roleIcons = { 战士: 'paw', 坦克: 'guard', 射手: 'aim', 刺客: 'rush', 辅助: 'aid' };
  const badge = (role) =>
    `<span class="roleIcon" data-role="${role}" aria-hidden="true">${icon(roleIcons[role])}</span>`;
  const badges = (a) => `<span class="roleBadges">${a.roles.map(badge).join('')}</span>`;
  const nameOf = (u) => animals[u.id].name;
  const numbers = ({ atk, hp }) =>
    `<span class="stats"><span aria-label="攻击 ${atk}">${icon('atk')}${atk}</span><span aria-label="生命 ${hp}">${icon('hp')}${hp}</span></span>`;
  const cost = (n) => `<span class="cost">${icon('coin')}${n}</span>`;
  const button = (action, label, cls = '', index = '') =>
    `<button class="press ${cls}" data-action="${action}" data-index="${index}">${label}</button>`;
  const label = (u) =>
    `${nameOf(u)} ${animals[u.id].tier}，攻击${stats(u).atk}，生命${stats(u).hp}，${animals[u.id].roles.join('、')}，射程${animals[u.id].range}`;
  const closeButton = `<button class="circle dismiss" aria-label="关闭" data-action="close">${icon('close')}</button>`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let state = 'ready',
    pane = '',
    kickTimer,
    toastTimer,
    previewTimer,
    previewTarget,
    drag;
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  function soundSettings() {
    const on = !profile.silent && (profile.music || profile.effects);
    Sound.setEffects(profile.effects && on);
    Sound.setMusic(profile.music && on);
    const sound = $('#sound');
    sound.innerHTML = icon(on ? 'sound' : 'mute');
    sound.title = on ? '关闭声音' : '开启声音';
    sound.setAttribute('aria-label', sound.title);
  }
  Sound.setLevels(profile.musicVolume, profile.effectsVolume);
  soundSettings();
  ['pointerdown', 'keydown'].forEach((type) =>
    document.addEventListener(type, Sound.unlock, { capture: true })
  );
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1650);
  }
  function pop(el) {
    if (!reduced.matches && el)
      el.animate(
        [{ transform: 'scale(.81)' }, { transform: 'scale(1.085)', offset: 0.65 }, { transform: 'scale(1)' }],
        { duration: 350, easing: 'ease-out' }
      );
  }
  function hideTip() {
    clearTimeout(previewTimer);
    previewTarget?.removeAttribute('aria-describedby');
    previewTarget = null;
    delete tip.dataset.id;
    tip.hidden = true;
  }
  function fighter(u, i, mine) {
    const key = (mine ? 'm' : 't') + i;
    return `<button class="fighter" id="${key}" data-index="${i}" data-action="${mine ? 'unit' : 'rival'}" aria-label="${mine ? '我方' : '对手'}第${i + 1}位 ${label(u)}" style="--size:${EmojiDaLuanDou.bodyScale(u)};--delay:-${(mine ? 0.31 : 0.71) + i * 0.71}s">
      <span class="model"><span class="shadow"></span><span class="pose">${animal(u.id)}</span></span>${numbers(stats(u))}</button>`;
  }
  function drawTeam(mine, appended = 0) {
    const side = mine ? $('#mine') : $('#theirs');
    if (!mine && drafting()) {
      $('#opCount').textContent = '';
      side.dataset.density = 'small';
      side.innerHTML = `<div class="hiddenTeam">${icon('lock')}<b>${match.active === (match.round - 1) % 2 ? '等待组队' : '已锁定阵容'}</b></div>`;
      return;
    }
    const team = mine ? p.team : stage().team;
    side.dataset.density =
      team.length <= 4
        ? 'small'
        : team.length <= 6
          ? 'normal'
          : team.length <= 14
            ? 'double'
            : team.length <= 27
              ? 'many'
              : 'crowd';
    side.style.setProperty(
      '--columns',
      team.length <= 4
        ? Math.max(3, team.length)
        : team.length <= 6
          ? team.length
          : team.length <= 14
            ? Math.ceil(team.length / 2)
            : team.length <= 27
              ? 9
              : 12
    );
    if (appended > 0 && appended < team.length) {
      side.insertAdjacentHTML(
        'beforeend',
        team
          .slice(-appended)
          .map((u, i) => fighter(u, team.length - appended + i, mine))
          .join('')
      );
    } else
      side.innerHTML = team.length
        ? team.map((u, i) => fighter(u, i, mine)).join('')
        : `<div class="emptyTeam">${icon('paw')}<b>从下方挑选第一位伙伴</b></div>`;
    // 预览从中线向外按实际列排队。只改显示顺序，让同种伙伴仍能对应自己的出生格。
    if (team.length) {
      const cols = Number(side.style.getPropertyValue('--columns'));
      const { cells } = F.board(team.length);
      const positions = F.slots(team)
        .map((slot, i) => ({ i, ...cells[slot] }))
        .sort((a, b) => b.x - a.x || a.y - b.y);
      let next = 0;
      for (let col = 0; col < cols; col++) {
        for (let j = col; j < team.length; j += cols) {
          const el = side.children[positions[next++].i];
          el.style.order = j;
        }
      }
    }
    $(mine ? '#count' : '#opCount').textContent = team.length + ' 只';
  }
  // 卡片只挂载一次。连点时保留焦点、指针捕获和每张卡片的命中区域。
  function mountShop() {
    const roles = Object.keys(roleIcons).filter((role) => p.shop.some((id) => animals[id].roles.includes(role)));
    $('#roles').innerHTML = roles
      .map(
        (role) =>
          `<button data-action="highlight" data-role="${role}" aria-pressed="false" aria-label="标出${role}">${badge(role)}${role}</button>`
      )
      .join('');
    $('#shelf').innerHTML = p.shop
      .map((id, i) => {
        const a = animals[id];
        return `<button class="card" data-id="${id}" data-role="${a.role}" data-tier="${a.tier}" data-action="buy" data-index="${i}" style="--size:${EmojiDaLuanDou.bodyScale({ id })}">
        <span class="cardTop">${badges(a)}${cost(a.cost)}</span>
        <span class="offer">${animal(id)}</span>
        <span class="cardName">${a.name}</span>${numbers(a)}
        <span class="gate">${icon('lock')}第${a.unlock}关</span>
        <span class="owned" hidden></span>
      </button>`;
      })
      .join('');
  }
  function highlight(role) {
    for (const b of $('#roles').children) b.setAttribute('aria-pressed', String(b.dataset.role === role));
    for (const card of $('#shelf').children)
      card.classList.toggle('spotlight', animals[card.dataset.id].roles.includes(role));
  }
  function drawShop() {
    if (!$('#shelf').childElementCount) mountShop();
    $('#money').textContent = p.gold;
    const openCount = p.shop.filter((id) => !locked(id)).length;
    $('#storeTitle').textContent = storyMap() ? '伙伴 ' + openCount + '/' + p.shop.length : '伙伴商店';
    const counts = new Map();
    for (const { id } of p.team) counts.set(id, (counts.get(id) || 0) + 1);
    for (const card of $('#shelf').children) {
      const { id } = card.dataset,
        owned = counts.get(id) || 0;
      card.classList.toggle('short', price(id) > p.gold);
      const closed = locked(id);
      if (card.dataset.owned === String(owned) && card.classList.contains('sealed') === closed) continue;
      card.classList.toggle('sealed', closed);
      card.dataset.owned = owned;
      card.setAttribute('aria-label', closed
        ? `查看${nameOf({ id })}，${animals[id].roles.join('、')}，第${animals[id].unlock}关解锁`
        : `招募${label({ id })}，${price(id)}金币，已上场${owned}只`);
      const counter = card.querySelector('.owned');
      counter.hidden = !owned;
      counter.textContent = owned ? '×' + owned : '';
    }
    $('#batch').disabled = Boolean(p.won);
    $('#clear').disabled = !p.team.length || p.won;
    $('#formation').disabled = !p.team.length || p.won;
    $('#formation span:nth-child(2)').textContent = manuallyPlaced() ? '自定义布阵' : '自动布阵';
    $('#tipButton').dataset.action = storyMap() ? 'lesson' : 'help';
    $('#tipButton').classList.toggle('teach', storyMap());
    $('#tipText').innerHTML = storyMap()
      ? icon('bulb') + stage().topic
      : matchMedia('(pointer:coarse)').matches
        ? '连点购买 · 长按看技能'
        : '按住连买 · 右键送回';
    $('#fight').disabled = !p.team.length && !p.won;
  }
  function draw() {
    hideTip();
    const { scene, name, squad } = stage();
    game.dataset.land = chapter().land;
    const title = $('#stage');
    title.disabled = false;
    if (storyMap()) {
      title.innerHTML = `<span class="stageTitle">${Art.emoji(landmarks[scene])}${name} <b>${trial ? '练习 · ' : ''}${p.stage + 1} / ${stages.length}</b>${icon('down')}</span>
        <span class="track">${stages.map((s, i) => `<i class="${i === p.stage ? 'current' : i < profile.stage || profile.won ? 'done' : ''}"></i>`).join('')}</span>`;
      title.setAttribute('aria-label', `第${p.stage + 1}关，${name}，查看冒险地图`);
    } else {
      const mark = match ? `<span class="duoArt">${duo()}</span>` : Art.emoji('robot');
      title.innerHTML = `<span class="stageTitle">${mark}${modes[mode]} <b>${match ? '第 ' + match.round + ' 局' : '双方各 ' + cost(p.budget)}</b></span>`;
      title.setAttribute('aria-label', modes[mode]);
      title.disabled = true;
    }
    const [left, right] = names();
    $('#teamName').textContent = drafting() ? player(match.active) + ' · 组队中' : left;
    $('#enemyName').textContent = drafting() ? player(1 - match.active) : storyMap() ? squad : right;
    $('#homeLabel').textContent = left;
    $('#opLabel').textContent = right;
    drawTeam(true);
    drawTeam(false);
    if (state === 'reveal') return;
    drawShop();
    highlight(null);
    $('#fight').innerHTML = (p.won ? '通关回顾' : match ? '确认阵容' : '开始对战') + icon('next');
    game.classList.toggle('complete', Boolean(p.won));
    $('#market')
      .querySelectorAll('button:not(#fight):not(#clear)')
      .forEach((b) => (b.disabled = Boolean(p.won)));
  }
  function show(type, title, body, locked = false) {
    hideTip();
    $('#toast').classList.remove('show');
    pane = type;
    modal.className = 'panel ' + type;
    modal.dataset.locked = locked ? 'yes' : 'no';
    modal.innerHTML = `${locked ? '' : closeButton}<h2 id="modalTitle">${title}</h2>${body}`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  function close() {
    if (pane === 'pause') return resume();
    modal.close();
    pane = '';
    if (p.won && state === 'ready') draw();
  }
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (modal.dataset.locked !== 'yes' || pane === 'pause') close();
  });
  modal.addEventListener('click', (e) => {
    if (e.target !== modal || modal.dataset.locked === 'yes') return;
    const b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close();
  });
  function help() {
    show(
      'help',
      '怎么玩',
      `<div class="steps">
      <p>${icon('coin')}<span><b>${modes[mode] || '关卡练习'}</b>${match ? '两人轮流组队，确认后再把设备交给对方。双方都确认后一起开战，下一局交换组队顺序。' : mode === 'duel' ? '双方预算相同。对战后可以调阵再战，也能换一个对手。' : '每关重新组队，金币不结转。伙伴按费用逐步解锁，第 15 关开放全部 26 种。点灰色卡片就能查看解锁时间。'}</span></p>
      <p>${icon('paw')}<span><b>想带几只就买几只</b>伙伴按价格排列。双职业伙伴有两个小标，点任一职业都能找到它。连点或按住鼠标招募，每次可买 1、5 或 10 只。金币不足时按余额购买。</span></p>
      <p>${icon('swap')}<span><b>查看和送回</b>悬停或长按卡片查看特技。点队伍里的伙伴可布阵或全额送回，也能右键点商店卡片送回一只。</span></p>
      <p>${icon('grid')}<span><b>布阵</b>前排先迎敌，射程越长越靠后。螃蟹和龙虾开场冲向对面镜像位置。让它们站在己方后排，就能突袭对方后排。</span></p>
      <p>${icon('hp')}<span><b>对战</b>近战要贴近，远程道具命中才扣血。同一目标在 0.45 秒内再受同类直接攻击时，伤害降低 35%。近战和远程分开计算，溅射、反刺和灼伤不参与。战后展开战斗记录可查看技能触发、伤害和治疗。</span></p></div>
      ${button('close', '知道啦', 'green')}`
    );
  }
  function settings() {
    const mixer = (key, label) => {
      const on = profile[key] && !profile.silent;
      return `<div class="setting mixer">
        <label for="${key}Volume">${label}</label>
        <input type="range" min="5" max="100" step="5" aria-label="${label}音量"
          id="${key}Volume" value="${profile[key + 'Volume']}" ${on ? '' : 'disabled'}>
        <button data-action="toggle" data-key="${key}" role="switch" aria-label="${label}" aria-checked="${on}"><i></i></button>
      </div>`;
    };
    show(
      'settings',
      '游戏设置',
      `${mixer('music', '背景音乐')}${mixer('effects', '游戏音效')}
      <button class="setting" data-action="native" role="switch" aria-checked="${Art.native}">系统 Emoji<i></i></button>
      <button class="setting" data-action="speed">战斗速度<span>${profile.speed} × ${icon('arrow')}</span></button>
      <button class="setting" data-action="help">玩法说明 ${icon('question')}</button>
      <p class="meta">${mode !== 'story' ? '本局独立组队，故事进度保留' : Journey.isSaved() ? '进度自动保存在本机浏览器' : '浏览器存储不可用，本次进度仅在此页有效'}</p>
      ${mode !== 'story' || state === 'home' ? '' : button('reset', '重新冒险', 'coral')}`
    );
  }
  function album() {
    show(
      'album',
      `伙伴图鉴 <small>${Object.keys(profile.album).length} / ${Object.keys(animals).length}</small>`,
      `<p class="meta">招募后点亮 · 点开查看价格和技能</p><div class="gallery">${Object.keys(animals)
        .map(
          (id, i) => {
            const a = animals[id], status = profile.album[id] ? a.tier : '未招募';
            return `<button class="collect ${profile.album[id] ? '' : 'locked'}" data-action="read" data-index="${i}"
              aria-label="${a.name}，${a.roles.join('、')}，${status}">${badges(a)}${animal(id)}${a.name}<small>${status}</small></button>`;
          }
        )
        .join('')}</div>`
    );
  }
  function map() {
    show(
      'map',
      '冒险地图',
      `<div class="route">${EmojiDaLuanDou.chapters
        .map(({ name, icon: mark, land }, n) => {
          const stops = stages.filter((s) => Math.floor(s.scene / 2) === n);
          const cleared = stops.filter((s) => stages.indexOf(s) < profile.stage || profile.won).length;
          return `<section class="region ${land}"><h3>${Art.emoji(mark)} ${name}<small>${cleared} / ${stops.length}</small></h3>
       ${stops
         .map((s) => {
           const i = stages.indexOf(s),
             passed = i < profile.stage || profile.won,
             here = i === p.stage;
           const action =
             here && (!profile.won || trial)
               ? 'close'
               : i === profile.stage && !profile.won
                 ? 'backStory'
                 : 'practice';
           return `<button class="stop ${here ? 'here' : passed ? 'passed' : ''}" data-action="${action}" data-index="${i}" ${i > profile.stage ? 'disabled' : ''}>
           <span>${here ? icon('flag') : passed ? icon('check') : i + 1}</span>${s.name}<small>${cost(s.budget)}</small></button>`;
         })
         .join('')}</section>`;
        })
        .join('')}</div>
     ${unlockStrip(stages[p.stage + 1], '下关解锁')}
     <p class="meta">${profile.stage || profile.won ? '点已通过的关卡练习，冒险进度会保留' : '每一站都有新的对手，点亮下一站吧'}</p>
     ${trial ? button('backStory', '返回冒险', 'green') : ''}`
    );
    modal.querySelector('.here')?.scrollIntoView({ block: 'nearest' });
  }
  function unlockStrip(s, title) {
    if (!s?.unlocks.length) return '';
    const names = s.unlocks.map((id) => `<span>${animal(id)}${animals[id].name}</span>`).join('');
    return `<div class="unlockStrip"><strong>${title}</strong>${names}</div>`;
  }
  function lesson() {
    const s = stage();
    show(
      'lesson',
      s.topic,
      `<h3>${Art.emoji(landmarks[s.scene])} ${s.name} · ${s.squad}</h3>${party(s.team)}
      <p>${s.hint}</p>
      <div class="picks">${s.picks.map((id) => `<div>${animal(id)}${animals[id].name}${cost(price(id))}</div>`).join('')}</div>
      ${button('suggest', '在商店标出这两位', 'green')}`
    );
  }
  // 每种属性都用全图鉴统一的线性刻度，方便比较不同价位的伙伴。
  const traits = [
    ['hp', '血量', 'hp'],
    ['range', '射程', 'aim'],
    ['atk', '攻击', 'atk'],
  ].map(([key, title, symbol]) => ({
    key,
    title,
    symbol,
    max: Math.max(...Object.values(animals).map((a) => a[key])),
  }));

  function skillContent({ id }, compact = false) {
    const a = animals[id];
    // 优先在停顿处换行，避免把“每秒”或伤害数字与单位拆开。
    const description = a.desc.replace(/[^，。]+[，。]?/g, '<span>$&</span>');
    const bars = traits.map(({ key, title, symbol, max }) => {
      const value = a[key];
      return `<div class="trait" data-stat="${key}">
        ${icon(symbol)}<span>${title}</span>
        <span class="gauge" role="meter" aria-label="${title}" aria-valuemin="0" aria-valuenow="${value}" aria-valuemax="${max}">
          <i style="width:${100 * value / max}%"></i>
        </span>${compact ? '' : `<span class="traitValue" aria-hidden="true">${value}</span>`}
      </div>`;
    }).join('');
    return `<div class="skill">
      <div class="specs">
        ${compact ? animal(id) + `<strong>${a.name}</strong>` : ''}
        ${a.roles.map((role) => `<span class="job" data-role="${role}">${badge(role)}${role}</span>`).join('')}
        ${compact ? '' : `<span>${a.tier} · ${a.projectile ? '远程' : '近战'}</span>`}${cost(a.cost)}
      </div>
      ${locked(id) ? `<div class="unlockNote">${icon('lock')}第 ${a.unlock} 关 · ${stages[a.unlock - 1].name} 解锁</div>` : ''}
      <div class="traits">${bars}</div>
      <div class="ability"><b>${Art.emoji(Art.skillEmoji[id])}${a.skill}</b><p>${description}</p></div>
    </div>`;
  }
  function detail(u, mode, i) {
    const own = mode === 'unit' && !p.won && state === 'ready';
    show(
      'detail',
      nameOf(u),
      `<div class="portrait" style="--size:${EmojiDaLuanDou.bodyScale(u)}">${animal(u.id)}</div>
      ${skillContent(u)}
      ${
        own
          ? `<p class="meta">${F.label(F.slots(p.team)[i], p.team.length)}</p><div class="row">
      ${button('move', icon('grid') + '调整站位', 'sky', i)}${button('sell', '送回 ' + cost(refund(u)), 'coral', i)}</div>`
          : mode === 'read'
            ? button('album', '返回图鉴')
            : mode === 'buy' && !locked(u.id)
              ? button(
                  'buy',
                  '招募 ' + quantity(u.id) + ' 只 ' + cost(price(u.id) * quantity(u.id)),
                  'green',
                  i
                )
              : button('close', '知道啦', 'green')
      }`
    );
  }
  function quantity(id) {
    return Math.max(1, Math.min(+$('#batch').value, Math.floor(p.gold / price(id))));
  }
  function purchase(i, position = p.team.length) {
    const id = p.shop[i],
      count = quantity(id);
    if (modal.open) close();
    if (locked(id)) return detail({ id }, 'preview', i);
    if (p.gold < price(id)) return toast(`招募${animals[id].name}还差 ${price(id) - p.gold} 枚金币`);
    for (let n = 0; n < count; n++) {
      const result = roster().buy(i, position + n);
      if (result !== 'buy') return toast(result);
    }
    if ((mode === 'duel' || trial) && !profile.album[id]) {
      profile.album[id] = true;
      save();
    }
    Sound.play('buy');
    drawTeam(true, position + count === p.team.length ? count : 0);
    drawShop();
    const el = $('#m' + (position + count - 1));
    if (!el) return;
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    pop(el);
    pop($('#money'));
    Effects.spark(el);
    if (count > 1 && !drag?.repeating) toast(`${animals[id].name} × ${count} 加入小队`);
  }
  function sendBack(i) {
    if (!roster().sell(i)) return;
    Sound.play('sell');
    drawTeam(true);
    drawShop();
    if (modal.open) close();
    pop($('#money'));
  }
  game.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.card');
    if (!card || p.won || state !== 'ready') return;
    e.preventDefault();
    if ((e.pointerType && e.pointerType !== 'mouse') || modal.open || suppress) return;
    const i = p.team.findLastIndex((u) => u.id === card.dataset.id);
    hideTip();
    if (i >= 0) sendBack(i);
  });
  function changePlaces(from, to) {
    if (from === to || !p.team[from] || !p.team[to]) return;
    if (!manuallyPlaced()) F.assign(p.team, F.slots(p.team));
    if (!roster().swap(from, to)) return;
    drawTeam(true);
    drawShop();
    pop($('#m' + to));
    Sound.play('pop');
  }

  // 快速点按招募，长按查看。换位只在两个友方角色之间成立。
  function fromButton(b) {
    const i = +b.dataset.index,
      action = b.dataset.action;
    if (action === 'unit') return p.team[i];
    if (action === 'rival') return stage().team[i];
    const id = p.shop[i];
    return { id };
  }
  function preview(b) {
    if (!b.isConnected || (state !== 'ready' && state !== 'reveal') || drag || modal.open) return;
    const u = fromButton(b);
    if (!u || !b.getClientRects().length) return;
    tip.dataset.id = u.id;
    tip.innerHTML = skillContent(u, true);
    tip.hidden = false;
    previewTarget = b;
    b.setAttribute('aria-describedby', tip.id);
    const r = b.getBoundingClientRect(),
      w = tip.offsetWidth,
      h = tip.offsetHeight,
      gap = 9;
    let x = r.left + (r.width - w) / 2;
    let y = r.top - gap - h;
    if (y < 6) {
      y = r.bottom + gap;
      if (y + h > innerHeight - 6) {
        // 矮屏改放在卡片侧面，保留原位连点和拖动空间。
        x = r.right + gap + w <= innerWidth - 6 ? r.right + gap : r.left - w - gap;
        y = r.top + (r.height - h) / 2;
      }
    }
    tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px';
    tip.style.top = Math.max(6, Math.min(innerHeight - h - 6, y)) + 'px';
  }
  game.addEventListener('pointerover', (e) => {
    const b = e.target.closest('.card,.fighter');
    if (e.pointerType !== 'mouse' || !b || b.contains(e.relatedTarget) || drag) return;
    hideTip();
    previewTimer = setTimeout(() => preview(b), 180);
  });
  game.addEventListener('pointerout', (e) => {
    const b = e.target.closest('.card,.fighter');
    if (b && !b.contains(e.relatedTarget)) hideTip();
  });
  game.addEventListener('focusin', (e) => {
    const b = e.target.closest('.card:focus-visible,.fighter:focus-visible');
    if (!b) return;
    hideTip();
    preview(b);
  });
  game.addEventListener('focusout', hideTip);
  game.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideTip();
  });
  window.addEventListener('resize', hideTip);
  field.addEventListener('scroll', hideTip, true);
  // 触屏长按后，系统会向刚弹出的面板补发 click。下一次按下才是新操作。
  let suppress = false;
  document.addEventListener(
    'pointerdown',
    () => {
      suppress = false;
    },
    true
  );
  document.addEventListener(
    'click',
    (e) => {
      if (!suppress || e.detail === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      suppress = false;
    },
    true
  );
  game.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || state !== 'ready' || p.won || drag) return;
    hideTip();
    const b = e.target.closest('.mine .fighter,.card');
    if (!b) return;
    if (b.classList.contains('sealed')) {
      if (e.pointerType !== 'mouse') {
        suppress = true;
        detail(fromButton(b), 'preview', Number(b.dataset.index));
      }
      return;
    }
    drag = { b, x: e.clientX, y: e.clientY, id: e.pointerId, card: b.classList.contains('card') };
    if (drag.card) {
      if (e.pointerType === 'mouse') {
        const press = drag;
        const repeat = () => {
          if (drag !== press || state !== 'ready' || modal.open || document.hidden) return;
          press.repeating = true;
          purchase(+b.dataset.index);
          if (p.gold >= price(b.dataset.id)) kickTimer = setTimeout(repeat, 145);
        };
        kickTimer = setTimeout(repeat, 430);
      } else
        kickTimer = setTimeout(() => {
          drag = null;
          suppress = true;
          detail(fromButton(b), 'buy', Number(b.dataset.index));
        }, 470);
    }
    b.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const { x, y, b } = drag;
    if (drag.repeating) {
      if (document.elementFromPoint(e.clientX, e.clientY)?.closest('.card') !== b) clearTimeout(kickTimer);
      return;
    }
    if (!drag.ghost && Math.hypot(e.clientX - x, e.clientY - y) < 8) return;
    clearTimeout(kickTimer);
    if (!drag.ghost) {
      const el = document.createElement('div');
      el.className = 'ghost';
      el.style.width = ($('#mine .model')?.offsetWidth || Math.min(112, innerWidth * 0.18)) + 'px';
      if (drag.card) {
        $('#mine').classList.add('receiving');
        drag.oldTip = $('#tipText').innerHTML;
        $('#tipText').textContent = '拖到想加入的位置，松手招募';
      }
      el.innerHTML = animal(fromButton(b).id);
      game.append(el);
      b.classList.add('dragging');
      drag.ghost = el;
      Sound.play('pop');
    }
    Object.assign(drag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const inTeam = Boolean(hit?.closest('#mine'));
    drag.inTeam = inTeam;
    const to = hit?.closest('.mine .fighter');
    if (to !== drag.to) {
      drag.to?.classList.remove('target');
      drag.to = to;
      if (to !== b) to?.classList.add('target');
    }
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    clearTimeout(kickTimer);
    if (drag.repeating) suppress = true;
    const { b, ghost, to, card, inTeam, oldTip } = drag;
    drag = null;
    if (!ghost) return;
    ghost.remove();
    b.classList.remove('dragging');
    to?.classList.remove('target');
    suppress = true;
    if (card) {
      $('#tipText').innerHTML = oldTip;
      $('#mine').classList.remove('receiving');
      if (e?.type === 'pointerup' && inTeam) {
        purchase(+b.dataset.index, to ? +to.dataset.index : undefined);
      }
    } else if (to && e?.type === 'pointerup') changePlaces(+b.dataset.index, +to.dataset.index);
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('lostpointercapture', endDrag);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endDrag();
  });
  window.addEventListener('blur', () => {
    endDrag();
    hideTip();
  });

  function start() {
    endDrag();
    if (p.won) return finish();
    if (!p.team.length) return toast('先挑选一位伙伴吧');
    if (!storyMap())
      $('#stage').innerHTML =
        `<span class="stageTitle">${Art.emoji(landmarks[stage().scene])}${stage().name} <b>${match ? '第 ' + match.round + ' 局' : modes[mode]}</b></span>`;
    state = 'battle';
    const origins = {};
    const boxes = { m: $('#mine').getBoundingClientRect(), t: $('#theirs').getBoundingClientRect() };
    for (const el of field.querySelectorAll('.fighter')) {
      const r = el.querySelector('.pet').getBoundingClientRect();
      const box = boxes[el.id[0]];
      const y = r.y + r.height / 2;
      origins[el.id] = {
        x: r.x + r.width / 2,
        y: Math.max(box.top, Math.min(box.bottom, y)),
        size: y < box.top || y > box.bottom ? 0 : r.width,
      };
    }
    game.classList.add('battling');
    $('#stage').disabled = true;
    $('#market').inert = $('#tips').inert = true;
    $('#battleBar').hidden = false;
    $('#speed').textContent = profile.speed + '×';
    $('#toast').classList.remove('show');
    field.querySelectorAll('button').forEach((el) => (el.disabled = true));
    // 相邻关卡和双人连续对局从不同旋律起奏，长局会自然接到另一首。
    Sound.scene('battle', match ? match.round - 1 : p.stage);
    Sound.play('start');
    const result = simulate(p.team, stage().team);
    Effects.play(
      result,
      origins,
      stage().scene,
      () => profile.speed,
      () => end(result),
      match ? names() : undefined
    );
  }
  function pause() {
    if (state !== 'battle') return;
    Effects.pause(true);
    state = 'paused';
    show(
      'pause',
      '休息一下',
      `<div class="snooze">${animal('cat')}</div>${button('resume', icon('play') + '继续战斗', 'green')} ${button('skip', '跳过动画')}`,
      true
    );
  }
  function resume() {
    modal.close();
    pane = '';
    state = 'battle';
    Effects.pause(false);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.fullscreenElement) return;
    if (state === 'battle' && !e.repeat && (e.key === 'Escape' || e.code === 'Space')) {
      e.preventDefault();
      pause();
    }
  });
  function party(team) {
    if (!team.length) return '';
    const counts = new Map();
    for (const u of team) counts.set(u.id, (counts.get(u.id) || 0) + 1);
    return `<div class="party" style="--cols:${Math.min(counts.size, 6)}">${Array.from(
      counts,
      ([id, n]) => `<span>${animal(id)}${n > 1 ? `<b>×${n}</b>` : ''}</span>`
    )
      .reverse()
      .join('')}</div>`;
  }
  function nextTip() {
    return (p.gold >= 3 ? '还剩 ' + p.gold + ' 枚金币，可以多带几只伙伴。' : '') + stage().hint;
  }
  // 从实际对战事件统计，跳过回放和看完的战报一致。
  let lastReport = '';
  function report(result) {
    const rows = new Map(),
      keys = new Map(),
      triggered = new Set();
    let count = 0;
    for (const { id, key } of result.frames[0].units) {
      const side = key[0],
        tag = side + id;
      if (side === 'm') count++;
      if (!rows.has(tag)) rows.set(tag, { side, id, count: 0, casts: 0, damage: 0, healing: 0 });
      const row = rows.get(tag);
      row.count++;
      keys.set(key, row);
    }
    for (const e of result.events) {
      const row = keys.get(e.source);
      if (e.type === 'skill') {
        row.casts++;
        if (row.side === 'm') triggered.add(e.source);
      }
      if (e.type === 'hit') row.damage += e.amount;
      if (e.type === 'heal') row.healing += e.amount;
    }
    const [left, right] = names();
    const sides = [
      ['m', left],
      ['t', right],
    ];
    return `<details class="report"><summary>战斗记录 <span>${match ? '双方技能与伤害' : `我方 ${triggered.size} / ${count} 只触发技能`}</span>${icon('down')}</summary>
    <div class="log">${sides
      .map(
        ([
          side,
          title,
        ]) => `<table><thead><tr><th colspan="2">${title}</th><th>触发</th><th>伤害</th><th>治疗</th></tr></thead>
      <tbody>${Array.from(rows.values())
        .filter((r) => r.side === side)
        .map(
          (r) =>
            `<tr data-id="${r.id}"><td aria-label="${animals[r.id].name} ${r.count}只">${animal(r.id)}${r.count > 1 ? '×' + r.count : ''}</td><td>${animals[r.id].skill}</td><td>${r.casts}次</td><td>${r.damage}</td><td>${r.healing || '–'}</td></tr>`
        )
        .join('')}</tbody>
    </table>`
      )
      .join('')}</div></details>`;
  }
  function end(result) {
    const { winner } = result;
    Sound.scene('shop', Math.floor(stage().scene / 2));
    lastReport = report(result);
    state = 'result';
    const win = winner === 'mine',
      name = stage().name,
      squad = party(p.team);
    if (match) {
      match.settle(winner);
      const tie = winner === 'draw',
        champ = win ? 0 : 1;
      Sound.play(tie ? 'pop' : 'win');
      show(
        'result',
        tie ? '平分秋色！' : player(champ) + '获胜！',
        `${scoreBoard()}${tie ? '' : party(win ? p.team : stage().team)}
          <h3>第 ${match.round} 局 · ${name}</h3>
          ${lastReport}<div class="row">${button('home', '返回主界面')}${button('nextLocal', '再来一局', 'green')}</div>`,
        true
      );
      return;
    }
    if (trial) {
      Sound.play(win ? 'win' : 'loss');
      show(
        'result',
        win ? '练习成功！' : winner === 'draw' ? '打成平手啦' : '再试一次吧',
        `${squad}<h3>${name} · 关卡练习</h3><p>${win ? '这套搭配很有效！' : nextTip()}</p>
          ${lastReport}<div class="row">${button('practice', '再练一次', '', p.stage)}${button('backStory', '返回冒险', 'green')}</div>`,
        true
      );
      return;
    }
    if (mode === 'duel') {
      Sound.play(win ? 'win' : 'loss');
      show(
        'result',
        win ? '小队获胜！' : winner === 'draw' ? '平分秋色！' : '机器人获胜',
        `${squad}
        <h3>${name} · 双方各 ${cost(p.budget)}</h3>
        <p>${win ? '换一支机器人队伍再来一场吧。' : '调整布阵或换个伙伴，就能再次挑战。'}</p>
        ${lastReport}<div class="row">${button('continue', '调整阵容')}${button('rematch', '换个对手', 'green')}</div>
        <button class="linkHome" data-action="home">返回主界面</button>`,
        true
      );
      return;
    }
    const advice = win ? '' : nextTip();
    Journey.settle(winner);
    if (p.won) return finish();
    Sound.play(win ? 'win' : 'loss');
    show(
      'result',
      win ? '闯关成功！' : winner === 'draw' ? '打成平手啦' : '再试一次吧',
      `${squad}
      <h3>${win ? name + ' · 已通过' : name + ' · 再次挑战'}</h3>
      <p>${win ? '下一站 · ' + stage().name : advice}<br>用 ${cost(p.budget)} 重新组队吧！</p>
      ${win ? unlockStrip(stage(), '新伙伴') : ''}
      ${lastReport}${button('continue', win ? '下一关 ' + icon('arrow') : '重新组队', 'green')}`,
      true
    );
  }
  function finish() {
    state = 'result';
    Sound.play('finish');
    show(
      'result',
      '抵达月亮山谷！',
      `${party(p.team)}
      <h3>${icon('crown')} ${stages.length} 关全部通过</h3>
      <p>打了 ${p.battles} 场，图鉴已点亮 ${Object.keys(profile.album).length} / ${Object.keys(animals).length}<br>小队的下一次旅行，带谁一起去呢？</p>
      ${lastReport}${p.team.length ? '<div id="memories"><button class="photo" data-action="postcard">保存小队合照</button></div>' : ''}<div class="row">${button('continue', '留在山谷')}${button('restart', '再玩一轮', 'green')}</div>`,
      true
    );
  }
  async function makePostcard() {
    show(
      'postcard',
      '小队合照',
      `<div id="print">正在冲洗照片…</div><div class="row">${button('return', '返回')}</div>`,
      true
    );
    const target = $('#print');
    try {
      const url = await Postcard.make(p.team, p.battles, profile.clears);
      if (!target.isConnected) return;
      target.innerHTML = `<img alt="本轮小队的月亮山谷纪念照"><a class="press green" download="Emoji大乱斗-月亮山谷-第${profile.clears}次.png">保存到本机</a>`;
      target.firstChild.src = url;
      target.lastChild.href = url;
    } catch {
      target.textContent = '照片暂时无法生成，请稍后再试。';
    }
  }
  function ready() {
    endDrag();
    lastReport = '';
    state = match?.phase === 'reveal' ? 'reveal' : 'ready';
    pane = '';
    modal.close();
    Effects.prepare(stage().scene);
    Sound.scene('shop', Math.floor(stage().scene / 2));
    game.className = storyMap() ? '' : 'dueling';
    game.classList.toggle('showdown', state === 'reveal');
    game.classList.toggle('turnTwo', drafting() && match.active === 1);
    $('#stage').disabled = false;
    $('#market').inert = $('#tips').inert = false;
    $('#battleBar').hidden = true;
    $('#market').hidden = $('#tips').hidden = state === 'reveal';
    $('#showdown').hidden = state !== 'reveal';
    $('#toast').classList.remove('show');
    $('#back').setAttribute('aria-label', trial ? '返回冒险' : '返回主界面');
    if (state === 'reveal') $('#roundScore').innerHTML = scoreBoard();
    draw();
  }
  let budget = 40;
  function home() {
    endDrag();
    hideTip();
    modal.close();
    pane = '';
    match = trial = null;
    mode = 'story';
    p = profile;
    state = 'home';
    Sound.scene('home');
    game.className = 'lobby';
    $('#showdown').hidden = $('#battleBar').hidden = true;
    $('#toast').classList.remove('show');
    $('#storyLabel').textContent = profile.won
      ? '已通关 · 回顾小队'
      : `第 ${profile.stage + 1} 关 · ${stage().name}`;
    Effects.home();
  }
  function budgets(type) {
    show(
      'budget',
      modes[type],
      `<div class="budgetArt ${type === 'local' ? 'duoArt' : ''}">${type === 'local' ? duo() : Art.emoji('robot')}</div>
      <div class="budgets">${[20, 40, 80, maxBudget].map((n) => `<button data-index="${n}" aria-pressed="${budget === n}" data-action="budget">${cost(n)}</button>`).join('')}</div>
      <label class="customBudget">每人金币 <input type="number" id="customBudget" min="1" max="${maxBudget}" inputmode="numeric" required step="1" value="${budget}"> <small>1 ～ ${maxBudget}</small></label>
      ${button('duel', (type === 'local' ? '玩家一组队' : '开始组队') + ' ' + icon('next'), 'green')}`
    );
    modal.querySelector('[data-action=duel]').dataset.mode = type;
  }
  function setBudget() {
    const input = $('#customBudget');
    if (input.validity.valid) budget = input.valueAsNumber;
    modal.querySelector('[data-action=duel]').disabled = !input.validity.valid;
    modal
      .querySelectorAll('[data-action=budget]')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.index === input.valueAsNumber)));
  }
  modal.addEventListener('input', (e) => {
    if (e.target.id === 'customBudget') setBudget();
    if (!e.target.matches('.mixer input')) return;
    profile[e.target.id] = e.target.valueAsNumber;
    Sound.setLevels(profile.musicVolume, profile.effectsVolume);
  });
  modal.addEventListener('change', (e) => {
    if (!e.target.matches('.mixer input')) return;
    save();
    if (e.target.id === 'effectsVolume') Sound.play('bump');
  });
  function chooseMode(type, index) {
    const practice = type === 'practice' ? Journey.practice(index) : null;
    if (type === 'practice' && !practice) return;
    $('#batch').value = '1';
    mode = type;
    trial = practice;
    match = type === 'local' ? EmojiDaLuanDou.createLocal(budget) : null;
    p = type === 'duel' ? Duel.start(budget) : roster().p;
    ready();
    if (trial) toast('关卡练习 · ' + stage().name);
  }
  function scoreBoard() {
    const [a, b] = match.score;
    return `<div class="duoScore"><span>${icon('flag')}玩家一</span><strong>${a} <i>∶</i> ${b}</strong><span>玩家二${icon('flag')}</span></div>`;
  }
  function confirmPick() {
    endDrag();
    if (!p.team.length || match.phase !== 'draft') return;
    const first = match.active === (match.round - 1) % 2;
    show(
      'confirmPick',
      player(match.active) + '确认阵容？',
      `${party(p.team)}<p>${p.gold ? '还剩 ' + cost(p.gold) + '，' : ''}确认后就不能再调整了。</p>
      <div class="row">${button('close', '再想想')}${button('seal', first ? '确认并交接' : '揭晓双方', 'green')}</div>`
    );
  }
  function seal() {
    if (pane !== 'confirmPick' || !match.seal()) return;
    $('#batch').value = '1';
    $('#tooltip').replaceChildren();
    $('#toast').replaceChildren();
    if (match.phase === 'pass') {
      // 抹去上一手的全部选购痕迹，交接时连面板背后也不能看到队伍或余额。
      p = { team: [], enemy: [], stage: p.stage, shop: profile.shop, gold: budget, budget };
      ready();
      state = 'pass';
      show(
        'pass',
        '请交给' + player(match.active),
        `<div class="passArt">${animal(match.active ? 'cat' : 'dog')}</div>
        <p>${player(1 - match.active)}的阵容已隐藏</p>
        ${button('receive', '我是' + player(match.active) + ' ' + icon('next'), 'green')}`,
        true
      );
      return;
    }
    p = match.roster.p;
    // 揭晓后再点亮图鉴，选购期间双方都无法借图鉴推测对方的选择。
    for (const unit of [...p.team, ...p.enemy]) profile.album[unit.id] = true;
    save();
    ready();
  }
  function localTurn() {
    p = match.roster.p;
    $('#batch').value = '1';
    ready();
  }
  function back() {
    if (trial) return chooseMode('story');
    if (match && state !== 'result' && (p.team.length || match.round > 1 || match.active !== 0)) {
      show(
        'exitMatch',
        '结束双人对战？',
        `${scoreBoard()}<p>返回主界面会清空双方阵容和比分。</p>
      <div class="row">${button('close', '继续玩')}${button('leave', '结束对战', 'coral')}</div>`
      );
      return;
    }
    home();
  }
  function placement(selected) {
    if (!p.team.length || p.won) return;
    Placement.open(
      p.team,
      show,
      () => {
        if (mode === 'story') save();
        close();
        drawTeam(true);
        drawShop();
        toast(manuallyPlaced() ? '自定义阵型已保存' : '已按射程自动布阵');
      },
      selected
    );
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b || b.disabled) return;
    const action = b.dataset.action,
      i = +b.dataset.index;
    if (state === 'battle' && !['sound', 'pause', 'skip', 'speed'].includes(action)) return;
    hideTip();
    if (!['buy', 'battle', 'sell', 'sound', 'skip', 'toggle'].includes(action)) Sound.play('tap');
    switch (action) {
      case 'home':
        back();
        break;
      case 'leave':
        home();
        break;
      case 'story':
      case 'backStory':
        chooseMode('story');
        break;
      case 'practice':
        chooseMode('practice', i);
        break;
      case 'suggest':
        close();
        highlight(null);
        for (const card of $('#shelf').children)
          if (stage().picks.includes(card.dataset.id)) {
            card.classList.add('spotlight');
            pop(card);
          }
        break;
      case 'lesson':
        lesson();
        break;
      case 'local':
        budgets('local');
        break;
      case 'versus':
        budgets('duel');
        break;
      case 'budget':
        $('#customBudget').value = i;
        setBudget();
        break;
      case 'duel':
        chooseMode(b.dataset.mode);
        break;
      case 'seal':
        seal();
        break;
      case 'receive':
        if (match.receive()) localTurn();
        break;
      case 'fightLocal':
        if (state === 'reveal') {
          $('#showdown').hidden = true;
          start();
        }
        break;
      case 'nextLocal':
        if (match.next()) localTurn();
        break;
      case 'rematch': {
        const old = { team: p.team.slice(), gold: p.gold };
        Duel.start(p.budget);
        p.team.push(...old.team);
        p.gold = old.gold;
        ready();
        break;
      }
      case 'highlight':
        highlight(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.role);
        break;
      case 'clear':
        show(
          'reset',
          '清空小队？',
          `<p>送回全部 ${p.team.length} 只伙伴，取回 ${cost(p.budget - p.gold)}。</p><div class="row">${button('close', '先不了')}${button('confirmClear', '全部送回', 'coral')}</div>`
        );
        break;
      case 'confirmClear':
        roster().clear();
        close();
        draw();
        break;
      case 'formation':
        placement();
        break;
      case 'close':
        close();
        break;
      case 'help':
        help();
        break;
      case 'settings':
        settings();
        break;
      case 'album':
        album();
        break;
      case 'map':
        if (storyMap()) map();
        break;
      case 'sound':
        if (!profile.music && !profile.effects) {
          profile.music = profile.effects = true;
          profile.silent = false;
        } else profile.silent = !profile.silent;
        soundSettings();
        save();
        Sound.play('tap');
        break;
      case 'toggle':
        if (profile.silent) {
          profile.silent = profile.music = profile.effects = false;
        }
        profile[b.dataset.key] = !profile[b.dataset.key];
        soundSettings();
        save();
        Sound.play('tap');
        settings();
        break;
      case 'native':
        Art.native = !Art.native;
        b.setAttribute('aria-checked', String(Art.native));
        break;
      case 'speed':
        profile.speed = (profile.speed % 3) + 1;
        save();
        $('#speed').textContent = profile.speed + '×';
        if (modal.open) settings();
        break;
      case 'reset':
        show(
          'reset',
          '从头出发？',
          `<p>本轮的阵容和关卡会重置，伙伴图鉴和通关记录会保留。</p><div class="row">${button('close', '先不了')}${button('restart', '重新冒险', 'coral')}</div>`
        );
        break;
      case 'restart':
        $('#batch').value = '1';
        Journey.restart();
        ready();
        break;
      case 'unit':
      case 'rival':
        detail(fromButton(b), action, i);
        break;
      case 'read': {
        const id = Object.keys(animals)[i];
        detail({ id }, 'read', i);
        break;
      }
      case 'move':
        placement(i);
        break;
      case 'sell':
        sendBack(i);
        break;
      case 'buy':
        purchase(i);
        break;
      case 'battle':
        if (match) confirmPick();
        else start();
        break;
      case 'pause':
        pause();
        break;
      case 'resume':
        resume();
        break;
      case 'skip':
        if (state === 'paused') resume();
        Effects.skip();
        break;
      case 'postcard':
        makePostcard();
        break;
      case 'return':
        finish();
        break;
      case 'continue':
        if (storyMap()) $('#batch').value = '1';
        ready();
        break;
    }
  });
  // 供无障碍浏览与回归测试读取当前画面，包括战斗途中实际的攻击和生命。
  window.render_game_to_text = () => {
    const describe = (id) => {
      const { name, speed, range, interval, cost, projectile, role, roles, tier, skill } = animals[id];
      return { name, speed, range, interval, cost, projectile, role, roles, tier, skill };
    };
    if (state === 'home')
      return JSON.stringify({
        state,
        pane,
        budget,
        story: profile.stage + 1,
        modes: Object.values(modes),
        stages: stages.length,
        action: modal.open ? modal.innerText : $('#home').innerText,
      });
    if (state === 'pass')
      return JSON.stringify({
        state,
        pane,
        mode,
        turn: match.active + 1,
        round: match.round,
        score: match.score,
        action: modal.innerText,
      });
    const scene = Effects.view();
    const read = (side) =>
      Array.from(document.querySelectorAll('#' + side + ' .fighter:not([hidden])')).map((el) => {
        const model = el.querySelector('.model'),
          r = model.getBoundingClientRect();
        const [atk, hp] = Array.from(el.querySelectorAll('.stats span'), (x) => Number(x.textContent));
        return {
          emoji: model.querySelector('.pet').textContent,
          ...describe(model.querySelector('.pet').dataset.emoji),
          size: Math.round(model.querySelector('.pet').getBoundingClientRect().width),
          atk,
          hp,
          x: Math.round(r.x + r.width / 2),
          y: Math.round(r.y + r.height / 2),
        };
      });
    return JSON.stringify({
      state,
      pane,
      mode,
      musicPhase: Sound.phase(),
      ...(match
        ? {
            round: match.round,
            turn: match.active === null ? null : match.active + 1,
            score: match.score,
            players: names(),
          }
        : {}),
      ...(storyMap()
        ? { chapter: chapter().name, level: p.stage + 1, topic: stage().topic, opponent: stage().squad }
        : {}),
      budget: p.budget,
      ...(previewTarget && { preview: { id: tip.dataset.id, text: tip.innerText } }),
      batch: +$('#batch').value,
      formation: manuallyPlaced() ? 'custom' : 'auto',
      slots: F.slots(p.team),
      stage: $('#stage').textContent.trim(),
      gold: p.gold,
      coordinates:
        '中心坐标为 CSS 像素，左上角为原点，向右向下为正。准备区按入队顺序记录，画面从中线向外排列。',
      ...(scene || { mine: read('mine'), theirs: read('theirs') }),
      speed: profile.speed,
      shop: state === 'ready' ? p.shop.map((id) => ({
        id, emoji: Art.emojiMap[id], ...describe(id), locked: locked(id), unlock: animals[id].unlock,
      })) : [],
      action: modal.open
        ? modal.innerText
        : state === 'battle'
          ? $('#comment').innerText
          : state === 'reveal'
            ? $('#showdown').innerText
            : $('#tipText').textContent,
    });
  };
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'f' || e.altKey || e.ctrlKey || e.metaKey || e.repeat || modal.open) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => toast('当前浏览器不支持全屏'));
  });
  $('.mascots').innerHTML = ['dragon', 'bunny', 'dog', 'cat', 'tiger']
    .map((id) => `<span class="mascot">${animal(id)}</span>`)
    .join('');
  $('#story .modeArt').innerHTML = Art.emoji('compass');
  $('#versus .modeArt').innerHTML = Art.emoji('robot');
  $('#local .modeArt').innerHTML = duo();
  home();
})();
