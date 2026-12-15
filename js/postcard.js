/* 在本机绘制 3:2 纪念照。伙伴种类、数量和 Emoji 样式跟随本轮队伍。 */
(() => {
  'use strict';

  const ink = '#2f2c3c';
  const lilac = '#8470d9';
  const family = 'EmojiDaLuanDou, "Microsoft YaHei", sans-serif';
  const emojiFont = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", emoji, sans-serif';

  async function portrait(id) {
    if (Art.native) return null;
    try {
      const src = Art.imageUrl(id);
      // file:// 的本地图片会使画布无法导出。内嵌图片和同源网络资源可直接使用。
      const url = new URL(src, document.baseURI);
      if (url.protocol !== 'data:' && (url.protocol === 'file:' || url.origin !== location.origin)) {
        return null;
      }
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    } catch {
      return null;
    }
  }

  function paper(ctx) {
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, 1500, 1000);
    ctx.fillStyle = '#f2efff';
    ctx.beginPath();
    ctx.roundRect(64, 64, 1372, 724, 52);
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#ded9f5';
    ctx.beginPath();
    for (let y = 76; y < 788; y += 35) {
      for (let x = 85; x < 1436; x += 35) {
        ctx.moveTo(x + 2, y);
        ctx.arc(x, y, 2, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();
  }

  function label(ctx, text, x, y, size, color, align, maxWidth) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = '700 ' + size + 'px ' + family;
    // Latin 与中文全角字的可见中心不同，按字形本身的边界对齐。
    const box = ctx.measureText(text);
    const baseline = y + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
    ctx.fillText(text, x, baseline, maxWidth);
  }

  function heading(ctx) {
    label(ctx, 'Emoji大乱斗', 128, 172, 78, ink, 'left', 700);
    label(ctx, '月亮山谷', 1372, 172, 43, ink, 'right', 280);
    ctx.fillStyle = lilac;
    ctx.fill(new Path2D('M1158 149A24 24 0 1 0 1183 178A23 23 0 0 1 1158 149Z'));
  }

  function drawPet(ctx, unit, image, x, y, size, tilt) {
    ctx.save();
    ctx.translate(x, y);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.38);
    shadow.addColorStop(0, '#4b3c812b');
    shadow.addColorStop(1, '#4b3c8100');
    ctx.save();
    ctx.translate(0, size * 0.51);
    ctx.scale(1, 0.14);
    ctx.fillStyle = shadow;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.restore();
    ctx.rotate(tilt);
    if (image) {
      ctx.drawImage(image, -size / 2, -size / 2, size, size);
    } else {
      const glyph = Art.emojiMap[unit.id];
      ctx.font = Math.round(size * 0.86) + 'px ' + emojiFont;
      ctx.textAlign = 'center';
      ctx.fillStyle = ink;
      const box = ctx.measureText(glyph);
      // 不同系统为字符保留的空白宽度不同。按实际图形的尺寸等比缩放。
      const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
      const height = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
      const scale = (size * 0.89) / (Math.max(width, height) || size);
      ctx.scale(scale, scale);
      ctx.fillText(glyph, 0, (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    }
    ctx.restore();
  }

  async function make(team, battles, clears) {
    const date = new Date();
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((n) => String(n).padStart(2, '0'))
      .join('.');
    const counts = new Map();
    for (const { id } of team) counts.set(id, (counts.get(id) || 0) + 1);
    const units = [...counts].reverse().map(([id, count]) => ({ id, count }));
    const [images] = await Promise.all([
      Promise.all(units.map(({ id }) => portrait(id))),
      document.fonts?.load('700 78px EmojiDaLuanDou').catch(() => {}),
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = 1500;
    canvas.height = 1000;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    paper(ctx);
    heading(ctx);
    const rows = Math.ceil(units.length / 6);
    const cols = Math.ceil(units.length / rows);
    const step = Math.min(352, 1250 / cols);
    const rowHeight = 495 / rows;
    const size = Math.min(329, step * 0.89, rowHeight * 0.69);
    units.forEach((unit, i) => {
      const row = Math.floor(i / cols);
      const position = (i % cols) - (Math.min(cols, units.length - row * cols) - 1) / 2;
      const x = 750 + position * step,
        y = 270 + rowHeight * (row + 0.41);
      drawPet(ctx, unit, images[i], x, y, size, position * 0.035);
      label(
        ctx,
        EmojiDaLuanDou.animals[unit.id].name + ' × ' + unit.count,
        x,
        y + size * 0.64,
        Math.min(40, rowHeight * 0.21),
        ink,
        'center',
        step * 0.95
      );
    });
    label(ctx, '第 ' + clears + ' 次通关   ·   ' + battles + ' 场对战', 90, 892, 47, ink, 'left', 780);
    label(ctx, day, 1410, 892, 45, '#767184', 'right', 450);
    return canvas.toDataURL('image/png');
  }

  window.Postcard = { make };
})();
