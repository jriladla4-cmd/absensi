export function toDateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatRecordDate(d: Date) {
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function shortLocation(address: string) {
  const part = address.split(",").slice(0, 2).join(",").trim();
  return part.length > 60 ? `${part.slice(0, 57)}...` : part;
}

export function checkInStatus(
  d: Date,
  opts?: { startTime?: string | null; lateToleranceMinutes?: number | null }
): "hadir" | "telat" {
  // Default matches Settings seed (Shift Reguler 08:00 + 15 menit)
  const startMins = parseTimeToMinutes(opts?.startTime) ?? 8 * 60;
  const tolerance = Math.max(0, opts?.lateToleranceMinutes ?? 15);
  const mins = d.getHours() * 60 + d.getMinutes();
  return mins <= startMins + tolerance ? "hadir" : "telat";
}

export function formatCheckIn(time: string | null) {
  return time ?? "—";
}

export function formatCheckOut(time: string | null) {
  return time ?? "Belum pulang";
}

/** Parse jam "08:30", "08.30", atau "08:30:45" → detik sejak tengah malam */
export function parseTimeToSeconds(time: string | null | undefined): number | null {
  if (!time || time === "—" || time === "Belum pulang") return null;
  const normalized = time.trim().replace(/\./g, ":");
  const match = normalized.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  const s = match[3] ? Number(match[3]) : 0;
  if ([h, m, s].some((n) => Number.isNaN(n))) return null;
  return h * 3600 + m * 60 + s;
}

export function parseTimeToMinutes(time: string | null | undefined): number | null {
  const secs = parseTimeToSeconds(time);
  if (secs == null) return null;
  return Math.floor(secs / 60);
}

export function formatWorkDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "—";
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours} jam ${mins} menit`;
  return `${mins} menit`;
}

export function calcRecordWorkSeconds(record: {
  checkIn: string | null;
  checkOut: string | null;
  workingHours?: number | null;
}): number {
  if (
    record.workingHours != null &&
    Number.isFinite(record.workingHours) &&
    record.workingHours > 0
  ) {
    return Math.round(record.workingHours * 3600);
  }
  const inSec = parseTimeToSeconds(record.checkIn);
  const outSec = parseTimeToSeconds(record.checkOut);
  if (inSec == null || outSec == null || outSec <= inSec) return 0;
  return outSec - inSec;
}

export function formatRecordDuration(record: {
  checkIn: string | null;
  checkOut: string | null;
  workingHours?: number | null;
}): string {
  return formatWorkDuration(calcRecordWorkSeconds(record));
}

export function sumWorkSeconds(
  records: { checkIn: string | null; checkOut: string | null; workingHours?: number | null }[]
): number {
  return records.reduce((sum, r) => sum + calcRecordWorkSeconds(r), 0);
}

export function formatTimeRange(checkIn: string | null, checkOut: string | null) {
  if (!checkIn) return "Tidak hadir";
  if (!checkOut) return `${checkIn} · Belum pulang`;
  return `${checkIn} → ${checkOut}`;
}

export function calcOvertimeHours(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  const mins = eh * 60 + em - (sh * 60 + sm);
  return Math.max(0, Math.round((mins / 60) * 10) / 10);
}

export function parseReqId(id: string) {
  return Number(id.replace(/^REQ-/, ""));
}

export function parseReimId(id: string) {
  return Number(id.replace(/^RMB-/, ""));
}

export function parseOvtId(id: string) {
  return Number(id.replace(/^OVT-/, ""));
}
