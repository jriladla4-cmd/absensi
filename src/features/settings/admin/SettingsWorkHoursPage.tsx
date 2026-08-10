"use client";

import { useState } from "react";
import { Clock, Edit3, Plus, Trash2 } from "lucide-react";
import type { DepartmentOption } from "@/types/user";
import type { WorkShift } from "@/services/settings.service";
import type { SettingsUiStyle } from "../types";
import { EmployeeSelect } from "@/features/employees/EmployeeSelect";

interface SettingsWorkHoursPageProps {
  shifts: WorkShift[];
  departments: DepartmentOption[];
  loading: boolean;
  saving: boolean;
  onCreate: (data: {
    name: string;
    startTime: string;
    endTime: string;
    lateToleranceMinutes: number;
    departmentId?: number | null;
  }) => Promise<void>;
  onUpdate: (
    id: number,
    data: Partial<{
      name: string;
      startTime: string;
      endTime: string;
      lateToleranceMinutes: number;
      departmentId: number | null;
    }>
  ) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  ui: SettingsUiStyle;
  noticeBanner?: React.ReactNode;
}

export function SettingsWorkHoursPage({
  shifts,
  departments,
  loading,
  saving,
  onCreate,
  onUpdate,
  onDelete,
  ui,
  noticeBanner,
}: SettingsWorkHoursPageProps) {
  const { txt, sub, dim, divC, darkMode, glass } = ui;
  const [form, setForm] = useState({
    name: "",
    startTime: "08:00",
    endTime: "17:00",
    lateToleranceMinutes: "15",
    departmentId: "",
  });
  const [editId, setEditId] = useState<number | null>(null);

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <p className="text-xs px-1" style={{ color: sub }}>
          Atur jam kerja standar dan toleransi keterlambatan per shift
        </p>

        <div className="rounded-2xl p-4" style={glass}>
          <p className="text-sm font-bold mb-3" style={{ color: txt }}>+ Tambah Shift Baru</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nama shift" className="px-3 py-2.5 rounded-xl text-sm outline-none sm:col-span-2" style={inputStyle} />
            <input type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <input type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <input value={form.lateToleranceMinutes} onChange={(e) => setForm((f) => ({ ...f, lateToleranceMinutes: e.target.value }))} placeholder="Toleransi telat (menit)" className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <EmployeeSelect
              ui={ui}
              value={form.departmentId}
              onChange={(v) => setForm((f) => ({ ...f, departmentId: v }))}
              placeholder="Semua departemen"
              options={[
                { value: "", label: "Semua departemen" },
                ...departments.map((d) => ({ value: String(d.id), label: d.name })),
              ]}
            />
          </div>
          <button
            type="button"
            disabled={!form.name.trim() || saving}
            onClick={() => void onCreate({
              name: form.name.trim(),
              startTime: form.startTime,
              endTime: form.endTime,
              lateToleranceMinutes: Number(form.lateToleranceMinutes) || 15,
              departmentId: form.departmentId ? Number(form.departmentId) : null,
            }).then(() => setForm({ name: "", startTime: "08:00", endTime: "17:00", lateToleranceMinutes: "15", departmentId: "" }))}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 flex items-center gap-2"
            style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
          >
            <Plus className="w-4 h-4" /> Tambah Shift
          </button>
        </div>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : (
          shifts.map((shift) => (
            <div key={shift.id} className="rounded-2xl p-4" style={glass}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(245,158,11,0.1)" }}>
                  <Clock className="w-5 h-5 text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  {editId === shift.id ? (
                    <ShiftEditForm
                      shift={shift}
                      departments={departments}
                      ui={ui}
                      inputStyle={inputStyle}
                      saving={saving}
                      onSave={(data) => void onUpdate(shift.id, data).then(() => setEditId(null))}
                      onCancel={() => setEditId(null)}
                    />
                  ) : (
                    <>
                      <p className="text-sm font-bold" style={{ color: txt }}>{shift.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: sub }}>
                        {shift.startTime} – {shift.endTime} · toleransi {shift.lateToleranceMinutes} menit
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: dim }}>
                        {shift.departmentName ? `Departemen: ${shift.departmentName}` : "Semua departemen"}
                      </p>
                    </>
                  )}
                </div>
                {editId !== shift.id && (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setEditId(shift.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={glass}>
                      <Edit3 className="w-3.5 h-3.5" style={{ color: txt }} />
                    </button>
                    <button type="button" onClick={() => void onDelete(shift.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ background: "rgba(239,68,68,0.1)" }}>
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}

function ShiftEditForm({
  shift,
  departments,
  ui,
  inputStyle,
  saving,
  onSave,
  onCancel,
}: {
  shift: WorkShift;
  departments: DepartmentOption[];
  ui: SettingsUiStyle;
  inputStyle: React.CSSProperties;
  saving: boolean;
  onSave: (data: Partial<WorkShift & { departmentId: number | null }>) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(shift.name);
  const [startTime, setStartTime] = useState(shift.startTime);
  const [endTime, setEndTime] = useState(shift.endTime);
  const [lateToleranceMinutes, setLateToleranceMinutes] = useState(String(shift.lateToleranceMinutes));
  const [departmentId, setDepartmentId] = useState(shift.departmentId ? String(shift.departmentId) : "");

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <input value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none sm:col-span-2" style={inputStyle} />
      <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
      <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
      <input value={lateToleranceMinutes} onChange={(e) => setLateToleranceMinutes(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
      <EmployeeSelect
        ui={ui}
        value={departmentId}
        onChange={setDepartmentId}
        placeholder="Semua departemen"
        options={[
          { value: "", label: "Semua departemen" },
          ...departments.map((d) => ({ value: String(d.id), label: d.name })),
        ]}
      />
      <div className="flex gap-2 sm:col-span-2">
        <button type="button" disabled={saving} onClick={() => onSave({ name, startTime, endTime, lateToleranceMinutes: Number(lateToleranceMinutes), departmentId: departmentId ? Number(departmentId) : null })} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ background: "#6366f1" }}>Simpan</button>
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={inputStyle}>Batal</button>
      </div>
    </div>
  );
}
