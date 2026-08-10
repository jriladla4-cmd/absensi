"use client";

import { CheckCircle2, ChevronDown, ChevronRight } from "lucide-react";
import type { AppMenuItem, NavRoute } from "@/config/app-menu";

export interface AttendanceNavStatus {
  checkedIn: boolean;
  checkedOut: boolean;
}

export interface AppSidebarProps {
  items: AppMenuItem[];
  activeRoute: NavRoute;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onNavigate: (route: NavRoute) => void;
  txt: string;
  sub: string;
  dim: string;
  attendanceStatus?: AttendanceNavStatus;
}

function isRouteInTree(item: AppMenuItem, route: NavRoute): boolean {
  if (item.route === route) return true;
  return item.children?.some((c) => isRouteInTree(c, route)) ?? false;
}

function getAttendanceLeafMeta(
  route: NavRoute,
  status?: AttendanceNavStatus
): { completed: boolean; disabled: boolean; label?: string; targetRoute?: NavRoute } {
  if (!status) return { completed: false, disabled: false };

  if (route === "attendance.check-in") {
    if (status.checkedIn) {
      return { completed: true, disabled: false, label: "Sudah Absen", targetRoute: "attendance.check-in" };
    }
    return { completed: false, disabled: false };
  }

  if (route === "attendance.check-out") {
    if (status.checkedOut) {
      return { completed: true, disabled: false, label: "Sudah Pulang", targetRoute: "attendance.check-out" };
    }
    if (!status.checkedIn) {
      return { completed: false, disabled: true };
    }
    return { completed: false, disabled: false };
  }

  return { completed: false, disabled: false };
}

function MenuNode({
  item,
  depth,
  activeRoute,
  expandedIds,
  onToggleExpand,
  onNavigate,
  txt,
  dim,
  attendanceStatus,
}: {
  item: AppMenuItem;
  depth: number;
  activeRoute: NavRoute;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onNavigate: (route: NavRoute) => void;
  txt: string;
  dim: string;
  attendanceStatus?: AttendanceNavStatus;
}) {
  const hasChildren = Boolean(item.children?.length);
  const expanded = expandedIds.has(item.id);
  const branchActive = isRouteInTree(item, activeRoute);
  const leafActive = item.route === activeRoute;
  const Icon = item.icon;
  const pl = 12 + depth * 12;

  if (hasChildren) {
    return (
      <div className="flex flex-col">
        <button
          type="button"
          onClick={() => onToggleExpand(item.id)}
          className="flex items-center gap-2 rounded-xl transition-all hover:opacity-90 w-full py-2 pr-2"
          style={{
            paddingLeft: pl,
            background: branchActive && !expanded ? "rgba(99,102,241,0.12)" : "transparent",
          }}
        >
          <Icon className="w-4 h-4 flex-shrink-0" style={{ color: branchActive ? "#818cf8" : dim }} />
          <span className="text-sm font-semibold flex-1 text-left truncate" style={{ color: txt }}>
            {item.label}
          </span>
          {expanded ? (
            <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: dim }} />
          ) : (
            <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: dim }} />
          )}
        </button>
        {expanded && (
          <div className="flex flex-col gap-0.5 mt-0.5">
            {item.children!.map((child) => (
              <MenuNode
                key={child.id}
                item={child}
                depth={depth + 1}
                activeRoute={activeRoute}
                expandedIds={expandedIds}
                onToggleExpand={onToggleExpand}
                onNavigate={onNavigate}
                txt={txt}
                dim={dim}
                attendanceStatus={attendanceStatus}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!item.route) return null;

  const attMeta = getAttendanceLeafMeta(item.route, attendanceStatus);
  const displayLabel = attMeta.label ?? item.label;
  const isCompleted = attMeta.completed;
  const isDisabled = attMeta.disabled;

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={() => {
        if (isDisabled) return;
        onNavigate(attMeta.targetRoute ?? item.route!);
      }}
      className="flex items-center gap-2 rounded-xl transition-all w-full py-2 pr-2 disabled:cursor-not-allowed"
      style={{
        paddingLeft: pl,
        opacity: isDisabled ? 0.45 : 1,
        background: isCompleted
          ? "rgba(16,185,129,0.12)"
          : leafActive
            ? "linear-gradient(135deg,#6366f1,#8b5cf6)"
            : "transparent",
        color: isCompleted ? "#10b981" : leafActive ? "#fff" : txt,
      }}
    >
      {isCompleted ? (
        <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
      ) : (
        <Icon className="w-4 h-4 flex-shrink-0" style={{ color: leafActive ? "#fff" : dim }} />
      )}
      <span className="text-sm font-medium flex-1 text-left truncate">{displayLabel}</span>
      {isCompleted && (
        <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md flex-shrink-0 text-emerald-400" style={{ background: "rgba(16,185,129,0.15)" }}>
          ✓
        </span>
      )}
      {!isCompleted && item.implemented === false && (
        <span
          className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md flex-shrink-0"
          style={{
            background: leafActive ? "rgba(255,255,255,0.2)" : "rgba(99,102,241,0.12)",
            color: leafActive ? "#fff" : "#818cf8",
          }}
        >
          Soon
        </span>
      )}
    </button>
  );
}

export function AppSidebar({
  items,
  activeRoute,
  expandedIds,
  onToggleExpand,
  onNavigate,
  txt,
  dim,
  attendanceStatus,
}: AppSidebarProps) {
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((item) => (
        <MenuNode
          key={item.id}
          item={item}
          depth={0}
          activeRoute={activeRoute}
          expandedIds={expandedIds}
          onToggleExpand={onToggleExpand}
          onNavigate={onNavigate}
          txt={txt}
          dim={dim}
          attendanceStatus={attendanceStatus}
        />
      ))}
    </nav>
  );
}
