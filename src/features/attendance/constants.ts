export const attendStatusCfg = {
  hadir:  { color: "text-emerald-400", bg: "bg-emerald-400/20", label: "Hadir" },
  telat:  { color: "text-amber-400",   bg: "bg-amber-400/20",   label: "Telat" },
  izin:   { color: "text-blue-400",    bg: "bg-blue-400/20",    label: "Izin"  },
  cuti:   { color: "text-purple-400",  bg: "bg-purple-400/20",  label: "Cuti"  },
  absent: { color: "text-red-400",     bg: "bg-red-400/20",     label: "Absent"},
  wfh:    { color: "text-cyan-400",    bg: "bg-cyan-400/20",    label: "WFH"   },
};

export const overtimeStatusCfg = {
  pending:  { label: "Menunggu",  color: "#f59e0b", bg: "rgba(245,158,11,0.15)"  },
  approved: { label: "Disetujui", color: "#10b981", bg: "rgba(16,185,129,0.15)"  },
  rejected: { label: "Ditolak",   color: "#ef4444", bg: "rgba(239,68,68,0.15)"   },
};

export const announcementPriorityCfg = {
  normal:    { label: "Biasa",     color: "#6366f1", bg: "rgba(99,102,241,0.15)"  },
  important: { label: "Penting",   color: "#f59e0b", bg: "rgba(245,158,11,0.15)"  },
  urgent:    { label: "Mendesak",  color: "#ef4444", bg: "rgba(239,68,68,0.15)"   },
};

export const announcementStatusCfg = {
  draft:     { label: "Draft",     color: "#94a3b8", bg: "rgba(148,163,184,0.12)" },
  published: { label: "Terbit",    color: "#10b981", bg: "rgba(16,185,129,0.15)"  },
  archived:  { label: "Arsip",     color: "#64748b", bg: "rgba(100,116,139,0.12)" },
};
