// 只在小红书包加载，先恢复本工具存档，再进入原游戏。
(() => {
  'use strict';
  const html = document.documentElement;
  const status = document.getElementById('boot-state');
  const game = document.getElementById('game');
  const host = window.xhs || {};
  const api = host.miniTool || {};
  const initial = new Map();
  const writable = new Set();
  const pending = new Map();
  const saving = new Set();
  const main = 'dango.journey.v1';
  let version = 0, readError = false, saveError = false;
  const versionOf = obj => {
    const n = obj?.miniToolEnv?.buildVersion;
    return /^[1-9]\d{6,}$/.test(String(n)) && Number.isSafeInteger(Number(n)) ? Math.floor(Number(n) / 1000) : 0;
  };
  const has = (name, min) => version >= min && typeof api[name] === 'function';
  function timed(request) {
    let timer;
    const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 2500); });
    return Promise.race([request, limit]).then(
      result => { clearTimeout(timer); return result; },
      issue => { clearTimeout(timer); throw issue; }
    );
  }
  async function read(key) {
    try {
      const result = await timed(api.getStorage({key}));
      const raw = result.data;
      if (raw !== '' && raw !== null) {
        if (typeof raw !== 'string') throw new Error();
        const parsed = JSON.parse(raw);
        if (key === main ? !parsed || !Number.isInteger(parsed.stage) || !Array.isArray(parsed.team) :
            typeof parsed !== 'boolean') throw new Error();
        initial.set(key, raw);
      }
      writable.add(key);
    } catch { if (key === main) readError = true; }
  }
  // 连续招募时同一 key 串行落盘。读失败的 key 永远不以新局覆盖。
  async function flush(key) {
    if (saving.has(key)) return;
    saving.add(key);
    try {
      while (pending.has(key)) {
        const data = pending.get(key);
        pending.delete(key);
        try {
          const result = await api.setStorage({key,data});
          if (result?.errMsg !== 'setStorage:ok') throw new Error();
          if (key === main) saveError = false;
        } catch {
          if (key === main) saveError = true;
          warning(key === main ? '进度未确认保存，请稍后重试' : '表情设置未保存');
        }
      }
    } finally { saving.delete(key); }
  }
  const storage = {
    getItem(key) { return initial.get(key) || null; },
    setItem(key, data) {
      if (!writable.has(key)) return;
      pending.set(key, data);
      flush(key);
    },
    active() { return writable.has(main) && !saveError; }
  };
  function warning(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    setTimeout(() => { if (el.textContent === message) el.classList.remove('show'); }, 3100);
  }
  function photo(button, url) {
    const batch = has('saveMediaToPhotosAlbum',9560);
    if (!batch && typeof api.saveImageToPhotosAlbum !== 'function') {
      button.replaceWith('当前版本请截图保存合照');
      return;
    }
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        if (batch) {
          const result = await api.saveMediaToPhotosAlbum({items:[{type:'image',filePath:url}]});
          if (result?.results?.[0]?.errCode !== 0) throw new Error();
        } else {
          await api.saveImageToPhotosAlbum({filePath:url});
        }
        button.textContent = '已保存到相册';
      } catch {
        button.textContent = '保存失败，点此重试';
        button.disabled = false;
      }
    });
  }
  const gap = document.createElement('div');
  gap.style.cssText = 'position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px';
  gap.appendChild(document.createElement('div'));
  gap.appendChild(document.createElement('div'));
  document.body.appendChild(gap);
  if (gap.scrollHeight === 1) html.classList.add('has-flex-gap');
  gap.remove();
  let requestId = 0;
  async function fitHost() {
    if (!has('getWindowInfo',9490)) return;
    const id = ++requestId;
    try {
      const info = await timed(api.getWindowInfo({}));
      if (id !== requestId) return;
      const m = info.menuButtons || {}, safe = info.safeArea || {};
      const buttons = m.capsule?.bottom > 0 ? [m.capsule] : [m.back,m.me,m.share];
      const top = Math.max(safe.top || 0, ...buttons.map(b => b?.bottom || 0));
      const bottom = safe.bottom ? Math.max(0,info.windowHeight-safe.bottom) : 0;
      html.style.setProperty('--xhs-top', Math.ceil(top + (top ? 5 : 0)) + 'px');
      html.style.setProperty('--xhs-bottom', Math.ceil(bottom || 0) + 'px');
    } catch { /* 平台注入的安全区仍然有效。 */ }
  }
  // 仅处理当前画布使用的正宽高、单半径圆角。
  function rounded(ctx,x,y,w,h,r) {
    if (typeof ctx.roundRect === 'function') return ctx.roundRect(x,y,w,h,r);
    r = Math.max(0,Math.min(w / 2,h / 2,r));
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
  }
  async function init() {
    version = versionOf(host.launchOptions);
    if (!version && typeof api.getLaunchOptions === 'function') {
      try { version = versionOf(await timed(api.getLaunchOptions())); } catch {}
    }
    fitHost();
    window.addEventListener('resize',fitHost);
    if (has('getStorage',9460) && has('setStorage',9460)) {
      await Promise.all([read(main),read('dango.emoji.native')]);
    }
    game.style.visibility = 'visible';
    window.runEmojiGame({storage,photo,rounded});
    document.getElementById('opening').remove();
    if (!writable.has(main)) warning(readError ? '存档读取失败，原进度已保留，本次不保存' : '本次进度仅在当前页面有效');
  }
  requestAnimationFrame(() => init().catch(() => {
    status.textContent = '游戏加载失败，请关闭小工具后重新打开';
  }));
})();
