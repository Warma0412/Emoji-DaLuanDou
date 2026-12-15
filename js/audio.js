/* Emoji大乱斗 · 草地摇篮曲 */
(() => {
  'use strict';

  const Context = window.AudioContext || window.webkitAudioContext;
  let ctx, music, effects, timer;
  let musicOn = true,
    effectsOn = true;
  let step = 0,
    next = 0,
    hits = 0;
  const last = Object.create(null);

  // D 大调，6/8 拍。和弦中的四个音分别是低音、拨弦的低、中、高音。
  const D = [38, 57, 62, 66],
    Bm = [35, 54, 59, 62],
    G = [43, 57, 59, 62];
  const A = [45, 52, 57, 61],
    Em = [40, 55, 59, 62],
    Fsm = [42, 57, 61, 64];
  // 每格一个八分音符，留空让琴音自然衰减。
  const song = [
    [D, 66, , 69, 71, , 69],
    [Bm, 66, , , 62, , 64],
    [G, 67, , 66, 64],
    [A, 61, , , , 62, 64],
    [D, 66, , 69, 74, , 73],
    [Bm, 71, , , 66],
    [Em, 67, , , 64, , 66],
    [A, 64],
    [D, , , 66, 69, , 71],
    [Bm, 69, , 66, 62, , 64],
    [G, 67, , 69, 71, , 74],
    [A, 73, , , 69],
    [Fsm, 69, , , 66, 64],
    [Bm, 62, , , , 59, 62],
    [G, 64, , , 67],
    [A, 64, , , 61],
    [G, 71, , , 69, , 67],
    [D, 66, , , , 64, 66],
    [Em, 67, , , 71, , 74],
    [A, 76, , , 73],
    [G, 74, , , 71, , 69],
    [Fsm, 69, , , 66, , 64],
    [Em, 62, , 64, 67],
    [A, , , , 64, , 61],
    [D, 62, , 66, 69, , 71],
    [Bm, 69, , , 66, , 62],
    [G, 67, , , 66, , 64],
    [A, 69],
    [Fsm, 66, , , 64, , 61],
    [Bm, 62, , , 59],
    [Em, 64, , , 67, , 64],
    [D, 62],
  ];
  const hz = (note) => 440 * 2 ** ((note - 69) / 12);

  function tone(bus, time, freq, duration, volume, endFreq = freq, attack = 0.005) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.setValueAtTime(freq, time);
    if (freq !== endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration * 0.72);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(env);
    env.connect(bus);
    osc.start(time);
    osc.stop(time + duration + 0.01);
  }

  // 短促的泛音让琴锤落下时有一点木质感。
  function bell(bus, time, note, length, volume) {
    const f = hz(note);
    tone(bus, time, f, length, volume);
    tone(bus, time, f * 2.01, length * 0.5, volume * 0.19);
    tone(bus, time, f * 4.04, 0.095, volume * 0.07);
  }

  function schedule() {
    if (!music || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // 主线程忙时从当前一拍继续，避免把漏掉的音符挤在一起播放。
    if (next < now) next = now + 0.02;
    while (next < now + 0.18) {
      const bar = Math.floor(step / 6);
      const beat = step % 6;
      const [chord, ...melody] = song[bar];
      const pick = (bar % 2 ? [0, 2, -1, 1, 3, -1] : [0, 1, 2, 3, -1, 2])[beat];
      if (pick >= 0) {
        const f = hz(chord[pick]);
        const bass = pick === 0;
        tone(music, next, f, bass ? 1.7 : 0.95, bass ? 0.105 : 0.044, f, 0.016);
        tone(music, next, f * 2, 0.45, bass ? 0.039 : 0.011);
      }
      if (melody[beat]) {
        const len = melody[beat + 1] ? 0.65 : 1.4;
        bell(music, next + 0.012, melody[beat], len, beat % 3 ? 0.055 : 0.075);
      }
      next += 0.26;
      step = (step + 1) % (song.length * 6);
    }
  }

  // 换新声道，静音后重新打开也不会听到上一次的尾音。
  function channel(bus, enabled, level) {
    if (!enabled && bus) {
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
      window.setTimeout(() => bus.disconnect(), 60);
      return null;
    }
    if (!enabled || bus) return bus;
    const output = ctx.createGain();
    output.gain.value = level;
    output.connect(ctx.destination);
    return output;
  }

  function sync() {
    if (!ctx || ctx.state === 'closed') return;
    const visible = !document.hidden;
    music = channel(music, visible && musicOn, 0.4);
    effects = channel(effects, visible && effectsOn, 0.7);
    if (music && !timer) {
      next = ctx.currentTime + 0.04;
      schedule();
      timer = window.setInterval(schedule, 80);
    } else if (!music && timer) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function unlock() {
    if (document.hidden || !Context) return;
    try {
      if (ctx && ctx.state === 'closed') {
        window.clearInterval(timer);
        ctx = timer = music = effects = null;
        for (const name in last) delete last[name];
      }
      if (!ctx) {
        ctx = new Context();
        sync();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch {
      // 浏览器限制 Web Audio 时仍可正常游玩。
    }
  }

  // 音高序列、音符间隔、单音时长、音量。
  const cues = {
    buy: [[69, 76], 0.084, 0.38, 0.114],
    sell: [[74, 69], 0.075, 0.29, 0.1],
    start: [[57, 62, 66, 69, 74], 0.096, 0.48, 0.1],
    skill: [[66, 73], 0.063, 0.34, 0.072],
    heal: [[71, 74, 78], 0.1, 0.56, 0.066],
    win: [[62, 66, 69, 74, 78], 0.133, 0.82, 0.129],
    loss: [[67, 64, 62, 59], 0.18, 0.92, 0.11],
    finish: [[62, 69, 74, 78, 76, 81, 78, 74], 0.14, 1.06, 0.116],
  };

  // 以音频时钟限频，倍速时也只让同一批近战和远程命中响一次。
  const battleGaps = { impact: 0.14, shoot: 0.22, depart: 0.36, skill: 0.36, heal: 0.48 };
  function play(name) {
    if (!effects || document.hidden || ctx.state === 'closed') return;
    const time = ctx.currentTime;
    const group = name === 'bump' || name === 'land' ? 'impact' : name;
    const gap = battleGaps[group] || (name === 'pop' ? 0.065 : 0.045);
    if (time - last[group] < gap) return;
    last[group] = time;
    let gain = 1;
    if (battleGaps[group]) {
      // 近乎同时触发的不同音效降低音量，让出发旋律和第一声动作更清晰。
      if (time - last.battle < 0.09 || time - last.start < 0.45) gain = 0.55;
      last.battle = time;
    }
    if (name === 'tap') {
      tone(effects, time, 580, 0.065, 0.078, 392);
    } else if (name === 'pop') {
      tone(effects, time, 306, 0.125, 0.106, 772);
    } else if (name === 'bump') {
      const f = [251, 210, 234, 196][hits++ % 4];
      tone(effects, time, f, 0.16, 0.106 * gain, 83);
      tone(effects, time, f * 2.8, 0.064, 0.036 * gain, f * 1.55);
    } else if (name === 'shoot') {
      tone(effects, time, 375, 0.185, 0.058 * gain, 790, 0.036);
    } else if (name === 'land') {
      tone(effects, time, 282, 0.11, 0.086 * gain, 822);
      tone(effects, time + 0.018, 480, 0.077, 0.032 * gain, 914);
    } else if (name === 'depart') {
      tone(effects, time, hz(71), 0.16, 0.062 * gain, hz(69), 0.012);
      tone(effects, time + 0.092, hz(66), 0.27, 0.055 * gain, hz(62), 0.016);
    } else if (Object.prototype.hasOwnProperty.call(cues, name)) {
      const [notes, gap, len, vol] = cues[name];
      notes.forEach((n, i) => bell(effects, time + i * gap, n, len, vol * gain));
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    sync();
    if (document.hidden) ctx.suspend().catch(() => {});
    else unlock();
  });

  window.Sound = {
    unlock,
    setMusic(on) {
      musicOn = Boolean(on);
      sync();
    },
    setEffects(on) {
      effectsOn = Boolean(on);
      sync();
    },
    play,
  };
})();
