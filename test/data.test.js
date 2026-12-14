import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseData, freshData, DATA_VERSION, MIGRATIONS, backupReminder } from '../data.js';

test('dữ liệu hợp lệ của bản hiện tại', () => {
  const r = parseData({ version: 1, days: { '2026-12-06': 4, '2026-12-05': 1 } });
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.data, { version: 1, days: { '2026-12-06': 4, '2026-12-05': 1 } });
});

test('dữ liệu rỗng hợp lệ', () => {
  assert.deepEqual(parseData(freshData()), { status: 'ok', data: { version: DATA_VERSION, days: {} } });
});

test('thiếu version thì coi là bản 1', () => {
  const r = parseData({ days: { '2026-12-06': 3 } });
  assert.equal(r.status, 'ok');
  assert.equal(r.data.version, 1);
});

test('giữ nguyên các trường lạ để không làm mất dữ liệu của bản mới hơn', () => {
  const r = parseData({ version: 1, days: {}, notes: { '2026-12-06': 'đi bơi' }, lastBackup: '2026-12-01' });
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.data.notes, { '2026-12-06': 'đi bơi' });
  assert.equal(r.data.lastBackup, '2026-12-01');
});

test('dữ liệu do bản mới hơn ghi thì báo newer, không đọc', () => {
  const r = parseData({ version: DATA_VERSION + 1, days: { '2026-12-06': { score: 4 } } });
  assert.deepEqual(r, { status: 'newer', version: DATA_VERSION + 1 });
});

test('version sai kiểu là dữ liệu hỏng', () => {
  for (const version of [0, -1, 1.5, '1', null]) {
    assert.equal(parseData({ version, days: {} }).status, 'invalid', `version ${JSON.stringify(version)}`);
  }
});

test('không phải đối tượng là dữ liệu hỏng', () => {
  for (const d of [null, undefined, 42, 'abc', [], [{ days: {} }]]) {
    assert.equal(parseData(d).status, 'invalid', JSON.stringify(d));
  }
});

test('days sai kiểu là dữ liệu hỏng', () => {
  for (const days of [undefined, null, [], 'x', 5]) {
    assert.equal(parseData({ version: 1, days }).status, 'invalid', JSON.stringify(days));
  }
});

test('điểm ngoài 1–5 hoặc khóa ngày sai định dạng là dữ liệu hỏng', () => {
  const bad = [
    { '2026-12-06': 0 }, { '2026-12-06': 6 }, { '2026-12-06': 2.5 }, { '2026-12-06': '4' },
    { '6/12/2026': 4 }, { '2026-12-6': 4 }, { __proto__x: 4 },
  ];
  for (const days of bad) {
    assert.equal(parseData({ version: 1, days }).status, 'invalid', JSON.stringify(days));
  }
});

test('khóa "__proto__" trong tệp không làm ô nhiễm prototype', () => {
  const r = parseData(JSON.parse('{"version":1,"days":{},"__proto__":{"polluted":true}}'));
  assert.equal(r.status, 'ok');
  assert.equal(r.data.polluted, undefined);
  assert.equal({}.polluted, undefined);
  assert.equal(parseData(JSON.parse('{"version":1,"days":{"__proto__":4}}')).status, 'invalid');
});

test('mỗi bản cũ hơn bản hiện tại đều có bước chuyển đổi', () => {
  for (let v = 1; v < DATA_VERSION; v++) {
    assert.equal(typeof MIGRATIONS[v], 'function', `thiếu MIGRATIONS[${v}]`);
  }
});

const DAY = 86400000;
const NOW = Date.UTC(2026, 11, 15);

test('nhắc sao lưu: chưa sao lưu lần nào thì nhắc khi đã chấm từ 7 ngày', () => {
  assert.equal(backupReminder({}, 6, NOW), null);
  assert.equal(backupReminder({}, 7, NOW), 'never');
  assert.equal(backupReminder(null, 40, NOW), 'never');
  assert.equal(backupReminder({ luc: 'hỏng', nhac: -5 }, 7, NOW), 'never');
});

test('nhắc sao lưu: đã hơn 30 ngày và có thay đổi thì nhắc', () => {
  assert.equal(backupReminder({ luc: NOW - 29 * DAY, soNgay: 10 }, 20, NOW), null);
  assert.equal(backupReminder({ luc: NOW - 31 * DAY, soNgay: 10 }, 10, NOW), null);
  assert.equal(backupReminder({ luc: NOW - 31 * DAY, soNgay: 10 }, 25, NOW), 'stale');
});

test('nhắc sao lưu: vừa nhắc trong 7 ngày thì không nhắc lại', () => {
  assert.equal(backupReminder({ nhac: NOW - 2 * DAY }, 40, NOW), null);
  assert.equal(backupReminder({ nhac: NOW - 8 * DAY }, 40, NOW), 'never');
  // Đồng hồ máy bị chỉnh lùi: mốc nhắc nằm ở tương lai thì bỏ qua, không chặn nhắc mãi.
  assert.equal(backupReminder({ nhac: NOW + 100 * DAY }, 40, NOW), 'never');
});
