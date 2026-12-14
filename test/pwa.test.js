import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const exists = p => existsSync(new URL(p === './' ? 'index.html' : p, root));
// Đường dẫn tương đối tính từ một tệp, đổi về đường dẫn tính từ thư mục gốc của app.
const resolve = (from, p) => new URL(p, new URL(from, 'http://app/')).pathname.slice(1);

const swFiles = () => {
  const list = read('sw.js').match(/const FILES = \[([\s\S]*?)\];/);
  assert.ok(list, 'sw.js phải có const FILES = [...]');
  return [...list[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
};

test('mọi tệp service worker lưu sẵn đều có thật', () => {
  for (const f of swFiles()) assert.ok(exists(f), `sw.js liệt kê ${f} nhưng không có tệp này`);
});

test('service worker lưu sẵn đủ CSS, JS và font mà trang cần để mở khi không có mạng', () => {
  const html = read('index.html');
  const need = ['./'];
  const css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
  need.push(...css);
  need.push(...[...html.matchAll(/<script[^>]* src="([^"]+)"/g)].map(m => m[1]));
  for (const [, imp] of read('app.js').matchAll(/from '(\.\/[^']+)'/g)) need.push(resolve('app.js', imp));
  for (const file of css) {
    for (const [, u] of read(file).matchAll(/url\(([^)]+)\)/g)) need.push(resolve(file, u.replace(/["']/g, '')));
  }
  const listed = new Set(swFiles());
  for (const f of need) assert.ok(listed.has(f), `${f} chưa có trong FILES của sw.js`);
});

test('manifest đọc được và các biểu tượng đều có thật', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.start_url, './');
  assert.equal(m.display, 'standalone');
  for (const icon of m.icons) assert.ok(exists(icon.src), `thiếu ${icon.src}`);
  const touch = read('index.html').match(/<link rel="apple-touch-icon" href="([^"]+)"/);
  assert.ok(touch && exists(touch[1]), 'thiếu apple-touch-icon');
});
