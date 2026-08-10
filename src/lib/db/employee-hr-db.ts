import { query, queryOne } from "@/lib/pg";

export type ContractStatus = "active" | "expiring" | "expired";

export type EmployeeContractRow = {
  id: number;
  userId: number;
  title: string;
  contractType: string;
  startDate: string;
  endDate: string;
  fileName: string | null;
  fileData: string | null;
  mimeType: string;
  createdAt: string;
  status: ContractStatus;
  daysRemaining: number | null;
};

export type EmployeeDocumentRow = {
  id: number;
  userId: number;
  docType: "ktp" | "ijazah" | "npwp" | "other";
  fileName: string;
  status: "pending" | "verified" | "rejected";
  notes: string | null;
  createdAt: string;
};

type ContractDbRow = {
  id: number;
  user_id: number;
  title: string;
  contract_type: string;
  start_date: string;
  end_date: string;
  file_name: string | null;
  file_data: string | null;
  mime_type: string;
  created_at: string;
};

type DocumentDbRow = {
  id: number;
  user_id: number;
  doc_type: string;
  file_name: string;
  status: string;
  notes: string | null;
  created_at: string;
};

function computeContractStatus(endDate: string): { status: ContractStatus; daysRemaining: number | null } {
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return { status: "active", daysRemaining: null };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const diffMs = end.getTime() - today.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) return { status: "expired", daysRemaining: days };
  if (days <= 30) return { status: "expiring", daysRemaining: days };
  return { status: "active", daysRemaining: days };
}

function mapContract(row: ContractDbRow, includeFile = false): EmployeeContractRow {
  const { status, daysRemaining } = computeContractStatus(row.end_date);
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    contractType: row.contract_type,
    startDate: row.start_date,
    endDate: row.end_date,
    fileName: row.file_name,
    fileData: includeFile ? row.file_data : null,
    mimeType: row.mime_type,
    createdAt: row.created_at,
    status,
    daysRemaining,
  };
}

function mapDocument(row: DocumentDbRow): EmployeeDocumentRow {
  return {
    id: row.id,
    userId: row.user_id,
    docType: row.doc_type as EmployeeDocumentRow["docType"],
    fileName: row.file_name,
    status: row.status as EmployeeDocumentRow["status"],
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export async function listContractsForUser(userId: number): Promise<EmployeeContractRow[]> {
  const { rows } = await query<ContractDbRow>(
    `SELECT id, user_id, title, contract_type, start_date, end_date, file_name, mime_type, created_at
     FROM employee_contracts
     WHERE user_id = $1
     ORDER BY end_date DESC`,
    [userId]
  );
  return rows.map((r) => mapContract({ ...r, file_data: null }));
}

export async function getContractForUser(
  userId: number,
  contractId: number
): Promise<EmployeeContractRow | null> {
  const row = await queryOne<ContractDbRow>(
    `SELECT id, user_id, title, contract_type, start_date, end_date, file_name, file_data, mime_type, created_at
     FROM employee_contracts
     WHERE id = $1 AND user_id = $2`,
    [contractId, userId]
  );
  return row ? mapContract(row, true) : null;
}

export async function createContract(data: {
  userId: number;
  title: string;
  contractType: string;
  startDate: string;
  endDate: string;
  fileName?: string;
  fileData?: string;
  mimeType?: string;
  createdBy: number;
}) {
  const row = await queryOne<ContractDbRow>(
    `INSERT INTO employee_contracts
       (user_id, title, contract_type, start_date, end_date, file_name, file_data, mime_type, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, user_id, title, contract_type, start_date, end_date, file_name, file_data, mime_type, created_at`,
    [
      data.userId,
      data.title,
      data.contractType,
      data.startDate,
      data.endDate,
      data.fileName ?? null,
      data.fileData ?? null,
      data.mimeType ?? "application/pdf",
      data.createdBy,
    ]
  );
  if (!row) throw new Error("Gagal membuat kontrak");
  return mapContract(row);
}

export async function listDocumentsForUser(userId: number): Promise<EmployeeDocumentRow[]> {
  const { rows } = await query<DocumentDbRow>(
    `SELECT id, user_id, doc_type, file_name, status, notes, created_at
     FROM employee_documents
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapDocument);
}

export async function getDocumentForUser(
  userId: number,
  documentId: number
): Promise<(EmployeeDocumentRow & { fileData: string; mimeType: string }) | null> {
  const row = await queryOne<DocumentDbRow & { file_data: string; mime_type: string }>(
    `SELECT id, user_id, doc_type, file_name, status, notes, created_at, file_data, mime_type
     FROM employee_documents
     WHERE id = $1 AND user_id = $2`,
    [documentId, userId]
  );
  if (!row) return null;
  return {
    ...mapDocument(row),
    fileData: row.file_data,
    mimeType: row.mime_type,
  };
}

export async function createDocument(data: {
  userId: number;
  docType: "ktp" | "ijazah" | "npwp" | "other";
  fileName: string;
  fileData: string;
  mimeType: string;
}) {
  const row = await queryOne<DocumentDbRow>(
    `INSERT INTO employee_documents (user_id, doc_type, file_name, file_data, mime_type)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, doc_type, file_name, status, notes, created_at`,
    [data.userId, data.docType, data.fileName, data.fileData, data.mimeType]
  );
  if (!row) throw new Error("Gagal mengunggah dokumen");
  return mapDocument(row);
}

export type AdminContractRow = EmployeeContractRow & {
  employeeName: string;
  employeeId: string;
};

export type AdminDocumentRow = EmployeeDocumentRow & {
  employeeName: string;
  employeeId: string;
};

export async function listAllContracts(): Promise<AdminContractRow[]> {
  const { rows } = await query<ContractDbRow & { fullname: string; employee_id: string }>(
    `SELECT c.id, c.user_id, c.title, c.contract_type, c.start_date, c.end_date,
            c.file_name, c.mime_type, c.created_at, u.fullname, u.employee_id
     FROM employee_contracts c
     JOIN users u ON u.id = c.user_id
     ORDER BY c.end_date DESC`
  );
  return rows.map((r) => ({
    ...mapContract({ ...r, file_data: null }),
    employeeName: r.fullname,
    employeeId: r.employee_id,
  }));
}

export async function deleteContract(id: number) {
  await query(`DELETE FROM employee_contracts WHERE id = $1`, [id]);
}

export async function listAllDocuments(statusFilter?: string): Promise<AdminDocumentRow[]> {
  const params: unknown[] = [];
  let where = "";
  if (statusFilter && statusFilter !== "all") {
    where = `WHERE d.status = $1`;
    params.push(statusFilter);
  }
  const { rows } = await query<DocumentDbRow & { fullname: string; employee_id: string }>(
    `SELECT d.id, d.user_id, d.doc_type, d.file_name, d.status, d.notes, d.created_at,
            u.fullname, u.employee_id
     FROM employee_documents d
     JOIN users u ON u.id = d.user_id
     ${where}
     ORDER BY d.created_at DESC`,
    params
  );
  return rows.map((r) => ({
    ...mapDocument(r),
    employeeName: r.fullname,
    employeeId: r.employee_id,
  }));
}

export async function verifyDocument(
  id: number,
  status: "verified" | "rejected",
  verifiedBy: number,
  notes?: string
) {
  const row = await queryOne<DocumentDbRow>(
    `UPDATE employee_documents SET
      status = $1,
      notes = $2,
      verified_by = $3,
      verified_at = NOW()
     WHERE id = $4
     RETURNING id, user_id, doc_type, file_name, status, notes, created_at`,
    [status, notes?.trim() ?? null, verifiedBy, id]
  );
  if (!row) throw new Error("Dokumen tidak ditemukan");
  return mapDocument(row);
}

export async function getAdminDocumentFile(documentId: number) {
  const row = await queryOne<DocumentDbRow & { file_data: string; mime_type: string; fullname: string; employee_id: string }>(
    `SELECT d.id, d.user_id, d.doc_type, d.file_name, d.status, d.notes, d.created_at,
            d.file_data, d.mime_type, u.fullname, u.employee_id
     FROM employee_documents d
     JOIN users u ON u.id = d.user_id
     WHERE d.id = $1`,
    [documentId]
  );
  if (!row) return null;
  return {
    ...mapDocument(row),
    fileData: row.file_data,
    mimeType: row.mime_type,
    employeeName: row.fullname,
    employeeId: row.employee_id,
  };
}

export async function getAdminContractFile(contractId: number) {
  const row = await queryOne<ContractDbRow & { fullname: string; employee_id: string }>(
    `SELECT c.id, c.user_id, c.title, c.contract_type, c.start_date, c.end_date,
            c.file_name, c.file_data, c.mime_type, c.created_at, u.fullname, u.employee_id
     FROM employee_contracts c
     JOIN users u ON u.id = c.user_id
     WHERE c.id = $1`,
    [contractId]
  );
  if (!row) return null;
  return {
    ...mapContract(row, true),
    employeeName: row.fullname,
    employeeId: row.employee_id,
  };
}
