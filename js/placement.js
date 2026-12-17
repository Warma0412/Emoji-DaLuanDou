/* 打开时只编辑副本。保存才写入编队，关闭或 Esc 都撤回本次调整。 */
(() => {
  'use strict';
  const { Formation: F, animals } = EmojiDaLuanDou;
  const modal = document.querySelector('#modal');
  const describe = (a) => `${a.name} · ${a.roles.join('＋')} · 射程 ${a.range}`;
  const destination = (slot, count) => `镜像突袭对方${F.mirrorLabel(slot, count)}`;
  function open(team, show, done, selected) {
    const count = team.length;
    const { size, order } = F.board(count);
    let draft = F.slots(team),
      manual = team.some((u) => F.valid(u.slot, count)),
      selection = draft[selected] ?? null,
      drag;
    show(
      'placement',
      '战前布阵',
      `<div class="formationSwitch">
        <button id="autoPlace" aria-pressed="false">自动布阵</button>
        <button id="customPlace" aria-pressed="false">自由摆位</button>
      </div>
      <div class="formationBoard">
        <div class="gridLegend"><span>后排</span><span>共 ${count} 只</span><span>朝向对手 ${Art.icon('next')}</span></div>
        <div class="gridViewport">
          <div id="placementGrid" style="--cells:${size}" role="group" aria-label="阵型，方向键可移动光标">
            ${order.map((n) => `<button data-cell="${n}" tabindex="-1"></button>`).join('')}
          </div>
        </div>
      </div>
      <p id="formationTip" aria-live="polite" aria-atomic="true"><strong></strong><span></span></p>
      <button id="saveFormation" class="press green">保存阵型</button>`
    );
    const grid = modal.querySelector('#placementGrid'),
      viewport = grid.parentElement,
      buttons = [...grid.children],
      tip = modal.querySelector('#formationTip'),
      auto = modal.querySelector('#autoPlace'),
      custom = modal.querySelector('#customPlace');
    let focus = buttons.find((b) => +b.dataset.cell === (selection ?? draft[0])) || buttons[0];
    focus.tabIndex = 0;
    const needsPan = () =>
      viewport.scrollWidth > viewport.clientWidth + 2 || viewport.scrollHeight > viewport.clientHeight + 2;

    function hint(unit, slot) {
      const animal = unit && animals[unit.id];
      tip.firstElementChild.textContent = animal ? describe(animal) : '';
      let action;
      if (animal?.role === '刺客') action = destination(slot, count);
      else if (animal) action = '点空位放下，点伙伴交换';
      else if (navigator.maxTouchPoints && needsPan()) action = '滑动查看全阵，长按拖动或点选换位';
      else if (manual) action = '拖动伙伴，或先点伙伴再点格子';
      else action = '近战在前，射程越长越靠后';
      tip.lastElementChild.textContent = action;
    }

    function render() {
      auto.setAttribute('aria-pressed', String(!manual));
      custom.setAttribute('aria-pressed', String(manual));
      const indices = new Map(draft.map((n, i) => [n, i]));
      for (const b of buttons) {
        const n = Number(b.dataset.cell),
          i = indices.get(n),
          u = team[i];
        b.setAttribute('aria-pressed', String(n === selection));
        if (b.dataset.unit === String(i ?? '')) continue;
        b.dataset.unit = i ?? '';
        b.className = u ? 'occupied' : '';
        b.innerHTML = u ? Art.animal(u.id) : '';
        const animal = u && animals[u.id];
        b.title = animal ? describe(animal) : '';
        if (animal?.role === '刺客') b.title += ' · ' + destination(n, count);
        b.setAttribute('aria-label', F.label(n, count) + ' ' + (u ? `第 ${i + 1} 只 ${b.title}` : '空位'));
      }
      hint(team[indices.get(selection)], selection);
    }
    auto.onclick = () => {
      draft = F.slots(team.map(({ id }) => ({ id })));
      manual = false;
      selection = null;
      Sound.play('tap');
      render();
    };
    custom.onclick = () => {
      manual = true;
      Sound.play('tap');
      render();
    };
    function move(from, to) {
      if (from !== to) {
        draft = F.move(draft, from, to);
        manual = true;
        Sound.play('pop');
      }
      selection = null;
      render();
    }
    // 方向键按界面行列移动，回车或空格与点选相同。
    grid.addEventListener('focusin', (e) => {
      focus.tabIndex = -1;
      focus = e.target;
      focus.tabIndex = 0;
      if (selection !== null) hint(team[draft.indexOf(selection)], +focus.dataset.cell);
    });
    grid.onkeydown = (e) => {
      const i = buttons.indexOf(focus);
      const to = {
        ArrowUp: i - size,
        ArrowDown: i + size,
        ArrowLeft: i % size === 0 ? i : i - 1,
        ArrowRight: i % size === size - 1 ? i : i + 1,
      }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      buttons[to]?.focus();
    };
    grid.onclick = (e) => {
      const b = e.target.closest('[data-cell]');
      if (!b || (grid.dataset.ignore === 'yes' && e.detail)) return;
      const n = Number(b.dataset.cell);
      if (selection !== null) move(selection, n);
      else if (draft.includes(n)) {
        selection = n;
        render();
        Sound.play('tap');
      }
    };
    grid.onpointerdown = (e) => {
      const b = e.target.closest('.occupied');
      if (!e.isPrimary || e.button !== 0) return;
      delete grid.dataset.ignore;
      if (!b) return;
      drag = {
        from: Number(b.dataset.cell),
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        b,
        start: e.timeStamp,
      };
      b.setPointerCapture(e.pointerId);
    };
    const cellAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]');
    grid.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.ghost && !drag.pan && Math.hypot(dx, dy) < 7) return;
      // 大队伍可能填满所有格子，触屏也能从任意动物上滑动查看，按住再拖则移动动物。
      if (
        !drag.ghost &&
        !drag.pan &&
        e.pointerType === 'touch' &&
        e.timeStamp - drag.start < 180 &&
        needsPan()
      ) {
        drag.pan = { x: viewport.scrollLeft, y: viewport.scrollTop };
      }
      if (drag.pan) {
        viewport.scrollTo(drag.pan.x - dx, drag.pan.y - dy);
        return;
      }
      if (!drag.ghost) {
        const pet = drag.b.querySelector('.pet');
        drag.ghost = pet.cloneNode(true);
        drag.ghost.classList.add('gridGhost');
        drag.ghost.style.width = pet.offsetWidth + 'px';
        modal.append(drag.ghost);
        drag.b.classList.add('held');
        hint(team[drag.b.dataset.unit], drag.from);
      }
      const r = modal.getBoundingClientRect();
      drag.ghost.style.left = e.clientX - r.x + 'px';
      drag.ghost.style.top = e.clientY - r.y + 'px';
      const target = cellAt(e);
      if (drag.to !== target) {
        drag.to?.classList.remove('over');
        drag.to = target;
        target?.classList.add('over');
        hint(team[drag.b.dataset.unit], target ? +target.dataset.cell : drag.from);
      }
    };
    grid.onpointerup =
      grid.onpointercancel =
      grid.onlostpointercapture =
        (e) => {
          if (!drag || drag.id !== e.pointerId) return;
          const { b, to, from, ghost, pan } = drag;
          drag = null;
          if (!ghost && !pan) return;
          grid.dataset.ignore = 'yes';
          if (pan) return;
          ghost.remove();
          b.classList.remove('held');
          to?.classList.remove('over');
          const target = cellAt(e);
          if (target && e.type === 'pointerup') move(from, Number(target.dataset.cell));
          else render();
        };
    modal.querySelector('#saveFormation').onclick = () => {
      F.assign(team, manual ? draft : null);
      Sound.play('buy');
      done();
    };
    render();
    if (selection !== null) focus.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  window.Placement = { open };
})();
