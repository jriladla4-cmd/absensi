import type { Reimburse } from "@/types/reimbursement";
import { reimStatusCfg, fmtRp } from "@/features/reimbursement/constants";

export interface ExportReimbursementOptions {
  records: Reimburse[];
  employeeName?: string;
  employeeEmail?: string;
  department?: string;
  adminView?: boolean;
}

function statusLabel(r: Reimburse): string {
  if (r.status === "done" && r.decision === "approved") return "Disetujui";
  if (r.status === "done" && r.decision === "rejected") return "Ditolak";
  return reimStatusCfg[r.status]?.label ?? r.status;
}

function statusKey(r: Reimburse): string {
  if (r.decision === "approved") return "approved";
  if (r.decision === "rejected") return "rejected";
  if (r.status === "draft") return "draft";
  return "pending";
}

const STATUS_COLORS: Record<string, string> = {
  approved: "FF10B981",
  pending: "FFF59E0B",
  rejected: "FFEF4444",
  draft: "FF6366F1",
};

const STATUS_BG: Record<string, string> = {
  approved: "FFD1FAE5",
  pending: "FFFEF3C7",
  rejected: "FFFEE2E2",
  draft: "FFE0E7FF",
};

export async function exportReimbursementExcel({
  records,
  employeeName = "Karyawan",
  employeeEmail = "",
  department = "",
  adminView = false,
}: ExportReimbursementOptions): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const sorted = [...records].sort((a, b) => {
    const da = new Date(a.dateKey || a.date).getTime();
    const db = new Date(b.dateKey || b.date).getTime();
    return (Number.isNaN(db) ? 0 : db) - (Number.isNaN(da) ? 0 : da);
  });

  const approved = sorted.filter((r) => r.decision === "approved");
  const pending = sorted.filter((r) => r.status === "in-progress");
  const rejected = sorted.filter((r) => r.decision === "rejected");
  const draft = sorted.filter((r) => r.status === "draft");
  const totalAmount = sorted.reduce((s, r) => s + r.total, 0);

  const wb = new ExcelJS.Workbook();
  wb.creator = "HR System";
  wb.created = new Date();

  const LAST_COL = adminView ? 11 : 10;
  const ws = wb.addWorksheet("Reimbursement", {
    views: [{ showGridLines: false }],
    properties: { defaultRowHeight: 20 },
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  ws.columns = [
    { width: 3 },
    { width: 5 },
    { width: 12 },
    ...(adminView ? [{ width: 18 }] : []),
    { width: 14 },
    { width: 22 },
    { width: 18 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 28 },
  ];

  const indigo = "FF4338CA";
  const indigoLight = "FFEEF2FF";
  const dark = "FF0F172A";
  const white = "FFFFFFFF";
  const border = { style: "thin" as const, color: { argb: "FFE2E8F0" } };

  const titleRow = ws.addRow(["", "HR SYSTEM — Laporan Reimbursement"]);
  titleRow.height = 32;
  ws.mergeCells(1, 2, 1, LAST_COL);
  titleRow.getCell(2).font = { bold: true, size: 16, color: { argb: white } };
  titleRow.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigo } };
  titleRow.getCell(2).alignment = { vertical: "middle" };

  const meta = ws.addRow([
    "",
    `${employeeName}${employeeEmail ? ` · ${employeeEmail}` : ""}${department ? ` · ${department}` : ""}`,
  ]);
  ws.mergeCells(meta.number, 2, meta.number, LAST_COL);
  meta.getCell(2).font = { size: 10, color: { argb: "FF64748B" } };
  meta.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigoLight } };

  ws.addRow([]);

  const summary = [
    ["Total", String(sorted.length)],
    ["Nilai", fmtRp(totalAmount)],
    ["Menunggu", String(pending.length)],
    ["Disetujui", String(approved.length)],
    ["Ditolak", String(rejected.length)],
    ["Draft", String(draft.length)],
  ];
  for (const [label, value] of summary) {
    const row = ws.addRow(["", label, value]);
    row.getCell(2).font = { bold: true, size: 10, color: { argb: "FF64748B" } };
    row.getCell(3).font = { bold: true, size: 11, color: { argb: dark } };
  }

  ws.addRow([]);

  const headers = [
    "",
    "No",
    "ID",
    ...(adminView ? ["Karyawan"] : []),
    "Tanggal",
    "Tujuan",
    "Proyek",
    "Total",
    "Uang Muka",
    "Saldo",
    "Status",
    "Catatan",
  ];
  const headerRow = ws.addRow(headers);
  headerRow.height = 24;
  for (let c = 2; c <= LAST_COL; c++) {
    const cell = headerRow.getCell(c);
    cell.font = { bold: true, size: 10, color: { argb: white } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigo } };
    cell.border = { top: border, left: border, bottom: border, right: border };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  }

  sorted.forEach((r, idx) => {
    const key = statusKey(r);
    const values = [
      "",
      idx + 1,
      r.id,
      ...(adminView ? [r.employeeName ?? "—"] : []),
      r.date,
      r.purpose,
      r.project,
      r.total,
      r.advance,
      r.balance,
      statusLabel(r),
      r.decisionReason ?? (r.receiptName ? `Receipt: ${r.receiptName}` : "—"),
    ];
    const row = ws.addRow(values);
    for (let c = 2; c <= LAST_COL; c++) {
      const cell = row.getCell(c);
      cell.border = { top: border, left: border, bottom: border, right: border };
      cell.font = { size: 10, color: { argb: dark } };
      cell.alignment = { vertical: "middle" };
    }
    const moneyCols = adminView ? [8, 9, 10] : [7, 8, 9];
    for (const col of moneyCols) {
      row.getCell(col).numFmt = '"Rp "#,##0';
    }
    const statusCol = adminView ? 11 : 10;
    const sc = row.getCell(statusCol);
    sc.font = { bold: true, size: 10, color: { argb: STATUS_COLORS[key] } };
    sc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: STATUS_BG[key] } };
    sc.alignment = { horizontal: "center", vertical: "middle" };
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reimbursement-${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
