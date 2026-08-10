import type { LeaveType } from "@/types/leave";

export const LEAVE_TYPE_TO_API: Record<LeaveType, string> = {
  Sakit: "sakit",
  Izin: "izin",
  Cuti: "cuti",
  WFH: "wfh",
  Dinas: "dinas",
  "Izin Mendadak": "izin",
  "Cuti Khusus": "cuti",
};

export const leaveTypes: { type: LeaveType; emoji: string; color: string; bg: string }[] = [
  { type: "Sakit",        emoji: "🏥", color: "#ef4444", bg: "rgba(239,68,68,0.15)" },
  { type: "Izin",         emoji: "📋", color: "#6366f1", bg: "rgba(99,102,241,0.15)" },
  { type: "Cuti",         emoji: "🌴", color: "#10b981", bg: "rgba(16,185,129,0.15)" },
  { type: "WFH",          emoji: "🏠", color: "#8b5cf6", bg: "rgba(139,92,246,0.15)" },
  { type: "Dinas",        emoji: "✈️", color: "#f59e0b", bg: "rgba(245,158,11,0.15)" },
  { type: "Izin Mendadak",emoji: "⚡", color: "#ec4899", bg: "rgba(236,72,153,0.15)" },
  { type: "Cuti Khusus",  emoji: "⭐", color: "#06b6d4", bg: "rgba(6,182,212,0.15)" },
];

export const leaveCfgMap = Object.fromEntries(leaveTypes.map(t => [t.type, t])) as Record<LeaveType, typeof leaveTypes[0]>;

export const leaveStatusCfg = {
  draft:    { label: "Draft",     color: "#94a3b8", bg: "rgba(148,163,184,0.12)" },
  pending:  { label: "Menunggu",  color: "#f59e0b", bg: "rgba(245,158,11,0.15)"  },
  approved: { label: "Disetujui", color: "#10b981", bg: "rgba(16,185,129,0.15)"  },
  rejected: { label: "Ditolak",   color: "#ef4444", bg: "rgba(239,68,68,0.15)"   },
};
