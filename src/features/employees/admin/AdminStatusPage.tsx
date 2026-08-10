"use client";

import { useState } from "react";
import { History, Shield } from "lucide-react";
import type { EmploymentStatus } from "@/types/user";
import type { AdminEmployeeStatus, StatusHistoryItem } from "@/services/admin-employees.service";
import { EMPLOYMENT_STATUS_COLORS, EMPLOYMENT_STATUS_LABELS } from "../constants";
import type { EmployeeUiStyle } from "../types";
import { EmployeeSelect } from "../EmployeeSelect";

const STATUSES: EmploymentStatus[] = ["active", "cuti", "resign", "phk", "probation"];

interface AdminStatusPageProps {
  employees: AdminEmployeeStatus[];
  loading: boolean;
  saving: boolean;
  history: StatusHistoryItem[];
  historyLoading: boolean;
  selectedUserId: number | null;
  onSelectUser: (userId: number) => void;
  onChangeStatus: (userId: number, status: EmploymentStatus, note?: string) => Promise<void>;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function AdminStatusPage({
  employees,
  loading,
  saving,
  history,
  historyLoading,
  selectedUserId,
  onSelectUser,
  onChangeStatus,
  ui,
  noticeBanner,
}: AdminStatusPageProps) {
  const { txt, sub, dim, divC, darkMode, glass, withAccentLeft } = ui;
  const [note, setNote] = useState("");
  const [pendingStatus, setPendingStatus] = useState<Record<number, EmploymentStatus>>({});

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <p className="text-xs px-1" style={{ color: sub }}>Kelola status kepegawaian semua karyawan</p>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : (
          employees.map((emp) => {
            const status = pendingStatus[emp.id] ?? emp.employmentStatus;
            const color = EMPLOYMENT_STATUS_COLORS[status];
            return (
              <div key={emp.id} className="rounded-2xl p-4" style={glass}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold" style={{ color: txt }}>{emp.fullname}</p>
                    <p className="text-xs font-mono" style={{ color: dim }}>{emp.employeeId}</p>
                    <p className="text-xs mt-0.5" style={{ color: sub }}>{emp.departmentName ?? "—"} · {emp.positionName ?? "—"}</p>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-lg flex-shrink-0" style={{ color, background: `${color}22` }}>
                    {EMPLOYMENT_STATUS_LABELS[status]}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <div className="flex-1 min-w-[140px]">
                    <EmployeeSelect
                      ui={ui}
                      value={status}
                      onChange={(v) => setPendingStatus((p) => ({ ...p, [emp.id]: v as EmploymentStatus }))}
                      options={STATUSES.map((s) => ({
                        value: s,
                        label: EMPLOYMENT_STATUS_LABELS[s],
                      }))}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={saving || status === emp.employmentStatus}
                    onClick={() => void onChangeStatus(emp.id, status, note || undefined).then(() => setPendingStatus((p) => { const n = { ...p }; delete n[emp.id]; return n; }))}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectUser(emp.id)}
                    className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1"
                    style={{ ...glass, color: sub }}
                  >
                    <History className="w-3.5 h-3.5" /> Riwayat
                  </button>
                </div>
              </div>
            );
          })
        )}

        {selectedUserId && (
          <div className="rounded-2xl p-4" style={withAccentLeft("#6366f1")}>
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-indigo-400" />
              <p className="text-sm font-bold" style={{ color: txt }}>Riwayat Perubahan Status</p>
            </div>
            {historyLoading ? (
              <p className="text-xs" style={{ color: sub }}>Memuat riwayat...</p>
            ) : history.length === 0 ? (
              <p className="text-xs" style={{ color: sub }}>Belum ada riwayat</p>
            ) : (
              <div className="flex flex-col gap-2">
                {history.map((h) => (
                  <div key={h.id} className="text-xs py-2" style={{ borderBottom: `1px solid rgba(99,102,241,0.08)` }}>
                    <p style={{ color: txt }}>
                      {h.oldStatus ? EMPLOYMENT_STATUS_LABELS[h.oldStatus as EmploymentStatus] ?? h.oldStatus : "—"}
                      {" → "}
                      <strong>{EMPLOYMENT_STATUS_LABELS[h.newStatus as EmploymentStatus] ?? h.newStatus}</strong>
                    </p>
                    <p style={{ color: dim }}>{new Date(h.createdAt).toLocaleString("id-ID")} · {h.changedByName ?? "Sistem"}</p>
                    {h.note && <p style={{ color: sub }}>{h.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan perubahan status (opsional)"
          className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
          style={inputStyle}
        />
      </div>
    </>
  );
}
