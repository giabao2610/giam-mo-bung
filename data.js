/* ===== Dữ liệu =====
   { version: 1, days: { "2026-12-06": 4 } }: điểm bạn tự chấm cho từng ngày (1–5), ngày chưa chấm thì không có khóa.
   Lưu trong localStorage của trình duyệt. Đổi STORE_KEY là bỏ lại toàn bộ dữ liệu cũ. */
export const STORE_KEY = 'giam-mo-bung:v2';
export const DATA_VERSION = 1;
export const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

const isPlainObject = o => !!o && typeof o === 'object' && !Array.isArray(o);
export const isRating = v => Number.isInteger(v) && v >= 1 && v <= 5;

/* Khi đổi cấu trúc dữ liệu: tăng DATA_VERSION và thêm bước chuyển từ bản cũ lên, ví dụ
   MIGRATIONS[1] = d => ({ ...d, version: 2, notes: {} });
   Tệp sao lưu cũ cũng đi qua đây nên vẫn khôi phục được. */
export const MIGRATIONS = {};

export const freshData = () => ({ version: DATA_VERSION, days: {} });

/* Đọc dữ liệu từ localStorage hoặc từ tệp sao lưu (đã JSON.parse).
   - ok: hợp lệ, đã chuyển lên bản hiện tại. Giữ nguyên các trường không biết, để bản cũ của app
     (ví dụ bản còn lưu sẵn trên máy khi vừa cập nhật) không xóa mất dữ liệu do bản mới thêm vào.
   - newer: do bản app mới hơn ghi. Không được đọc hay ghi đè.
   - invalid: hỏng, hoặc không phải dữ liệu của app. */
export function parseData(d) {
  if (!isPlainObject(d)) return { status: 'invalid' };
  const version = d.version === undefined ? 1 : d.version;
  if (!Number.isInteger(version) || version < 1) return { status: 'invalid' };
  if (version > DATA_VERSION) return { status: 'newer', version };

  let out = { ...d, version };
  while (out.version < DATA_VERSION) out = MIGRATIONS[out.version](out);

  const daysOk = isPlainObject(out.days)
    && Object.entries(out.days).every(([k, v]) => KEY_RE.test(k) && isRating(v));
  return daysOk ? { status: 'ok', data: out } : { status: 'invalid' };
}

/* ===== Nhắc sao lưu =====
   localStorage[BACKUP_KEY] = { luc, soNgay, nhac }: lúc sao lưu gần nhất, số ngày đã chấm lúc đó,
   lúc nhắc gần nhất (mốc thời gian tính bằng ms). Để riêng khỏi dữ liệu điểm nên không theo vào tệp sao lưu. */
export const BACKUP_KEY = 'giam-mo-bung:sao-luu';
const DAY_MS = 86400000;

/* Có nên nhắc sao lưu không, với rated là số ngày đã chấm hiện tại:
   - 'never': chưa sao lưu lần nào mà đã chấm từ 7 ngày trở lên;
   - 'stale': lần sao lưu trước đã hơn 30 ngày và số ngày đã chấm đã khác từ đó;
   - null: không cần. Vừa nhắc trong 7 ngày qua thì cũng không nhắc lại. */
export function backupReminder(rec, rated, now) {
  const r = isPlainObject(rec) ? rec : {};
  const time = v => (Number.isFinite(v) && v > 0 ? v : 0);
  const luc = time(r.luc);
  const nhac = time(r.nhac);
  if (nhac && now >= nhac && now - nhac < 7 * DAY_MS) return null;
  if (!luc) return rated >= 7 ? 'never' : null;
  return now - luc >= 30 * DAY_MS && rated !== r.soNgay ? 'stale' : null;
}
