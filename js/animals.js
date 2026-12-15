/* 一个角色对应一个标准 Unicode 表情。系统模式使用设备自己的彩色字形。 */
(() => {
  'use strict';
  const emojiMap = {
    cat: '🐱',
    bunny: '🐰',
    dog: '🐶',
    pig: '🐷',
    chick: '🐥',
    frog: '🐸',
    panda: '🐼',
    fox: '🦊',
    koala: '🐨',
    hamster: '🐹',
    bear: '🐻',
    penguin: '🐧',
    hedgehog: '🦔',
    horse: '🐴',
    kangaroo: '🦘',
    turtle: '🐢',
    lion: '🦁',
    tiger: '🐯',
    polar: '🐻‍❄️',
    octopus: '🐙',
    spider: '🕷️',
    butterfly: '🦋',
    crab: '🦀',
    lobster: '🦞',
    dragon: '🐲',
    unicorn: '🦄',
    coin: '🪙',
    heart: '❤️',
    bolt: '⚡',
    star: '⭐',
    paw: '🐾',
    seedling: '🌱',
    trophy: '🏆',
    carrot: '🥕',
    yarn: '🧶',
    bubble: '🫧',
    sunflower: '🌻',
    clover: '🍀',
    apple: '🍎',
    shell: '🐚',
    moon: '🌙',
    web: '🕸️',
    drop: '💧',
    fire: '🔥',
    blossom: '🌸',
    snow: '❄️',
    robot: '🤖',
    compass: '🧭',
  };
  const skillEmoji = {
    cat: 'yarn',
    bunny: 'carrot',
    dog: 'paw',
    pig: 'heart',
    frog: 'bubble',
    fox: 'bolt',
    panda: 'seedling',
    koala: 'heart',
    hamster: 'bolt',
    bear: 'paw',
    penguin: 'star',
    chick: 'sunflower',
    hedgehog: 'bolt',
    horse: 'bolt',
    kangaroo: 'paw',
    turtle: 'shell',
    lion: 'star',
    tiger: 'paw',
    polar: 'snow',
    octopus: 'drop',
    spider: 'web',
    butterfly: 'blossom',
    crab: 'bubble',
    lobster: 'bolt',
    dragon: 'fire',
    unicorn: 'heart',
  };
  const imageUrl = (id) => window.embeddedEmoji?.[id] || `assets/emoji/${id}.png`;
  const key = 'dango.emoji.native';
  let native = false;
  try {
    native = localStorage.getItem(key) === 'true';
  } catch {}
  function emoji(id, cls = '') {
    const text = emojiMap[id];
    return `<span class="emoji ${cls}" data-emoji="${id}" aria-hidden="true"><span class="glyph">${text}</span><img alt="" draggable="false" src="${imageUrl(id)}"></span>`;
  }
  function sync() {
    document.documentElement.classList.toggle('native', native);
  }
  document.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (img instanceof HTMLImageElement && img.parentElement?.classList.contains('emoji'))
        img.parentElement.classList.add('fallback');
    },
    true
  );
  sync();
  window.Art = {
    animal: (id) => emoji(id, 'pet pet-' + id),
    emoji,
    imageUrl,
    emojiMap,
    skillEmoji,
    get native() {
      return native;
    },
    set native(value) {
      native = Boolean(value);
      sync();
      try {
        localStorage.setItem(key, String(native));
      } catch {}
    },
  };
})();
