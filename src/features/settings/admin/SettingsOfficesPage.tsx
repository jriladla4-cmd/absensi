"use client";

import { useState } from "react";
import { Edit3, MapPin, Plus, Trash2 } from "lucide-react";
import { LocationMap } from "@/features/attendance/components/LocationMapLoader";
import type { OfficeRecord } from "@/services/settings.service";
import type { SettingsUiStyle } from "../types";

interface SettingsOfficesPageProps {
  offices: OfficeRecord[];
  loading: boolean;
  saving: boolean;
  onCreate: (data: {
    name: string;
    address?: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
  }) => Promise<void>;
  onUpdate: (
    id: number,
    data: Partial<{
      name: string;
      address: string;
      latitude: number;
      longitude: number;
      radiusMeters: number;
    }>
  ) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  ui: SettingsUiStyle;
  noticeBanner?: React.ReactNode;
}

export function SettingsOfficesPage({
  offices,
  loading,
  saving,
  onCreate,
  onUpdate,
  onDelete,
  ui,
  noticeBanner,
}: SettingsOfficesPageProps) {
  const { txt, sub, dim, divC, darkMode, glass } = ui;
  const [form, setForm] = useState({
    name: "",
    address: "",
    latitude: "-6.1816664",
    longitude: "106.802901",
    radiusMeters: "100",
  });
  const [editId, setEditId] = useState<number | null>(null);
  const [previewId, setPreviewId] = useState<number | null>(null);

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  const preview = offices.find((o) => o.id === previewId) ?? offices[0];

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <p className="text-xs px-1" style={{ color: sub }}>
          Lokasi kantor untuk geofencing absensi GPS
        </p>

        <div className="rounded-2xl p-4" style={glass}>
          <p className="text-sm font-bold mb-3" style={{ color: txt }}>+ Tambah Lokasi Baru</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nama lokasi" className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="Alamat" className="px-3 py-2.5 rounded-xl text-sm outline-none sm:col-span-2" style={inputStyle} />
            <input value={form.latitude} onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))} placeholder="Latitude" className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <input value={form.longitude} onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))} placeholder="Longitude" className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
            <input value={form.radiusMeters} onChange={(e) => setForm((f) => ({ ...f, radiusMeters: e.target.value }))} placeholder="Radius (meter)" className="px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>
          <div className="h-40 rounded-xl overflow-hidden mb-3">
            <LocationMap
              latitude={Number(form.latitude) || -6.18}
              longitude={Number(form.longitude) || 106.8}
              accuracy={Number(form.radiusMeters) || 100}
            />
          </div>
          <button
            type="button"
            disabled={!form.name.trim() || saving}
            onClick={() => void onCreate({
              name: form.name.trim(),
              address: form.address.trim() || undefined,
              latitude: Number(form.latitude),
              longitude: Number(form.longitude),
              radiusMeters: Number(form.radiusMeters) || 100,
            }).then(() => setForm({ name: "", address: "", latitude: "-6.1816664", longitude: "106.802901", radiusMeters: "100" }))}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 flex items-center gap-2"
            style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
          >
            <Plus className="w-4 h-4" /> Tambah Lokasi
          </button>
        </div>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : (
          offices.map((office) => (
            <div key={office.id} className="rounded-2xl p-4" style={glass}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(99,102,241,0.1)" }}>
                  <MapPin className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  {editId === office.id ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <OfficeEditForm office={office} inputStyle={inputStyle} saving={saving} onSave={(data) => void onUpdate(office.id, data).then(() => setEditId(null))} onCancel={() => setEditId(null)} />
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-bold" style={{ color: txt }}>{office.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: sub }}>{office.address || "—"}</p>
                      <p className="text-xs mt-1" style={{ color: dim }}>
                        radius: {office.radiusMeters}m · {office.latitude.toFixed(5)}, {office.longitude.toFixed(5)}
                      </p>
                    </>
                  )}
                </div>
                {editId !== office.id && (
                  <div className="flex gap-1 flex-shrink-0">
                    <button type="button" onClick={() => setPreviewId(office.id)} className="px-2 py-1 rounded-lg text-[10px] font-bold" style={{ ...glass, color: sub }}>Peta</button>
                    <button type="button" onClick={() => setEditId(office.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={glass}>
                      <Edit3 className="w-3.5 h-3.5" style={{ color: txt }} />
                    </button>
                    <button type="button" onClick={() => void onDelete(office.id)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ background: "rgba(239,68,68,0.1)" }}>
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {preview && !loading && (
          <div className="rounded-2xl overflow-hidden" style={glass}>
            <div className="h-48">
              <LocationMap latitude={preview.latitude} longitude={preview.longitude} accuracy={preview.radiusMeters} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function OfficeEditForm({
  office,
  inputStyle,
  saving,
  onSave,
  onCancel,
}: {
  office: OfficeRecord;
  inputStyle: React.CSSProperties;
  saving: boolean;
  onSave: (data: { name: string; address: string; latitude: number; longitude: number; radiusMeters: number }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(office.name);
  const [address, setAddress] = useState(office.address ?? "");
  const [latitude, setLatitude] = useState(String(office.latitude));
  const [longitude, setLongitude] = useState(String(office.longitude));
  const [radiusMeters, setRadiusMeters] = useState(String(office.radiusMeters));

  return (
    <>
      <input value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none sm:col-span-2" style={inputStyle} />
      <input value={address} onChange={(e) => setAddress(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none sm:col-span-2" style={inputStyle} />
      <input value={latitude} onChange={(e) => setLatitude(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
      <input value={longitude} onChange={(e) => setLongitude(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
      <input value={radiusMeters} onChange={(e) => setRadiusMeters(e.target.value)} className="px-3 py-2 rounded-xl text-sm outline-none" style={inputStyle} />
      <div className="flex gap-2 sm:col-span-2">
        <button type="button" disabled={saving} onClick={() => onSave({ name, address, latitude: Number(latitude), longitude: Number(longitude), radiusMeters: Number(radiusMeters) })} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ background: "#6366f1" }}>Simpan</button>
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={inputStyle}>Batal</button>
      </div>
    </>
  );
}
