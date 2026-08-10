"use client";

import { Building2, Mail, Phone, Search, User } from "lucide-react";
import type { DirectoryEmployee } from "@/services/employees.service";
import type { EmployeeUiStyle } from "./types";

interface EmployeeDirectoryPageProps {
  employees: DirectoryEmployee[];
  searchQ: string;
  onSearchChange: (q: string) => void;
  loading: boolean;
  currentUserId?: number;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function EmployeeDirectoryPage({
  employees,
  searchQ,
  onSearchChange,
  loading,
  ui,
  noticeBanner,
}: EmployeeDirectoryPageProps) {
  const { txt, sub, dim, glass, rowDivider } = ui;

  const visible = employees.filter((e) => {
    if (!searchQ.trim()) return true;
    const q = searchQ.toLowerCase();
    return (
      e.fullname.toLowerCase().includes(q) ||
      e.employeeId.toLowerCase().includes(q) ||
      (e.department ?? "").toLowerCase().includes(q) ||
      (e.position ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <>
      {noticeBanner}
      <div className="px-5 mb-4">
        <p className="text-xs mb-3" style={{ color: sub }}>
          Direktori internal — nama, jabatan, dan kontak karyawan aktif
        </p>
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl" style={glass}>
          <Search className="w-4 h-4 flex-shrink-0" style={{ color: dim }} />
          <input
            type="text"
            placeholder="Cari karyawan..."
            value={searchQ}
            onChange={(e) => onSearchChange(e.target.value)}
            className="flex-1 min-w-0 bg-transparent text-sm outline-none"
            style={{ color: txt }}
          />
        </div>
      </div>
      <div className="px-5 pb-8 flex flex-col gap-2">
        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat direktori...</p>
        ) : visible.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Tidak ada karyawan ditemukan</p>
        ) : (
          visible.map((emp, i) => {
            const initials = emp.fullname.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
            return (
              <div key={emp.employeeId} className="rounded-2xl p-4" style={glass}>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold" style={{ color: txt }}>{emp.fullname}</p>
                    <p className="text-xs font-mono mt-0.5" style={{ color: dim }}>{emp.employeeId}</p>
                    <p className="text-xs mt-1" style={{ color: sub }}>
                      {emp.position ?? "—"} · {emp.department ?? "—"}
                    </p>
                    <div className="flex flex-wrap gap-3 mt-2 pt-2" style={rowDivider(false)}>
                      {emp.email && (
                        <span className="flex items-center gap-1 text-xs" style={{ color: sub }}>
                          <Mail className="w-3 h-3" /> {emp.email}
                        </span>
                      )}
                      {emp.phone && (
                        <span className="flex items-center gap-1 text-xs" style={{ color: sub }}>
                          <Phone className="w-3 h-3" /> {emp.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
