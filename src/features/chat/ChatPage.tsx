"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, MessageSquare, Send, Users } from "lucide-react";
import type { ChatMember, ChatMessage, ChatRoom } from "@/services/chat.service";
import {
  fetchChatMembers,
  fetchChatMessages,
  markChatRead,
  sendChatMessage,
} from "@/services/chat.service";
import { ChatMembersPanel, MentionPicker } from "./ChatMembersPanel";
import { MessageBody } from "./MessageBody";
import {
  appendMemberMention,
  filterMembersForMention,
  getActiveMentionQuery,
  getMentionsInDraft,
  insertMention,
  memberInitials,
  removeMentionFromDraft,
} from "./utils";

export interface ChatUiStyle {
  txt: string;
  sub: string;
  dim: string;
  divC: string;
  darkMode: boolean;
  glass: React.CSSProperties;
  hairlineB: React.CSSProperties;
  bgPage: string;
}

interface ChatPageProps {
  currentUserId?: number;
  room: ChatRoom | null;
  messages: ChatMessage[];
  loading: boolean;
  sending: boolean;
  onMessagesChange: (messages: ChatMessage[]) => void;
  onRoomChange: (room: ChatRoom | null) => void;
  onSendingChange: (sending: boolean) => void;
  onError?: (message: string) => void;
  ui: ChatUiStyle;
  noticeBanner?: React.ReactNode;
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(d, today)) return "Hari ini";
  if (sameDay(d, yesterday)) return "Kemarin";
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function ChatPage({
  currentUserId,
  room,
  messages,
  loading,
  sending,
  onMessagesChange,
  onRoomChange,
  onSendingChange,
  onError,
  ui,
  noticeBanner,
}: ChatPageProps) {
  const { txt, sub, dim, divC, darkMode, glass, hairlineB, bgPage } = ui;
  const [draft, setDraft] = useState("");
  const [cursorPos, setCursorPos] = useState(0);
  const [members, setMembers] = useState<ChatMember[]>([]);
  const [membersOpen, setMembersOpen] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const mentionQuery = getActiveMentionQuery(draft, cursorPos);
  const mentionCandidates =
    mentionQuery !== null
      ? filterMembersForMention(members, mentionQuery, currentUserId)
      : [];

  const loadMembers = async () => {
    setMembersLoading(true);
    try {
      const data = await fetchChatMembers();
      setMembers(data.members);
      if (data.room) onRoomChange(data.room);
    } catch {
      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, []);

  useEffect(() => {
    const el = messagesScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  useEffect(() => {
    void markChatRead().catch(() => undefined);
  }, [messages.length]);

  const syncCursor = () => {
    const el = textareaRef.current;
    if (el) setCursorPos(el.selectionStart ?? draft.length);
  };

  const applyMention = (member: ChatMember) => {
    const el = textareaRef.current;
    const pos = el?.selectionStart ?? cursorPos;
    const { text, cursor } = insertMention(draft, pos, member);
    setDraft(text);
    setCursorPos(cursor);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(cursor, cursor);
    });
  };

  const applyMentionFromPanel = (member: ChatMember) => {
    const el = textareaRef.current;
    const pos = el?.selectionStart ?? draft.length;
    const { text, cursor } = appendMemberMention(draft, pos, member);
    setDraft(text);
    setCursorPos(cursor);
    setMembersOpen(false);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(cursor, cursor);
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const taggedMembers = getMentionsInDraft(draft, members);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    onSendingChange(true);
    setDraft("");
    setCursorPos(0);
    try {
      const message = await sendChatMessage(text);
      onMessagesChange([...messages, message]);
      if (room) onRoomChange(room);
    } catch (err) {
      setDraft(text);
      onError?.(err instanceof Error ? err.message : "Gagal mengirim pesan");
    } finally {
      onSendingChange(false);
    }
  };

  useEffect(() => {
    const iv = setInterval(() => {
      void (async () => {
        try {
          const current = messagesRef.current;
          const lastId = current.length > 0 ? current[current.length - 1].id : 0;
          const data =
            lastId > 0
              ? await fetchChatMessages({ after: lastId, limit: 50 })
              : await fetchChatMessages({ limit: 80 });
          if (lastId > 0) {
            if (data.messages.length > 0) {
              onMessagesChange([...current, ...data.messages]);
            }
          } else {
            onMessagesChange(data.messages);
          }
          if (data.room) onRoomChange(data.room);
        } catch {
          // polling errors are silent
        }
      })();
    }, 4000);
    return () => clearInterval(iv);
  }, [onMessagesChange, onRoomChange]);

  let lastDay = "";

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden relative">
      {noticeBanner}

      <div className="px-5 pb-3 flex-shrink-0">
        <button
          type="button"
          onClick={() => setMembersOpen(true)}
          className="w-full rounded-2xl p-4 flex items-center gap-3 text-left hover:opacity-90 active:scale-[0.99] transition-all"
          style={glass}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{
              background: darkMode
                ? "rgba(99,102,241,0.2)"
                : "rgba(99,102,241,0.12)",
            }}
          >
            <MessageSquare className="w-6 h-6 text-indigo-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black truncate" style={{ color: txt }}>
              {room?.name ?? "Grup Perusahaan"}
            </p>
            <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: sub }}>
              <Users className="w-3 h-3" />
              {room?.memberCount ?? members.length} anggota
              {membersLoading ? " · memuat..." : " · ketuk untuk lihat anggota"}
            </p>
          </div>
          <ChevronRight className="w-5 h-5 flex-shrink-0" style={{ color: dim }} />
        </button>
      </div>

      <div
        ref={messagesScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-3 flex flex-col gap-3"
      >
        {loading && messages.length === 0 && (
          <div className="flex-1 flex items-center justify-center py-16">
            <p className="text-sm" style={{ color: sub }}>
              Memuat pesan...
            </p>
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
            <p className="text-4xl mb-3">💬</p>
            <p className="text-sm font-bold" style={{ color: txt }}>
              Belum ada pesan
            </p>
            <p className="text-xs mt-1 max-w-xs" style={{ color: sub }}>
              Mulai percakapan dengan tim. Ketik @ untuk menyebut seseorang.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const mine = currentUserId != null && msg.author.id === currentUserId;
          const day = dayLabel(msg.createdAt);
          const showDay = day !== lastDay;
          if (showDay) lastDay = day;

          return (
            <div key={msg.id}>
              {showDay && (
                <div className="flex justify-center my-2">
                  <span
                    className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full"
                    style={{
                      color: dim,
                      background: darkMode
                        ? "rgba(255,255,255,0.05)"
                        : "rgba(99,102,241,0.06)",
                    }}
                  >
                    {day}
                  </span>
                </div>
              )}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`flex gap-2 max-w-[85%] ${mine ? "flex-row-reverse" : "flex-row"}`}
                >
                  {!mine && (
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-black flex-shrink-0 text-white mt-1"
                      style={{
                        background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                      }}
                    >
                      {memberInitials(msg.author.fullname)}
                    </div>
                  )}
                  <div className={`min-w-0 ${mine ? "items-end" : "items-start"} flex flex-col`}>
                    {!mine && (
                      <p className="text-[10px] font-bold mb-1 px-1" style={{ color: sub }}>
                        {msg.author.fullname}
                      </p>
                    )}
                    <div
                      className="px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed break-words whitespace-pre-wrap"
                      style={
                        mine
                          ? {
                              background: "linear-gradient(135deg,#4338ca,#6d28d9)",
                              color: "#fff",
                              borderBottomRightRadius: "0.35rem",
                            }
                          : {
                              ...glass,
                              color: txt,
                              borderBottomLeftRadius: "0.35rem",
                            }
                      }
                    >
                      <MessageBody
                        body={msg.body}
                        members={members}
                        mine={mine}
                        darkMode={darkMode}
                      />
                    </div>
                    <p
                      className={`text-[10px] mt-1 px-1 ${mine ? "text-right" : "text-left"}`}
                      style={{ color: dim }}
                    >
                      {msg.time}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} aria-hidden />
      </div>

      <div
        className="flex-shrink-0 z-10"
        style={{
          background: bgPage,
          borderTop: `1px solid ${divC}`,
          boxShadow: darkMode
            ? "0 -8px 24px rgba(0,0,0,0.35)"
            : "0 -8px 24px rgba(99,102,241,0.08)",
        }}
      >
        {mentionQuery !== null && mentionCandidates.length > 0 && (
          <MentionPicker
            members={mentionCandidates}
            query={mentionQuery}
            onSelect={applyMention}
            ui={ui}
          />
        )}

        <div className="px-5 pb-5 pt-2">
        {taggedMembers.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {taggedMembers.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-full text-xs font-bold"
                style={{
                  background: darkMode ? "rgba(99,102,241,0.25)" : "rgba(99,102,241,0.12)",
                  color: darkMode ? "#c7d2fe" : "#4338ca",
                  border: `1px solid ${darkMode ? "rgba(99,102,241,0.35)" : "rgba(99,102,241,0.2)"}`,
                }}
              >
                @{m.fullname}
                <button
                  type="button"
                  onClick={() => setDraft(removeMentionFromDraft(draft, m))}
                  className="w-5 h-5 rounded-full flex items-center justify-center hover:opacity-80"
                  style={{ background: "rgba(0,0,0,0.15)" }}
                  aria-label={`Hapus ${m.fullname}`}
                >
                  <span className="text-[10px] leading-none">×</span>
                </button>
              </span>
            ))}
          </div>
        )}
        <div
          className="flex items-end gap-2 rounded-2xl p-2"
          style={{
            ...glass,
            border: `1px solid ${divC}`,
          }}
        >
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setCursorPos(e.target.selectionStart ?? e.target.value.length);
            }}
            onSelect={syncCursor}
            onKeyUp={syncCursor}
            onClick={syncCursor}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            rows={1}
            placeholder="Tulis pesan... (@ untuk sebut orang)"
            className="flex-1 min-h-[44px] max-h-28 resize-none bg-transparent text-sm outline-none px-2 py-2.5"
            style={{ color: txt }}
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={!draft.trim() || sending}
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0 disabled:opacity-40 hover:opacity-90 active:scale-95 transition-all"
            style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        </div>
      </div>

      <ChatMembersPanel
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        members={members}
        roomName={room?.name ?? "Grup Perusahaan"}
        currentUserId={currentUserId}
        onMention={applyMentionFromPanel}
        ui={ui}
      />
    </div>
  );
}
