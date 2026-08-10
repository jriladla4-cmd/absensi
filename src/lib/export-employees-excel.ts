import type { EmployeeRecord } from "@/types/user";

export async function exportEmployeesExcel(employees: EmployeeRecord[]): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Data Karyawan");

  ws.columns = [
    { header: "ID Karyawan", key: "employeeId", width: 14 },
    { header: "NIK", key: "nik", width: 18 },
    { header: "Nama", key: "fullname", width: 28 },
    { header: "Email", key: "email", width: 30 },
    { header: "Telepon", key: "phone", width: 16 },
    { header: "Alamat", key: "address", width: 36 },
    { header: "Departemen", key: "departmentName", width: 20 },
    { header: "Divisi", key: "divisionName", width: 18 },
    { header: "Jabatan", key: "positionName", width: 20 },
    { header: "Role", key: "role", width: 12 },
    { header: "Status Akun", key: "status", width: 12 },
    { header: "Status Kepegawaian", key: "employmentStatus", width: 18 },
    { header: "Tanggal Bergabung", key: "joinDate", width: 16 },
  ];

  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4338CA" } };

  for (const emp of employees) {
    ws.addRow({
      employeeId: emp.employeeId,
      nik: emp.nik ?? "—",
      fullname: emp.fullname,
      email: emp.email,
      phone: emp.phone ?? "—",
      address: emp.address ?? "—",
      departmentName: emp.departmentName ?? "—",
      divisionName: emp.divisionName ?? "—",
      positionName: emp.positionName ?? "—",
      role: emp.role,
      status: emp.status === "active" ? "Aktif" : "Nonaktif",
      employmentStatus: emp.employmentStatus ?? "active",
      joinDate: emp.joinDate ?? "—",
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `Data_Karyawan_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
}
