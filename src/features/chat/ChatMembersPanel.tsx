"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import type { ChatMember } from "@/services/chat.service";
import type { ChatUiStyle } from "./ChatPage";
import { filterMembersForMention, memberInitials } from "./utils";

interface ChatMembersPanelProps {
  open: boolean;
  onClose: () => void;
  members: ChatMember[];
  roomName: string;
  currentUserId?: number;
  onMention?: (member: ChatMember) => void;
  ui: ChatUiStyle;
}

export function ChatMembersPanel({
  open,
  onClose,
  members,
  roomName,
  currentUserId,
  onMention,
  ui,
}: ChatMembersPanelProps) {
  const { txt, sub, dim, divC, darkMode, glass } = ui;
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () => filterMembersForMention(members, search, undefined).slice(0, 50),
    [members, search]
  );

  useEffect(() => {
    if (!open) {
      setSearch("");
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[20rem] flex flex-col overflow-hidden rounded-3xl shadow-2xl"
        style={{
          height: "min(72vh, 520px)",
          maxHeight: "calc(100vh - 2rem)",
          background: darkMode ? "rgba(15,23,42,0.98)" : "rgba(255,255,255,0.98)",
          border: `1px solid ${divC}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-4 pt-4 pb-3 flex items-start justify-between gap-2 flex-shrink-0"
          style={{ borderBottom: `1px solid ${divC}` }}
        >
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>
              Anggota Grup
            </p>
            <p className="text-base font-black mt-0.5 truncate" style={{ color: txt }}>
              {roomName}
            </p>
            <p className="text-xs mt-0.5" style={{ color: sub }}>
              {members.length} anggota
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:opacity-80 flex-shrink-0"
            style={glass}
          >
            <X className="w-4 h-4" style={{ color: txt }} />
          </button>
        </div>

        <div className="px-4 py-3 flex-shrink-0" style={{ borderBottom: `1px solid ${divC}` }}>
          <div
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
            style={{
              ...glass,
              border: `1px solid ${divC}`,
            }}
          >
            <Search className="w-4 h-4 flex-shrink-0" style={{ color: dim }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari anggota..."
              className="flex-1 min-w-0 bg-transparent text-sm outline-none"
              style={{ color: txt }}
              autoFocus
            />
            {search ? (
              <button type="button" onClick={() => setSearch("")} className="p-0.5 hover:opacity-70">
                <X className="w-3.5 h-3.5" style={{ color: dim }} />
              </button>
            ) : null}
          </div>
          <p className="text-[10px] mt-2 leading-relaxed" style={{ color: dim }}>
            Ketuk nama untuk menambahkan @ ke pesan
          </p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
          <div className="flex flex-col gap-1.5">
            {filtered.length === 0 ? (
              <div className="py-10 text-center px-2">
                <p className="text-sm font-bold" style={{ color: txt }}>
                  {search ? "Tidak ditemukan" : "Belum ada anggota"}
                </p>
                {search ? (
                  <p className="text-xs mt-1" style={{ color: sub }}>
                    Coba kata kunci lain
                  </p>
                ) : null}
              </div>
            ) : (
              filtered.map((m) => {
                const isMe = m.id === currentUserId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (!isMe) onMention?.(m);
                      onClose();
                    }}
                    disabled={isMe}
                    className="w-full flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-all disabled:opacity-50 disabled:cursor-default enabled:hover:opacity-90 enabled:active:scale-[0.99]"
                    style={glass}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-[10px] font-black text-white flex-shrink-0"
                      style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
                    >
                      {memberInitials(m.fullname)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate" style={{ color: txt }}>
                        {m.fullname}
                        {isMe ? (
                          <span className="font-normal ml-1" style={{ color: dim }}>
                            (Anda)
                          </span>
                        ) : null}
                      </p>
                      <p className="text-[10px] mt-0.5 truncate" style={{ color: sub }}>
                        {m.role === "admin" ? "Admin" : "Karyawan"}
                        {m.department ? ` · ${m.department}` : ""}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

interface MentionPickerProps {
  members: ChatMember[];
  query: string;
  onSelect: (member: ChatMember) => void;
  ui: ChatUiStyle;
}

export function MentionPicker({ members, query, onSelect, ui }: MentionPickerProps) {
  const { txt, sub, dim, darkMode, glass, divC } = ui;

  if (members.length === 0) return null;

  return (
    <div
      className="mx-5 mb-2 rounded-2xl overflow-hidden shadow-xl max-h-48 overflow-y-auto max-w-[20rem] ml-auto mr-auto"
      style={{
        ...glass,
        border: `1px solid ${divC}`,
        background: darkMode ? "rgba(15,23,42,0.98)" : "rgba(255,255,255,0.98)",
      }}
    >
      <div className="px-3 py-2 flex items-center gap-2" style={{ borderBottom: `1px solid ${divC}` }}>
        <Search className="w-3.5 h-3.5" style={{ color: dim }} />
        <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>
          Sebut orang {query ? `· "${query}"` : ""}
        </p>
      </div>
      {members.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onSelect(m)}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:opacity-90"
          style={{ borderBottom: `1px solid ${divC}` }}
        >
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-black text-white flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
          >
            {memberInitials(m.fullname)}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate" style={{ color: txt }}>
              {m.fullname}
            </p>
            <p className="text-xs truncate" style={{ color: sub }}>
              {m.department ?? m.employeeId}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
