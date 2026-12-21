// Formatting and date helpers. All "days" are Jakarta (WIB) days, whatever the server time zone is.
const TZ = "Asia/Jakarta";
const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function formatRupiah(value) {
  return "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(value ?? 0));
}

export function formatRupiahShort(value) {
  const v = Math.round(value ?? 0);
  if (v >= 1_000_000) {
    return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(v / 1_000_000)} jt`;
  }
  return formatRupiah(v);
}

export function formatNumber(value, maxDigits = 2) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: maxDigits }).format(value ?? 0);
}

export function formatDate(date) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone: TZ }).format(date);
}

// "2026-11-25" for a Date
export function dateKey(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(date);
}

export function todayKey() {
  return dateKey(new Date());
}

export function isDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00+07:00`);
  return !Number.isNaN(date.getTime()) && dateKey(date) === value;
}

export function startOfDay(key) {
  return new Date(`${key}T00:00:00+07:00`);
}

export function endOfDay(key) {
  return new Date(`${key}T23:59:59.999+07:00`);
}

// Stored at noon WIB so the day never shifts when converted to UTC.
export function dateFromKey(key) {
  return new Date(`${key}T12:00:00+07:00`);
}

export function addDaysKey(key, days) {
  const date = dateFromKey(key);
  date.setUTCDate(date.getUTCDate() + days);
  return dateKey(date);
}

export function dayLabel(key) {
  return DAY_LABELS[dateFromKey(key).getUTCDay()];
}

export function initials(name) {
  return String(name ?? "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
