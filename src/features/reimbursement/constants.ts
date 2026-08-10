export const reimStatusCfg = {
  "draft":       { label: "Draft",    color: "#6366f1", bg: "rgba(99,102,241,0.15)"  },
  "in-progress": { label: "Diproses", color: "#f59e0b", bg: "rgba(245,158,11,0.15)"  },
  "done":        { label: "Selesai",  color: "#10b981", bg: "rgba(16,185,129,0.15)"  },
};

export const fmtRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
