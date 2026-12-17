'use strict';

// 只在小工具构建时改写项目的普通规则。保留原媒体查询和动画的顺序。
const grids = new Set([
  '#stage', '.portrait', '.steps', '.gallery', '.route', '.map .route', '.traits', '.trait',
  '.panel.detail[open]', '#score', '.emptyTeam', '#market', '#shelf', '.region', '.picks',
  '.placement[open]', '.panel.placement[open]', '.formationBoard', '#placementGrid',
]);

// 本项目的 :is() 选项都是简单选择器。先按最外层逗号分组，再展开多处 :is()。
function expand(selector) {
  const group = selector.match(/:is\(([^()]+)\)/);
  if (!group) return selector;
  return group[1].split(',').map(part => expand(selector.replace(group[0], part.trim()))).join(', ');
}

function selectors(text) {
  return text.trim()
    .replace(/\s+/g, ' ')
    .replace(/:has\(\.job \+ \.job\)/g, '.dual')
    .replace(/:focus-visible/g, ':focus')
    .split(/,(?![^(]*\))/)
    .map(s => expand(s.trim())).join(', ');
}

function flexSpacing(target, value, column) {
  // has-flex-gap 由启动脚本通过实际测量两行 Flex 子项间距设置。
  const margin = column ? 'margin-bottom' : 'margin-right';
  const item = target === '#vs' ? ' > svg' : ' > :not(:last-child)';
  const old = 'html:not(.has-flex-gap) ' + target + item;
  const fallback = value.replace(/dvh/g, 'vh');
  const current = fallback === value ? value : fallback + ';gap:' + value;
  return '\n' + old + '{' + margin + ':' + fallback + ';}' +
    '\nhtml.has-flex-gap ' + target + '{gap:' + current + ';}';
}

function rule(_, text, body) {
  const target = selectors(text);
  let extra = '';
  const column = ['#battleBar', '.collect', '.party > span', '.card'].includes(target) ||
    /flex-direction:\s*column/.test(body);
  const declarations = body.replace(/([-\w]+):\s*([^;{}]+);/g, (decl, name, value) => {
    if (name === 'gap' || name === 'column-gap') {
      if (grids.has(target)) {
        return 'grid-' + name + ': ' + (value.startsWith('clamp') ? '4px' : value) + '; ' + decl;
      }
      extra += flexSpacing(target, value, column);
      return '';
    }
    if (name === 'inset') {
      const [top, right = top, bottom = top, left = right] = value.split(/\s+/);
      return 'top:' + top + '; right:' + right + '; bottom:' + bottom + '; left:' + left + ';';
    }
    const logical = name.match(/^((?:scroll-)?padding|margin|border)-(inline|block)$/);
    if (logical) {
      const [a, b] = logical[2] === 'inline' ? ['left', 'right'] : ['top', 'bottom'];
      return logical[1] + '-' + a + ':' + value + '; ' + logical[1] + '-' + b + ':' + value + ';';
    }
    if (name === 'place-items' || name === 'place-content') {
      return 'align-' + name.slice(6) + ':' + value + '; justify-' + name.slice(6) + ':' + value + ';';
    }
    if (['mask-image', 'backdrop-filter', 'appearance', 'user-select'].includes(name) &&
        !body.includes('-webkit-' + name + ':'))
      return '-webkit-' + decl + ' ' + decl;
    if (value === 'auto' && (name === 'overflow-y' || name === 'overflow'))
      return '-webkit-overflow-scrolling: touch; ' + decl;
    if (name === 'scale' && value === '-1 1')
      extra += '\n@supports not (scale:1){' + target + '{transform:scaleX(-1);}}';
    if (value === 'space-evenly') return name + ':space-around; ' + decl;
    if (value === 'safe center') return name + ':flex-start; ' + decl;
    if (value === '400 900' && name === 'font-weight') return 'font-weight:700; ' + decl;
    if (name === 'font' && value.includes('88cqi')) return decl.replace('88cqi', '0.9em') + ' ' + decl;

    // 自定义属性即使带未知单位也能被解析，须在使用点之前检测其实际能力。
    if (name.startsWith('--') && value.startsWith('min(')) {
      const check = value.includes('cq') ? '1cqw' : '1dvh';
      extra += '\n@supports (width:min(' + check + ',1px)){' + target + '{' + decl + '}}';
      return '';
    }
    if (value.includes('env(')) {
      return decl.replace(/max\(([^,]+),\s*env\([^)]+\)\)/g, '$1').replace(/dvh/g,'vh') + ' ' + decl;
    }
    if (name === 'width' && value.startsWith('min(') && !value.includes('cq') && !value.includes('var(')) {
      const [size, limit] = value.slice(4, -1).split(', ').map(s => s.replace(/dvh/g,'vh'));
      const max = limit.includes(' - ') ? 'calc(' + limit + ')' : limit;
      extra += '\n@supports not (width:min(1vw,1dvh)){' + target + '{width:' + size + ';max-width:' + max + ';}}';
    }
    if (name === 'font-size' && value.startsWith('clamp(')) {
      return 'font-size:' + value.slice(6).split(',')[0] + '; ' + decl;
    }
    if (name === 'font-size' && /^min\([.0-9]/.test(value)) {
      return 'font-size:' + value.slice(4).split(',')[0] + '; ' + decl;
    }
    if (name === 'max-height' && value.startsWith('min(')) return 'max-height:30vh; ' + decl;
    if (name === 'height' && value.startsWith('min(')) return 'height:94vh; ' + decl;
    if (/^(?:top|margin-top|height|max-height|padding.*|max-width)$/.test(name) && value.includes('dvh'))
      return decl.replace(/dvh/g,'vh') + ' ' + decl;
    return decl;
  });
  return '\n' + target + ' {' + declarations + '}' + extra;
}

function alphaColor(_, hex) {
  if (hex.length === 4) hex = hex.replace(/./g, ch => ch + ch);
  const [r, g, b, a] = hex.match(/../g).map(byte => parseInt(byte, 16));
  return 'rgba(' + [r, g, b, +(a / 255).toFixed(4)].join(',') + ')';
}

const common = `
html { touch-action: manipulation; }
body { -webkit-touch-callout: none; }
button:focus:not(:focus-visible), a:focus:not(:focus-visible) { outline: none; }
@media (max-aspect-ratio: 1/1) {
  html:not(.has-flex-gap) .modes > :not(:last-child) { margin-right: 0; }
  html:not(.has-flex-gap) #vs > svg { margin-bottom: 0; }
}
@supports not (width:min(1vw,1dvh)) {
  :root { --canvas:91vw; --unit:1vw; font-size:1.32vw; }
  .lobby #home { --scale:1vw; }
  .party > span { flex:0 0 calc(96% / var(--cols)); max-width:5em; }
  @media (min-aspect-ratio: 17/10) {
    :root { --canvas:151vh; font-size:2.2vh; }
    .lobby #home { --scale:1.68vh; }
  }
  @media (max-height:600px) and (min-aspect-ratio:1/1) {
    :root { font-size:1.44vw; }
    .panel.map { font-size:3.5vh; }
  }
  @media (max-height:600px) and (min-aspect-ratio:19/10) {
    :root { font-size:2.75vh; }
  }
  @media (max-aspect-ratio:1/1) {
    :root { --canvas:92vw; font-size:4vw; }
    #game.lobby #home { --scale:1.61vw; }
    #home h1 { top:14%; }
  }
  @media (min-aspect-ratio: 11/20) and (max-aspect-ratio:1/1) {
    :root { font-size:2.06vh; }
    .modes { font-size:2.5vh; }
  }
}
@supports not (width:1cqw) {
  .lineup { --face:5rem; }
  .lineup[data-density='normal'] { --face:3.8rem; }
  .lineup[data-density='double'] { --face:2.5rem; }
  .lineup[data-density='many'] { --face:1.65rem; }
  .lineup[data-density='crowd'] { --face:1.4rem; }
  .lineup .fighter { padding-top:0.12rem; padding-bottom:0.12rem; }
  .model { width:91%; max-width:var(--face); }
  .card .offer .pet { width:95%; height:100%; max-width:3.7rem; max-height:3.7rem; }
  .cardTop .cost .icon { display:none; }
  .cardTop .cost { color:#8a5716; background:#ffedbd; padding:0.06em 0.18em; border-radius:0.4em; }
  .lineup .glyph { font-size:calc(var(--face) * 0.8); }
  .card .glyph { font-size:2.2rem; }
  .mascot .glyph { font-size:calc(var(--scale) * 9); }
  .portrait .glyph { font-size:calc(5em * var(--size)); }
  .collect .glyph { font-size:2.3em; }
  @media (max-aspect-ratio:1/1) {
    .lineup { --face:3.4rem; }
    .lineup[data-density='normal'] { --face:3rem; }
    .lineup[data-density='double'] { --face:1.9rem; }
    .lineup[data-density='many'],.lineup[data-density='crowd'] { --face:1.35rem; }
    .card .glyph { font-size:1.4rem; }
  }
}
@supports not (aspect-ratio:1) {
  .emoji { display:inline-block; }
  .emoji::before { content:''; display:block; width:100%; padding-top:100%; }
  .emoji img,.emoji .glyph { top:0; left:0; }
  .card .pet::before { display:none; }
  .modes .modeArt { height:2.46em; }
  .stageTitle .duoArt { height:1.66em; }
  .budgetArt.duoArt { height:4.5em; }
}
@supports not (scale:1) {
  .model { transform:scale(calc(0.96 * var(--size) + 0.026)); transform-origin:50% 88%; }
  .card .pet { transform:scale(calc(0.72 + 0.25 * var(--size))); }
}
@supports not (display: contents) {
  @media (max-aspect-ratio:1/1) {
    #shelf { display:grid; grid-column:1/-1; grid-row:3/7; grid-template-columns:repeat(7,minmax(0,1fr));
      grid-template-rows:repeat(4,minmax(0,1fr)); grid-gap:inherit; }
    #fight { grid-row:6; grid-column:6/8; z-index:1; }
  }
}
`;

const placement = `
@supports not (width:1cqw) {
  #placementGrid button { border-radius:0.6em; }
  #placementGrid button:not(.occupied)::after { width:4px; height:4px; }
  #placementGrid .pet { width:80%; height:80%; }
  #placementGrid .pet::before { display:none; }
  #placementGrid .glyph { font-size:1.3em; }
}
@supports not (translate:-50% -50%) {
  .placement .gridGhost { transform:translate(-50%,-50%) scale(1.18); }
}
@media (max-height:610px) and (min-width:540px) {
  html:not(.has-flex-gap) .formationSwitch > :not(:last-child) { margin-right:0; margin-bottom:0.25em; }
}
`;

module.exports = (css) => {
  const fallback = css.includes('#placementGrid') ? placement : common;
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/#([\da-f]{8}|[\da-f]{4})\b/gi, alphaColor)
    .replace(/(transparent|#\w{6}) (\d+(?:px)?) (\d+px)/g, '$1 $2, $1 $3')
    .replace(/1\.43\/1/g, '143/100')
    .replace(/([^{}]+)\{([^{}]*)\}/g, rule) + '\n' + fallback;
};
