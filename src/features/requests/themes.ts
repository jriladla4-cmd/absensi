import type { RequestKind } from "./types";

export interface RequestTheme {
  title: string;
  subtitle: string;
  emoji: string;
  gradient: string;
  heroText: string;
  fabLabel: string;
  fabGradient: string;
  fabShadow: string;
  accent: string;
  accentBg: string;
  accentLight: string;
  formTitle: string;
  hint: string;
  requiresAttachment: boolean;
  attachmentLabel: string;
  showBalance: boolean;
  balanceTotal?: number;
  balanceLabel?: string;
  /** Kartu hero: stats = total/selesai/ditolak/menunggu, balance = sisa jatah, simple = total saja */
  heroMode: "stats" | "balance" | "simple";
  emptyTitle: string;
  emptyHint: string;
  extraField?: { key: string; label: string; placeholder: string };
}

export const REQUEST_THEMES: Record<RequestKind, RequestTheme> = {
  Izin: {
    title: "Izin",
    subtitle: "Keperluan pribadi di luar jam kerja",
    emoji: "📋",
    gradient: "linear-gradient(135deg,#312e81,#4338ca,#6366f1)",
    heroText: "Pengajuan izin tidak masuk kerja",
    fabLabel: "Ajukan Izin",
    fabGradient: "linear-gradient(135deg,#4338ca,#6d28d9)",
    fabShadow: "0 8px 32px rgba(99,102,241,0.45)",
    accent: "#6366f1",
    accentBg: "rgba(99,102,241,0.15)",
    accentLight: "#a5b4fc",
    formTitle: "Ajukan Izin",
    hint: "Izin keperluan pribadi — pastikan atasan mendapat informasi sebelumnya",
    requiresAttachment: false,
    attachmentLabel: "lampiran.pdf",
    showBalance: false,
    heroMode: "stats",
    emptyTitle: "Belum ada pengajuan izin",
    emptyHint: "Ajukan izin baru dengan tombol di atas",
  },
  Sakit: {
    title: "Sakit",
    subtitle: "Istirahat karena kondisi kesehatan",
    emoji: "🏥",
    gradient: "linear-gradient(135deg,#7f1d1d,#dc2626,#f43f5e)",
    heroText: "Cuti sakit dengan surat dokter",
    fabLabel: "Ajukan Sakit",
    fabGradient: "linear-gradient(135deg,#dc2626,#ef4444)",
    fabShadow: "0 8px 32px rgba(239,68,68,0.45)",
    accent: "#ef4444",
    accentBg: "rgba(239,68,68,0.15)",
    accentLight: "#fca5a5",
    formTitle: "Ajukan Sakit",
    hint: "Wajib melampirkan surat keterangan dokter untuk izin sakit",
    requiresAttachment: true,
    attachmentLabel: "surat_dokter.pdf",
    showBalance: false,
    heroMode: "stats",
    emptyTitle: "Belum ada pengajuan sakit",
    emptyHint: "Ajukan cuti sakit beserta surat dokter",
  },
  Cuti: {
    title: "Cuti",
    subtitle: "Liburan & istirahat tahunan",
    emoji: "🌴",
    gradient: "linear-gradient(135deg,#064e3b,#065f46,#10b981)",
    heroText: "Cuti tahunan karyawan",
    fabLabel: "Ajukan Cuti",
    fabGradient: "linear-gradient(135deg,#065f46,#059669)",
    fabShadow: "0 8px 32px rgba(16,185,129,0.45)",
    accent: "#10b981",
    accentBg: "rgba(16,185,129,0.15)",
    accentLight: "#6ee7b7",
    formTitle: "Ajukan Cuti",
    hint: "Cuti tahunan — sisa jatah 12 hari per tahun",
    requiresAttachment: false,
    attachmentLabel: "lampiran.pdf",
    showBalance: true,
    balanceTotal: 12,
    balanceLabel: "Sisa cuti tahunan",
    heroMode: "balance",
    emptyTitle: "Belum ada pengajuan cuti",
    emptyHint: "Rencanakan cuti liburan Anda",
  },
  WFH: {
    title: "Work From Home",
    subtitle: "Bekerja dari rumah",
    emoji: "🏠",
    gradient: "linear-gradient(135deg,#4c1d95,#7c3aed,#a78bfa)",
    heroText: "Remote work dari lokasi rumah",
    fabLabel: "Ajukan WFH",
    fabGradient: "linear-gradient(135deg,#7c3aed,#8b5cf6)",
    fabShadow: "0 8px 32px rgba(139,92,246,0.45)",
    accent: "#8b5cf6",
    accentBg: "rgba(139,92,246,0.15)",
    accentLight: "#c4b5fd",
    formTitle: "Ajukan WFH",
    hint: "Pastikan pekerjaan dapat diselesaikan dari rumah",
    requiresAttachment: false,
    attachmentLabel: "lampiran.pdf",
    showBalance: false,
    heroMode: "stats",
    emptyTitle: "Belum ada pengajuan WFH",
    emptyHint: "Ajukan hari kerja dari rumah",
  },
  Dinas: {
    title: "Dinas Luar",
    subtitle: "Perjalanan dinas & tugas luar kota",
    emoji: "✈️",
    gradient: "linear-gradient(135deg,#78350f,#b45309,#f59e0b)",
    heroText: "Perjalanan dinas resmi perusahaan",
    fabLabel: "Ajukan Dinas",
    fabGradient: "linear-gradient(135deg,#d97706,#f59e0b)",
    fabShadow: "0 8px 32px rgba(245,158,11,0.45)",
    accent: "#f59e0b",
    accentBg: "rgba(245,158,11,0.15)",
    accentLight: "#fcd34d",
    formTitle: "Ajukan Dinas Luar",
    hint: "Lampirkan undangan atau surat tugas dinas jika ada",
    requiresAttachment: true,
    attachmentLabel: "surat_tugas.pdf",
    showBalance: false,
    heroMode: "stats",
    emptyTitle: "Belum ada pengajuan dinas",
    emptyHint: "Ajukan perjalanan dinas luar kota",
    extraField: {
      key: "destination",
      label: "Tujuan / Lokasi Dinas",
      placeholder: "Contoh: Jakarta, Surabaya...",
    },
  },
};
