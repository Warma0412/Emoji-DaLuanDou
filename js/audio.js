/* Emoji大乱斗 · 草地组曲 */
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
  // 同一调性的短曲轮换。备战用六拍摆动，交战后用八个八分音符组织一小节。
  const picnic = [
    [G, 67, , 71, 74, , 71],
    [D, 69, 66, , 62],
    [Em, 64, , 67, 71, 69],
    [A, 69, , , 64, , 66],
    [Bm, 66, , 69, 71, , 74],
    [G, 71, , 67, 62],
    [A, 64, 66, , 69, , 73],
    [D, 74, , , 69],
  ];
  const tide = [
    [D, 74, , , 73, 69],
    [Fsm, 66, , 69, 64],
    [G, 62, , 67, 71, , 69],
    [A, 64, , , 61, , 64],
    [Bm, 62, 66, , 71, , 73],
    [Em, 74, , , 71, 67],
    [A, 69, , 64, 61, , 64],
    [D, 66, , , 62],
  ];
  const breeze = [
    [D, , 62, 64, 66, , 69],
    [G, 71, , , 69, 67],
    [Fsm, 66, , 64, 61],
    [Bm, 62, , , , 66, 69],
    [Em, 71, , 74, 76],
    [G, 74, 71, , 67],
    [A, 69, , , 64, 66],
    [D, 62],
  ];
  const march = [
    [D, 62, , 66, 69, , 66, 69],
    [G, 71, , , 67, 62, , 67, 69],
    [Bm, 71, , 74, , 73, 71, 69],
    [A, 64, , , 61, 64],
    [D, 66, 69, , 66, 74, , 69],
    [Bm, 71, , 66, , 62, , 66, 69],
    [Em, 67, , 64, , 71, 69, 67],
    [A, 69, , , 64, , , 61],
  ];
  const chase = [
    [Bm, 71, 69, 66, , 62, , 66],
    [Em, 67, , , 71, 74, , 71, 69],
    [G, 67, , 71, , 69, 67, 62],
    [A, 64, , , 61, 64, , 69],
    [Bm, 71, , 74, 73, 71, , 69],
    [Fsm, 66, , , 69, 64, , 61],
    [G, 62, 67, , 71, , 67, 69, 71],
    [A, 73, , 69, , 64, , 69],
  ];
  const skip = [
    [G, 67, , 62, 67, , 71, 69],
    [D, 66, , , 69, 74, , 73, 69],
    [Em, 71, , 67, , 64, 67, , 71],
    [A, 69, , , , 64, , 61],
    [G, 62, 67, , 69, 71, , 74],
    [Bm, 74, , 71, 69, , 66, 62],
    [A, 64, , 69, , 73, 71, 69],
    [D, 74, , , 69, 66, , 62],
  ];
  const finale = [
    [G, 67, 71, 74, , 74, , 71, 69],
    [A, 69, , 73, 76, , 73, 69],
    [Bm, 71, 74, , 71, 78, , 76, 74],
    [Fsm, 73, , 69, , 66, , 64, 66],
    [G, 67, , 71, 74, , 71, 69, 67],
    [Em, 64, 67, 71, , 76, , 74],
    [A, 73, 69, , 73, 76, , 73, 69],
    [D, 74, , 69, , 66, , 62],
  ];
  const scores = {
    home: { bars: [song], beats: 6, tick: 0.26 },
    shop: { bars: [picnic, tide, breeze], beats: 6, tick: 0.228 },
    battle: { bars: [march, chase, skip], beats: 8, tick: 0.197 },
    climax: { bars: [finale], beats: 8, tick: 0.157 },
  };
  let phase = 'home', first = 0, voice;
  const hz = (note) => 440 * 2 ** ((note - 69) / 12);

  function tone(bus, time, freq, duration, volume, endFreq = freq, attack = 0.005, hold = 0) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.setValueAtTime(freq, time);
    if (freq !== endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration * 0.72);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + attack);
    if (hold > attack) env.gain.linearRampToValueAtTime(volume * 0.8, time + hold);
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

  // 木琴和圆润的笛音每四小节交接，长音留一小段气口。
  function flute(time, note, tick, short, volume) {
    const f = hz(note), span = tick * (short ? 1 : 2);
    tone(voice, time, f, span + 0.13, volume * 0.58, f, 0.03, span * 0.77);
    tone(voice, time, f * 2, span + 0.06, volume * 0.065, f * 2, 0.02, span * 0.58);
  }

  // 一小段可复用的气声，给轻沙锤和投掷声用。独立种子不消耗游戏的随机序列。
  let air;
  function brush(bus, time, center, duration, level) {
    if (!air) {
      air = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate);
      const samples = air.getChannelData(0);
      let seed = 1289;
      for (let i = 0; i < samples.length; i++) {
        seed = (seed * 16807) % 2147483647;
        samples[i] = seed / 1073741824 - 1;
      }
    }
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain();
    src.buffer = air;
    filter.type = 'bandpass';
    filter.frequency.value = center;
    filter.Q.value = 1.35;
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(level, time + duration * 0.17);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    src.connect(filter).connect(env).connect(bus);
    src.start(time);
    src.stop(time + duration);
  }

  let busyUntil = 0;
  function schedule() {
    if (!voice || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const { bars, beats, tick } = scores[phase];
    const fast = beats === 8, urgent = phase === 'climax';
    if (next < now) next = now + 0.02;
    while (next < now + 0.18) {
      const bar = Math.floor(step / beats);
      const beat = step % beats;
      const track = bars[(first + Math.floor(bar / bars[0].length)) % bars.length];
      const [chord, ...melody] = track[bar % track.length];
      const busy = fast && next < busyUntil;
      const answer = bar % 8 >= 4;
      const rhythm = fast
        ? urgent ? [0, 2, 3, -1, 0, 2, 3, -1] : [0, -1, 2, 3, 0, -1, 1, -1]
        : bar % 2 ? [0, 2, -1, 1, 3, -1] : [0, 1, 2, 3, -1, 2];
      const pick = rhythm[beat];
      // 连击时保留主旋律和低音脉搏，撤掉碎拍和大部分和弦拨弦。
      if (pick >= 0 && (!busy || pick === 0 || beat === 6)) {
        const bass = pick === 0;
        const f = hz(chord[pick] + (fast && beat === 4 ? (answer ? 7 : 12) : 0));
        const length = bass ? 1.7 : 0.95;
        tone(voice, next, f, fast ? length * 0.48 : length, bass ? 0.105 : 0.036, f, 0.012);
        tone(voice, next, f * 2, 0.38, bass ? 0.039 : 0.011);
      }
      if (fast) {
        if (beat % 4 === 0) tone(voice, next, 124, 0.16, busy ? 0.04 : 0.078, 55);
        if (!busy && beat % 4 === 2) brush(voice, next, 4200, 0.078, 0.042);
      } else if (track === breeze && beat === 3) {
        brush(voice, next, 3300, 0.135, 0.029);
      }
      if (melody[beat]) {
        const volume = beat % (beats / 2) ? 0.055 : 0.075;
        const short = !!melody[beat + 1];
        const startsSoft = track === tide || track === chase;
        if (startsSoft !== answer) flute(next, melody[beat], tick, short, volume);
        else bell(voice, next + 0.012, melody[beat], tick * (short ? 2.5 : 5.4), volume);
      }
      next += tick;
      step++;
    }
  }

  // 只淡出上一段旋律。点击、战斗和结算音效走独立声道。
  function switchVoice() {
    if (voice) {
      const old = voice;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.055);
      window.setTimeout(() => old.disconnect(), 350);
      voice = null;
    }
    if (!music) return;
    voice = ctx.createGain();
    voice.gain.setValueAtTime(0, ctx.currentTime);
    voice.gain.setTargetAtTime(1, ctx.currentTime, 0.075);
    voice.connect(music);
    next = ctx.currentTime + 0.04;
    schedule();
  }

  function scene(name, chapter = 0) {
    const index = chapter % scores[name].bars.length;
    if (phase === name && first === index) return;
    phase = name;
    first = index;
    step = 0;
    pending = null;
    if (phase !== 'climax') busyUntil = 0;
    switchVoice();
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

  // 音乐的最大增益低于短音效，给复调和技能提示留出余量。
  let musicLevel = 0.4, effectsLevel = 0.7;
  function setLevels(musicPercent, effectsPercent) {
    musicLevel = musicPercent / 200;
    effectsLevel = effectsPercent / 100;
    for (const [bus, level] of [[music, musicLevel], [effects, effectsLevel]]) {
      if (!bus) continue;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(level, ctx.currentTime, 0.025);
    }
  }

  function sync() {
    if (!ctx || ctx.state === 'closed') return;
    const visible = !document.hidden;
    music = channel(music, visible && musicOn, musicLevel);
    effects = channel(effects, visible && effectsOn, effectsLevel);
    if (!effects) pending = null;
    if (music && !timer) {
      switchVoice();
      timer = window.setInterval(schedule, 80);
    } else if (!music && timer) {
      window.clearInterval(timer);
      timer = voice = null;
    }
  }

  function unlock() {
    if (document.hidden || !Context) return;
    try {
      if (ctx && ctx.state === 'closed') {
        window.clearInterval(timer);
        ctx = timer = air = voice = music = effects = null;
        busyUntil = 0;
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
    buy: [[69, 76], 0.084, 0.29, 0.088],
    sell: [[74, 69], 0.075, 0.26, 0.087],
    start: [[57, 62, 66, 69, 74], 0.096, 0.48, 0.09],
    win: [[62, 66, 69, 74, 78], 0.133, 0.82, 0.129],
    loss: [[67, 64, 62, 59], 0.18, 0.92, 0.11],
    finish: [[62, 69, 74, 78, 76, 81, 78, 74], 0.14, 1.06, 0.116],
  };

  // 在连续交锋或结算短曲中平滑让出音量。单下命中不反复压低音乐。
  function makeRoom(time, level, release) {
    if (!music) return;
    const volume = music.gain;
    volume.cancelScheduledValues(time);
    volume.setTargetAtTime(musicLevel * level, time, 0.05);
    volume.setTargetAtTime(musicLevel, time + release, 0.23);
  }

  // 同一帧的事件在绘制结束时只发一个声音。近战、远程共享命中冷却。
  const battleSounds = {
    bump:   { group: 'impact', gap: 0.16, priority: 3 },
    land:   { group: 'impact', gap: 0.16, priority: 3 },
    shoot:  { group: 'shoot', gap: 0.32, priority: 1 },
    depart: { group: 'depart', gap: 0.55, priority: 2 },
    skill:  { group: 'skill', gap: 0.61, priority: 4 },
    heal:   { group: 'heal', gap: 0.72, priority: 5 },
  };
  let pending = null;
  function battleSound() {
    const name = pending;
    pending = null;
    if (!name || !effects || document.hidden || ctx.state !== 'running') return;
    const time = ctx.currentTime;
    const dense = time - last.battle < 0.29;
    last[battleSounds[name].group] = last.battle = time;
    if (dense) {
      busyUntil = time + 0.6;
      makeRoom(time, 0.83, 0.46);
    }
    const gain = dense ? 0.72 : 1;
    if (name === 'bump') {
      // 近战用短促的低频木鼓，远程只保留投掷的气声和着地的木片声。
      const f = [196, 165, 185, 220][hits++ % 4];
      tone(effects, time, f, 0.147, 0.082 * gain, 98);
      tone(effects, time, f * 6, 0.046, 0.024 * gain, f * 5);
    } else if (name === 'shoot') {
      brush(effects, time, 2350, 0.15, 0.12 * gain);
    } else if (name === 'land') {
      tone(effects, time, 1060, 0.073, 0.031 * gain, 940);
      tone(effects, time, 220, 0.115, 0.062 * gain, 147);
    } else if (name === 'depart') {
      tone(effects, time, 220, 0.22, 0.056 * gain, 82, 0.011);
    } else if (name === 'skill') {
      bell(effects, time, 81, 0.235, 0.038 * gain);
    } else if (name === 'heal') {
      bell(effects, time, 83, 0.33, 0.034 * gain);
      bell(effects, time + 0.082, 86, 0.4, 0.033 * gain);
    }
  }

  function play(name) {
    if (!effects || document.hidden || ctx.state === 'closed') return;
    const time = ctx.currentTime;
    const effect = battleSounds[name];
    if (effect) {
      if (time - last.start < 0.48 || time - last.battle < 0.12 || time - last[effect.group] < effect.gap)
        return;
      if (!pending) queueMicrotask(battleSound);
      if (!pending || effect.priority > battleSounds[pending].priority) pending = name;
      return;
    }
    const trading = name === 'buy' || name === 'sell';
    const elapsed = time - last[name];
    if (elapsed < (trading ? 0.095 : 0.065)) return;
    last[name] = time;
    if (name === 'tap') {
      tone(effects, time, 580, 0.065, 0.056, 392);
    } else if (name === 'pop') {
      tone(effects, time, 306, 0.125, 0.082, 772);
    } else if (Object.prototype.hasOwnProperty.call(cues, name)) {
      const [notes, gap, len, vol] = cues[name];
      if (trading && elapsed < 0.28) return bell(effects, time, notes[0], 0.16, vol * 0.62);
      if (!trading) makeRoom(time, 0.42, gap * notes.length);
      notes.forEach((n, i) => bell(effects, time + i * gap, n, len, vol));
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
    scene,
    phase: () => phase,
    setLevels,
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
