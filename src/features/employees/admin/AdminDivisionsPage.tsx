"use client";

import { useState } from "react";
import { Building2, Edit3, Plus, Trash2, Users } from "lucide-react";
import type { DepartmentOption } from "@/types/user";
import type { AdminDivision } from "@/services/admin-employees.service";
import type { EmployeeUiStyle } from "../types";
import { EmployeeSelect } from "../EmployeeSelect";

interface AdminDivisionsPageProps {
  divisions: AdminDivision[];
  departments: DepartmentOption[];
  loading: boolean;
  saving: boolean;
  onCreate: (payload: { name: string; description?: string; departmentId?: number }) => Promise<void>;
  onUpdate: (id: number, name: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function AdminDivisionsPage({
  divisions,
  departments,
  loading,
  saving,
  onCreate,
  onUpdate,
  onDelete,
  ui,
  noticeBanner,
}: AdminDivisionsPageProps) {
  const { txt, sub, dim, divC, darkMode, glass } = ui;
  const [name, setName] = useState("");
  const [deptId, setDeptId] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <div className="rounded-2xl p-4 flex flex-col gap-3" style={glass}>
          <p className="text-sm font-bold" style={{ color: txt }}>Tambah Divisi</p>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama divisi" className="w-full px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          <EmployeeSelect
            ui={ui}
            value={deptId}
            onChange={setDeptId}
            placeholder="Departemen (opsional)"
            options={[
              { value: "", label: "Departemen (opsional)" },
              ...departments.map((d) => ({ value: String(d.id), label: d.name })),
            ]}
          />
          <button
            type="button"
            disabled={!name.trim() || saving}
            onClick={() => void onCreate({ name: name.trim(), departmentId: deptId ? Number(deptId) : undefined }).then(() => { setName(""); setDeptId(""); })}
            className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-50"
            style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
          >
            <Plus className="w-4 h-4 inline mr-1" /> Tambah Divisi
          </button>
        </div>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : divisions.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Belum ada divisi</p>
        ) : (
          divisions.map((div) => (
            <div key={div.id} className="rounded-2xl p-4" style={glass}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(99,102,241,0.1)" }}>
                  <Building2 className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="flex-1">
                  {editId === div.id ? (
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
                  ) : (
                    <>
                      <p className="text-sm font-bold" style={{ color: txt }}>{div.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: dim }}>{div.departmentName ?? "Tanpa departemen"}</p>
                      <p className="text-xs mt-1 flex items-center gap-1" style={{ color: sub }}><Users className="w-3 h-3" /> {div.employeeCount} karyawan</p>
                    </>
                  )}
                </div>
                <div className="flex gap-1">
                  {editId === div.id ? (
                    <button type="button" disabled={saving} onClick={() => void onUpdate(div.id, editName.trim()).then(() => setEditId(null))} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ background: "#6366f1" }}>Simpan</button>
                  ) : (
                    <button type="button" onClick={() => { setEditId(div.id); setEditName(div.name); }} className="w-8 h-8 flex items-center justify-center rounded-lg" style={glass}><Edit3 className="w-3.5 h-3.5" style={{ color: txt }} /></button>
                  )}
                  <button type="button" onClick={() => void onDelete(div.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ background: "rgba(239,68,68,0.1)" }}><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
