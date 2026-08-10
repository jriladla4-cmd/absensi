"use client";

import { useRef } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock3,
  FileText,
  FileUp,
  Send,
} from "lucide-react";
import {
  readFilesAsRequestAttachments,
  REQUEST_ATTACHMENT_MAX_COUNT,
  type RequestAttachmentPayload,
} from "./attachment";
import { REQUEST_THEMES } from "./themes";
import type { RequestKind } from "./types";
import { calcRequestDuration } from "./utils";
import type { RequestUiStyle } from "./RequestListPage";

export interface RequestFormState {
  startDate: string;
  endDate: string;
  reason: string;
  notes: string;
  destination?: string;
}

interface RequestFormPageProps {
  kind: RequestKind;
  form: RequestFormState;
  onChange: (patch: Partial<RequestFormState>) => void;
  attachments: RequestAttachmentPayload[];
  onAttachmentsChange: (files: RequestAttachmentPayload[]) => void;
  onAttachError?: (message: string) => void;
  submitting: boolean;
  onBack: () => void;
  onSubmitDraft: () => void;
  onSubmit: () => void;
  ui: RequestUiStyle;
  topActions?: React.ReactNode;
}

export function RequestFormPage({
  kind,
  form,
  onChange,
  attachments,
  onAttachmentsChange,
  onAttachError,
  submitting,
  onBack,
  onSubmitDraft,
  onSubmit,
  ui,
  topActions,
}: RequestFormPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const theme = REQUEST_THEMES[kind];
  const { txt, sub, dim, divC, darkMode, glass, dashedUploadBorder } = ui;
  const dur = calcRequestDuration(form.startDate, form.endDate);
  const canAddMore = attachments.length < REQUEST_ATTACHMENT_MAX_COUNT;

  const handleFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    try {
      const added = await readFilesAsRequestAttachments(list, attachments.length);
      onAttachmentsChange([...attachments, ...added]);
    } catch (err) {
      onAttachError?.(err instanceof Error ? err.message : "Gagal membaca file");
    }
  };

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : theme.accentBg,
    border: `1px solid ${divC}`,
    color: txt,
  };

  return (
    <div className="size-full flex flex-col overflow-hidden min-h-0">
      <div className="flex-1 overflow-y-auto pb-8">
        <div className="flex items-center gap-3 px-5 pt-4 pb-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center rounded-xl hover:opacity-80"
            style={glass}
          >
            <ArrowLeft className="w-5 h-5" style={{ color: txt }} />
          </button>
          <h1 className="text-base font-bold flex-1" style={{ color: txt }}>
            {theme.formTitle}
          </h1>
          {topActions}
        </div>

        {/* Hero */}
        <div className="px-5 mb-5">
          <div className="rounded-3xl overflow-hidden" style={{ background: theme.gradient }}>
            <div className="p-5 flex items-center gap-4">
              <span className="text-4xl">{theme.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-white/80 text-xs uppercase tracking-widest">{theme.title}</p>
                <p className="text-2xl font-black text-white mt-0.5">
                  {dur > 0 && form.startDate ? `${dur} hari` : "—"}
                </p>
                <p className="text-white/70 text-xs mt-1">Durasi dihitung otomatis</p>
              </div>
            </div>
          </div>
          <p className="text-xs mt-3 px-1 leading-relaxed" style={{ color: sub }}>
            {theme.hint}
          </p>
        </div>

        {theme.extraField && (
          <div className="px-5 mb-4">
            <div className="rounded-2xl p-4" style={glass}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>
                {theme.extraField.label}
              </p>
              <input
                type="text"
                placeholder={theme.extraField.placeholder}
                value={form.destination ?? ""}
                onChange={(e) => onChange({ destination: e.target.value })}
                className="w-full px-3.5 py-3 rounded-xl text-sm outline-none"
                style={inputStyle}
              />
            </div>
          </div>
        )}

        {/* Dates */}
        <div className="px-5 mb-4">
          <div className="rounded-2xl p-4 flex flex-col gap-3.5" style={glass}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: sub }}>
                Periode
              </p>
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg"
                style={{ background: theme.accentBg, color: theme.accent }}
              >
                <Clock3 className="w-3 h-3" />
                {dur > 0 && form.startDate ? `${dur} hari` : "—"}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {[
                { label: "Tanggal Mulai", key: "startDate" as const },
                { label: "Tanggal Selesai", key: "endDate" as const },
              ].map(({ label, key }, idx) => (
                <div key={key} className="relative">
                  {idx === 1 && (
                    <div
                      className="absolute -top-3 left-5 w-px h-3"
                      style={{ background: divC }}
                      aria-hidden
                    />
                  )}
                  <label className="flex items-center gap-3 rounded-2xl px-3 py-2.5" style={inputStyle}>
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: theme.accentBg }}
                    >
                      <Calendar className="w-4 h-4" style={{ color: theme.accent }} />
                    </span>
                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: dim }}>
                        {label}
                      </span>
                      <input
                        type="date"
                        value={form[key]}
                        onChange={(e) => onChange({ [key]: e.target.value })}
                        className="w-full bg-transparent text-sm font-semibold outline-none border-0 p-0 [color-scheme:inherit]"
                        style={{
                          color: txt,
                          colorScheme: darkMode ? "dark" : "light",
                        }}
                      />
                    </span>
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reason */}
        <div className="px-5 mb-4">
          <div className="rounded-2xl p-4" style={glass}>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>
              Alasan
            </p>
            <textarea
              rows={4}
              placeholder={`Jelaskan alasan pengajuan ${theme.title.toLowerCase()}...`}
              value={form.reason}
              onChange={(e) => onChange({ reason: e.target.value })}
              className="w-full px-3.5 py-3 rounded-xl text-sm outline-none resize-none"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Attachment */}
        <div className="px-5 mb-4">
          <div className="rounded-2xl p-4" style={glass}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: sub }}>
                Lampiran{" "}
                {theme.requiresAttachment && (
                  <span className="text-red-400 normal-case font-medium">(Wajib)</span>
                )}
                {attachments.length > 0 && (
                  <span className="normal-case font-medium ml-1" style={{ color: dim }}>
                    · {attachments.length}/{REQUEST_ATTACHMENT_MAX_COUNT}
                  </span>
                )}
              </p>
              {attachments.length > 0 && (
                <button
                  type="button"
                  onClick={() => onAttachmentsChange([])}
                  className="text-xs text-red-400 font-bold"
                >
                  Hapus semua
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            {attachments.length > 0 && (
              <div className="flex flex-col gap-2 mb-3">
                {attachments.map((file, i) => (
                  <div key={`${file.name}-${i}`} className="flex flex-col gap-2">
                    {file.data.startsWith("data:image/") && (
                      <img
                        src={file.data}
                        alt={file.name}
                        className="w-full max-h-32 object-contain rounded-xl"
                        style={{ background: "rgba(0,0,0,0.15)" }}
                      />
                    )}
                    <div
                      className="flex items-center gap-3 p-3 rounded-xl"
                      style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)" }}
                    >
                      <FileText className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                      <p className="text-sm font-bold text-emerald-400 flex-1 truncate">{file.name}</p>
                      <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <button
                        type="button"
                        onClick={() =>
                          onAttachmentsChange(attachments.filter((_, idx) => idx !== i))
                        }
                        className="text-[11px] font-bold text-red-400 flex-shrink-0"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {canAddMore ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full flex flex-col items-center justify-center gap-2 py-5 rounded-xl hover:opacity-80"
                style={dashedUploadBorder}
              >
                <FileUp className="w-5 h-5" style={{ color: theme.accent }} />
                <p className="text-sm font-bold" style={{ color: theme.accent }}>
                  {attachments.length === 0 ? "Upload Lampiran" : "Tambah Lampiran"}
                </p>
                <p className="text-xs text-center px-2" style={{ color: dim }}>
                  Bisa lebih dari 1 · Foto / PDF · maks. 4 MB/file · {REQUEST_ATTACHMENT_MAX_COUNT} file
                  {kind === "Sakit" ? " · Surat dokter" : ""}
                </p>
              </button>
            ) : (
              <p className="text-xs text-center py-2" style={{ color: dim }}>
                Batas {REQUEST_ATTACHMENT_MAX_COUNT} lampiran tercapai
              </p>
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="px-5 mb-6">
          <div className="rounded-2xl p-4" style={glass}>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>
              Catatan Tambahan (Opsional)
            </p>
            <input
              type="text"
              placeholder="Informasi tambahan untuk atasan..."
              value={form.notes}
              onChange={(e) => onChange({ notes: e.target.value })}
              className="w-full px-3.5 py-3 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
          </div>
        </div>

        <div className="px-5 flex gap-3">
          <button
            type="button"
            onClick={onSubmitDraft}
            disabled={submitting}
            className="flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-80 disabled:opacity-50"
            style={{ ...glass, color: txt }}
          >
            <FileText className="w-4 h-4" /> Draft
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting}
            className="flex-[2] py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
            style={{ background: theme.fabGradient }}
          >
            <Send className="w-4 h-4" /> {submitting ? "Mengirim..." : "Kirim Permohonan"}
          </button>
        </div>
      </div>
    </div>
  );
}
