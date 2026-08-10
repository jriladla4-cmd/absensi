"use client";

import {
  Calendar,
  Clock3,
  Eye,
  Plus,
  User,
  Users,
} from "lucide-react";
import type { LeaveRequest } from "@/types/leave";
import { leaveStatusCfg } from "@/features/leave/constants";
import { AttachmentBlock } from "./AttachmentBlock";
import { ListPager, usePagedList } from "./pagination";
import { REQUEST_THEMES } from "./themes";
import type { RequestKind } from "./types";
import { countApprovedDays, filterRequestsByKind } from "./utils";

export interface RequestUiStyle {
  txt: string;
  sub: string;
  dim: string;
  divC: string;
  darkMode: boolean;
  glass: React.CSSProperties;
  hairlineT: React.CSSProperties;
  rowDivider: (show: boolean) => React.CSSProperties;
  withAccentLeft: (color: string) => React.CSSProperties;
  dashedUploadBorder: React.CSSProperties;
}

interface RequestListPageProps {
  kind: RequestKind;
  leaveList: LeaveRequest[];
  leaveFilter: "all" | "draft" | "pending" | "approved" | "rejected";
  onFilterChange: (f: "all" | "draft" | "pending" | "approved" | "rejected") => void;
  expandId: string | null;
  onExpand: (id: string | null) => void;
  isAdmin: boolean;
  adminView: boolean;
  onToggleAdminView: () => void;
  onOpenForm: () => void;
  onResubmit: (req: LeaveRequest) => void;
  onAdminDetail: (req: LeaveRequest) => void;
  ui: RequestUiStyle;
  noticeBanner?: React.ReactNode;
}

type LeaveFilter = RequestListPageProps["leaveFilter"];

const STATUS_TABS: [LeaveFilter, string][] = [
  ["all", "Semua"],
  ["pending", "Menunggu"],
  ["approved", "Disetujui"],
  ["rejected", "Ditolak"],
  ["draft", "Draft"],
];

export function RequestListPage({
  kind,
  leaveList,
  leaveFilter,
  onFilterChange,
  expandId,
  onExpand,
  isAdmin,
  adminView,
  onToggleAdminView,
  onOpenForm,
  onResubmit,
  onAdminDetail,
  ui,
  noticeBanner,
}: RequestListPageProps) {
  const theme = REQUEST_THEMES[kind];
  const { txt, sub, dim, divC, darkMode, glass, hairlineT, rowDivider, withAccentLeft } = ui;

  const kindList = leaveList.filter((l) => l.type === kind);
  const visible = filterRequestsByKind(leaveList, kind, leaveFilter);
  const pendingList = kindList.filter((l) => l.status === "pending");
  const usedDays = countApprovedDays(leaveList, kind);
  const remaining = theme.balanceTotal != null ? theme.balanceTotal - usedDays : 0;
  const pendingCount = pendingList.length;
  const approvedCount = kindList.filter((l) => l.status === "approved").length;
  const rejectedCount = kindList.filter((l) => l.status === "rejected").length;

  const userPaged = usePagedList(visible, `${kind}-${leaveFilter}-${adminView ? "a" : "u"}`);
  const adminPaged = usePagedList(pendingList, `${kind}-admin-pending`);

  const heroStatCard = (value: number, label: string) => (
    <div
      className="rounded-xl px-1.5 py-2.5 text-center min-w-0"
      style={{ background: "rgba(255,255,255,0.12)" }}
    >
      <p className="text-xl font-black text-white leading-none">{value}</p>
      <p className="text-[9px] sm:text-[10px] text-white/80 mt-1 leading-tight">{label}</p>
    </div>
  );

  const countForFilter = (key: LeaveFilter) =>
    key === "all" ? kindList.length : kindList.filter((l) => l.status === key).length;

  return (
    <>
      {noticeBanner}

      <div className="flex items-center justify-between gap-2 px-5 pt-1 pb-4 flex-shrink-0">
        <div className="flex items-center gap-1.5 min-w-[5.5rem] justify-start">
          {isAdmin && (
            <button
              type="button"
              onClick={onToggleAdminView}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80"
              style={{ ...glass, background: adminView ? theme.accentBg : undefined }}
              title={adminView ? "Lihat pengajuan saya" : "Persetujuan tim"}
            >
              {adminView ? (
                <User className="w-4 h-4" style={{ color: theme.accent }} />
              ) : (
                <Users className="w-4 h-4" style={{ color: txt }} />
              )}
            </button>
          )}
        </div>
        <h1 className="text-base font-bold text-center truncate px-1" style={{ color: txt }}>
          {adminView ? `Tim · ${theme.title}` : theme.title}
        </h1>
        <div className="flex items-center justify-end min-w-[5.5rem]">
          {!adminView && (
            <button
              type="button"
              onClick={onOpenForm}
              className="flex items-center gap-1 pl-2 pr-2.5 py-1.5 rounded-xl text-xs font-bold text-white hover:opacity-90 active:scale-95"
              style={{ background: theme.fabGradient, boxShadow: theme.fabShadow }}
            >
              <Plus className="w-3.5 h-3.5" />
              {theme.title}
            </button>
          )}
        </div>
      </div>

      {isAdmin && !adminView && (
        <div
          className="mx-5 mb-4 px-4 py-3 rounded-2xl flex items-center justify-between gap-3"
          style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.3)" }}
        >
          <p className="text-xs font-medium" style={{ color: txt }}>
            Mode personal. Untuk approve {theme.title.toLowerCase()} karyawan, ketuk ikon{" "}
            <Users className="w-3.5 h-3.5 inline" /> di kiri atas.
          </p>
          <button
            type="button"
            onClick={onToggleAdminView}
            className="flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold text-white"
            style={{ background: theme.fabGradient }}
          >
            Mode Admin
          </button>
        </div>
      )}

      {isAdmin && adminView ? (
        <div className="px-5 flex flex-col gap-4 pb-24">
          <div className="rounded-3xl overflow-hidden" style={{ background: theme.gradient }}>
            <div className="relative p-4 sm:p-5">
              <div
                className="absolute top-0 right-0 w-36 h-36 rounded-full opacity-15 pointer-events-none"
                style={{
                  background: "radial-gradient(circle,#fff,transparent 70%)",
                  transform: "translate(25%,-25%)",
                }}
              />
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {heroStatCard(kindList.length, "Total")}
                {heroStatCard(approvedCount, "Selesai")}
                {heroStatCard(rejectedCount, "Ditolak")}
                {heroStatCard(pendingCount, "Menunggu")}
              </div>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden" style={glass}>
            <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: divC }}>
              <p className="text-sm font-bold" style={{ color: txt }}>
                Butuh Persetujuan · {theme.title}
              </p>
              <span
                className="text-xs font-bold px-2 py-1 rounded-lg"
                style={{ background: "rgba(245,158,11,0.15)", color: "#f59e0b" }}
              >
                {pendingCount} pending
              </span>
            </div>
            {pendingCount === 0 ? (
              <div className="p-8 text-center">
                <p className="text-4xl mb-2">{theme.emoji}</p>
                <p className="text-sm font-bold" style={{ color: txt }}>
                  Tidak ada {theme.title.toLowerCase()} menunggu
                </p>
              </div>
            ) : (
              <>
                {adminPaged.slice.map((item, i, arr) => {
                  const name = item.employeeName ?? "Karyawan";
                  return (
                    <div key={item.id} className="p-4 flex items-center gap-3" style={rowDivider(i < arr.length - 1)}>
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0"
                        style={{ background: theme.gradient }}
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
                          {theme.emoji} {item.startDate}–{item.endDate} · {item.duration} hari
                        </p>
                        <p className="text-xs mt-0.5 line-clamp-1" style={{ color: dim }}>
                          {item.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAdminDetail(item)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0 hover:opacity-90 text-white"
                        style={{ background: theme.fabGradient }}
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
          {/* Hero */}
          <div className="mx-5 mb-4 rounded-3xl overflow-hidden" style={{ background: theme.gradient }}>
            <div className="relative p-5">
              <div
                className="absolute top-0 right-0 w-36 h-36 rounded-full opacity-15"
                style={{
                  background: "radial-gradient(circle,#fff,transparent 70%)",
                  transform: "translate(25%,-25%)",
                }}
              />
              {theme.heroMode === "stats" ? (
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mb-4">
                  {heroStatCard(kindList.length, "Total")}
                  {heroStatCard(approvedCount, "Selesai")}
                  {heroStatCard(rejectedCount, "Ditolak")}
                  {heroStatCard(pendingCount, "Menunggu")}
                </div>
              ) : null}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-widest mb-1" style={{ color: theme.accentLight }}>
                    {theme.subtitle}
                  </p>
                  <p className="text-white text-sm font-medium opacity-90">{theme.heroText}</p>
                </div>
                <span className="text-4xl">{theme.emoji}</span>
              </div>
              {theme.heroMode !== "stats" ? (
              <div className="mt-4">
                {theme.heroMode === "balance" && theme.showBalance && theme.balanceTotal != null ? (
                  <div className="flex gap-3">
                    <div
                      className="flex-1 rounded-2xl p-3 text-center"
                      style={{ background: "rgba(255,255,255,0.15)" }}
                    >
                      <p className="text-3xl font-black text-white">{Math.max(0, remaining)}</p>
                      <p className="text-xs text-white/80 mt-0.5">{theme.balanceLabel}</p>
                      <p className="text-[10px] text-white/60 mt-1">
                        {usedDays}/{theme.balanceTotal} terpakai
                      </p>
                    </div>
                    <div
                      className="flex-1 rounded-2xl p-3 text-center"
                      style={{ background: "rgba(255,255,255,0.12)" }}
                    >
                      <p className="text-3xl font-black text-white">{kindList.length}</p>
                      <p className="text-xs text-white/80 mt-0.5">Total pengajuan</p>
                      <p className="text-[10px] text-white/60 mt-1">{pendingCount} menunggu</p>
                    </div>
                  </div>
                ) : (
                  <div
                    className="rounded-2xl p-3 text-center"
                    style={{ background: "rgba(255,255,255,0.12)" }}
                  >
                    <p className="text-3xl font-black text-white">{kindList.length}</p>
                    <p className="text-xs text-white/80 mt-0.5">Total pengajuan</p>
                    <p className="text-[10px] text-white/60 mt-1">{pendingCount} menunggu</p>
                  </div>
                )}
              </div>
              ) : null}
            </div>
          </div>

          {/* Status tabs */}
          <div className="px-5 mb-4">
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
              {STATUS_TABS.map(([key, lbl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onFilterChange(key)}
                  className="flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold"
                  style={{
                    background:
                      leaveFilter === key
                        ? theme.fabGradient
                        : darkMode
                          ? "rgba(255,255,255,0.06)"
                          : theme.accentBg,
                    color: leaveFilter === key ? "#fff" : dim,
                    border: `1px solid ${leaveFilter === key ? "transparent" : divC}`,
                  }}
                >
                  {lbl}{" "}
                  <span className="opacity-70">({countForFilter(key)})</span>
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          <div className="px-5 flex flex-col gap-3 pb-8">
            {visible.length === 0 && (
              <div className="text-center py-12">
                <p className="text-4xl mb-3">{theme.emoji}</p>
                <p className="font-bold" style={{ color: txt }}>
                  {theme.emptyTitle}
                </p>
                <p className="text-sm mt-1" style={{ color: sub }}>
                  {theme.emptyHint}
                </p>
              </div>
            )}
            {userPaged.slice.map((req) => {
              const scfg = leaveStatusCfg[req.status];
              const expanded = expandId === req.id;
              return (
                <div key={req.id} className="rounded-2xl overflow-hidden" style={glass}>
                  <button type="button" className="w-full p-4 text-left" onClick={() => onExpand(expanded ? null : req.id)}>
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                        style={{ background: theme.accentBg }}
                      >
                        {theme.emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-black" style={{ color: txt }}>
                              {req.startDate}
                              {req.endDate !== req.startDate ? ` – ${req.endDate}` : ""}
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
                              {req.duration} hari
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock3 className="w-3 h-3" style={{ color: dim }} />
                            <span className="text-xs" style={{ color: sub }}>
                              {req.createdAt}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs mt-1.5 line-clamp-1" style={{ color: dim }}>
                          {req.reason}
                        </p>
                      </div>
                    </div>
                  </button>

                  {expanded && (
                    <div style={hairlineT}>
                      <div className="px-4 py-3 flex flex-col gap-3">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>
                            Alasan Lengkap
                          </p>
                          <p className="text-sm leading-relaxed" style={{ color: txt }}>
                            {req.reason}
                          </p>
                        </div>
                        {req.attachment && (
                          <AttachmentBlock
                            raw={req.attachment}
                            accent={theme.accent}
                            accentBg={theme.accentBg}
                            borderColor={divC}
                            textColor={txt}
                            subColor={sub}
                            label="Lampiran"
                          />
                        )}
                        {req.status === "rejected" && (
                          <button
                            type="button"
                            onClick={() => onResubmit(req)}
                            className="w-full py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 hover:opacity-90"
                            style={{ background: theme.fabGradient }}
                          >
                            <Plus className="w-3.5 h-3.5" /> Ajukan Ulang
                          </button>
                        )}
                      </div>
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
