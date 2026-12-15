/* 线性图标专用于操作，彩色图形只用来表示状态和道具。 */
(() => {
  'use strict';
  const solid = (d) => `<path fill="currentColor" stroke="none" d="${d}"/>`;
  const icons = {
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
    bulb: '<path d="M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8ZM10 21h4M12 16v-5m-2-2 2 2 2-2"/>',
    guard: solid('M12 1 22 5v5q0 9-10 13Q2 19 2 10V5Zm0 4v14q6-3 6-9V8Z'),
    aim: '<circle cx="12" cy="12" r="9" stroke-width="3.6"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
    rush: '<path d="m3 5 7 7-7 7m10-14 7 7-7 7" stroke-width="4"/>',
    aid: solid(
      'M8 4q0-2 2-2h4q2 0 2 2v4h4q2 0 2 2v4q0 2-2 2h-4v4q0 2-2 2h-4q-2 0-2-2v-4H4q-2 0-2-2v-4q0-2 2-2h4Z'
    ),
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    book: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
    sound: '<path d="M10.5 4 5 8H2v8h3l5.5 4zM15 8a6 6 0 0 1 0 8M18.5 4.5a10 10 0 0 1 0 15"/>',
    mute: '<path d="M10.5 4 5 8H2v8h3l5.5 4zM16 9l6 6m0-6-6 6"/>',
    settings:
      '<path d="M10 2h4l.6 2.4 2.8 1.5 2.3-.5 2 3.4-1.6 2v2.7l1.6 1.9-2 3.4-2.3-.6-2.8 1.5L14 22h-4l-.7-2.3-2.7-1.5-2.3.6-2-3.4 1.6-1.9v-2.7l-1.6-2 2-3.4 2.3.5 2.7-1.5Z"/><circle cx="12" cy="12" r="3.5"/>',
    question: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 2.7c-.7.3-1 1-1 2M12 17h.02"/>',
    store:
      '<path d="M4 11v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M5 3h14l3 6a3.35 3.35 0 0 1-6.66 0 3.34 3.34 0 0 1-6.68 0A3.35 3.35 0 0 1 2 9zM9 21v-6h6v6"/>',
    refresh: '<path d="M3 10a9 9 0 0 1 15-5l3 3m0-5v5h-5m5 6a9 9 0 0 1-15 5l-3-3m0 5v-5h5"/>',
    arrow: '<path d="M9 5l7 7-7 7"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    next: '<path d="M3 12h17m-7-7 7 7-7 7" stroke-width="2.8"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    swap: '<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
    up: '<path d="M5 18l7-7 7 7M5 11l7-7 7 7" stroke-width="2.8"/>',
    check: '<path d="m4 12 5 5L20 6" stroke-width="2.6"/>',
    flag: '<path d="M4 21V4"/>' + solid('M4 4Q8 1 13 4T21 4V15Q17 18 12 15T4 15Z'),
    pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
    play: solid('M5 4a2 2 0 0 1 3-1.7l13 8a2 2 0 0 1 0 3.4l-13 8A2 2 0 0 1 5 20Z'),
    skip:
      solid('M3 5a1.5 1.5 0 0 1 2-1.2l11 7a1.5 1.5 0 0 1 0 2.4l-11 7A1.5 1.5 0 0 1 3 19Z') +
      '<path d="M20 5v14" stroke-width="3"/>',
    paw: solid(
      'M12 10c-4 0-10 7-8 10 1.5 2.5 6 0 8 0s6.5 2.5 8 0c2-3-4-10-8-10ZM4 6a2.5 3.3-23 1 0 0.01 0ZM9 1.5a2.5 3.4-8 1 0 0.01 0ZM16 1.5a2.5 3.4 8 1 0 0.01 0ZM21 6a2.5 3.3 23 1 0 0.01 0Z'
    ),
    hp: solid('M12 21C9 19 1.6 14 1.6 8.3c0-6.1 7-7.8 10.4-3.1 3.4-4.7 10.4-3 10.4 3.1C22.4 14 15 19 12 21Z'),
    atk: solid(
      'M13.1 1.8C14.2.4 16 .9 15.6 3l-1.5 6.3h5c1.2 0 1.5 1 .7 2L10.9 22c-1.2 1.4-3 .7-2.5-1.1l1.5-6.3h-5c-1.2 0-1.5-1-.7-2Z'
    ),
    star: solid(
      'M10.6 2.4c.6-1.2 2.2-1.2 2.8 0l2.6 5.3 5.9.8c1.3.2 1.8 1.7.9 2.7l-4.3 4.1 1 5.9c.2 1.3-1.1 2.2-2.2 1.6l-5.3-2.7-5.3 2.7c-1.1.6-2.4-.3-2.2-1.6l1-5.9-4.3-4.1c-.9-1-.4-2.5.9-2.7l5.9-.8Z'
    ),
    coin: '<circle cx="12" cy="12" r="11" stroke="none" fill="#ffbe36"/><circle cx="12" cy="12" r="8.2" fill="#ffd760" stroke="#f6a52d" stroke-width="1.2"/><path d="M12 8.7v6.6" stroke="#df8c18" stroke-width="2.8"/>',
  };
  window.Art.icon = (id, cls = '') => {
    if (id === 'crown') return Art.emoji('trophy', 'icon i-crown');
    return `<svg class="icon i-${id} ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${icons[id] || ''}</svg>`;
  };
})();
