import { createWorker } from "tesseract.js";

export type ReceiptOcrResult = {
  amount: number | null;
  date: string | null; // YYYY-MM-DD
  merchant: string | null;
  rawText: string;
};

const MONTH_MAP: Record<string, string> = {
  jan: "01",
  januari: "01",
  feb: "02",
  februari: "02",
  mar: "03",
  maret: "03",
  apr: "04",
  april: "04",
  mei: "05",
  may: "05",
  jun: "06",
  juni: "06",
  jul: "07",
  juli: "07",
  agu: "08",
  agustus: "08",
  aug: "08",
  august: "08",
  sep: "09",
  september: "09",
  okt: "10",
  oktober: "10",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  des: "12",
  desember: "12",
  dec: "12",
  december: "12",
};

function toIsoDate(day: string, month: string, year: string): string | null {
  const d = Number(day);
  const m = Number(month);
  let y = Number(year);
  if (!d || !m || !y) return null;
  if (y < 100) y += 2000;
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function parseReceiptText(rawText: string): Omit<ReceiptOcrResult, "rawText"> {
  const text = rawText.replace(/\r/g, "\n");
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // --- Amount ---
  const amountCandidates: number[] = [];
  const amountPatterns = [
    /(?:total|jumlah|grand\s*total|amount|bayar|tagihan|subtotal|netto)\s*[:=]?\s*(?:rp\.?\s*)?([0-9]{1,3}(?:[.\s][0-9]{3})+(?:,[0-9]{1,2})?|[0-9]+(?:,[0-9]{1,2})?)/gi,
    /(?:rp\.?\s*)([0-9]{1,3}(?:[.\s][0-9]{3})+(?:,[0-9]{1,2})?|[0-9]{3,})/gi,
  ];

  for (const re of amountPatterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const cleaned = m[1].replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
      const n = Math.round(Number(cleaned));
      if (Number.isFinite(n) && n >= 100 && n <= 100_000_000) amountCandidates.push(n);
    }
  }

  // Fallback: any "Rp xxx.xxx" style number in the whole text
  if (amountCandidates.length === 0) {
    const loose = text.matchAll(/(?:rp\.?\s*)?([0-9]{1,3}(?:\.[0-9]{3}){1,3})(?![0-9])/gi);
    for (const m of loose) {
      const n = Number(m[1].replace(/\./g, ""));
      if (Number.isFinite(n) && n >= 100) amountCandidates.push(n);
    }
  }

  const amount =
    amountCandidates.length > 0 ? Math.max(...amountCandidates) : null;

  // --- Date ---
  let date: string | null = null;
  const datePatterns: Array<{ re: RegExp; pick: (m: RegExpMatchArray) => string | null }> = [
    {
      re: /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/,
      pick: (m) => toIsoDate(m[1], m[2], m[3]),
    },
    {
      re: /\b(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{2,4})\b/,
      pick: (m) => {
        const mon = MONTH_MAP[m[2].toLowerCase()];
        return mon ? toIsoDate(m[1], mon, m[3]) : null;
      },
    },
    {
      re: /\b(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/,
      pick: (m) => toIsoDate(m[3], m[2], m[1]),
    },
  ];

  for (const { re, pick } of datePatterns) {
    const m = text.match(re);
    if (m) {
      date = pick(m);
      if (date) break;
    }
  }

  // --- Merchant (first meaningful line) ---
  const skipLine =
    /^(nota|struk|receipt|invoice|kwitansi|toko|kasir|telp|telepon|hp|www\.|http|npwp|no\.?\s*struk|tanggal|total|subtotal|cash|tunai|kembalian|change)/i;

  let merchant: string | null = null;
  for (const line of lines.slice(0, 8)) {
    if (line.length < 3 || line.length > 60) continue;
    if (skipLine.test(line)) continue;
    if (/^[\d\s.,:\-\/]+$/.test(line)) continue;
    if (/^rp\.?\s*\d/i.test(line)) continue;
    merchant = line.replace(/[^\w\s&.\-']/g, " ").replace(/\s+/g, " ").trim();
    if (merchant.length >= 3) break;
    merchant = null;
  }

  return { amount, date, merchant };
}

export async function scanReceiptImage(
  source: File | string,
  onProgress?: (pct: number) => void
): Promise<ReceiptOcrResult> {
  const worker = await createWorker("ind+eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(Math.round(m.progress * 100));
      }
    },
  });

  try {
    const { data } = await worker.recognize(source);
    const parsed = parseReceiptText(data.text ?? "");
    return { ...parsed, rawText: data.text ?? "" };
  } finally {
    await worker.terminate();
  }
}

export function isReceiptImageFile(file: File) {
  return file.type.startsWith("image/") || /\.(jpe?g|png|webp|bmp|gif)$/i.test(file.name);
}
