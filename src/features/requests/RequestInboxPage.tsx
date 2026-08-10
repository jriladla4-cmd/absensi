"use client";

import { Calendar, Clock3, Eye, User, Users } from "lucide-react";
import type { LeaveRequest, LeaveType } from "@/types/leave";
import { leaveCfgMap, leaveStatusCfg, leaveTypes } from "@/features/leave/constants";
import { AttachmentBlock } from "./AttachmentBlock";
import { ListPager, usePagedList } from "./pagination";
import type { RequestUiStyle } from "./RequestListPage";

interface RequestInboxPageProps {
  leaveList: LeaveRequest[];
  leaveFilter: "all" | "draft" | "pending" | "approved" | "rejected";
  leaveTypeF: LeaveType | "all";
  onFilterChange: (f: "all" | "draft" | "pending" | "approved" | "rejected") => void;
  onTypeChange: (t: LeaveType | "all") => void;
  expandId: string | null;
  onExpand: (id: string | null) => void;
  isAdmin: boolean;
  adminView: boolean;
  onToggleAdminView: () => void;
  onAdminDetail: (req: LeaveRequest) => void;
  ui: RequestUiStyle;
  noticeBanner?: React.ReactNode;
  title?: string;
}

export function RequestInboxPage({
  leaveList,
  leaveFilter,
  leaveTypeF,
  onFilterChange,
  onTypeChange,
  expandId,
  onExpand,
  isAdmin,
  adminView,
  onToggleAdminView,
  onAdminDetail,
  ui,
  noticeBanner,
  title = "Semua Permohonan",
}: RequestInboxPageProps) {
  const { txt, sub, dim, divC, darkMode, glass, hairlineT, rowDivider } = ui;

  const visible = leaveList.filter((l) => {
    const sOk = leaveFilter === "all" || l.status === leaveFilter;
    const tOk = leaveTypeF === "all" || l.type === leaveTypeF;
    return sOk && tOk;
  });
  const pendingList = leaveList.filter((l) => l.status === "pending");
  const userPaged = usePagedList(visible, `${leaveFilter}-${leaveTypeF}-${adminView ? "a" : "u"}`);
  const adminPaged = usePagedList(pendingList, "inbox-admin-pending");

  const statusTabs: [typeof leaveFilter, string][] = [
    ["all", "Semua"],
    ["pending", "Menunggu"],
    ["approved", "Disetujui"],
    ["rejected", "Ditolak"],
    ["draft", "Draft"],
  ];

  return (
    <>
      {noticeBanner}

      <div className="flex items-center justify-between px-5 pt-1 pb-4 flex-shrink-0">
        <div className="w-10" />
        <h1 className="text-base font-bold flex-1 text-center" style={{ color: txt }}>
          {adminView ? `Tim · ${title}` : title}
        </h1>
        <div className="flex items-center gap-2 w-10 justify-end">
          {isAdmin && (
            <button
              type="button"
              onClick={onToggleAdminView}
              className="w-10 h-10 flex items-center justify-center rounded-xl hover:opacity-80"
              style={{ ...glass, background: adminView ? "rgba(99,102,241,0.3)" : undefined }}
            >
              {adminView ? (
                <User className="w-4 h-4 text-indigo-400" />
              ) : (
                <Users className="w-4 h-4" style={{ color: txt }} />
              )}
            </button>
          )}
        </div>
      </div>

      {isAdmin && adminView ? (
        <div className="px-5 flex flex-col gap-4 pb-8">
          <div
            className="rounded-3xl overflow-hidden"
            style={{ background: "linear-gradient(135deg,#312e81,#4c1d95,#6d28d9)" }}
          >
            <div className="p-4 sm:p-5">
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {[
                  { label: "Total", value: leaveList.length },
                  { label: "Selesai", value: leaveList.filter((l) => l.status === "approved").length },
                  { label: "Ditolak", value: leaveList.filter((l) => l.status === "rejected").length },
                  { label: "Menunggu", value: leaveList.filter((l) => l.status === "pending").length },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-xl px-1.5 py-2.5 text-center min-w-0"
                    style={{ background: "rgba(255,255,255,0.12)" }}
                  >
                    <p className="text-xl font-black text-white leading-none">{s.value}</p>
                    <p className="text-[9px] sm:text-[10px] text-white/80 mt-1 leading-tight">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="rounded-2xl overflow-hidden" style={glass}>
            <div className="p-4 border-b" style={{ borderColor: divC }}>
              <p className="text-sm font-bold" style={{ color: txt }}>
                Butuh Persetujuan
              </p>
            </div>
            {pendingList.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-4xl mb-2">✅</p>
                <p className="text-sm font-bold" style={{ color: txt }}>
                  Tidak ada pengajuan menunggu
                </p>
              </div>
            ) : (
              <>
                {adminPaged.slice.map((item, i, arr) => {
                  const tcfg = leaveCfgMap[item.type];
                  const name = item.employeeName ?? "Karyawan";
                  return (
                    <div key={item.id} className="p-4 flex items-center gap-3" style={rowDivider(i < arr.length - 1)}>
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0"
                        style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
                      >
                        {name
                          .split(" ")
                          .map((n: string) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate" style={{ color: txt }}>
                          {name}
                        </p>
                        <p className="text-xs" style={{ color: sub }}>
                          {tcfg.emoji} {item.type} · {item.startDate}–{item.endDate}
                        </p>
                        <p className="text-xs mt-0.5 line-clamp-1" style={{ color: dim }}>
                          {item.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAdminDetail(item)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0 text-white hover:opacity-90"
                        style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
                      >
                        <Eye className="w-3.5 h-3.5" /> Detail
                      </button>
                    </div>
                  );
                })}
                <div className="px-4 pb-3">
                  <ListPager
                    page={adminPaged.page}
                    totalPages={adminPaged.totalPages}
                    total={adminPaged.total}
                    from={adminPaged.from}
                    to={adminPaged.to}
                    onPageChange={adminPaged.setPage}
                    textColor={txt}
                    mutedColor={dim}
                    glass={glass}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="px-5 mb-3">
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
              <button
                type="button"
                onClick={() => onTypeChange("all")}
                className="flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold"
                style={{
                  background: leaveTypeF === "all" ? "rgba(99,102,241,0.2)" : darkMode ? "rgba(255,255,255,0.05)" : "rgba(99,102,241,0.05)",
                  color: leaveTypeF === "all" ? "#6366f1" : dim,
                  border: `1px solid ${leaveTypeF === "all" ? "#6366f1" : "transparent"}`,
                }}
              >
                Semua Jenis
              </button>
              {leaveTypes
                .filter((t) => ["Izin", "Sakit", "Cuti", "WFH", "Dinas"].includes(t.type))
                .map((t) => (
                  <button
                    key={t.type}
                    type="button"
                    onClick={() => onTypeChange(leaveTypeF === t.type ? "all" : t.type)}
                    className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold"
                    style={{
                      background: leaveTypeF === t.type ? t.bg : darkMode ? "rgba(255,255,255,0.05)" : "rgba(99,102,241,0.05)",
                      color: leaveTypeF === t.type ? t.color : dim,
                      border: `1px solid ${leaveTypeF === t.type ? t.color : "transparent"}`,
                    }}
                  >
                    <span>{t.emoji}</span>
                    {t.type}
                  </button>
                ))}
            </div>
          </div>

          <div className="px-5 mb-4">
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
              {statusTabs.map(([key, lbl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onFilterChange(key)}
                  className="flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold"
                  style={{
                    background:
                      leaveFilter === key
                        ? "linear-gradient(135deg,#4338ca,#6d28d9)"
                        : darkMode
                          ? "rgba(255,255,255,0.06)"
                          : "rgba(99,102,241,0.06)",
                    color: leaveFilter === key ? "#fff" : dim,
                    border: `1px solid ${leaveFilter === key ? "transparent" : divC}`,
                  }}
                >
                  {lbl}{" "}
                  <span className="opacity-60">
                    ({key === "all" ? leaveList.length : leaveList.filter((l) => l.status === key).length})
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 flex flex-col gap-3 pb-8">
            {visible.length === 0 && (
              <div className="text-center py-12">
                <p className="text-4xl mb-3">📋</p>
                <p className="font-bold" style={{ color: txt }}>
                  Tidak ada permohonan
                </p>
              </div>
            )}
            {userPaged.slice.map((req) => {
              const tcfg = leaveCfgMap[req.type];
              const scfg = leaveStatusCfg[req.status];
              const expanded = expandId === req.id;
              return (
                <div key={req.id} className="rounded-2xl overflow-hidden" style={glass}>
                  <button type="button" className="w-full p-4 text-left" onClick={() => onExpand(expanded ? null : req.id)}>
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                        style={{ background: tcfg.bg }}
                      >
                        {tcfg.emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-black" style={{ color: txt }}>
                              {req.type}
                            </p>
                            <p className="text-xs mt-0.5 font-mono" style={{ color: dim }}>
                              {req.id}
                            </p>
                          </div>
                          <span
                            className="px-2.5 py-1 rounded-xl text-xs font-bold flex-shrink-0"
                            style={{ background: scfg.bg, color: scfg.color }}
                          >
                            {scfg.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" style={{ color: dim }} />
                            <span className="text-xs" style={{ color: sub }}>
                              {req.startDate}
                              {req.endDate !== req.startDate ? ` – ${req.endDate}` : ""}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock3 className="w-3 h-3" style={{ color: dim }} />
                            <span className="text-xs" style={{ color: sub }}>
                              {req.duration} hari
                            </span>
                          </div>
                        </div>
                        <p className="text-xs mt-1.5 line-clamp-1" style={{ color: dim }}>
                          {req.reason}
                        </p>
                      </div>
                    </div>
                  </button>
                  {expanded && req.attachment && (
                    <div style={hairlineT} className="px-4 py-3">
                      <AttachmentBlock
                        raw={req.attachment}
                        borderColor={divC}
                        textColor={txt}
                        subColor={sub}
                        label="Lampiran"
                      />
                    </div>
                  )}
                </div>
              );
            })}
            <ListPager
              page={userPaged.page}
              totalPages={userPaged.totalPages}
              total={userPaged.total}
              from={userPaged.from}
              to={userPaged.to}
              onPageChange={userPaged.setPage}
              textColor={txt}
              mutedColor={dim}
              glass={glass}
            />
          </div>
        </>
      )}
    </>
  );
}
