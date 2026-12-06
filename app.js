'use strict';

/* ===== Tiện ích ===== */
const $ = sel => document.querySelector(sel);

function setStatus(msg) { $('#status').textContent = msg; }

/* ===== Ngày tháng: dùng giờ của máy, không dùng UTC ===== */
const DAY_NAMES = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const DAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const fmt1 = n => n.toFixed(1).replace('.', ',');

function shortDate(d) {
  const s = `${d.getDate()}/${d.getMonth() + 1}`;
  return d.getFullYear() === today().getFullYear() ? s : `${s}/${d.getFullYear()}`;
}

/* ===== Dữ liệu =====
   { version: 1, days: { "2026-12-06": 4 } }: số sao bạn tự chấm cho từng ngày (1–5).
   Lưu trong localStorage của trình duyệt. */
const STORE_KEY = 'giam-mo-bung:v2';
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

const isPlainObject = o => !!o && typeof o === 'object' && !Array.isArray(o);
const isRating = v => Number.isInteger(v) && v >= 1 && v <= 5;

function isValidData(d) {
  return isPlainObject(d) && isPlainObject(d.days)
    && Object.entries(d.days).every(([k, v]) => KEY_RE.test(k) && isRating(v));
}

const freshData = () => ({ version: 1, days: {} });

function loadData() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
  } catch (_) {
    setStatus('Trình duyệt đang chặn bộ nhớ (ví dụ chế độ ẩn danh). Dữ liệu sẽ mất khi đóng trang.');
    return freshData();
  }
  if (raw === null) return freshData();
  try {
    const d = JSON.parse(raw);
    if (isValidData(d)) return { version: 1, days: d.days };
  } catch (_) { /* xử lý bên dưới */ }
  // Dữ liệu bị hỏng: cất riêng một bản thay vì ghi đè mất.
  try { localStorage.setItem(`${STORE_KEY}:hong-${Date.now()}`, raw); } catch (_) { /* hết chỗ thì thôi */ }
  setStatus('Dữ liệu cũ bị lỗi nên đã bắt đầu lại. Bản lỗi vẫn được cất riêng trong trình duyệt.');
  return freshData();
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch (_) {
    setStatus('Không lưu được. Trình duyệt đang chặn bộ nhớ (ví dụ chế độ ẩn danh), dữ liệu sẽ mất khi đóng trang.');
  }
}

let data = loadData();

function setRating(key, n) {
  if (n) data.days[key] = n;
  else delete data.days[key];
}

const LABELS = ['', 'Ngày tệ', 'Chưa tốt', 'Tạm ổn', 'Tốt', 'Tuyệt vời'];

function weekStats(monday) {
  const tKey = keyOf(today());
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const key = keyOf(date);
    days.push({ date, key, future: key > tKey, stars: data.days[key] || 0 });
  }
  // Chỉ tính ngày đã qua (phòng khi đồng hồ máy bị chỉnh lùi hoặc khôi phục bản sao lưu).
  const rated = days.filter(d => d.stars && !d.future);
  const avg = rated.length ? rated.reduce((s, d) => s + d.stars, 0) / rated.length : 0;
  return { days, rated: rated.length, elapsed: days.filter(d => !d.future).length, avg };
}

/* ===== Trạng thái giao diện ===== */
const ui = {
  view: 'tuan',
  week: mondayOf(today()),
  todayKey: keyOf(today()),
};

/* ===== Sao ===== */
const STAR_PATH = 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
const starSVG = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;

/* Sao trung bình của tuần: có thể lẻ nửa sao. */
const weekStarsEl = $('#week-stars');
weekStarsEl.innerHTML = [0, 1, 2, 3, 4]
  .map(() => `<span class="ws">${starSVG()}<span class="ws-fill">${starSVG()}</span></span>`).join('');

/* ===== Bảng tuần: mỗi ngày là một thanh, chạm hoặc kéo để chấm ===== */
const tracksEl = $('#tracks');

/* Vẽ lại một ngày sau khi đổi số sao (không dựng lại cả bảng, để giữ focus khi dùng bàn phím). */
function paintDay(key) {
  const n = data.days[key] || 0;
  const track = tracksEl.querySelector(`.track[data-key="${key}"]`);
  if (!track) return;
  track.querySelector('.fill').style.height = `${n * 20}%`;
  track.classList.toggle('is-empty', !n);
  track.dataset.level = String(n);
  track.setAttribute('aria-valuenow', String(n));
  track.setAttribute('aria-valuetext', n ? `${n} sao, ${LABELS[n]}` : 'chưa chấm');
  $(`#labels .lab[data-key="${key}"] .lab-val`).innerHTML = n ? `${n}${starSVG()}` : '–';
}

function renderSummary() {
  const ws = weekStats(ui.week);
  const shown = Math.round(ws.avg * 2) / 2;
  weekStarsEl.querySelectorAll('.ws-fill').forEach((f, i) => {
    f.style.width = `${Math.max(0, Math.min(1, shown - i)) * 100}%`;
  });
  weekStarsEl.hidden = !ws.rated;
  weekStarsEl.setAttribute('aria-label', `Trung bình ${fmt1(ws.avg)} trên 5 sao`);
  $('#week-verdict').textContent = ws.rated ? LABELS[Math.round(ws.avg)] : 'Chưa chấm ngày nào';
  $('#week-count').textContent = ws.rated
    ? `Trung bình ${fmt1(ws.avg)} sao, đã chấm ${ws.rated}/${ws.elapsed} ngày`
    : 'Chạm hoặc kéo thanh của từng ngày để chấm';
}

function renderWeek() {
  const mon = ui.week;
  const ws = weekStats(mon);
  const tKey = keyOf(today());
  const weeksAgo = Math.round(daysBetween(mon, mondayOf(today())) / 7);

  $('#week-title').textContent = `${shortDate(mon)} – ${shortDate(addDays(mon, 6))}`;
  $('#week-sub').innerHTML = weeksAgo === 0
    ? 'Tuần này'
    : `${weeksAgo === 1 ? 'Tuần trước' : `${weeksAgo} tuần trước`}. <button class="link-btn" type="button" data-action="to-this-week">Về tuần này</button>`;
  $('#week-next').disabled = weeksAgo <= 0;

  tracksEl.innerHTML = ws.days.map(x => {
    const name = `${DAY_NAMES[x.date.getDay()]} ${shortDate(x.date)}`;
    if (x.future) return `<div class="track is-future" data-key="${x.key}" aria-hidden="true"></div>`;
    return `<div class="track${x.key === tKey ? ' is-today' : ''}" data-key="${x.key}" role="slider" tabindex="0" aria-label="${name}"
      aria-valuemin="0" aria-valuemax="5" aria-valuenow="0"><span class="fill"></span></div>`;
  }).join('');

  $('#labels').innerHTML = ws.days.map(x =>
    `<span class="lab${x.key === tKey ? ' is-today' : ''}${x.future ? ' is-future' : ''}" data-key="${x.key}">
      <span class="lab-val">–</span>
      <span class="lab-day">${DAY_SHORT[x.date.getDay()]}</span>
      <span class="lab-date">${shortDate(x.date)}</span>
    </span>`).join('');

  ws.days.forEach(x => { if (!x.future) paintDay(x.key); });
  renderSummary();
}

function levelAt(track, clientY) {
  const r = track.getBoundingClientRect();
  const frac = (r.bottom - clientY) / r.height;
  return Math.max(0, Math.min(5, Math.ceil(frac * 5)));
}

let drag = null;

tracksEl.addEventListener('pointerdown', e => {
  const track = e.target.closest('.track[role="slider"]');
  if (!track || drag) return;
  e.preventDefault();
  track.setPointerCapture(e.pointerId);
  const key = track.dataset.key;
  drag = { track, key, id: e.pointerId, start: data.days[key] || 0 };
  track.classList.add('is-dragging');
  setRating(key, levelAt(track, e.clientY));
  paintDay(key);
  renderSummary();
});

tracksEl.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const n = levelAt(drag.track, e.clientY);
  if (n !== (data.days[drag.key] || 0)) {
    setRating(drag.key, n);
    paintDay(drag.key);
    renderSummary();
  }
});

function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const { track, key, start } = drag;
  drag = null;
  track.classList.remove('is-dragging');
  if (cancelled) setRating(key, start);
  save();
  paintDay(key);
  renderSummary();
}

tracksEl.addEventListener('pointerup', e => endDrag(e, false));
tracksEl.addEventListener('pointercancel', e => endDrag(e, true));

tracksEl.addEventListener('keydown', e => {
  const track = e.target.closest('.track[role="slider"]');
  if (!track) return;
  const key = track.dataset.key;
  const cur = data.days[key] || 0;
  let n = null;
  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') n = Math.min(5, cur + 1);
  else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') n = Math.max(0, cur - 1);
  else if (e.key === 'Home' || e.key === 'Delete' || e.key === 'Backspace') n = 0;
  else if (e.key === 'End') n = 5;
  else if (/^[0-5]$/.test(e.key)) n = Number(e.key);
  if (n === null) return;
  e.preventDefault();
  setRating(key, n);
  save();
  paintDay(key);
  renderSummary();
});

/* ===== Đổi tuần ===== */
$('#week-prev').addEventListener('click', () => { ui.week = addDays(ui.week, -7); renderWeek(); });
$('#week-next').addEventListener('click', () => {
  if (ui.week < mondayOf(today())) { ui.week = addDays(ui.week, 7); renderWeek(); }
});

$('#week-title-btn').addEventListener('click', () => {
  const input = $('#week-picker');
  input.max = keyOf(today());
  input.value = keyOf(ui.week);
  if (typeof input.showPicker === 'function') {
    try { input.showPicker(); return; } catch (_) { /* dùng cách dưới */ }
  }
  input.focus();
  input.click();
});

$('#week-picker').addEventListener('change', e => {
  if (!KEY_RE.test(e.target.value)) return;
  const d = fromKey(e.target.value);
  ui.week = mondayOf(d > today() ? today() : d);
  renderWeek();
});

document.addEventListener('click', e => {
  if (e.target.closest('[data-action="to-this-week"]')) { ui.week = mondayOf(today()); renderWeek(); }
});

/* ===== Ô thông tin (i) ===== */
const infoBtn = $('#info-btn');
const info = $('#info');

function setInfo(open) {
  info.hidden = !open;
  infoBtn.setAttribute('aria-expanded', String(open));
}

infoBtn.addEventListener('click', () => setInfo(info.hidden));
document.addEventListener('click', e => {
  if (!info.hidden && !info.contains(e.target) && !infoBtn.contains(e.target)) setInfo(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !info.hidden) { setInfo(false); infoBtn.focus(); }
});

/* ===== Chuyển tab (theo #hash, ví dụ .../#cam-nang) ===== */
const VIEWS = ['tuan', 'cam-nang'];

function show(view) {
  if (!VIEWS.includes(view)) view = 'tuan';
  ui.view = view;
  for (const v of VIEWS) {
    $(`#view-${v}`).hidden = v !== view;
    const tab = $(`#tab-${v}`);
    tab.setAttribute('aria-selected', String(v === view));
    tab.tabIndex = v === view ? 0 : -1;
  }
  if (view === 'tuan') renderWeek();
}

function go(view) {
  window.scrollTo(0, 0);
  if (location.hash === `#${view}`) show(view);
  else location.hash = view;
}

window.addEventListener('hashchange', () => show(location.hash.slice(1)));

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    if (tab.dataset.view === 'tuan' && ui.view === 'tuan') ui.week = mondayOf(today());
    go(tab.dataset.view);
  });
});

$('.tabs').addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  e.preventDefault();
  const next = VIEWS[(VIEWS.indexOf(ui.view) + 1) % VIEWS.length];
  go(next);
  $(`#tab-${next}`).focus();
});

/* Để app mở qua đêm: sang ngày mới thì vẽ lại (và sang tuần mới nếu cần). */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const tKey = keyOf(today());
  if (tKey === ui.todayKey) return;
  if (keyOf(ui.week) === keyOf(mondayOf(fromKey(ui.todayKey)))) ui.week = mondayOf(today());
  ui.todayKey = tKey;
  show(ui.view);
});

/* ===== Sao lưu / khôi phục ===== */
$('#export-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `giam-mo-bung-${keyOf(today())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setInfo(false);
  setStatus(`Đã tải bản sao lưu (${Object.keys(data.days).length} ngày đã chấm).`);
});

$('#import-btn').addEventListener('click', () => $('#import-file').click());

$('#import-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  setInfo(false);
  let parsed = null;
  try { parsed = JSON.parse(await file.text()); } catch (_) { /* báo lỗi bên dưới */ }
  if (!isValidData(parsed)) {
    setStatus('Không đọc được tệp này. Hãy chọn tệp .json đã tải bằng nút “Tải bản sao lưu”.');
    return;
  }
  const n = Object.keys(parsed.days).length;
  if (!window.confirm(`Thay toàn bộ dữ liệu hiện tại bằng bản sao lưu này (${n} ngày đã chấm)?`)) return;
  data = { version: 1, days: parsed.days };
  save();
  show(ui.view);
  setStatus(`Đã khôi phục ${n} ngày từ bản sao lưu.`);
});

/* ===== Khởi động ===== */
show(location.hash.slice(1));
