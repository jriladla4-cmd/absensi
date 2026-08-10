"use client";

import { AlertTriangle, Calendar, Download, FileText, Shield } from "lucide-react";
import type { EmployeeContract } from "@/services/employees.service";
import type { EmployeeUiStyle } from "./types";

const STATUS_CFG = {
  active: { label: "Aktif", color: "#10b981", bg: "rgba(16,185,129,0.12)" },
  expiring: { label: "Segera Habis", color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  expired: { label: "Kedaluwarsa", color: "#94a3b8", bg: "rgba(148,163,184,0.12)" },
} as const;

const TYPE_LABELS: Record<string, string> = {
  pkwt: "PKWT",
  pkwtt: "PKWTT",
  magang: "Magang",
  probation: "Probation",
};

interface EmployeeMyContractsPageProps {
  contracts: EmployeeContract[];
  loading: boolean;
  downloadingId: number | null;
  onDownload: (contractId: number) => void;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function EmployeeMyContractsPage({
  contracts,
  loading,
  downloadingId,
  onDownload,
  ui,
  noticeBanner,
}: EmployeeMyContractsPageProps) {
  const { txt, sub, dim, glass, rowDivider } = ui;
  const expiring = contracts.filter((c) => c.status === "expiring");

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        {expiring.length > 0 && (
          <div className="rounded-2xl p-4 flex items-start gap-3" style={{ ...glass, background: "rgba(245,158,11,0.1)" }}>
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-400">Kontrak akan segera habis</p>
              <p className="text-xs mt-1" style={{ color: sub }}>
                {expiring.length} kontrak berakhir dalam 30 hari ke depan. Hubungi HR untuk perpanjangan.
              </p>
            </div>
          </div>
        )}

        <p className="text-xs px-1" style={{ color: sub }}>
          Lihat dan unduh kontrak kerja Anda yang diunggah oleh HR
        </p>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat kontrak...</p>
        ) : contracts.length === 0 ? (
          <div className="rounded-2xl p-8 text-center" style={glass}>
            <FileText className="w-10 h-10 mx-auto mb-3 text-indigo-400 opacity-50" />
            <p className="text-sm font-bold" style={{ color: txt }}>Belum ada kontrak</p>
            <p className="text-xs mt-1" style={{ color: sub }}>
              Kontrak kerja akan muncul di sini setelah diunggah oleh admin HR
            </p>
          </div>
        ) : (
          contracts.map((contract) => {
            const cfg = STATUS_CFG[contract.status];
            return (
              <div key={contract.id} className="rounded-2xl overflow-hidden" style={glass}>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold" style={{ color: txt }}>{contract.title}</p>
                      <p className="text-xs mt-0.5" style={{ color: dim }}>
                        {TYPE_LABELS[contract.contractType] ?? contract.contractType.toUpperCase()}
                      </p>
                    </div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg flex-shrink-0"
                      style={{ color: cfg.color, background: cfg.bg }}
                    >
                      {cfg.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-4 mt-3 pt-3" style={rowDivider(false)}>
                    <span className="flex items-center gap-1.5 text-xs" style={{ color: sub }}>
                      <Calendar className="w-3.5 h-3.5" />
                      {contract.startDate} — {contract.endDate}
                    </span>
                    {contract.daysRemaining !== null && contract.status !== "expired" && (
                      <span className="flex items-center gap-1.5 text-xs" style={{ color: dim }}>
                        <Shield className="w-3.5 h-3.5" />
                        {contract.daysRemaining} hari tersisa
                      </span>
                    )}
                  </div>

                  {contract.fileName && (
                    <button
                      type="button"
                      disabled={downloadingId === contract.id}
                      onClick={() => onDownload(contract.id)}
                      className="mt-3 w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
                      style={{ background: "rgba(99,102,241,0.15)", color: "#a5b4fc" }}
                    >
                      <Download className="w-3.5 h-3.5" />
                      {downloadingId === contract.id ? "Mengunduh..." : `Unduh ${contract.fileName}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
