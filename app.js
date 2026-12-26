import { STORE_KEY, BACKUP_KEY, KEY_RE, freshData, parseData, backupReminder } from './data.js';

/* ===== Tiện ích ===== */
const $ = sel => document.querySelector(sel);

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

const dayName = key => { const d = fromKey(key); return `${DAY_NAMES[d.getDay()]} ${shortDate(d)}`; };

/* ===== Thông báo: nổi ở cuối màn hình, thấy được ở mọi tab ===== */
const toastEl = $('#toast');
const toastMsg = $('#status');
const toastBtn = $('#toast-btn');
let toastTimer = 0;
let toastMs = 0;
// Nút trên thông báo { label, run, key? } (Hoàn tác, Sao lưu, Tải lại), chỉ có khi nút đang hiện.
// key: ngày mà nút Hoàn tác sẽ sửa.
let toastAction = null;

function notify(msg, { ms = 5000, action = null } = {}) {
  clearTimeout(toastTimer);
  toastAction = action;
  toastBtn.hidden = !action;
  if (action) toastBtn.textContent = action.label;
  toastMsg.textContent = msg;
  toastEl.classList.add('is-shown');
  toastMs = ms;
  toastTimer = setTimeout(hideToast, ms);
}

function hideToast() {
  clearTimeout(toastTimer);
  toastAction = null;
  toastBtn.hidden = true;
  toastMsg.textContent = '';
  toastEl.classList.remove('is-shown');
}

/* Không tự ẩn khi đang trỏ hoặc focus vào thông báo, để kịp bấm nút. */
const holdToast = () => clearTimeout(toastTimer);
const releaseToast = () => {
  clearTimeout(toastTimer);
  if (toastEl.classList.contains('is-shown')) toastTimer = setTimeout(hideToast, toastMs);
};
toastEl.addEventListener('pointerenter', holdToast);
toastEl.addEventListener('pointerleave', releaseToast);
toastEl.addEventListener('focusin', holdToast);
toastEl.addEventListener('focusout', releaseToast);

toastBtn.addEventListener('click', () => {
  const action = toastAction;
  hideToast();
  if (action) action.run();
});

/* ===== Dữ liệu (cấu trúc và cách kiểm tra: xem data.js) ===== */
const NEWER_MSG = 'Dữ liệu trên máy do phiên bản mới hơn của app lưu. Hãy mở app khi có mạng để cập nhật. Tạm thời app không lưu gì để khỏi ghi đè.';

/* blocked: dữ liệu đã lưu do bản app mới hơn ghi. Khi đó không chấm, không lưu, không khôi phục;
   chỉ cho tải bản sao lưu nguyên văn (storedRaw). */
let blocked = false;
let storedRaw = null;

function loadData() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
  } catch (_) {
    notify('Trình duyệt đang chặn bộ nhớ (ví dụ chế độ ẩn danh). Dữ liệu sẽ mất khi đóng trang.', { ms: 10000 });
    return freshData();
  }
  if (raw === null) return freshData();
  let parsed = { status: 'invalid' };
  try { parsed = parseData(JSON.parse(raw)); } catch (_) { /* xử lý bên dưới */ }
  if (parsed.status === 'ok') return parsed.data;
  if (parsed.status === 'newer') {
    blocked = true;
    storedRaw = raw;
    notify(NEWER_MSG, { ms: 15000 });
    return freshData();
  }
  // Dữ liệu bị hỏng: cất riêng một bản thay vì ghi đè mất.
  try { localStorage.setItem(`${STORE_KEY}:hong-${Date.now()}`, raw); } catch (_) { /* hết chỗ thì thôi */ }
  notify('Dữ liệu cũ bị lỗi nên đã bắt đầu lại. Bản lỗi vẫn được cất riêng trong trình duyệt.', { ms: 10000 });
  return freshData();
}

/* Trả về true nếu đã lưu. */
function save() {
  if (blocked) { notify(NEWER_MSG, { ms: 8000 }); return false; }
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    return true;
  } catch (_) {
    notify('Không lưu được. Trình duyệt đang chặn bộ nhớ (ví dụ chế độ ẩn danh), dữ liệu sẽ mất khi đóng trang.', { ms: 10000 });
    return false;
  }
}

let data = loadData();

function setRating(key, n) {
  if (n) data.days[key] = n;
  else delete data.days[key];
}

const LABELS = ['', 'Ngày tệ', 'Chưa tốt', 'Tạm ổn', 'Tốt', 'Tuyệt vời'];
const WEEK_LABELS = ['', 'Tuần tệ', 'Chưa tốt', 'Tạm ổn', 'Tốt', 'Tuyệt vời'];

function weekStats(monday) {
  const tKey = keyOf(today());
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const key = keyOf(date);
    days.push({ date, key, future: key > tKey, score: data.days[key] || 0 });
  }
  // Chỉ tính ngày đã qua (phòng khi đồng hồ máy bị chỉnh lùi hoặc khôi phục bản sao lưu).
  const rated = days.filter(d => d.score && !d.future);
  const avg = rated.length ? rated.reduce((s, d) => s + d.score, 0) / rated.length : 0;
  return { days, rated: rated.length, elapsed: days.filter(d => !d.future).length, avg };
}

/* ===== Trạng thái giao diện ===== */
const ui = {
  view: 'tuan',
  week: mondayOf(today()),
  todayKey: keyOf(today()),
};

/* ===== Bảng tuần: mỗi ngày là một thanh, chạm hoặc kéo để chấm ===== */
const tracksEl = $('#tracks');

/* Vẽ lại một ngày sau khi đổi điểm (không dựng lại cả bảng, để giữ focus khi dùng bàn phím). */
function paintDay(key) {
  const n = data.days[key] || 0;
  const track = tracksEl.querySelector(`.track[data-key="${key}"]`);
  if (!track) return;
  track.querySelector('.fill').style.height = `${n * 20}%`;
  track.classList.toggle('is-empty', !n);
  track.setAttribute('aria-valuenow', String(n));
  track.setAttribute('aria-valuetext', n ? `${n} điểm, ${LABELS[n]}` : 'chưa chấm');
  $(`#labels .lab[data-key="${key}"] .lab-val`).textContent = n || '–';
}

function renderSummary() {
  const ws = weekStats(ui.week);
  $('#week-verdict').textContent = ws.rated ? WEEK_LABELS[Math.round(ws.avg)] : 'Chưa chấm ngày nào';
  $('#week-verdict').classList.toggle('is-none', !ws.rated);
  $('#week-avg').textContent = ws.rated ? fmt1(ws.avg) : '';
  $('#week-count').textContent = ws.rated
    ? `Trung bình ${fmt1(ws.avg)} trên 5 điểm, đã chấm ${ws.rated}/${ws.elapsed} ngày`
    : 'Chạm hoặc kéo thanh của từng ngày để chấm';
  renderTrend();
}

/* ===== 8 tuần gần nhất: mỗi cột là điểm trung bình một tuần, chạm để xem tuần đó ===== */
const TREND_WEEKS = 8;
const trendEl = $('#trend');

function renderTrend() {
  const thisMon = mondayOf(today());
  const viewedAgo = Math.round(daysBetween(ui.week, thisMon) / 7);
  // Thường là 8 tuần tới tuần này; đang xem tuần cũ hơn thì dời khung để vẫn thấy tuần đó.
  const end = viewedAgo < TREND_WEEKS ? thisMon : ui.week;
  const viewedKey = keyOf(ui.week);
  const weeks = Array.from({ length: TREND_WEEKS }, (_, i) => {
    const mon = addDays(end, -7 * (TREND_WEEKS - 1 - i));
    return { mon, key: keyOf(mon), ws: weekStats(mon) };
  });

  trendEl.innerHTML = weeks.map(({ mon, key, ws }) => {
    const sel = key === viewedKey;
    const range = `${shortDate(mon)} – ${shortDate(addDays(mon, 6))}`;
    const val = ws.rated ? `trung bình ${fmt1(ws.avg)} điểm` : 'chưa chấm';
    // Chỉ ghi số cho tuần đang xem; các tuần khác đọc theo chiều cao cột, số có trong title/aria-label.
    return `<button class="tcol${sel ? ' is-selected' : ''}" type="button" data-week="${key}"
      aria-label="Tuần ${range}: ${val}"${sel ? ' aria-current="true"' : ''} title="${range}: ${val}">
      <span class="tplot">${ws.rated ? `<span class="tbar"></span>${sel ? `<span class="tval">${fmt1(ws.avg)}</span>` : ''}` : ''}</span>
      <span class="tlab">${mon.getDate()}/${mon.getMonth() + 1}</span>
    </button>`;
  }).join('');

  // Chiều cao đặt qua CSSOM (CSP không cho thuộc tính style trong HTML).
  trendEl.querySelectorAll('.tcol').forEach((col, i) => {
    col.style.setProperty('--f', String(weeks[i].ws.avg / 5));
  });
}

trendEl.addEventListener('click', e => {
  const col = e.target.closest('[data-week]');
  if (!col) return;
  ui.week = fromKey(col.dataset.week);
  renderWeek();
  // Cột vừa bấm bị dựng lại; trả focus về cột đang xem để người dùng bàn phím không bị mất chỗ.
  trendEl.querySelector('.is-selected')?.focus();
});

/* ===== Nhãn điểm nổi phía trên ngón tay khi chạm/kéo (ngón tay che mất phần vàng) ===== */
const boardEl = $('.board');
const bubble = $('#bubble');

function showBubble(track, n) {
  bubble.textContent = n ? `${n} · ${LABELS[n]}` : 'Xóa điểm';
  bubble.hidden = false;
  const b = boardEl.getBoundingClientRect();
  const t = track.getBoundingClientRect();
  const half = bubble.offsetWidth / 2;
  // Giữ nhãn trong màn hình ở cột đầu và cột cuối.
  const x = Math.min(Math.max(t.left - b.left + t.width / 2, half - 12), b.width - half + 12);
  bubble.style.left = `${x}px`;
  bubble.style.top = `${t.bottom - b.top - (t.height * n) / 5}px`;
}

const hideBubble = () => { bubble.hidden = true; };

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
      aria-orientation="vertical" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0"><span class="fill"></span></div>`;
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
  // Chỉ nhận chuột trái, ngón tay, bút. Chuột phải (kể cả Ctrl+bấm trên Mac) không chấm.
  if (!track || drag || e.button !== 0 || e.ctrlKey) return;
  e.preventDefault();
  if (blocked) { notify(NEWER_MSG, { ms: 8000 }); return; }
  track.setPointerCapture(e.pointerId);
  const key = track.dataset.key;
  drag = { track, key, id: e.pointerId, start: data.days[key] || 0 };
  track.classList.add('is-dragging');
  const n = levelAt(track, e.clientY);
  setRating(key, n);
  paintDay(key);
  renderSummary();
  showBubble(track, n);
});

tracksEl.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const n = levelAt(drag.track, e.clientY);
  if (n !== (data.days[drag.key] || 0)) {
    setRating(drag.key, n);
    paintDay(drag.key);
    renderSummary();
    showBubble(drag.track, n);
  }
});

function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const { track, key, start } = drag;
  drag = null;
  track.classList.remove('is-dragging');
  hideBubble();
  if (cancelled) setRating(key, start);
  const end = data.days[key] || 0;
  if (end !== start && save()) offerUndo(key, start, end);
  paintDay(key);
  renderSummary();
}

tracksEl.addEventListener('pointerup', e => endDrag(e, false));
tracksEl.addEventListener('pointercancel', e => endDrag(e, true));

tracksEl.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return; // để yên phím tắt của trình duyệt, ví dụ Alt+← là Quay lại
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
  if (blocked) { notify(NEWER_MSG, { ms: 8000 }); return; }
  if (n === cur) return;
  setRating(key, n);
  save();
  // Sửa bằng phím thì đã thấy rõ và sửa lại được ngay, không cần Hoàn tác. Bỏ nút Hoàn tác cũ
  // của ngày này để nó không đưa về một điểm đã lỗi thời.
  if (toastAction && toastAction.key === key) hideToast();
  paintDay(key);
  renderSummary();
});

/* ===== Hoàn tác lần chạm/kéo gần nhất (trên điện thoại rất dễ chạm nhầm) =====
   Chỉ lùi đúng một lần chạm/kéo: chấm 4 rồi lỡ chạm thành 1 thì Hoàn tác về 4, không về chưa chấm. */
function offerUndo(key, from, to) {
  const name = dayName(key);
  const msg = !from ? `Đã chấm ${name}: ${to} điểm.`
    : !to ? `Đã xóa điểm ${name}.`
    : `${name}: ${from} → ${to} điểm.`;
  notify(msg, { ms: 8000, action: { label: 'Hoàn tác', key, run: () => undoChange(key, from) } });
}

function undoChange(key, from) {
  if (blocked) return;
  setRating(key, from);
  const saved = save();
  paintDay(key);
  renderSummary();
  if (saved) notify(`Đã hoàn tác: ${dayName(key)} ${from ? `về ${from} điểm` : 'về chưa chấm'}.`);
}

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

/* ===== Bảng (i): <dialog> mở bằng showModal(), trượt lên từ cạnh dưới =====
   Trình duyệt tự lo nền tối, phím Esc, giữ focus bên trong và trả focus về nút (i) khi đóng. */
const infoBtn = $('#info-btn');
const info = $('#info');

function setInfo(open) {
  if (open && !info.open) { renderBackupWhen(); info.showModal(); }
  else if (!open && info.open) info.close();
}

infoBtn.addEventListener('click', () => setInfo(true));
$('#info-close').addEventListener('click', () => setInfo(false));
// Chạm vào nền tối bên ngoài: sự kiện rơi vào chính <dialog> (nội dung nằm trong .sheet-body).
info.addEventListener('click', e => { if (e.target === info) setInfo(false); });

// Đã mở từ màn hình chính thì không cần nhắc thêm vào màn hình chính.
const standalone = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
$('#home-hint').hidden = standalone;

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
function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari có thể hỏi trước khi tải; thu hồi URL sớm quá thì tệp hỏng.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* Lần sao lưu gần nhất trên máy này, để nhắc khi đã lâu (xem backupReminder trong data.js). */
function readBackupRec() {
  try { return JSON.parse(localStorage.getItem(BACKUP_KEY)) || {}; } catch (_) { return {}; }
}

function writeBackupRec(patch) {
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ ...readBackupRec(), ...patch })); } catch (_) { /* bộ nhớ bị chặn thì thôi */ }
}

function markBackedUp() {
  if (!blocked) writeBackupRec({ luc: Date.now(), soNgay: Object.keys(data.days).length });
}

function renderBackupWhen() {
  const { luc } = readBackupRec();
  $('#backup-when').textContent = Number.isFinite(luc) && luc > 0
    ? `Sao lưu gần nhất trên máy này: ${shortDate(new Date(luc))}.`
    : 'Chưa sao lưu lần nào trên máy này.';
}

/* Trên điện thoại: mở bảng Chia sẻ để chọn "Lưu vào Tệp" (app ở màn hình chính của iPhone
   tải tệp không ổn định). Trên máy tính, hoặc khi máy không chia sẻ được tệp: tải xuống như thường.
   Phải gọi trong lúc người dùng vừa bấm (nút trong ô (i) hoặc nút Sao lưu trên thông báo),
   vì trình duyệt chỉ cho mở bảng Chia sẻ khi đó. */
async function exportBackup() {
  setInfo(false);
  const text = blocked ? storedRaw : JSON.stringify(data, null, 1);
  const file = new File([text], `giam-mo-bung-${keyOf(today())}.json`, { type: 'application/json' });
  const what = blocked ? 'bản sao lưu' : `bản sao lưu (${Object.keys(data.days).length} ngày đã chấm)`;

  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      markBackedUp();
      notify(`Đã xuất ${what}.`);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') { notify('Đã hủy, chưa sao lưu.'); return; }
      // Lỗi khác: thử tải xuống bên dưới.
    }
  }
  downloadFile(file);
  markBackedUp();
  notify(`Đã tạo ${what}. Hãy kiểm tra trong mục Tải về.`, { ms: 8000 });
}

$('#export-btn').addEventListener('click', exportBackup);

/* Mở app mà đã lâu chưa sao lưu thì nhắc, kèm nút Sao lưu. Không nhắc đè lên thông báo lỗi lúc mở. */
function remindBackup() {
  if (blocked || toastEl.classList.contains('is-shown')) return;
  const due = backupReminder(readBackupRec(), Object.keys(data.days).length, Date.now());
  if (!due) return;
  writeBackupRec({ nhac: Date.now() });
  notify(due === 'never' ? 'Bạn chưa sao lưu dữ liệu lần nào.' : 'Đã hơn 30 ngày chưa sao lưu dữ liệu.',
    { ms: 10000, action: { label: 'Sao lưu', run: exportBackup } });
}

$('#import-btn').addEventListener('click', () => $('#import-file').click());

$('#import-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  setInfo(false);
  if (blocked) { notify(NEWER_MSG, { ms: 8000 }); return; }
  let parsed = { status: 'invalid' };
  try { parsed = parseData(JSON.parse(await file.text())); } catch (_) { /* báo lỗi bên dưới */ }
  if (parsed.status === 'newer') {
    notify('Tệp này do phiên bản mới hơn của app tạo. Hãy mở lại app khi có mạng để cập nhật, sau đó khôi phục lại.', { ms: 10000 });
    return;
  }
  if (parsed.status !== 'ok') {
    notify('Không đọc được tệp này. Hãy chọn tệp .json đã tạo bằng nút “Tải bản sao lưu”.', { ms: 8000 });
    return;
  }
  const n = Object.keys(parsed.data.days).length;
  if (!window.confirm(`Thay toàn bộ dữ liệu hiện tại bằng bản sao lưu này (${n} ngày đã chấm)?`)) return;
  data = parsed.data;
  const saved = save();
  show(ui.view);
  if (saved) notify(`Đã khôi phục ${n} ngày từ bản sao lưu.`);
});

/* ===== Chạy không cần mạng (service worker, xem sw.js) =====
   Mở app là thấy ngay bản đã lưu trên máy; bản mới (nếu có) được tải ở nền rồi báo để Tải lại. */
function startOffline() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data === 'updated') {
      notify('Đã có bản mới của app.', { ms: 15000, action: { label: 'Tải lại', run: () => location.reload() } });
    }
  });
  navigator.serviceWorker.register('sw.js').catch(() => { /* không đăng ký được thì vẫn chạy như trang web thường */ });

  // App trên iPhone thường được mở lại từ trạng thái treo chứ không tải lại trang,
  // nên khi app hiện lên sau hơn một giờ thì nhờ service worker kiểm tra bản mới.
  let lastCheck = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - lastCheck < 3600000) return;
    lastCheck = Date.now();
    navigator.serviceWorker.controller?.postMessage('check');
  });
}

/* App ở màn hình chính: xin trình duyệt giữ dữ liệu lâu dài, không tự xóa khi máy thiếu chỗ.
   Chỉ xin khi đã cài, vì trên máy tính một số trình duyệt (Firefox) sẽ hiện hộp thoại hỏi. */
if (standalone && navigator.storage && navigator.storage.persist) {
  navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {});
}

/* ===== Khởi động ===== */
show(location.hash.slice(1));
remindBackup();
startOffline();
