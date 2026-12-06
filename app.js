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

const ratingOf = date => data.days[keyOf(date)] || 0;

function setRating(date, n) {
  if (n) data.days[keyOf(date)] = n;
  else delete data.days[keyOf(date)];
  save();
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
  const rated = days.filter(d => d.stars);
  const avg = rated.length ? rated.reduce((s, d) => s + d.stars, 0) / rated.length : 0;
  return { days, rated: rated.length, elapsed: days.filter(d => !d.future).length, avg };
}

/* ===== Sao trên dải thước dây ===== */
const STAR_PATH = 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
const starSVG = cls => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;
const starStack = () => `${starSVG('star-empty')}<span class="star-fill">${starSVG('star-full')}</span>`;

function ticksSVG() {
  let lines = '';
  for (let i = 0; i <= 100; i++) {
    const h = i % 10 === 0 ? 14 : i % 5 === 0 ? 10 : 6;
    lines += `<line x1="${i}" x2="${i}" y1="0" y2="${h}" vector-effect="non-scaling-stroke"/>`;
  }
  return `<svg class="band-ticks" viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
}

document.querySelectorAll('.band').forEach(b => b.insertAdjacentHTML('afterbegin', ticksSVG()));

/* stars có thể lẻ nửa (tuần), ví dụ 3,5 sao. */
function paintStars(container, stars) {
  container.querySelectorAll('.star-fill').forEach((f, i) => {
    f.style.width = `${Math.max(0, Math.min(1, stars - i)) * 100}%`;
  });
}

/* ===== Trạng thái giao diện ===== */
const ui = {
  view: 'ngay',
  day: today(),
  week: mondayOf(today()),
  todayKey: keyOf(today()),
};

/* ===== Chọn ngày bằng lịch của máy ===== */
function openPicker(input, date) {
  input.max = keyOf(today());
  input.value = keyOf(date);
  if (typeof input.showPicker === 'function') {
    try { input.showPicker(); return; } catch (_) { /* dùng cách dưới */ }
  }
  input.focus();
  input.click();
}

function pickedDate(input) {
  if (!KEY_RE.test(input.value)) return null;
  const d = fromKey(input.value);
  return d > today() ? today() : d;
}

/* ===== Trang Ngày ===== */
const rateEl = $('#rate');
rateEl.innerHTML = [1, 2, 3, 4, 5].map(n =>
  `<button class="rate-btn" type="button" data-n="${n}" aria-label="${n} sao: ${LABELS[n]}">${starStack()}</button>`
).join('');

function renderDay() {
  const d = ui.day;
  const sel = keyOf(d);
  const tKey = keyOf(today());
  const diff = daysBetween(d, today());
  const r = ratingOf(d);

  $('#day-title').textContent = `${DAY_NAMES[d.getDay()]}, ${shortDate(d)}`;
  $('#day-sub').innerHTML = diff === 0
    ? 'Hôm nay'
    : `${diff === 1 ? 'Hôm qua' : `${diff} ngày trước`}. <button class="link-btn" type="button" data-action="to-today">Về hôm nay</button>`;

  const mon = mondayOf(d);
  $('#chips').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const date = addDays(mon, i);
    const key = keyOf(date);
    const s = data.days[key] || 0;
    const cls = ['chip', key === sel && 'is-sel', key === tKey && 'is-today'].filter(Boolean).join(' ');
    const name = `${DAY_NAMES[date.getDay()]} ${shortDate(date)}, ${s ? `${s} sao` : 'chưa chấm'}`;
    return `<button class="${cls}" type="button" data-key="${key}"${key > tKey ? ' disabled' : ''} aria-pressed="${key === sel}" aria-label="${name}">
      <span class="chip-day">${DAY_SHORT[date.getDay()]}</span>
      <span class="chip-date">${date.getDate()}</span>
      <span class="chip-val">${s ? `${s}${starSVG('chip-star')}` : '–'}</span>
    </button>`;
  }).join('');
  $('#strip-next').disabled = mon >= mondayOf(today());

  paintStars(rateEl, r);
  rateEl.querySelectorAll('.rate-btn').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.n) === r)));
  $('#day-verdict').textContent = r ? LABELS[r] : (diff === 0 ? 'Hôm nay bạn thấy thế nào?' : 'Ngày này bạn thấy thế nào?');
}

rateEl.addEventListener('click', e => {
  const btn = e.target.closest('.rate-btn');
  if (!btn) return;
  const n = Number(btn.dataset.n);
  setRating(ui.day, n === ratingOf(ui.day) ? 0 : n);
  renderDay();
});

$('#chips').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip || chip.disabled) return;
  ui.day = fromKey(chip.dataset.key);
  renderDay();
});

$('#strip-prev').addEventListener('click', () => { ui.day = addDays(ui.day, -7); renderDay(); });
$('#strip-next').addEventListener('click', () => {
  const next = addDays(ui.day, 7);
  ui.day = next > today() ? today() : next;
  renderDay();
});

$('#day-title-btn').addEventListener('click', () => openPicker($('#day-picker'), ui.day));
$('#day-picker').addEventListener('change', e => {
  const d = pickedDate(e.target);
  if (d) { ui.day = d; renderDay(); }
});

/* ===== Trang Tuần ===== */
const weekBand = $('#week-band');
weekBand.querySelector('.stars').innerHTML = [0, 1, 2, 3, 4].map(() => `<span class="star-slot">${starStack()}</span>`).join('');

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

  // Dải sao làm tròn tới nửa sao, chữ thì ghi số trung bình chính xác.
  paintStars(weekBand, Math.round(ws.avg * 2) / 2);
  weekBand.querySelector('.stars').setAttribute('aria-label',
    ws.rated ? `Trung bình ${fmt1(ws.avg)} trên 5 sao` : 'Chưa chấm ngày nào');
  $('#week-verdict').textContent = ws.rated ? LABELS[Math.round(ws.avg)] : 'Chưa chấm ngày nào';
  $('#week-count').textContent = ws.rated
    ? `Trung bình ${fmt1(ws.avg)} sao, đã chấm ${ws.rated}/${ws.elapsed} ngày`
    : `Đã chấm 0/${ws.elapsed} ngày`;

  $('#week-bars').innerHTML = ws.days.map(x => {
    const name = `${DAY_NAMES[x.date.getDay()]} ${shortDate(x.date)}`;
    const cls = ['wbar', x.key === tKey && 'is-today', !x.stars && 'is-off'].filter(Boolean).join(' ');
    const fill = x.stars ? `<span class="wbar-fill" style="height:${x.stars * 20}%"></span>` : '';
    const val = x.stars ? `${x.stars}${starSVG('wbar-star')}` : '–';
    return `<button class="${cls}" type="button" data-key="${x.key}"${x.future ? ' disabled' : ''} aria-label="${name}: ${x.stars ? `${x.stars} sao` : 'chưa chấm'}, mở ngày này">
      <span class="wbar-track">${fill}</span>
      <span class="wbar-val">${val}</span>
      <span class="wbar-day">${DAY_SHORT[x.date.getDay()]}</span>
    </button>`;
  }).join('');
}

$('#week-bars').addEventListener('click', e => {
  const bar = e.target.closest('.wbar');
  if (!bar || bar.disabled) return;
  ui.day = fromKey(bar.dataset.key);
  go('ngay');
});

$('#week-prev').addEventListener('click', () => { ui.week = addDays(ui.week, -7); renderWeek(); });
$('#week-next').addEventListener('click', () => {
  if (ui.week < mondayOf(today())) { ui.week = addDays(ui.week, 7); renderWeek(); }
});

$('#week-title-btn').addEventListener('click', () => openPicker($('#week-picker'), ui.week));
$('#week-picker').addEventListener('change', e => {
  const d = pickedDate(e.target);
  if (d) { ui.week = mondayOf(d); renderWeek(); }
});

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  if (btn.dataset.action === 'to-today') { ui.day = today(); renderDay(); }
  if (btn.dataset.action === 'to-this-week') { ui.week = mondayOf(today()); renderWeek(); }
});

/* ===== Chuyển tab (theo #hash để mở thẳng được, ví dụ .../#cam-nang) ===== */
const VIEWS = ['ngay', 'tuan', 'cam-nang'];

function show(view) {
  if (!VIEWS.includes(view)) view = 'ngay';
  ui.view = view;
  for (const v of VIEWS) {
    $(`#view-${v}`).hidden = v !== view;
    const tab = $(`#tab-${v}`);
    tab.setAttribute('aria-selected', String(v === view));
    tab.tabIndex = v === view ? 0 : -1;
  }
  if (view === 'ngay') renderDay();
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
    if (tab.dataset.view === 'ngay' && ui.view === 'ngay') ui.day = today();
    go(tab.dataset.view);
  });
});

$('.tabs').addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  e.preventDefault();
  const step = e.key === 'ArrowRight' ? 1 : VIEWS.length - 1;
  const next = VIEWS[(VIEWS.indexOf(ui.view) + step) % VIEWS.length];
  go(next);
  $(`#tab-${next}`).focus();
});

/* Để app mở qua đêm: sang ngày mới thì tự nhảy về hôm nay. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const tKey = keyOf(today());
  if (tKey === ui.todayKey) return;
  const prevToday = fromKey(ui.todayKey);
  if (keyOf(ui.day) === ui.todayKey) ui.day = today();
  if (keyOf(ui.week) === keyOf(mondayOf(prevToday))) ui.week = mondayOf(today());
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
  setStatus(`Đã tải bản sao lưu (${Object.keys(data.days).length} ngày đã chấm).`);
});

$('#import-btn').addEventListener('click', () => $('#import-file').click());

$('#import-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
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
