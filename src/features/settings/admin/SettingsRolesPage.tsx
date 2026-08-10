"use client";

import { useState } from "react";
import { Edit3, Plus, Shield, Trash2 } from "lucide-react";
import type { AppRole } from "@/services/settings.service";
import type { SettingsUiStyle } from "../types";

interface SettingsRolesPageProps {
  roles: AppRole[];
  loading: boolean;
  saving: boolean;
  onCreate: (name: string, description?: string) => Promise<void>;
  onUpdate: (id: number, name: string, description?: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  ui: SettingsUiStyle;
  noticeBanner?: React.ReactNode;
}

export function SettingsRolesPage({
  roles,
  loading,
  saving,
  onCreate,
  onUpdate,
  onDelete,
  ui,
  noticeBanner,
}: SettingsRolesPageProps) {
  const { txt, sub, dim, divC, darkMode, glass } = ui;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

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
          Role aplikasi: Admin & Employee (sesuai login). Role tambahan opsional.
        </p>

        <div className="rounded-2xl p-4" style={glass}>
          <p className="text-sm font-bold mb-3" style={{ color: txt }}>+ Tambah Role Baru</p>
          <div className="flex flex-col gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama role"
              className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi (opsional)"
              className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
            <button
              type="button"
              disabled={!name.trim() || saving}
              onClick={() => void onCreate(name.trim(), description.trim() || undefined).then(() => {
                setName("");
                setDescription("");
              })}
              className="self-start px-4 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 flex items-center gap-2"
              style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
            >
              <Plus className="w-4 h-4" /> Tambah Role
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : (
          roles.map((role) => (
            <div key={role.id} className="rounded-2xl p-4" style={glass}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(99,102,241,0.1)" }}>
                  <Shield className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  {editId === role.id ? (
                    <div className="flex flex-col gap-2">
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        disabled={role.isSystem && role.slug === "admin"}
                        className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                        style={inputStyle}
                      />
                      <input
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Deskripsi"
                        className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-bold" style={{ color: txt }}>
                        {role.name}
                        {role.isSystem && (
                          <span className="ml-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg" style={{ background: "rgba(99,102,241,0.15)", color: "#818cf8" }}>
                            Default
                          </span>
                        )}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: dim }}>
                        {role.description || "—"} · {role.userCount} users
                      </p>
                    </>
                  )}
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  {editId === role.id ? (
                    <button
                      type="button"
                      disabled={saving || !editName.trim()}
                      onClick={() => void onUpdate(role.id, editName.trim(), editDesc.trim() || undefined).then(() => setEditId(null))}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-white"
                      style={{ background: "#6366f1" }}
                    >
                      Simpan
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setEditId(role.id); setEditName(role.name); setEditDesc(role.description ?? ""); }}
                      className="w-8 h-8 flex items-center justify-center rounded-lg"
                      style={glass}
                    >
                      <Edit3 className="w-3.5 h-3.5" style={{ color: txt }} />
                    </button>
                  )}
                  {!role.isSystem && (
                    <button
                      type="button"
                      onClick={() => void onDelete(role.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg"
                      style={{ background: "rgba(239,68,68,0.1)" }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
