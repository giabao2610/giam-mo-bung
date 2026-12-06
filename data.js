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
