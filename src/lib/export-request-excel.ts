import type { LeaveRequest } from "@/types/leave";
import { attachmentDisplayName } from "@/features/requests/attachment";
import { leaveStatusCfg } from "@/features/leave/constants";

const LEAVE_STATUS_LABELS = Object.fromEntries(
  Object.entries(leaveStatusCfg).map(([k, v]) => [k, v.label])
) as Record<string, string>;

const STATUS_COLORS: Record<string, string> = {
  approved: "FF10B981",
  pending: "FFF59E0B",
  rejected: "FFEF4444",
  draft: "FF94A3B8",
};

const STATUS_BG: Record<string, string> = {
  approved: "FFD1FAE5",
  pending: "FFFEF3C7",
  rejected: "FFFEE2E2",
  draft: "FFF1F5F9",
};

const TYPE_COLORS: Record<string, { fg: string; bg: string }> = {
  Izin: { fg: "FF6366F1", bg: "FFDBEAFE" },
  Sakit: { fg: "FFEF4444", bg: "FFFEE2E2" },
  Cuti: { fg: "FF10B981", bg: "FFD1FAE5" },
  WFH: { fg: "FF8B5CF6", bg: "FFEDE9FE" },
  Dinas: { fg: "FFF59E0B", bg: "FFFEF3C7" },
  "Izin Mendadak": { fg: "FFEC4899", bg: "FFFCE7F3" },
  "Cuti Khusus": { fg: "FF06B6D4", bg: "FFCFFAFE" },
};

const SUMMARY_VALUE_COLORS: Record<string, string> = {
  "Total Permohonan": "FF6366F1",
  Disetujui: "FF10B981",
  Menunggu: "FFF59E0B",
  Ditolak: "FFEF4444",
  Draft: "FF94A3B8",
  "Total Hari": "FF4338CA",
};

function formatExcelDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function countByType(records: LeaveRequest[]) {
  const counts: Record<string, number> = {};
  for (const r of records) {
    counts[r.type] = (counts[r.type] ?? 0) + 1;
  }
  return counts;
}

function totalDays(records: LeaveRequest[]): number {
  return records.reduce((sum, r) => sum + r.duration, 0);
}

export interface ExportRequestOptions {
  records: LeaveRequest[];
  employeeName?: string;
  employeeEmail?: string;
  department?: string;
}

function sortRecords(records: LeaveRequest[]): LeaveRequest[] {
  return [...records].sort((a, b) => {
    const da = new Date(a.startDate).getTime();
    const db = new Date(b.startDate).getTime();
    return (Number.isNaN(db) ? 0 : db) - (Number.isNaN(da) ? 0 : da);
  });
}

// A=spacer, B..K = 10 kolom data
const LAST_COL = 11;

export async function exportRequestExcel({
  records,
  employeeName = "Karyawan",
  employeeEmail = "",
  department = "",
}: ExportRequestOptions): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;

  const filtered = sortRecords(records);
  const periodLabel = "Semua Riwayat";
  const exportedAt = new Date().toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const approved = filtered.filter((r) => r.status === "approved").length;
  const pending = filtered.filter((r) => r.status === "pending").length;
  const rejected = filtered.filter((r) => r.status === "rejected").length;
  const draft = filtered.filter((r) => r.status === "draft").length;
  const typeCounts = countByType(filtered);
  const daysTotal = totalDays(filtered);

  const wb = new ExcelJS.Workbook();
  wb.creator = "HR System";
  wb.created = new Date();

  const ws = wb.addWorksheet("Riwayat Permohonan", {
    views: [{ showGridLines: false }],
    properties: { defaultRowHeight: 20 },
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.3, right: 0.3, top: 0.5, bottom: 0.4, header: 0.2, footer: 0.2 },
    },
  });

  // B=No, C=ID, D=Jenis, E=Mulai, F=Selesai, G=Durasi, H=Status, I=Diajukan, J=Alasan, K=Lampiran
  ws.columns = [
    { width: 3 },
    { width: 5 },
    { width: 12 },
    { width: 14 },
    { width: 20 },
    { width: 20 },
    { width: 11 },
    { width: 13 },
    { width: 18 },
    { width: 38 },
    { width: 16 },
  ];

  const indigo = "FF4338CA";
  const indigoDark = "FF3730A3";
  const indigoLight = "FFEEF2FF";
  const slate = "FF64748B";
  const dark = "FF0F172A";
  const white = "FFFFFFFF";
  const border = { style: "thin" as const, color: { argb: "FFE2E8F0" } };

  const fillRow = (rowNum: number, fromCol: number, toCol: number, color: string) => {
    for (let c = fromCol; c <= toCol; c++) {
      ws.getRow(rowNum).getCell(c).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: color },
      };
    }
  };

  // ---------- Header banner ----------
  const titleRow = ws.addRow(["", "HR SYSTEM"]);
  titleRow.height = 38;
  ws.mergeCells(1, 2, 1, LAST_COL);
  fillRow(1, 1, LAST_COL, indigo);
  titleRow.getCell(2).font = { name: "Calibri", size: 22, bold: true, color: { argb: white } };
  titleRow.getCell(2).alignment = { vertical: "middle", indent: 1 };

  const subRow = ws.addRow(["", "Laporan Riwayat Permohonan Karyawan"]);
  subRow.height = 26;
  ws.mergeCells(2, 2, 2, LAST_COL);
  fillRow(2, 1, LAST_COL, indigoDark);
  subRow.getCell(2).font = { name: "Calibri", size: 11, color: { argb: white } };
  subRow.getCell(2).alignment = { vertical: "middle", indent: 1 };

  ws.addRow([]);

  // ---------- Meta info ----------
  const metaRows: [string, string][] = [
    ["Periode", periodLabel],
    ["Jenis Permohonan", "Semua Jenis"],
    ["Nama Karyawan", employeeName],
    ["Email", employeeEmail || "—"],
    ["Departemen", department || "—"],
    ["Tanggal Ekspor", exportedAt],
    ["Total Data", `${filtered.length} permohonan · ${daysTotal} hari`],
  ];

  metaRows.forEach(([label, value], i) => {
    const row = ws.addRow(["", label, value]);
    row.height = 23;
    const labelCell = row.getCell(2);
    const valueCell = row.getCell(3);
    labelCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: slate } };
    labelCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    labelCell.border = { top: border, left: border, bottom: border, right: border };
    labelCell.alignment = { vertical: "middle", indent: 1 };

    valueCell.font = {
      name: "Calibri",
      size: 10,
      bold: i === 0,
      color: { argb: i === 0 ? indigo : dark },
    };
    valueCell.alignment = { vertical: "middle", indent: 1 };
    ws.mergeCells(row.number, 3, row.number, LAST_COL);
    for (let c = 3; c <= LAST_COL; c++) {
      const cell = row.getCell(c);
      cell.border = { top: border, left: border, bottom: border, right: border };
      if (c === 3) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: white } };
      }
    }
  });

  ws.addRow([]);

  // ---------- Detail permohonan ----------
  const detailTitle = ws.addRow(["", "Detail Permohonan"]);
  ws.mergeCells(detailTitle.number, 2, detailTitle.number, LAST_COL);
  detailTitle.getCell(2).font = { name: "Calibri", size: 12, bold: true, color: { argb: dark } };
  detailTitle.height = 28;

  const headerRowNum = ws.lastRow!.number + 1;
  const headers = [
    "No",
    "ID",
    "Jenis",
    "Tanggal Mulai",
    "Tanggal Selesai",
    "Durasi",
    "Status",
    "Diajukan",
    "Alasan",
    "Lampiran",
  ];
  const headerRow = ws.addRow(["", ...headers]);
  headerRow.height = 32;
  headerRow.eachCell((cell, col) => {
    if (col === 1) return;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: white } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigo } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = { top: border, left: border, bottom: border, right: border };
  });

  if (filtered.length === 0) {
    const emptyRow = ws.addRow([
      "",
      "Tidak ada data permohonan untuk periode ini",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
    ]);
    ws.mergeCells(emptyRow.number, 2, emptyRow.number, LAST_COL);
    emptyRow.getCell(2).font = { name: "Calibri", size: 10, italic: true, color: { argb: slate } };
    emptyRow.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
    emptyRow.height = 40;
    for (let c = 2; c <= LAST_COL; c++) {
      emptyRow.getCell(c).border = { top: border, left: border, bottom: border, right: border };
      emptyRow.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    }
  } else {
    filtered.forEach((record, index) => {
      const statusLabel = LEAVE_STATUS_LABELS[record.status] ?? record.status;
      const row = ws.addRow([
        "",
        index + 1,
        record.id,
        record.type,
        formatExcelDate(record.startDate),
        formatExcelDate(record.endDate),
        `${record.duration} hari`,
        statusLabel,
        record.createdAt,
        record.reason,
        attachmentDisplayName(record.attachment),
      ]);
      row.height = Math.min(60, Math.max(28, Math.ceil(record.reason.length / 50) * 14 + 20));

      const isEven = index % 2 === 0;
      const rowBg = isEven ? "FFFFFFFF" : "FFF8FAFC";
      const typeStyle = TYPE_COLORS[record.type] ?? { fg: dark, bg: "FFF1F5F9" };
      const statusColor = STATUS_COLORS[record.status] ?? dark;
      const statusBg = STATUS_BG[record.status] ?? "FFF1F5F9";

      // 2=No, 3=ID, 4=Jenis, 5=Mulai, 6=Selesai, 7=Durasi, 8=Status, 9=Diajukan, 10=Alasan, 11=Lampiran
      row.eachCell((cell, col) => {
        if (col === 1) return;
        cell.border = { top: border, left: border, bottom: border, right: border };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
        cell.font = { name: "Calibri", size: 10, color: { argb: dark } };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };

        if (col === 2) {
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else if (col === 3) {
          cell.font = { name: "Consolas", size: 9, color: { argb: slate } };
        } else if (col === 4) {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: typeStyle.fg } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: typeStyle.bg } };
        } else if (col === 5 || col === 6) {
          cell.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
        } else if (col === 7) {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: indigo } };
        } else if (col === 8) {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: statusColor } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: statusBg } };
        } else if (col === 9) {
          cell.font = { name: "Calibri", size: 9, color: { argb: slate } };
        } else if (col === 10) {
          cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true, indent: 1 };
        } else if (col === 11) {
          cell.font = {
            name: "Calibri",
            size: 9,
            color: { argb: record.attachment ? "FF059669" : slate },
          };
        }
      });
    });
  }

  // ---------- Ringkasan periode ----------
  ws.addRow([]);
  ws.addRow([]);

  const summaryTitle = ws.addRow(["", "Ringkasan"]);
  ws.mergeCells(summaryTitle.number, 2, summaryTitle.number, LAST_COL);
  summaryTitle.getCell(2).font = { name: "Calibri", size: 12, bold: true, color: { argb: dark } };
  summaryTitle.height = 28;

  const summaryData: [string, number | string][] = [
    ["Total Permohonan", filtered.length],
    ["Disetujui", approved],
    ["Menunggu", pending],
    ["Ditolak", rejected],
  ];
  if (draft > 0) summaryData.push(["Draft", draft]);
  summaryData.push(["Total Hari", `${daysTotal} hari`]);

  if (Object.keys(typeCounts).length > 0) {
    summaryData.push(["—", "—"]);
    for (const [type, count] of Object.entries(typeCounts).sort((a, b) => b[1] - a[1])) {
      summaryData.push([`  ${type}`, count]);
    }
  }

  summaryData.forEach(([label, value]) => {
    const isSeparator = label === "—";
    const row = ws.addRow(["", label, value]);
    row.height = isSeparator ? 8 : 24;

    if (isSeparator) return;

    const valueColor = SUMMARY_VALUE_COLORS[label.trim()] ?? dark;
    row.getCell(2).font = { name: "Calibri", size: 10, color: { argb: slate } };
    row.getCell(3).font = {
      name: "Calibri",
      size: 10,
      bold: true,
      color: { argb: valueColor },
    };
    row.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigoLight } };
    row.getCell(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigoLight } };
    row.getCell(2).alignment = { vertical: "middle", indent: 1 };
    row.getCell(3).alignment = { vertical: "middle", horizontal: "right", indent: 1 };
    for (let c = 2; c <= 3; c++) {
      row.getCell(c).border = { top: border, left: border, bottom: border, right: border };
    }
    ws.mergeCells(row.number, 3, row.number, 6);
  });

  // ---------- Footer ----------
  const footerRow = ws.addRow([]);
  footerRow.height = 10;
  const noteRow = ws.addRow(["", "Dokumen ini dibuat otomatis oleh HR System · PayrollIn HR"]);
  ws.mergeCells(noteRow.number, 2, noteRow.number, LAST_COL);
  noteRow.getCell(2).font = { name: "Calibri", size: 9, italic: true, color: { argb: slate } };
  noteRow.getCell(2).alignment = { horizontal: "center" };

  ws.autoFilter = {
    from: { row: headerRowNum, column: 2 },
    to: { row: headerRowNum + Math.max(filtered.length, 1), column: LAST_COL },
  };

  ws.views = [{ state: "frozen", ySplit: headerRowNum, showGridLines: false }];

  const dateSlug = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Permohonan_Semua_${dateSlug}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
