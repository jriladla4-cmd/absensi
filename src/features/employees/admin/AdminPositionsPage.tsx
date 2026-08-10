"use client";

import { useState } from "react";
import { Briefcase, Edit3, Plus, Trash2 } from "lucide-react";
import type { DepartmentOption } from "@/types/user";
import type { AdminPosition } from "@/services/admin-employees.service";
import type { EmployeeUiStyle } from "../types";
import { EmployeeSelect } from "../EmployeeSelect";

interface AdminPositionsPageProps {
  positions: AdminPosition[];
  departments: DepartmentOption[];
  loading: boolean;
  saving: boolean;
  onCreate: (departmentId: number, name: string) => Promise<void>;
  onUpdate: (id: number, name: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function AdminPositionsPage({
  positions,
  departments,
  loading,
  saving,
  onCreate,
  onUpdate,
  onDelete,
  ui,
  noticeBanner,
}: AdminPositionsPageProps) {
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
          <p className="text-sm font-bold" style={{ color: txt }}>Tambah Jabatan</p>
          <EmployeeSelect
            ui={ui}
            value={deptId}
            onChange={setDeptId}
            placeholder="Pilih departemen"
            options={[
              { value: "", label: "Pilih departemen" },
              ...departments.map((d) => ({ value: String(d.id), label: d.name })),
            ]}
          />
          <div className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama jabatan" className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <button
              type="button"
              disabled={!name.trim() || !deptId || saving}
              onClick={() => void onCreate(Number(deptId), name.trim()).then(() => setName(""))}
              className="px-4 py-2.5 rounded-xl text-white disabled:opacity-50"
              style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : positions.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Belum ada jabatan</p>
        ) : (
          positions.map((pos) => (
            <div key={pos.id} className="rounded-2xl p-4 flex items-center gap-3" style={glass}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(99,102,241,0.1)" }}>
                <Briefcase className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="flex-1 min-w-0">
                {editId === pos.id ? (
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
                ) : (
                  <>
                    <p className="text-sm font-bold" style={{ color: txt }}>{pos.name}</p>
                    <p className="text-xs" style={{ color: dim }}>{pos.departmentName ?? "—"}</p>
                  </>
                )}
              </div>
              <div className="flex gap-1">
                {editId === pos.id ? (
                  <button type="button" disabled={saving} onClick={() => void onUpdate(pos.id, editName.trim()).then(() => setEditId(null))} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ background: "#6366f1" }}>Simpan</button>
                ) : (
                  <button type="button" onClick={() => { setEditId(pos.id); setEditName(pos.name); }} className="w-8 h-8 flex items-center justify-center rounded-lg" style={glass}><Edit3 className="w-3.5 h-3.5" style={{ color: txt }} /></button>
                )}
                <button type="button" onClick={() => void onDelete(pos.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ background: "rgba(239,68,68,0.1)" }}><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
