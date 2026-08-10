"use client";

import { useRef, useState } from "react";
import { CheckCircle, Clock, Download, FileText, Upload, XCircle } from "lucide-react";
import type { EmployeeDocument } from "@/services/employees.service";
import type { EmployeeUiStyle } from "./types";
import { EmployeeSelect } from "./EmployeeSelect";

const DOC_TYPES = [
  { value: "ktp", label: "KTP" },
  { value: "ijazah", label: "Ijazah" },
  { value: "npwp", label: "NPWP" },
  { value: "other", label: "Lainnya" },
] as const;

const STATUS_CFG = {
  pending: { label: "Menunggu Verifikasi", color: "#f59e0b", Icon: Clock },
  verified: { label: "Terverifikasi", color: "#10b981", Icon: CheckCircle },
  rejected: { label: "Ditolak", color: "#ef4444", Icon: XCircle },
} as const;

const DOC_LABELS: Record<string, string> = {
  ktp: "KTP",
  ijazah: "Ijazah",
  npwp: "NPWP",
  other: "Lainnya",
};

interface EmployeeMyDocumentsPageProps {
  documents: EmployeeDocument[];
  loading: boolean;
  uploading: boolean;
  downloadingId: number | null;
  onUpload: (payload: {
    docType: "ktp" | "ijazah" | "npwp" | "other";
    fileName: string;
    fileData: string;
    mimeType: string;
  }) => Promise<void>;
  onDownload: (documentId: number) => void;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function EmployeeMyDocumentsPage({
  documents,
  loading,
  uploading,
  downloadingId,
  onUpload,
  onDownload,
  ui,
  noticeBanner,
}: EmployeeMyDocumentsPageProps) {
  const { txt, sub, dim, divC, darkMode, glass, rowDivider } = ui;
  const fileRef = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState<"ktp" | "ijazah" | "npwp" | "other">("ktp");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      alert("Ukuran file maksimal 3 MB");
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const fileData = String(reader.result ?? "");
      await onUpload({
        docType,
        fileName: selectedFile.name,
        fileData,
        mimeType: selectedFile.type || "application/octet-stream",
      });
      setSelectedFile(null);
      if (fileRef.current) fileRef.current.value = "";
    };
    reader.readAsDataURL(selectedFile);
  };

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <div className="rounded-2xl p-4" style={glass}>
          <p className="text-sm font-bold mb-1" style={{ color: txt }}>Unggah Dokumen</p>
          <p className="text-xs mb-3" style={{ color: sub }}>
            Upload KTP, ijazah, NPWP, atau dokumen lain. Admin akan memverifikasi.
          </p>

          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: dim }}>
                Jenis Dokumen
              </label>
              <EmployeeSelect
                ui={ui}
                value={docType}
                onChange={(v) => setDocType(v as typeof docType)}
                options={DOC_TYPES.map((t) => ({ value: t.value, label: t.label }))}
              />
            </div>

            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full py-8 rounded-xl border-2 border-dashed flex flex-col items-center gap-2 hover:opacity-80"
              style={{ borderColor: "rgba(99,102,241,0.3)", color: sub }}
            >
              <Upload className="w-6 h-6 text-indigo-400" />
              <span className="text-xs font-bold">
                {selectedFile ? selectedFile.name : "Pilih file (PDF/JPG/PNG, max 3 MB)"}
              </span>
            </button>

            <button
              type="button"
              disabled={!selectedFile || uploading}
              onClick={() => void handleUpload()}
              className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-50 hover:opacity-90"
              style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
            >
              {uploading ? "Mengunggah..." : "Unggah Dokumen"}
            </button>
          </div>
        </div>

        <p className="text-xs px-1" style={{ color: sub }}>Dokumen yang sudah diunggah</p>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat dokumen...</p>
        ) : documents.length === 0 ? (
          <div className="rounded-2xl p-8 text-center" style={glass}>
            <FileText className="w-10 h-10 mx-auto mb-3 text-indigo-400 opacity-50" />
            <p className="text-sm font-bold" style={{ color: txt }}>Belum ada dokumen</p>
            <p className="text-xs mt-1" style={{ color: sub }}>Unggah dokumen pribadi Anda di atas</p>
          </div>
        ) : (
          documents.map((doc) => {
            const cfg = STATUS_CFG[doc.status];
            const StatusIcon = cfg.Icon;
            return (
              <div key={doc.id} className="rounded-2xl p-4" style={glass}>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(99,102,241,0.1)" }}>
                    <FileText className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: txt }}>{doc.fileName}</p>
                    <p className="text-xs mt-0.5" style={{ color: dim }}>{DOC_LABELS[doc.docType] ?? doc.docType}</p>
                    <div className="flex items-center gap-1.5 mt-2">
                      <StatusIcon className="w-3.5 h-3.5" style={{ color: cfg.color }} />
                      <span className="text-xs font-bold" style={{ color: cfg.color }}>{cfg.label}</span>
                    </div>
                    {doc.notes && doc.status === "rejected" && (
                      <p className="text-xs mt-1" style={{ color: "#ef4444" }}>Catatan: {doc.notes}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={downloadingId === doc.id}
                  onClick={() => onDownload(doc.id)}
                  className="mt-3 w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
                  style={{ ...rowDivider(false), color: "#a5b4fc" }}
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingId === doc.id ? "Mengunduh..." : "Unduh"}
                </button>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
