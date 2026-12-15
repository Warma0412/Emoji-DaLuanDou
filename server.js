'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const root = fs.realpathSync(__dirname);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

// 仅提供游戏文件。逐段验证解码后的路径，排除隐藏文件、父目录与 Windows 路径分隔符。
function publicPath(url) {
  const pathname = decodeURIComponent(url.split('?')[0]);
  if (pathname === '/') return 'index.html';
  if (pathname === '/index.html' || pathname === '/style.css' || pathname === '/placement.css') return pathname.slice(1);
  if (!pathname.startsWith('/js/') && !pathname.startsWith('/assets/')) return null;
  const parts = pathname.slice(1).split('/');
  if (!parts.every((s) => /^[\p{L}\p{N}_-][\p{L}\p{N}._-]*$/u.test(s))) return null;
  return parts.join(path.sep);
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  }
  try {
    const name = publicPath(req.url);
    const type = name && mime[path.extname(name).toLowerCase()];
    if (!type) return res.writeHead(404).end();
    const file = path.join(root, name);
    // 阻止通过符号链接或目录联接读取其他位置的文件。
    if ((await fs.promises.realpath(file)) !== file) return res.writeHead(404).end();
    const stat = await fs.promises.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();

    if (name === 'index.html') {
      res.setHeader('Cache-Control', 'no-store');
    } else {
      const tag = 'W/"' + stat.size + '-' + stat.mtimeMs + '"';
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('ETag', tag);
      if (req.headers['if-none-match'] === tag) return res.writeHead(304).end();
    }
    const body = req.method === 'HEAD' ? null : await fs.promises.readFile(file);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body ? body.length : stat.size });
    res.end(body);
  } catch (error) {
    res.writeHead(error instanceof URIError ? 400 : 404).end();
  }
});

server.listen(port, host, () => {
  const address = host.includes(':') ? '[' + host + ']' : host;
  console.log('Emoji大乱斗 http://' + address + ':' + server.address().port + '/');
});
