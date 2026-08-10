import type { AttendanceRecord } from "@/types/attendance";
import {
  filterAttendanceByPeriod,
  getFilterFileSlug,
  getPeriodLabel,
  type HistFilter,
} from "@/features/attendance/period";
import {
  formatRecordDuration,
  formatWorkDuration,
  sumWorkSeconds,
} from "@/features/attendance/utils";

const STATUS_LABELS: Record<string, string> = {
  hadir: "Hadir",
  telat: "Telat",
  izin: "Izin",
  cuti: "Cuti",
  absent: "Tidak Hadir",
  wfh: "WFH",
};

const STATUS_COLORS: Record<string, string> = {
  hadir: "FF10B981",
  telat: "FFF59E0B",
  izin: "FF3B82F6",
  cuti: "FF8B5CF6",
  absent: "FFEF4444",
  wfh: "FF06B6D4",
};

const STATUS_BG: Record<string, string> = {
  hadir: "FFD1FAE5",
  telat: "FFFEF3C7",
  izin: "FFDBEAFE",
  cuti: "FFEDE9FE",
  absent: "FFFEE2E2",
  wfh: "FFCFFAFE",
};

function countByStatus(records: AttendanceRecord[]) {
  const counts: Record<string, number> = {
    hadir: 0,
    telat: 0,
    izin: 0,
    cuti: 0,
    absent: 0,
    wfh: 0,
  };
  for (const r of records) {
    counts[r.status] = (counts[r.status] ?? 0) + 1;
  }
  return counts;
}

function totalWorkHours(records: AttendanceRecord[]): string {
  return formatWorkDuration(sumWorkSeconds(records));
}

export interface ExportAttendanceOptions {
  records: AttendanceRecord[];
  filter: HistFilter;
  employeeName?: string;
  employeeEmail?: string;
  department?: string;
  referenceDate?: Date;
  /** Admin: export semua karyawan + kolom nama */
  teamExport?: boolean;
}

export async function exportAttendanceExcel({
  records,
  filter,
  employeeName = "Karyawan",
  employeeEmail = "—",
  department = "—",
  referenceDate = new Date(),
  teamExport = false,
}: ExportAttendanceOptions): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;

  const filtered = filterAttendanceByPeriod(records, filter, referenceDate);
  const periodLabel = getPeriodLabel(filter, referenceDate);
  const exportedAt = new Date().toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const lastCol = teamExport ? 9 : 8;
  const headers = teamExport
    ? ["No", "Nama Karyawan", "Tanggal", "Jam Masuk", "Jam Pulang", "Durasi Kerja", "Status", "Lokasi"]
    : ["No", "Tanggal", "Jam Masuk", "Jam Pulang", "Durasi Kerja", "Status", "Lokasi"];

  const wb = new ExcelJS.Workbook();
  wb.creator = "HR System";
  wb.created = new Date();

  const ws = wb.addWorksheet("Riwayat Absensi", {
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

  ws.columns = teamExport
    ? [
        { width: 3 },
        { width: 8 },
        { width: 24 },
        { width: 22 },
        { width: 13 },
        { width: 13 },
        { width: 16 },
        { width: 14 },
        { width: 36 },
      ]
    : [
        { width: 3 },
        { width: 8 },
        { width: 22 },
        { width: 13 },
        { width: 13 },
        { width: 16 },
        { width: 14 },
        { width: 38 },
      ];

  const indigo = "FF4338CA";
  const indigoDark = "FF3730A3";
  const indigoLight = "FFEEF2FF";
  const slate = "FF64748B";
  const dark = "FF0F172A";
  const white = "FFFFFFFF";
  const border = { style: "thin" as const, color: { argb: "FFE2E8F0" } };

  const titleRow = ws.addRow(["", "HR SYSTEM"]);
  titleRow.height = 36;
  ws.mergeCells(1, 2, 1, lastCol);
  for (let c = 1; c <= lastCol; c++) {
    titleRow.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigo } };
  }
  titleRow.getCell(2).font = { name: "Calibri", size: 20, bold: true, color: { argb: white } };
  titleRow.getCell(2).alignment = { vertical: "middle", indent: 1 };

  const subRow = ws.addRow([
    "",
    teamExport ? "Laporan Riwayat Absensi — Semua Karyawan" : "Laporan Riwayat Absensi Karyawan",
  ]);
  subRow.height = 24;
  ws.mergeCells(2, 2, 2, lastCol);
  for (let c = 1; c <= lastCol; c++) {
    subRow.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigoDark } };
  }
  subRow.getCell(2).font = { name: "Calibri", size: 11, color: { argb: white } };
  subRow.getCell(2).alignment = { vertical: "middle", indent: 1 };

  ws.addRow([]);

  const metaRows = teamExport
    ? [
        ["Periode", periodLabel],
        ["Cakupan", "Semua Karyawan"],
        ["Tanggal Ekspor", exportedAt],
        ["Total Data", `${filtered.length} baris`],
      ]
    : [
        ["Periode", periodLabel],
        ["Nama Karyawan", employeeName],
        ["Email", employeeEmail],
        ["Departemen", department],
        ["Tanggal Ekspor", exportedAt],
        ["Total Data", `${filtered.length} hari`],
      ];

  metaRows.forEach(([label, value], i) => {
    const row = ws.addRow(["", label, value]);
    row.height = 22;
    const labelCell = row.getCell(2);
    const valueCell = row.getCell(3);
    labelCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: slate } };
    valueCell.font = { name: "Calibri", size: 10, color: { argb: dark } };
    if (i === 0) {
      valueCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: indigo } };
    }
    ws.mergeCells(row.number, 3, row.number, lastCol);
    valueCell.alignment = { vertical: "middle" };
  });

  const counts = countByStatus(filtered);
  ws.addRow([]);

  const detailTitle = ws.addRow(["", "Detail Absensi"]);
  ws.mergeCells(detailTitle.number, 2, detailTitle.number, lastCol);
  detailTitle.getCell(2).font = { name: "Calibri", size: 12, bold: true, color: { argb: dark } };
  detailTitle.height = 26;

  const headerRowNum = ws.lastRow!.number + 1;
  const headerRow = ws.addRow(["", ...headers]);
  headerRow.height = 30;
  headerRow.eachCell((cell, col) => {
    if (col === 1) return;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: white } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigo } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = { top: border, left: border, bottom: border, right: border };
  });

  if (filtered.length === 0) {
    const emptyRow = ws.addRow(["", "Tidak ada data absensi untuk periode ini", ...Array(lastCol - 2).fill("")]);
    ws.mergeCells(emptyRow.number, 2, emptyRow.number, lastCol);
    emptyRow.getCell(2).font = { name: "Calibri", size: 10, italic: true, color: { argb: slate } };
    emptyRow.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
    emptyRow.height = 36;
    for (let c = 2; c <= lastCol; c++) {
      emptyRow.getCell(c).border = { top: border, left: border, bottom: border, right: border };
      emptyRow.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    }
  } else {
    filtered.forEach((record, index) => {
      const checkOut =
        record.checkOut && record.checkOut !== "Belum pulang" ? record.checkOut : "Belum pulang";
      const rowValues = teamExport
        ? [
            "",
            index + 1,
            record.fullname ?? "—",
            record.date,
            record.checkIn ?? "—",
            checkOut,
            formatRecordDuration(record),
            STATUS_LABELS[record.status] ?? record.status,
            record.location ?? "—",
          ]
        : [
            "",
            index + 1,
            record.date,
            record.checkIn ?? "—",
            checkOut,
            formatRecordDuration(record),
            STATUS_LABELS[record.status] ?? record.status,
            record.location ?? "—",
          ];
      const row = ws.addRow(rowValues);
      row.height = 26;
      const isEven = index % 2 === 0;
      const rowBg = isEven ? "FFFFFFFF" : "FFF8FAFC";
      const statusColor = STATUS_COLORS[record.status] ?? dark;
      const statusBg = STATUS_BG[record.status] ?? "FFF1F5F9";
      const statusCol = teamExport ? 8 : 7;
      const lokasiCol = teamExport ? 9 : 8;
      const tanggalCol = teamExport ? 4 : 3;
      const nameCol = teamExport ? 3 : -1;

      row.eachCell((cell, col) => {
        if (col === 1) return;
        cell.border = { top: border, left: border, bottom: border, right: border };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
        cell.font = { name: "Calibri", size: 10, color: { argb: dark } };
        cell.alignment = { vertical: "middle", horizontal: "center" };

        if (col === nameCol || col === tanggalCol) {
          cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
        } else if (col === statusCol) {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: statusColor } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: statusBg } };
        } else if (col === lokasiCol) {
          cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true, indent: 1 };
        } else if (col >= (teamExport ? 5 : 4) && col <= (teamExport ? 7 : 6)) {
          cell.font = { name: "Consolas", size: 10, color: { argb: dark } };
        }
      });
    });
  }

  ws.addRow([]);
  ws.addRow([]);

  const summaryTitle = ws.addRow(["", "Ringkasan Periode"]);
  ws.mergeCells(summaryTitle.number, 2, summaryTitle.number, lastCol);
  summaryTitle.getCell(2).font = { name: "Calibri", size: 12, bold: true, color: { argb: dark } };
  summaryTitle.height = 26;

  const summaryData: [string, number | string][] = [
    ["Hadir", counts.hadir],
    ["Telat", counts.telat],
    ["Tidak Hadir", counts.absent],
    ["WFH", counts.wfh],
    ["Total Jam Kerja", totalWorkHours(filtered)],
  ];

  summaryData.forEach(([label, value]) => {
    const row = ws.addRow(["", label, value]);
    row.height = 22;
    row.getCell(2).font = { name: "Calibri", size: 10, color: { argb: slate } };
    row.getCell(3).font = { name: "Calibri", size: 10, bold: true, color: { argb: dark } };
    row.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigoLight } };
    row.getCell(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: indigoLight } };
    row.getCell(2).alignment = { vertical: "middle", indent: 1 };
    row.getCell(3).alignment = { vertical: "middle", horizontal: "right", indent: 1 };
    for (let c = 2; c <= 3; c++) {
      row.getCell(c).border = { top: border, left: border, bottom: border, right: border };
    }
    ws.mergeCells(row.number, 3, row.number, 5);
  });

  const noteRow = ws.addRow(["", "Dokumen ini dibuat otomatis oleh HR System"]);
  ws.mergeCells(noteRow.number, 2, noteRow.number, lastCol);
  noteRow.getCell(2).font = { name: "Calibri", size: 9, italic: true, color: { argb: slate } };
  noteRow.getCell(2).alignment = { horizontal: "center" };

  ws.autoFilter = {
    from: { row: headerRowNum, column: 2 },
    to: { row: headerRowNum + Math.max(filtered.length, 1), column: lastCol },
  };

  ws.views = [{ state: "frozen", ySplit: headerRowNum, showGridLines: false }];

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const prefix = teamExport ? "Absensi_Tim" : "Absensi";
  link.download = `${prefix}_${getFilterFileSlug(filter, referenceDate)}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
