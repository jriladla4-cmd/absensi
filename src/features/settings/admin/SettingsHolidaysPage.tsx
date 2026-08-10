"use client";

import { useState } from "react";
import { Calendar, Download, Plus, Trash2 } from "lucide-react";
import type { Holiday } from "@/services/settings.service";
import type { SettingsUiStyle } from "../types";
import { EmployeeSelect } from "@/features/employees/EmployeeSelect";

function formatHolidayDate(dateKey: string) {
  const d = new Date(`${dateKey}T00:00:00`);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long" });
}

interface SettingsHolidaysPageProps {
  holidays: Holiday[];
  year: number;
  loading: boolean;
  saving: boolean;
  onYearChange: (year: number) => void;
  onCreate: (data: { dateKey: string; name: string; holidayType: "national" | "custom" }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onImportNational: (year: number) => Promise<void>;
  ui: SettingsUiStyle;
  noticeBanner?: React.ReactNode;
}

export function SettingsHolidaysPage({
  holidays,
  year,
  loading,
  saving,
  onYearChange,
  onCreate,
  onDelete,
  onImportNational,
  ui,
  noticeBanner,
}: SettingsHolidaysPageProps) {
  const { txt, sub, dim, divC, darkMode, glass, rowDivider } = ui;
  const [dateKey, setDateKey] = useState("");
  const [name, setName] = useState("");

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs px-1" style={{ color: sub }}>
            Kalender hari libur nasional & cuti bersama
          </p>
          <EmployeeSelect
            ui={ui}
            value={String(year)}
            onChange={(v) => onYearChange(Number(v))}
            options={[2025, 2026, 2027].map((y) => ({ value: String(y), label: String(y) }))}
          />
        </div>

        <div className="rounded-2xl p-4" style={glass}>
          <p className="text-sm font-bold mb-3" style={{ color: txt }}>+ Tambah Hari Libur</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
            <input type="date" value={dateKey} onChange={(e) => setDateKey(e.target.value)} className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama libur" className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!dateKey || !name.trim() || saving}
              onClick={() => void onCreate({ dateKey, name: name.trim(), holidayType: "custom" }).then(() => { setDateKey(""); setName(""); })}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 flex items-center gap-2"
              style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
            >
              <Plus className="w-4 h-4" /> Tambah
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void onImportNational(year)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
              style={{ ...glass, color: txt }}
            >
              <Download className="w-4 h-4" /> Import Hari Libur Nasional
            </button>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden" style={glass}>
          <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: `1px solid ${divC}` }}>
            <Calendar className="w-4 h-4 text-indigo-400" />
            <p className="text-sm font-bold" style={{ color: txt }}>Hari Libur {year}</p>
          </div>
          {loading ? (
            <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
          ) : holidays.length === 0 ? (
            <p className="text-center py-12 text-sm" style={{ color: sub }}>Belum ada hari libur</p>
          ) : (
            holidays.map((h, i) => (
              <div key={h.id} className="px-4 py-3 flex items-center gap-3" style={rowDivider(i < holidays.length - 1)}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold" style={{ color: txt }}>
                    {formatHolidayDate(h.dateKey)} — {h.name}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: dim }}>
                    {h.holidayType === "national" ? "Nasional" : "Custom"}
                  </p>
                </div>
                {h.holidayType === "custom" && (
                  <button type="button" onClick={() => void onDelete(h.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ background: "rgba(239,68,68,0.1)" }}>
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
