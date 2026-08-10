"use client";

import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Camera,
  Edit3,
  ImageIcon,
  Mail,
  MapPin,
  Phone,
  Shield,
  Trash2,
  User,
  X,
} from "lucide-react";
import type { PublicUser } from "@/types/user";
import type { EmployeeUiStyle } from "./types";
import { ProfilePhotoCamera } from "./ProfilePhotoCamera";
import { EMPLOYMENT_STATUS_COLORS, EMPLOYMENT_STATUS_LABELS } from "./constants";

interface EmployeeSelfPageProps {
  user: PublicUser;
  onSave: (payload: {
    fullname: string;
    phone: string;
    profilePhoto: string | null;
  }) => Promise<void>;
  saving: boolean;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

async function compressProfilePhoto(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Gagal memuat gambar"));
    image.src = dataUrl;
  });

  const maxSide = 512;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function EmployeeSelfPage({
  user,
  onSave,
  saving,
  ui,
  noticeBanner,
}: EmployeeSelfPageProps) {
  const { txt, sub, dim, divC, darkMode, glass, rowDivider } = ui;
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [fullname, setFullname] = useState(user.fullname);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [photo, setPhoto] = useState<string | null>(user.profilePhoto);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  const syncFromUser = () => {
    setFullname(user.fullname);
    setPhone(user.phone ?? "");
    setPhoto(user.profilePhoto);
    setLocalError(null);
    setFilePreview(null);
    setShowCamera(false);
  };

  useEffect(() => {
    if (!editing) {
      setFullname(user.fullname);
      setPhone(user.phone ?? "");
      setPhoto(user.profilePhoto);
    }
  }, [user.id, user.fullname, user.phone, user.profilePhoto, editing]);

  const cancelEdit = () => {
    syncFromUser();
    setEditing(false);
  };

  const initials = (editing ? fullname : user.fullname)
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const displayName = editing ? fullname : user.fullname;
  const displayPhone = editing ? phone : (user.phone ?? "");
  const displayPhoto = editing ? photo : user.profilePhoto;

  const inputStyle = {
    background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
    border: `1px solid ${divC}`,
    color: txt,
  };

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLocalError("Pilih file gambar (JPG/PNG/WebP)");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setLocalError("Ukuran file maksimal 8MB");
      return;
    }
    setPhotoBusy(true);
    setLocalError(null);
    try {
      const compressed = await compressProfilePhoto(file);
      if (compressed.length > 900_000) {
        setLocalError("Foto masih terlalu besar setelah kompresi. Coba gambar lain.");
        return;
      }
      setFilePreview(compressed);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Gagal memproses foto");
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSave = async () => {
    try {
      await onSave({
        fullname: fullname.trim(),
        phone: phone.trim(),
        profilePhoto: photo,
      });
      setEditing(false);
    } catch {
      /* parent shows notice */
    }
  };

  const empStatus = user.employmentStatus ?? "active";
  const statusColor = EMPLOYMENT_STATUS_COLORS[empStatus];
  const statusLabel = EMPLOYMENT_STATUS_LABELS[empStatus];

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <div
          className="rounded-2xl p-6 flex flex-col items-center"
          style={{
            background: "linear-gradient(135deg,#312e81,#4c1d95)",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <div className="relative mb-4 shrink-0" style={{ width: 96, height: 96 }}>
            {displayPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayPhoto}
                alt="Foto profil"
                className="rounded-2xl object-cover border-2 border-white/35"
                style={{ width: 96, height: 96 }}
              />
            ) : (
              <div
                className="rounded-2xl flex items-center justify-center text-white font-black text-2xl"
                style={{ width: 96, height: 96, background: "rgba(255,255,255,0.22)" }}
              >
                {initials}
              </div>
            )}
            {editing ? (
              <button
                type="button"
                disabled={photoBusy || saving}
                onClick={() => {
                  setLocalError(null);
                  setShowCamera(true);
                }}
                className="absolute flex items-center justify-center rounded-full text-white shadow-md disabled:opacity-50 hover:opacity-90"
                style={{
                  width: 32,
                  height: 32,
                  right: -4,
                  bottom: -4,
                  background: "#4f46e5",
                  border: "2px solid rgba(255,255,255,0.9)",
                  zIndex: 2,
                }}
                title="Ambil dari kamera"
                aria-label="Ambil dari kamera"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => void onPickFile(e.target.files?.[0])}
          />

          <p className="text-lg font-black text-white text-center">{displayName}</p>
          <p className="text-indigo-200 text-sm mt-0.5 text-center">
            {user.position ?? "—"} · {user.department ?? "—"}
          </p>

          {editing ? (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <button
                type="button"
                disabled={photoBusy || saving}
                onClick={() => {
                  setLocalError(null);
                  setShowCamera(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50"
                style={{ background: "rgba(255,255,255,0.2)" }}
              >
                <Camera className="w-3.5 h-3.5" />
                Kamera
              </button>
              <button
                type="button"
                disabled={photoBusy || saving}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50"
                style={{ background: "rgba(255,255,255,0.2)" }}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {photoBusy ? "Memproses..." : "Dari File"}
              </button>
              {photo ? (
                <button
                  type="button"
                  disabled={photoBusy || saving}
                  onClick={() => {
                    setPhoto(null);
                    setLocalError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-rose-100 disabled:opacity-50"
                  style={{ background: "rgba(244,63,94,0.4)" }}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              ) : null}
            </div>
          ) : null}
          {localError && editing ? (
            <p className="text-rose-200 text-xs mt-3 text-center">{localError}</p>
          ) : null}
        </div>

        <div
          className="rounded-2xl p-4 flex items-center gap-3"
          style={{ ...glass, background: `${statusColor}14` }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: `${statusColor}22`, color: statusColor }}
          >
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>
              Status Kepegawaian
            </p>
            <p className="text-sm font-black" style={{ color: statusColor }}>
              {statusLabel}
            </p>
            <p className="text-xs mt-0.5" style={{ color: sub }}>
              Bergabung {user.joinDate ?? "—"} · hanya lihat
            </p>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden" style={glass}>
          <div className="px-4 py-3" style={rowDivider(true)}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>
                {editing ? "Edit Data Pribadi" : "Data Pribadi"}
              </p>
              {!editing ? (
                <span className="text-[10px] font-medium" style={{ color: sub }}>
                  Mode lihat
                </span>
              ) : null}
            </div>
            {editing ? (
              <div className="flex flex-col gap-3">
                <div>
                  <label
                    className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest"
                    style={{ color: sub }}
                  >
                    Nama Lengkap
                  </label>
                  <input
                    value={fullname}
                    onChange={(e) => setFullname(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label
                    className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest"
                    style={{ color: sub }}
                  >
                    Telepon
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                    style={inputStyle}
                    placeholder="+62..."
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {[
                  { Icon: User, label: "Nama Lengkap", value: displayName || "—" },
                  { Icon: Phone, label: "Telepon", value: displayPhone.trim() || "—" },
                ].map(({ Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-indigo-400"
                      style={{ background: "rgba(99,102,241,0.1)" }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: dim }}>
                        {label}
                      </p>
                      <p className="text-sm font-bold" style={{ color: txt }}>
                        {value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="px-4 py-3 flex flex-col gap-3">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>
              Data Perusahaan (hanya lihat)
            </p>
            {[
              { Icon: Mail, label: "Email", value: user.email },
              { Icon: MapPin, label: "ID Karyawan", value: user.employeeId },
              { Icon: Building2, label: "Departemen", value: user.department ?? "—" },
              { Icon: User, label: "Jabatan", value: user.position ?? "—" },
              { Icon: Phone, label: "Status", value: user.status === "active" ? "Aktif" : "Nonaktif" },
            ].map(({ Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-indigo-400"
                  style={{ background: "rgba(99,102,241,0.1)" }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs" style={{ color: dim }}>
                    {label}
                  </p>
                  <p className="text-sm font-bold" style={{ color: txt }}>
                    {value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {editing ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={saving || photoBusy}
              onClick={cancelEdit}
              className="w-full py-3.5 rounded-2xl text-sm font-bold disabled:opacity-50 hover:opacity-90"
              style={{
                background: darkMode ? "rgba(255,255,255,0.06)" : "rgba(99,102,241,0.08)",
                border: `1px solid ${divC}`,
                color: txt,
              }}
            >
              Batal
            </button>
            <button
              type="button"
              disabled={saving || photoBusy || !fullname.trim()}
              onClick={() => void handleSave()}
              className="w-full py-3.5 rounded-2xl text-sm font-bold text-white disabled:opacity-50 hover:opacity-90"
              style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              syncFromUser();
              setEditing(true);
            }}
            className="w-full py-3.5 rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2 hover:opacity-90"
            style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
          >
            <Edit3 className="w-4 h-4" /> Edit Profil
          </button>
        )}
      </div>

      {showCamera && editing ? (
        <ProfilePhotoCamera
          onClose={() => setShowCamera(false)}
          onApply={(dataUrl) => {
            setPhoto(dataUrl);
            setShowCamera(false);
            setLocalError(null);
          }}
        />
      ) : null}

      {filePreview && editing ? (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-5"
          style={{ background: "rgba(0,0,0,0.65)" }}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-5 relative"
            style={{
              background: darkMode ? "#0f172a" : "#fff",
              border: `1px solid ${divC}`,
            }}
          >
            <button
              type="button"
              onClick={() => setFilePreview(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: darkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)" }}
              aria-label="Tutup"
            >
              <X className="w-4 h-4" style={{ color: dim }} />
            </button>
            <p className="text-sm font-bold text-center mb-1" style={{ color: txt }}>
              Hasil Foto
            </p>
            <p className="text-xs text-center mb-4" style={{ color: sub }}>
              Gunakan foto dari file ini atau batalkan.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={filePreview}
              alt="Preview file"
              className="w-32 h-32 rounded-2xl object-cover mx-auto mb-5 border"
              style={{ borderColor: divC }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFilePreview(null)}
                className="flex-1 py-3 rounded-2xl text-sm font-bold"
                style={{
                  background: darkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
                  color: txt,
                }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhoto(filePreview);
                  setFilePreview(null);
                  setLocalError(null);
                }}
                className="flex-1 py-3 rounded-2xl text-sm font-bold text-white"
                style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
