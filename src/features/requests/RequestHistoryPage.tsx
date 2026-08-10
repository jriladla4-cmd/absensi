"use client";

import { Calendar, ChevronRight, Clock3, Search } from "lucide-react";
import type { LeaveRequest } from "@/types/leave";
import { leaveCfgMap, leaveStatusCfg } from "@/features/leave/constants";
import { ListPager, usePagedList } from "./pagination";
import type { RequestUiStyle } from "./RequestListPage";

interface RequestHistoryPageProps {
  leaveList: LeaveRequest[];
  searchQ: string;
  onSearchChange: (q: string) => void;
  onSelect: (req: LeaveRequest) => void;
  isAdmin: boolean;
  ui: RequestUiStyle;
  noticeBanner?: React.ReactNode;
}

function sortByDateDesc(list: LeaveRequest[]): LeaveRequest[] {
  return [...list].sort((a, b) => {
    const da = new Date(a.startDate).getTime();
    const db = new Date(b.startDate).getTime();
    return (Number.isNaN(db) ? 0 : db) - (Number.isNaN(da) ? 0 : da);
  });
}

export function RequestHistoryPage({
  leaveList,
  searchQ,
  onSearchChange,
  onSelect,
  isAdmin,
  ui,
  noticeBanner,
}: RequestHistoryPageProps) {
  const { txt, sub, dim, glass } = ui;

  const allList = sortByDateDesc(leaveList);
  const visible = allList.filter((item) => {
    if (!searchQ.trim()) return true;
    const q = searchQ.toLowerCase();
    return (
      item.id.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.reason.toLowerCase().includes(q) ||
      item.startDate.toLowerCase().includes(q) ||
      (item.employeeName ?? "").toLowerCase().includes(q)
    );
  });
  const paged = usePagedList(visible, searchQ.trim().toLowerCase());

  const approved = allList.filter((l) => l.status === "approved").length;
  const pending = allList.filter((l) => l.status === "pending").length;
  const rejected = allList.filter((l) => l.status === "rejected").length;

  return (
    <>
      {noticeBanner}

      <div className="flex items-center justify-between px-5 pb-3 flex-shrink-0">
        <div className="w-10" />
        <h1 className="text-base font-bold flex-1 text-center" style={{ color: txt }}>
          Riwayat Permohonan
        </h1>
        <div className="w-10" />
      </div>

      <div className="mx-5 mb-4 rounded-2xl p-4" style={glass}>
        <p className="text-[10px] font-bold uppercase tracking-widest mb-3 text-center" style={{ color: dim }}>
          Semua permohonan
        </p>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: "Total", value: allList.length, color: "#6366f1" },
            { label: "Selesai", value: approved, color: "#10b981" },
            { label: "Menunggu", value: pending, color: "#f59e0b" },
            { label: "Ditolak", value: rejected, color: "#ef4444" },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-xl font-black" style={{ color: s.color }}>
                {s.value}
              </p>
              <p className="text-[10px] font-bold mt-0.5" style={{ color: dim }}>
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 mb-4">
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl" style={glass}>
          <Search className="w-4 h-4 flex-shrink-0" style={{ color: dim }} />
          <input
            type="text"
            placeholder="Cari riwayat permohonan..."
            value={searchQ}
            onChange={(e) => onSearchChange(e.target.value)}
            className="flex-1 min-w-0 bg-transparent text-sm outline-none"
            style={{ color: txt }}
          />
        </div>
      </div>

      <div className="px-5 flex flex-col gap-2.5 pb-8">
        {visible.length === 0 && (
          <div className="rounded-2xl p-8 text-center" style={glass}>
            <p className="text-sm font-bold" style={{ color: txt }}>
              Belum ada riwayat
            </p>
            <p className="text-xs mt-1" style={{ color: sub }}>
              {searchQ.trim()
                ? "Tidak ada permohonan yang cocok dengan pencarian"
                : "Belum ada permohonan yang tercatat"}
            </p>
          </div>
        )}
        {paged.slice.map((item) => {
          const tcfg = leaveCfgMap[item.type];
          const scfg = leaveStatusCfg[item.status];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className="rounded-2xl p-4 w-full text-left hover:opacity-90 active:scale-[0.99] transition-all"
              style={glass}
            >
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
                      <p className="text-sm font-bold" style={{ color: txt }}>
                        {item.type}
                        {isAdmin && item.employeeName ? (
                          <span className="font-normal text-xs ml-1.5" style={{ color: sub }}>
                            · {item.employeeName}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs mt-0.5 font-mono" style={{ color: dim }}>
                        {item.id}
                      </p>
                    </div>
                    <span
                      className="px-2.5 py-1 rounded-xl text-xs font-bold flex-shrink-0"
                      style={{ background: scfg.bg, color: scfg.color }}
                    >
                      {scfg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" style={{ color: dim }} />
                      <span className="text-xs" style={{ color: sub }}>
                        {item.startDate}
                        {item.endDate !== item.startDate ? ` – ${item.endDate}` : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock3 className="w-3 h-3" style={{ color: dim }} />
                      <span className="text-xs" style={{ color: sub }}>
                        {item.duration} hari
                      </span>
                    </div>
                  </div>
                  <p className="text-xs mt-1.5 line-clamp-1" style={{ color: dim }}>
                    {item.reason}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 flex-shrink-0 mt-1" style={{ color: dim }} />
              </div>
            </button>
          );
        })}
        <ListPager
          page={paged.page}
          totalPages={paged.totalPages}
          total={paged.total}
          from={paged.from}
          to={paged.to}
          onPageChange={paged.setPage}
          textColor={txt}
          mutedColor={dim}
          glass={glass}
        />
      </div>
    </>
  );
}
