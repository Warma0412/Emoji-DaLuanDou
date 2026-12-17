'use strict';
// 构建单独的小红书发行包。桌面单文件和原存档保持原样。
// npm install --prefix .local/mini-build --no-save typescript@5.8.3
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const ts = require('../.local/mini-build/node_modules/typescript');
const css61 = require('./minitool-css.cjs');
process.chdir(path.resolve(__dirname, '..'));
const read = file => fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const root = '.local/mini-stage';
const files = [];
function emit(file,data) {
  files.push(file);
  const output = path.join(root,file);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,data);
}
let html = read('index.html');
const modules = Array.from(html.matchAll(/<script src="(js\/[a-z]+\.js)"><\/script>/g),m=>m[1]);
if (!modules.includes('js/app.js')) throw Error('缺少游戏入口');
let game = modules.map(read).join('\n;\n');
function replace(find,value) {
  if (!game.includes(find)) throw Error('未匹配到代码 '+find.slice(0,50));
  game = game.replaceAll(find,()=>value);
}
replace('globalThis.','window.');
replace('localStorage.','hostGame.storage.');
replace('isSaved: () => persistent','isSaved: () => persistent && hostGame.storage.active()');
replace('进度自动保存在本机浏览器','进度自动保存在当前小工具');
replace('浏览器存储不可用，本次进度仅在此页有效','本次进度仅在当前页面有效');
replace('groups.at(-1)','groups[groups.length - 1]');
replace('teams.flat()','teams[0].concat(teams[1])');
replace('Object.fromEntries(units.map((u) => [u.key, u]))','units.reduce((out, u) => { out[u.key] = u; return out; }, {})');
replace('p.team.findLastIndex((u) => u.id === card.dataset.id)','p.team.map((u) => u.id).lastIndexOf(card.dataset.id)');
replace('queueMicrotask(battleSound)','Promise.resolve().then(battleSound)');
replace("el('market').getAnimations()", "(el('market').getAnimations?.() || [])");
replace('.replaceChildren();',".textContent = '';");
replace('ctx.roundRect(','hostGame.rounded(ctx,');
replace('await image.decode();',`if (typeof image.decode === 'function') await image.decode();
      else if (!image.complete) await new Promise((resolve,reject) => {image.onload=resolve;image.onerror=reject;});
      if (!image.naturalWidth) return null;`);
replace('if (!reduced.matches && el)','if (!reduced.matches && el && el.animate)');
replace("e.target.closest('.card:focus-visible,.fighter:focus-visible')",
  "e.target.closest(window.CSS && CSS.supports('selector(:focus-visible)') ? '.card:focus-visible,.fighter:focus-visible' : '.card:focus,.fighter:focus')");
replace('<div class="specs">', '<div class="specs${a.roles.length > 1 ? \' dual\' : \'\'}">');
replace('assets/emoji/','./assets/emoji/');
replace("    if (e.key === 'Escape' && document.fullscreenElement) return;\n",'');
game=game.replace(/  document\.addEventListener\('keydown', \(e\) => \{\n    if \(e\.key\.toLowerCase\(\) !== 'f'[^]*?\n  \}\);/,'');
game=game.replace(/target\.innerHTML = `<img alt="本轮小队[^]*?target\.lastChild\.href = url;/,
  `target.innerHTML = '<img alt="本轮小队的月亮山谷纪念照"><button class="press green">保存到相册</button>';
      target.firstChild.src = url;
      hostGame.photo(target.lastChild, url);`);
const script = 'window.runEmojiGame = function (hostGame) {\n'+game+'\n};\n'+read('tools/minitool-runtime.js');
const js=ts.transpileModule(script,{compilerOptions:{
  target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.None,removeComments:true,newLine:ts.NewLineKind.LineFeed
}}).outputText;
new vm.Script(js);
if (/localStorage|sessionStorage|download=|requestFullscreen|\.fullscreenElement|eval\(|new Function\(|\bfetch\(|XMLHttpRequest|window\.open\(|document\.cookie|navigator\.clipboard/.test(js)) throw Error('含不支持的 Web 接口');
emit('game.js',js);
html=html.replace(/  <script src="js\/[a-z]+\.js"><\/script>\n/g,'')
  .replace('</head>',`  <style>
    #opening{position:fixed;z-index:100;left:0;top:0;width:100%;height:100%;background:linear-gradient(#d5f2ff,#fcfbef);display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;font:16px sans-serif;color:#383751;padding:18px}
    #opening b{color:#6854df;font-size:1.65em;margin:10px 0}#boot-state{margin-top:18px;font-size:14px;color:#635f76}
  </style>
  <script defer src="./game.js"></script>
</head>`)
  .replace(/(href|src)="(assets\/|style\.css|placement\.css)/g,'$1="./$2')
  .replace(/<title>Emoji大乱斗 [\d.]+<\/title>/, '<title>Emoji大乱斗 1.0</title>')
  .replace(/<span class="version">v[\d.]+<\/span>/, '<span class="version">v1.0</span>')
  .replace('<main id="game"',`<div id="opening" role="status"><img src="./assets/emoji/dragon.png" alt="" width="68" height="68">
    <b>Emoji大乱斗</b>招募动物，排好阵型，和朋友来一场对战
    <span id="boot-state">小队准备中，若未能进入请重新打开</span></div>
  <main style="visibility:hidden" id="game"`);
if (!html.includes('<title>Emoji大乱斗 1.0</title>') || !html.includes('<span class="version">v1.0</span>')) {
  throw Error('小工具标题或版本号不匹配');
}
const notices=['assets/emoji/LICENSE.txt','assets/fonts/OFL.txt'].map(read).join('\n');
emit('index.html',html.replace('</body>',()=> '\n<!--\n'+notices+'\n-->\n</body>'));
for (const file of ['style.css','placement.css']) {
  let css = css61(read(file)).replaceAll("url('assets/","url('./assets/");
  if(file==='style.css') {
    css = css.replace(/env\(safe-area-inset-(top|bottom)\)/g,'var(--mini-$1)')
      + read('tools/minitool-shell.css');
  }
  emit(file,css);
}
for (const file of ['assets/mark.svg','assets/fonts/round.woff2',
    ...fs.readdirSync('assets/emoji').filter(n=>n.endsWith('.png')).map(n=>'assets/emoji/'+n)]) {
  emit(file,fs.readFileSync(file));
}
fs.mkdirSync('dist',{recursive:true});
execFileSync('python',['-X','utf8','-c',`import zipfile,sys,json,pathlib
files=json.load(sys.stdin)
with zipfile.ZipFile('dist/Emoji大乱斗-小红书.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in files:
  z.writestr(zipfile.ZipInfo(f,(2026,12,17,0,0,0)),pathlib.Path('.local/mini-stage',f).read_bytes(),zipfile.ZIP_DEFLATED,compresslevel=9)`],{input:JSON.stringify(files)});
console.log(files.length,'files',fs.statSync('dist/Emoji大乱斗-小红书.zip').size,'bytes');
