"use client";

import { CheckCircle, Download, FileText, XCircle } from "lucide-react";
import type { AdminDocument } from "@/services/admin-employees.service";
import type { EmployeeUiStyle } from "../types";

const DOC_LABELS: Record<string, string> = { ktp: "KTP", ijazah: "Ijazah", npwp: "NPWP", other: "Lainnya" };

interface AdminDocumentsPageProps {
  documents: AdminDocument[];
  loading: boolean;
  saving: boolean;
  filter: "all" | "pending" | "verified" | "rejected";
  onFilterChange: (f: "all" | "pending" | "verified" | "rejected") => void;
  onVerify: (id: number, status: "verified" | "rejected", notes?: string) => Promise<void>;
  onDownload: (id: number) => void;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function AdminDocumentsPage({
  documents,
  loading,
  saving,
  filter,
  onFilterChange,
  onVerify,
  onDownload,
  ui,
  noticeBanner,
}: AdminDocumentsPageProps) {
  const { txt, sub, dim, glass } = ui;

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "verified", "rejected"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onFilterChange(f)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold capitalize"
              style={{
                background: filter === f ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "rgba(148,163,184,0.1)",
                color: filter === f ? "#fff" : sub,
              }}
            >
              {f === "all" ? "Semua" : f === "pending" ? "Menunggu" : f === "verified" ? "Terverifikasi" : "Ditolak"}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : documents.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Tidak ada dokumen</p>
        ) : (
          documents.map((doc) => (
            <div key={doc.id} className="rounded-2xl p-4" style={glass}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(99,102,241,0.1)" }}>
                  <FileText className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate" style={{ color: txt }}>{doc.fileName}</p>
                  <p className="text-xs" style={{ color: dim }}>{DOC_LABELS[doc.docType] ?? doc.docType}</p>
                  <p className="text-xs mt-0.5" style={{ color: sub }}>{doc.employeeName} · {doc.employeeId}</p>
                </div>
                <button type="button" onClick={() => onDownload(doc.id)} className="w-8 h-8 flex items-center justify-center rounded-lg flex-shrink-0" style={glass}>
                  <Download className="w-3.5 h-3.5 text-indigo-400" />
                </button>
              </div>
              {doc.status === "pending" && (
                <div className="flex gap-2 mt-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void onVerify(doc.id, "verified")}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1 disabled:opacity-50"
                    style={{ background: "#10b981" }}
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Verifikasi
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const notes = window.prompt("Alasan penolakan (opsional)") ?? undefined;
                      void onVerify(doc.id, "rejected", notes);
                    }}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1 disabled:opacity-50"
                    style={{ background: "#ef4444" }}
                  >
                    <XCircle className="w-3.5 h-3.5" /> Tolak
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
