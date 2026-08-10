export type AttendStatus = "hadir" | "telat" | "izin" | "cuti" | "absent" | "wfh" | "pulang_cepat";

export interface AttendanceRecord {
  id: number;
  dateKey: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendStatus;
  location: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  checkInPhoto?: string | null;
  checkOutPhoto?: string | null;
  workingHours?: number | null;
  photo?: string | null;
  /** Diisi untuk admin saat list semua absensi */
  userId?: number;
  fullname?: string;
}

export type HistFilter = "daily" | "weekly" | "monthly" | "yearly";

export interface AdminAttendanceRow extends AttendanceRecord {
  fullname?: string;
}
