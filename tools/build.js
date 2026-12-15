/* 本地的 PNG、图标、字体和脚本一起打进离线 HTML。无需额外依赖。 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = (name) => fs.readFileSync(path.join(root, name));
const read = (name) =>
  source(name)
    .toString('utf8')
    .replace(/^\uFEFF/, '');
const data = (type, file) => 'data:' + type + ';base64,' + source(file).toString('base64');
const script = (code) => {
  if (/<\/script/i.test(code)) throw Error('Script contains unexpected HTML closing tag');
  return '<script>\n' + code + '\n</script>';
};
const icons = {};
for (const name of fs.readdirSync(path.join(root, 'assets/emoji')).sort()) {
  if (name.endsWith('.png')) icons[path.basename(name, '.png')] = data('image/png', 'assets/emoji/' + name);
}
const emoji = script(`window.embeddedEmoji=${JSON.stringify(icons)};`);
const css = read('style.css').replace(
  /url\(["']?assets\/fonts\/round\.woff2["']?\)/g,
  () => `url("${data('font/woff2', 'assets/fonts/round.woff2')}")`
);
const notice = ['assets/emoji/LICENSE.txt', 'assets/fonts/OFL.txt'].map(read).join('\n');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="style.css"\s*\/?>/, () => '<style>' + css + '</style>')
  .replace(
    '<link rel="stylesheet" href="placement.css">',
    () => '<style>' + read('placement.css') + '</style>'
  )
  .replace(
    /(src|href)="(assets\/mark\.svg)"/g,
    (_, attr, file) => attr + '="' + data('image/svg+xml', file) + '"'
  )
  .replace(
    /<script src="(js\/[\w.-]+)"><\/script>/g,
    (_, file) => (file === 'js/animals.js' ? emoji : '') + script(read(file))
  )
  .replace('</body>', () => '\n<!--\n' + notice + '\n-->\n</body>');
if (/<(?:link|script|img) [^>]*(src|href)="(?!data:)/i.test(html.replace(/<script>[\s\S]*?<\/script>/g, '')))
  throw Error('Unpacked resource');
const out = path.join(root, 'dist', 'Emoji大乱斗.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(out, (fs.statSync(out).size / 1048576).toFixed(2) + ' MiB');
