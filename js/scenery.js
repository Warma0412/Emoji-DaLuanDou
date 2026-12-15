/* 以地平线为基准铺设色块，地标、花草保持自己的宽高比。 */
(() => {
  'use strict';
  const places = [
    {
      // 草甸
      sky: ['#c6eaff', '#f7fcff'],
      hills: ['#c5eae3', '#a6dcca', '#a1d695'],
      ground: ['#c5ed9d', '#e3f7b8', '#c9eca5'],
      shade: '#9bd58f',
      leaf: '#7ec288',
      bloom: '#fffdf7',
    },
    {
      // 果园
      sky: ['#ffd9c4', '#fff7d1'],
      hills: ['#ffdf9f', '#f4c98f', '#d3d783'],
      ground: ['#dfea9b', '#f9f4b8', '#e3e89d'],
      shade: '#c5d27d',
      leaf: '#aeba69',
      bloom: '#fff6d5',
    },
    {
      // 海滩
      sky: ['#b3e7ff', '#f1fffb'],
      hills: ['#addde5', '#89d6d0', '#77d3dd'],
      ground: ['#ffedb7', '#fff3d4', '#ffe1aa'],
      shade: '#f7d094',
      leaf: '#65c6b1',
      bloom: '#fff8ea',
    },
    {
      // 山谷
      sky: ['#989be5', '#cec7fa', '#ffe0e4'],
      hills: ['#c2b9ee', '#a3a8e4', '#979ad8'],
      ground: ['#bec1ed', '#dedafb', '#c8c2f6'],
      shade: '#aaa3e2',
      leaf: '#938dd8',
      bloom: '#fff0a8',
    },
  ];

  function paint(c, w, h, stage, camp) {
    const biome = Math.floor(stage / 2);
    const meadow = biome === 0,
      orchard = biome === 1,
      sea = biome === 2,
      night = biome === 3;
    const colors = places[biome];
    const portrait = w < h;
    const horizon = h * 0.34;
    const unit = Math.min(h / 800, w / (portrait ? 660 : 1060));
    const tau = 2 * Math.PI;
    const paper = '#fffdf5';
    function path(color, d) {
      c.fillStyle = color;
      c.fill(new Path2D(d));
    }
    function dot(color, x, y, rx, ry = rx, tilt = 0) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, tilt, 0, tau);
      c.fill();
    }
    function wash(y1, y2, stops) {
      const gradient = c.createLinearGradient(0, y1, 0, y2);
      stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color));
      c.fillStyle = gradient;
      c.fillRect(0, y1, 1440, y2 - y1);
    }
    function at(x, y, s, draw, ...args) {
      c.save();
      c.translate((x * w) / 1440, (y * h) / 800);
      c.scale(s * unit, s * unit);
      draw(...args);
      c.restore();
    }
    function cloud() {
      path(
        night ? '#fff0ff61' : '#ffffffcf',
        'M-85 0 Q-92 -24 -58 -26 C-45 -69 7 -65 17 -33 Q45 -48 58 -22 Q87 -22 88 0Z'
      );
    }
    function twinkle() {
      path('#fffbe3', 'M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9');
    }
    function sky() {
      if (night) {
        at(portrait ? 1100 : 1190, portrait ? -90 : -131, stage === 7 ? 1.15 : 0.9, () => {
          dot('#fff5ba22', 0, 0, 66);
          dot('#fff8b933', 0, 0, 50);
          path('#fff7c8', 'M-4 -37A37 37 0 1 0 37 3A30 30 0 0 1 -4 -37');
        });
        for (let i = 0; i < 38; i++) {
          const x = (i * 547 + 25) % 1440,
            y = -((i * i * 121 + i * 13 + 25) % 165) - 44;
          if ((x > 952 && x < 1198) || (x > 533 && x < 904 && y < -127)) continue;
          if (i % 4 === 0) at(x, y, i % 3 === 0 ? 1 : 0.68, twinkle);
          else dot('#fffdf4de', (x * w) / 1440, (y * h) / 800, ((i % 2) + 1) * unit);
        }
      } else if (!meadow) {
        at(portrait ? 1110 : 1190, portrait ? -84 : -116, 1, () => {
          dot('#fff9ce44', 0, 0, 73);
          dot('#fff5b5', 0, 0, 49);
        });
      }
      at(30, -120, 1.12, cloud);
      at(465, -128, 0.68, cloud);
      if (!portrait) at(915, -80, 0.5, cloud);
      at(portrait ? 1411 : 1280, night ? -76 : -116, 0.92, cloud);
    }
    function hills() {
      const [far, middle, near] = colors.hills;
      path(
        far,
        night
          ? 'M0 -76Q86 -159 157 -90L388 -4Q512 -112 617 -57T877 -53Q969 -110 1091 -69Q1191 -22 1258 -82Q1346 -168 1440 -99V45H0Z'
          : 'M0 -60Q57 -121 176 -72T396 -53Q527 -112 646 -51T880 -52Q1007 -109 1150 -64T1440 -93V45H0Z'
      );
      path(middle, 'M0 -76Q157 -76 278 -35T541 -25Q688 -72 857 -23T1155 -41Q1302 -109 1440 -38V40H0Z');
      path(near, 'M0 -34Q121 -66 279 -33T532 -17Q659 -39 812 -13T1180 -29Q1307 -64 1440 -37V50H0Z');
    }
    function mill() {
      path('#fff2d6', 'M-19 -68L-27 4H27L19 -68Z');
      path('#edc9a6', 'M12 -65L17 4H27L19 -68Z');
      path('#b77c71', 'M-7 4V-9A7 7 0 0 1 7 -9V4');
      path('#ee9376', 'M-27 -65 Q0 -117 27 -65Z');
      dot('#c88d76', 0, -32, 5, 7);
    }
    function grove() {
      for (const [x, y, r] of [
        [-36, -17, 23],
        [-13, -26, 32],
        [17, -21, 26],
        [38, -9, 15],
      ]) {
        dot(night ? '#888bd2' : orchard ? '#c0c975' : '#8ccf94', x, y, r);
      }
    }
    function tree() {
      if (night) {
        path('#858acc', 'M0 -123L-23 -69H-15L-32 -36H-22L-42 2H42L22 -36H32L15 -69H23Z');
        return;
      }
      const r = orchard ? 49 : 28;
      dot(orchard ? '#d2a270' : '#9ab88b', 0, -26, 6, 37);
      dot(orchard ? '#adbf6d' : '#6fc699', 0, -71, r, 55);
      dot(orchard ? '#c1d373' : '#86d7a2', -4, -77, r - 4, 49);
      if (orchard) {
        for (const [x, y] of [
          [-20, -93],
          [10, -107],
          [23, -75],
          [-12, -56],
        ]) {
          dot(stage === 2 ? '#f38d6a' : '#ffb13e', x, y, 9);
          dot('#fff1bc', x - 3, y - 4, 2.5);
        }
      }
    }
    function landscape() {
      at(42, -35, 0.89, tree);
      if (!portrait) at(118, -27, 0.62, tree);
      if (meadow) at(portrait ? 286 : 245, -19, 1, mill);
      if (orchard) at(portrait ? 283 : 239, -25, 1.06, tree);
      if (!portrait) at(1298, -20, 0.7, tree);
      at(1383, -21, 1.06, tree);
      at(portrait ? 39 : 83, -17, portrait ? 0.98 : 1.19, grove);
      at(1225, -14, 0.94, grove);
      at(1463, -9, 1.24, grove);
    }
    function boat() {
      path('#d78d7e', 'M-34 -8H34L24 3H-24Z');
      path(paper, 'M-3 -62V-12H-30Z');
      path('#ffa18b', 'M1 -53Q18 -42 30 -12H1Z');
      dot('#ffffff9c', 0, 4, 49, 2);
    }
    function palm() {
      path('#cfaa77', 'M-25 12Q4 -28 10 -107Q17 -35 -4 12Z');
      c.translate(10, -98);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.rotate(side > 0 ? 0.14 : -0.1);
        path('#90dcc0', 'M-5 3Q-6 -50 52 -52Q20 -31 5 3Z');
        path('#7ad1ae', 'M-4 3Q29 -37 79 -1Q27 -14 5 7Z');
        path('#69c6a8', 'M-4 3Q47 -8 55 48Q36 19 0 7Z');
        c.restore();
      }
    }
    function coast() {
      c.save();
      c.scale(w / 1440, h / 800);
      path(
        colors.hills[0],
        'M0 -69Q151 -128 240 -85Q334 -44 526 -53L406 -5H0ZM1440 -72Q1359 -132 1288 -84T1056 -43V0H1440Z'
      );
      path(colors.hills[1], 'M0 -58Q86 -103 176 -54H0ZM1440 -72Q1306 -79 1239 -52H1440Z');
      wash(-56, 35, ['#74d2e7', '#a6f0e2']);
      for (let i = 0; i < 23; i++)
        dot('#ffffff9c', (i * 317) % 1440, -47 + ((i * 23) % 49), 12 + (i % 3) * 12, 1.6);
      for (let i = 0; i < 5; i++) {
        const y = -41 + 10 * i;
        dot('#fffcc991', 1085 + (i % 2 === 0 ? -15 : 17), y, 58 - 9 * i, 2);
      }
      path('#fffcf0', 'M0 4Q100 -11 150 4T320 3T510 4T660 6T847 5T1030 2T1213 1T1440 6V28H0Z');
      c.restore();
      at(portrait ? 445 : 386, -32, 0.89, boat);
    }
    function shell() {
      path('#efa795', 'M-8 8Q-23 1 -15 -10Q-12 -15 -7 -15Q0 -23 7 -15Q12 -15 15 -10Q23 1 8 8Z');
      for (const a of [-0.45, 0, 0.45]) {
        dot('#ffddd1', 6 * Math.sin(a), -4, 1.8, 9, a);
      }
      dot('#efa795', 0, 8, 9, 2.7);
    }
    function flower() {
      for (let i = 0; i < 5; i++) {
        c.rotate(tau / 5);
        dot(colors.bloom, 0, -6, 4, 6);
      }
      dot(night ? '#ffb76b' : '#ffcc67', 0, 0, 4.1);
    }
    function leaves() {
      dot(colors.leaf, -15, -16, 8, 23, -0.73);
      dot(colors.leaf, 1, -22, 9, 24, 0.0);
      dot(colors.leaf, 15, -12, 7, 21, 0.86);
    }
    function ground() {
      c.save();
      c.scale(w / 1440, h / 800);
      c.clip(
        new Path2D(
          sea
            ? 'M0 12Q105 -2 155 13T318 11T510 14T660 15T847 16T1030 13T1213 10T1440 14V600H0Z'
            : 'M0 2Q302 -36 617 -6T1179 -5Q1305 -15 1440 -10V600H0Z'
        )
      );
      wash(-34, 600, colors.ground);
      path(colors.shade + '55', 'M0 312Q151 405 420 404T967 412Q1257 430 1440 301V600H0Z');
      path(colors.shade + '8a', 'M0 388Q205 460 606 471T1128 447Q1343 424 1440 374V600H0Z');
      c.restore();

      // 给中心区域留出空间，地面的标记只分布在四周。
      for (const [x, y, len] of [
        [118, 65, 27],
        [333, 39, 22],
        [384, 51, 9],
        [827, 41, 29],
        [1194, 65, 19],
        [1320, 33, 42],
        [96, 249, 16],
        [1261, 326, 23],
        [188, 350, 34],
        [987, 368, 12],
        [632, 341, 39],
        [310, 395, 22],
      ]) {
        dot(colors.shade + '97', (x * w) / 1440, (y * h) / 800, len * unit, 3 * unit);
      }
      if (sea) {
        at(90, 27, 1.23, palm);
        dot(colors.shade, (90 * w) / 1440 - 13 * unit, (27 * h) / 800 + 13 * unit, 28 * unit, 4 * unit);
        at(157, 45, 0.47, leaves);
        at(167, 389, 0.97, shell);
        at(1369, 316, 0.67, shell);
        at(1209, 427, 1.4, shell);
      } else {
        for (const [x, y, s] of [
          [62, 21, 0.5],
          [91, 21, 0.42],
          [331, 5, 0.29],
          [937, 29, 0.39],
          [1261, 18, 0.44],
          [1284, 19, 0.25],
          [81, 358, 0.48],
          [215, 413, 0.47],
          [1125, 413, 0.55],
          [1327, 375, 0.78],
        ]) {
          at(x, y, s, leaves);
        }
        for (const [x, y, s] of [
          [192, 39, 0.53],
          [218, 31, 0.32],
          [1065, 28, 0.55],
          [1362, 50, 0.39],
          [92, 388, 0.9],
          [260, 396, 0.71],
          [1215, 383, 0.95],
          [1241, 366, 0.54],
        ]) {
          at(x, y, s, flower);
        }
      }
      // 近景始终沿着屏幕底边生长。
      c.translate(0, h - horizon);
      at(7, 7, 3.4, leaves);
      at(99, 12, 1.7, leaves);
      at(1328, 13, 1.94, leaves);
      at(1435, 9, 3, leaves);
      if (!sea) {
        c.translate(0, -98 * unit);
        at(28, 0, 1.69, flower);
        at(1398, 0, 1.52, flower);
        c.translate(0, 38 * unit);
        at(85, 0, 1.15, flower);
      }
    }

    // 准备区沿用这一关的远景。把地标让到两边，队伍背后留出明亮的空地。
    function campsite() {
      const horizon = h * (portrait ? 0.31 : 0.295);
      const base = ['#f4f8ef', '#fff7ee', '#fff8ed', '#f4f2ff'][biome];
      const grass = ['#c6eda8', '#e0ea9e', '#ffe8af', '#d9d7ff'][biome];
      c.save();
      c.translate(0, horizon);
      if (stage % 2) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      c.save();
      c.scale(w / 1440, h / 800);
      wash(-295, 0, colors.sky);
      c.restore();
      if (night) {
        at(1296, -107, 0.72, () => path('#fff7c8', 'M-4 -37A37 37 0 1 0 37 3A30 30 0 0 1 -4 -37'));
        for (let i = 0; i < 19; i++)
          at((i * 347 + 36) % 1440, -((i * 71) % 135) - 50, 0.42 + (i % 3) * 0.2, twinkle);
      }
      at(69, -114, 1.12, cloud);
      at(511, -84, 0.56, cloud);
      at(931, -135, 0.81, cloud);
      at(1395, -74, 0.97, cloud);
      if (sea) coast();
      else {
        c.save();
        c.scale(w / 1440, h / 800);
        hills();
        c.restore();
        at(10, -20, 0.86, tree);
        if (!portrait) at(58, -18, 0.61, tree);
        at(35, -6, 0.94, grove);
        at(1380, -12, 0.76, tree);
        at(1433, -14, 1.1, tree);
        at(1358, -3, 1.15, grove);
        if (meadow)
          at(portrait ? 114 : 132, -12, 0.79, () => {
            mill();
            c.translate(0, -62);
            c.rotate(0.58);
            for (let i = 0; i < 4; i++) {
              c.rotate(tau / 4);
              c.fillStyle = '#c49480';
              c.fillRect(-2, -59, 4, 59);
              c.fillStyle = paper;
              c.fillRect(-13, -60, 14, 44);
              c.fillStyle = '#ffae8a';
              c.fillRect(-13, -60, 14, 8);
            }
            dot('#b77c71', 0, 0, 8);
            dot(paper, 0, 0, 4);
          });
        if (orchard) at(141, -11, 1, tree);
        if (night) at(119, -10, 1.1, tree);
      }
      c.save();
      c.scale(w / 1440, h / 800);
      path(
        grass,
        sea
          ? 'M0 15Q170 -3 330 15T720 10T1120 16T1440 10V660H0Z'
          : 'M0 -4 Q180 -21 410 7T810 4T1140 0T1440 -4V660H0Z'
      );
      wash(20, 270, [grass + '00', base + 'cf', base]);
      c.fillStyle = base;
      c.fillRect(0, 269, 1440, 350);
      for (const [x, y, l] of [
        [53, 34, 18],
        [203, 76, 37],
        [238, 83, 12],
        [1183, 82, 34],
        [1272, 34, 19],
        [1391, 92, 28],
        [923, 124, 22],
        [414, 119, 15],
      ])
        dot(colors.shade, x, y, l, 3);
      c.restore();
      if (sea) at(61, 33, 0.72, palm);
      if (!sea && !portrait) {
        for (const x of [0, 1332]) {
          at(x, 48, 1, () => {
            c.fillStyle = '#fff9e7';
            c.fillRect(0, -30, 112, 10);
            c.fillRect(0, -16, 106, 7);
            for (const dx of [11, 54, 97]) path(paper, `M${dx - 6} 0v-39l6 -6 6 6v39Z`);
          });
        }
      }
      for (const [x, y, size] of [
        [10, 91, 1.45],
        [1388, 68, 0.55],
        [1423, 83, 1.28],
        [156, 123, 0.44],
        [1268, 110, 0.46],
      ])
        at(x, y, size, leaves);
      for (const [x, y, size] of [
        [43, 74, 0.83],
        [104, 119, 0.49],
        [130, 116, 0.33],
        [1345, 122, 0.61],
        [1403, 91, 1],
      ])
        at(x, y, size, sea ? shell : flower);
      c.restore();
      const veil = c.createLinearGradient(0, 0, w, 0);
      for (const [t, opacity] of [
        [0, 0.22],
        [0.14, 0.6],
        [0.33, 0.77],
        [0.5, 0.67],
        [0.67, 0.77],
        [0.86, 0.6],
        [1, 0.22],
      ]) {
        veil.addColorStop(t, `rgba(255,255,255,${opacity + (portrait ? 0.09 : 0)})`);
      }
      c.fillStyle = veil;
      c.fillRect(0, 0, w, h);
      const tint = c.createLinearGradient(0, 0, 0, h * 0.19);
      tint.addColorStop(0, '#ffffff73');
      tint.addColorStop(1, '#ffffff00');
      c.fillStyle = tint;
      c.fillRect(0, 0, w, h * 0.22);
    }
    if (camp) return campsite();

    c.translate(0, horizon);
    if (stage % 2) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.save();
    c.scale(w / 1440, h / 800);
    wash(-280, 46, colors.sky);
    c.restore();
    sky();
    if (sea) coast();
    else {
      c.save();
      c.scale(w / 1440, h / 800);
      hills();
      c.restore();
      landscape();
    }
    ground();
  }

  // 每帧仅拷贝一张底图。关卡切换或画布尺寸改变时重绘。
  const caches = [{}, {}];
  function draw(ctx, w, h, stage = 0, time = 0, camp = false) {
    const cache = caches[Number(camp)];
    let { cachedStage, canvas } = cache;
    if (!(w > 0 && h > 0)) return;
    const scale = Math.min(2, Math.max(1, ctx.canvas.width / w));
    const width = Math.ceil(w * scale),
      height = Math.ceil(h * scale);
    if (!canvas || cachedStage !== stage || canvas.width !== width || canvas.height !== height) {
      canvas ??= document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const c = canvas.getContext('2d');
      c.scale(width / w, height / h);
      paint(c, w, h, stage, camp);
      cache.canvas = canvas;
      cache.cachedStage = stage;
    }
    ctx.drawImage(canvas, 0, 0, w, h);
    // 风车叶片与暂停、倍速共用战斗时钟，不需要每帧重画山丘。
    if (!camp && stage < 2) {
      const portrait = w < h;
      const scale = Math.min(h / 800, w / (portrait ? 660 : 1060));
      const x = ((portrait ? 286 : 245) * w) / 1440;
      ctx.save();
      ctx.translate(stage ? w - x : x, h * 0.34 - (19 * h) / 800 - 62 * scale);
      ctx.scale(scale, scale);
      ctx.rotate(0.56 + time * 0.00048);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#c49480';
        ctx.fillRect(-2, -59, 4, 59);
        ctx.fillStyle = '#fffdf5';
        ctx.fill(new Path2D('M-15 -61H0V-16H-11Z'));
        ctx.fillStyle = '#ffb498';
        ctx.fill(new Path2D('M-15 -61H0V-54H-14Z'));
      }
      for (const r of [8, 4]) {
        ctx.fillStyle = r === 8 ? '#bc7f6c' : '#fffdf5';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  window.Scenery = { draw };
})();
