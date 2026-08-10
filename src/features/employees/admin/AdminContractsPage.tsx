"use client";

import { useRef, useState } from "react";
import { Calendar, Download, FileText, Plus, Trash2, Upload } from "lucide-react";
import type { EmployeeRecord } from "@/types/user";
import type { AdminContract } from "@/services/admin-employees.service";
import type { EmployeeUiStyle } from "../types";
import { EmployeeSelect } from "../EmployeeSelect";

interface AdminContractsPageProps {
  contracts: AdminContract[];
  employees: EmployeeRecord[];
  loading: boolean;
  saving: boolean;
  onCreate: (payload: {
    userId: number;
    title: string;
    contractType: string;
    startDate: string;
    endDate: string;
    fileName?: string;
    fileData?: string;
    mimeType?: string;
  }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onDownload: (id: number) => void;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function AdminContractsPage({
  contracts,
  employees,
  loading,
  saving,
  onCreate,
  onDelete,
  onDownload,
  ui,
  noticeBanner,
}: AdminContractsPageProps) {
  const { txt, sub, dim, divC, darkMode, glass } = ui;
  const fileRef = useRef<HTMLInputElement>(null);
  const [showForm, setShowForm] = useState(false);
  const [userId, setUserId] = useState("");
  const [title, setTitle] = useState("");
  const [contractType, setContractType] = useState("pkwt");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  const resetForm = () => {
    setUserId(""); setTitle(""); setStartDate(""); setEndDate(""); setFile(null);
    setShowForm(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = () => {
    if (!userId || !title || !startDate || !endDate) return;
    const submit = (fileData?: string, fileName?: string, mimeType?: string) => {
      void onCreate({
        userId: Number(userId),
        title: title.trim(),
        contractType,
        startDate,
        endDate,
        fileName,
        fileData,
        mimeType,
      }).then(resetForm);
    };
    if (!file) return submit();
    const reader = new FileReader();
    reader.onload = () => submit(String(reader.result ?? ""), file.name, file.type || "application/pdf");
    reader.readAsDataURL(file);
  };

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="w-full py-3 rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2"
          style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
        >
          <Plus className="w-4 h-4" /> Upload Kontrak Karyawan
        </button>

        {showForm && (
          <div className="rounded-2xl p-4 flex flex-col gap-3" style={glass}>
            <EmployeeSelect
              ui={ui}
              value={userId}
              onChange={setUserId}
              placeholder="Pilih karyawan"
              options={[
                { value: "", label: "Pilih karyawan" },
                ...employees
                  .filter((e) => e.role === "employee")
                  .map((e) => ({ value: String(e.id), label: `${e.fullname} (${e.employeeId})` })),
              ]}
            />
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul kontrak" className="w-full px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <EmployeeSelect
              ui={ui}
              value={contractType}
              onChange={setContractType}
              placeholder="Tipe kontrak"
              options={[
                { value: "pkwt", label: "PKWT" },
                { value: "pkwtt", label: "PKWTT" },
                { value: "magang", label: "Magang" },
                { value: "probation", label: "Probation" },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <button type="button" onClick={() => fileRef.current?.click()} className="w-full py-6 rounded-xl border-2 border-dashed text-xs font-bold flex flex-col items-center gap-1" style={{ borderColor: "rgba(99,102,241,0.3)", color: sub }}>
              <Upload className="w-5 h-5 text-indigo-400" />
              {file ? file.name : "Lampiran kontrak (opsional)"}
            </button>
            <button type="button" disabled={saving || !userId || !title} onClick={handleSubmit} className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-50" style={{ background: "#6366f1" }}>
              {saving ? "Menyimpan..." : "Simpan Kontrak"}
            </button>
          </div>
        )}

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : contracts.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Belum ada kontrak</p>
        ) : (
          contracts.map((c) => (
            <div key={c.id} className="rounded-2xl p-4" style={glass}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold" style={{ color: txt }}>{c.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: sub }}>{c.employeeName} · {c.employeeId}</p>
                  <p className="text-xs mt-1 flex items-center gap-1" style={{ color: dim }}><Calendar className="w-3 h-3" /> {c.startDate} — {c.endDate}</p>
                </div>
                <div className="flex gap-1">
                  {c.fileName && (
                    <button type="button" onClick={() => onDownload(c.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={glass}><Download className="w-3.5 h-3.5 text-indigo-400" /></button>
                  )}
                  <button type="button" onClick={() => void onDelete(c.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ background: "rgba(239,68,68,0.1)" }}><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
