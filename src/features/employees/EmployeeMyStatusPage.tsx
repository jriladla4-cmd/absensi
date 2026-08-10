"use client";

import { Calendar, FileText, Shield } from "lucide-react";
import type { PublicUser } from "@/types/user";
import type { EmployeeUiStyle } from "./types";
import { EMPLOYMENT_STATUS_COLORS, EMPLOYMENT_STATUS_LABELS } from "./constants";

interface EmployeeMyStatusPageProps {
  user: PublicUser;
  onOpenRequests: () => void;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function EmployeeMyStatusPage({
  user,
  onOpenRequests,
  ui,
  noticeBanner,
}: EmployeeMyStatusPageProps) {
  const { txt, sub, dim, glass } = ui;
  const empStatus = user.employmentStatus ?? "active";
  const isActive = empStatus === "active";
  const statusColor = EMPLOYMENT_STATUS_COLORS[empStatus];
  const statusLabel = EMPLOYMENT_STATUS_LABELS[empStatus];

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <div
          className="rounded-2xl p-5 text-center"
          style={{
            ...glass,
            background: isActive ? "rgba(16,185,129,0.1)" : `${statusColor}18`,
          }}
        >
          <Shield className="w-10 h-10 mx-auto mb-2" style={{ color: statusColor }} />
          <p className="text-lg font-black" style={{ color: statusColor }}>
            {statusLabel}
          </p>
          <p className="text-xs mt-1" style={{ color: sub }}>
            Status kepegawaian Anda saat ini
          </p>
        </div>

        <div className="rounded-2xl overflow-hidden" style={glass}>
          {[
            { Icon: Calendar, label: "Tanggal Bergabung", value: user.joinDate ?? "—" },
            { Icon: FileText, label: "ID Karyawan", value: user.employeeId },
            { Icon: Shield, label: "Role", value: user.role === "admin" ? "Admin" : "Karyawan" },
          ].map(({ Icon, label, value }, i, arr) => (
            <div
              key={label}
              className="flex items-center gap-4 px-4 py-3.5"
              style={i < arr.length - 1 ? { borderBottom: `1px solid rgba(99,102,241,0.08)` } : {}}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-indigo-400" style={{ background: "rgba(99,102,241,0.1)" }}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs" style={{ color: dim }}>{label}</p>
                <p className="text-sm font-bold capitalize" style={{ color: txt }}>{value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl p-4" style={glass}>
          <p className="text-sm font-bold" style={{ color: txt }}>Ajukan Perubahan Status</p>
          <p className="text-xs mt-1 mb-3" style={{ color: sub }}>
            Untuk cuti, izin, sakit, atau perubahan status lainnya, ajukan melalui menu Permohonan. Admin akan meninjau pengajuan Anda.
          </p>
          <button
            type="button"
            onClick={onOpenRequests}
            className="w-full py-3 rounded-xl text-sm font-bold text-white hover:opacity-90"
            style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
          >
            Buka Permohonan
          </button>
        </div>
      </div>
    </>
  );
}
