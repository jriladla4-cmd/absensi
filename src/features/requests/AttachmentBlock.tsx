"use client";

import { FileText, Paperclip } from "lucide-react";
import { parseRequestAttachments } from "./attachment";

type AttachmentBlockProps = {
  raw?: string | null;
  accent?: string;
  accentBg?: string;
  borderColor?: string;
  textColor?: string;
  subColor?: string;
  label?: string;
};

/** Renders stored leave/overtime attachment(s) with preview + download. */
export function AttachmentBlock({
  raw,
  accent = "#6366f1",
  accentBg = "rgba(99,102,241,0.08)",
  borderColor,
  textColor = "#fff",
  subColor,
  label = "Lampiran dari karyawan",
}: AttachmentBlockProps) {
  const files = parseRequestAttachments(raw);
  if (files.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5">
      {files.length > 1 && (
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: subColor ?? accent }}>
          {files.length} lampiran
        </p>
      )}
      {files.map((file, i) => {
        const href = file.data;
        const isImage = Boolean(href?.startsWith("data:image/"));
        return (
          <div key={`${file.name}-${i}`} className="flex flex-col gap-2">
            {isImage && href && (
              <img
                src={href}
                alt={file.name}
                className="w-full max-h-48 object-contain rounded-xl"
                style={{ background: "rgba(0,0,0,0.15)" }}
              />
            )}
            <div
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{
                background: accentBg,
                border: borderColor ? `1px solid ${borderColor}` : undefined,
              }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(99,102,241,0.15)" }}
              >
                {href ? (
                  <FileText className="w-4 h-4" style={{ color: accent }} />
                ) : (
                  <Paperclip className="w-4 h-4" style={{ color: accent }} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate" style={{ color: textColor }}>
                  {file.name}
                </p>
                <p className="text-xs" style={{ color: subColor ?? accent }}>
                  {href ? (files.length > 1 ? `File ${i + 1}` : label) : "Nama file (konten tidak tersedia)"}
                </p>
              </div>
              {href && (
                <a
                  href={href}
                  download={file.name}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold flex-shrink-0 hover:underline"
                  style={{ color: accent }}
                  onClick={(e) => e.stopPropagation()}
                >
                  Lihat / Unduh
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
