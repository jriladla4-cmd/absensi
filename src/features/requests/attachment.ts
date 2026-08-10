/** Max raw file size per leave / overtime attachment (same as reimbursement). */
export const REQUEST_ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024;
/** Max number of files per permohonan. */
export const REQUEST_ATTACHMENT_MAX_COUNT = 5;

export type RequestAttachmentPayload = {
  name: string;
  data: string;
};

export type ParsedRequestAttachment = {
  name: string;
  data: string | null;
};

const DATA_URL_RE = /^data:/i;

function isPayloadLike(v: unknown): v is { name?: unknown; data?: unknown } {
  return typeof v === "object" && v !== null;
}

function normalizeOne(item: { name?: unknown; data?: unknown }): ParsedRequestAttachment {
  const name = typeof item.name === "string" && item.name.trim() ? item.name : "lampiran";
  const data = typeof item.data === "string" ? item.data : null;
  return { name, data };
}

/** Store as JSON array `[{name,data},...]` — always an array for new uploads. */
export function encodeRequestAttachments(payloads: RequestAttachmentPayload[]): string {
  return JSON.stringify(
    payloads.map((p) => ({ name: p.name, data: p.data }))
  );
}

/** @deprecated Prefer encodeRequestAttachments — kept for single-file callers. */
export function encodeRequestAttachment(payload: RequestAttachmentPayload): string {
  return encodeRequestAttachments([payload]);
}

/**
 * Stored in DB `attachment` TEXT:
 * - JSON array `[{name,data},...]` (multi)
 * - JSON object `{name,data}` (legacy single)
 * - JSON object `{files:[...]}` (alt multi)
 * - raw data URL / plain filename (legacy)
 */
export function parseRequestAttachments(raw?: string | null): ParsedRequestAttachment[] {
  if (!raw?.trim()) return [];
  const text = raw.trim();

  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter(isPayloadLike).map(normalizeOne);
      }
    } catch {
      /* fall through */
    }
  }

  if (text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text) as {
        name?: unknown;
        data?: unknown;
        files?: unknown;
      };
      if (Array.isArray(parsed.files)) {
        return parsed.files.filter(isPayloadLike).map(normalizeOne);
      }
      if (typeof parsed.name === "string" || typeof parsed.data === "string") {
        return [normalizeOne(parsed)];
      }
    } catch {
      /* fall through */
    }
  }

  if (DATA_URL_RE.test(text)) {
    const mime = text.slice(5, text.indexOf(";")) || "application/octet-stream";
    const ext = mime.includes("pdf")
      ? "pdf"
      : mime.includes("png")
        ? "png"
        : mime.includes("jpeg") || mime.includes("jpg")
          ? "jpg"
          : mime.includes("webp")
            ? "webp"
            : "bin";
    return [{ name: `lampiran.${ext}`, data: text }];
  }

  return [{ name: text, data: null }];
}

export function parseRequestAttachment(
  raw?: string | null
): ParsedRequestAttachment | null {
  return parseRequestAttachments(raw)[0] ?? null;
}

export function attachmentDisplayName(raw?: string | null): string {
  const list = parseRequestAttachments(raw);
  if (list.length === 0) return "—";
  if (list.length === 1) return list[0].name;
  return `${list[0].name} +${list.length - 1}`;
}

export function attachmentHref(raw?: string | null): string | null {
  return parseRequestAttachment(raw)?.data ?? null;
}

export function isImageAttachment(raw?: string | null): boolean {
  const data = attachmentHref(raw);
  return Boolean(data?.startsWith("data:image/"));
}

export function readFileAsRequestAttachment(file: File): Promise<RequestAttachmentPayload> {
  return new Promise((resolve, reject) => {
    if (file.size > REQUEST_ATTACHMENT_MAX_BYTES) {
      reject(new Error(`Ukuran tiap file maksimal 4 MB (${file.name})`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve({ name: file.name, data: String(reader.result ?? "") });
    };
    reader.onerror = () => reject(new Error(`Gagal membaca ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export async function readFilesAsRequestAttachments(
  files: FileList | File[],
  existingCount = 0
): Promise<RequestAttachmentPayload[]> {
  const list = Array.from(files);
  const room = REQUEST_ATTACHMENT_MAX_COUNT - existingCount;
  if (room <= 0) {
    throw new Error(`Maksimal ${REQUEST_ATTACHMENT_MAX_COUNT} lampiran`);
  }
  const take = list.slice(0, room);
  if (list.length > room) {
    /* caller can notice via length — still process what fits */
  }
  const out: RequestAttachmentPayload[] = [];
  for (const file of take) {
    out.push(await readFileAsRequestAttachment(file));
  }
  if (list.length > room) {
    throw new Error(
      `Hanya ${room} file ditambahkan (maks. ${REQUEST_ATTACHMENT_MAX_COUNT} lampiran)`
    );
  }
  return out;
}
