import type { Screen } from "@/types/navigation";
import type { LeaveType } from "@/types/leave";

/** Jenis permohonan yang punya halaman sendiri */
export const REQUEST_KINDS = ["Izin", "Sakit", "Cuti", "WFH", "Dinas"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

const KIND_SLUG: Record<RequestKind, string> = {
  Izin: "izin",
  Sakit: "sakit",
  Cuti: "cuti",
  WFH: "wfh",
  Dinas: "dinas",
};

const SLUG_KIND: Record<string, RequestKind> = {
  izin: "Izin",
  sakit: "Sakit",
  cuti: "Cuti",
  wfh: "WFH",
  dinas: "Dinas",
};

export function kindToListScreen(kind: RequestKind): Screen {
  return `request-${KIND_SLUG[kind]}` as Screen;
}

export function kindToFormScreen(kind: RequestKind): Screen {
  return `request-${KIND_SLUG[kind]}-form` as Screen;
}

export function listScreenToKind(screen: Screen): RequestKind | null {
  const m = screen.match(/^request-(izin|sakit|cuti|wfh|dinas)$/);
  return m ? (SLUG_KIND[m[1]] ?? null) : null;
}

export function formScreenToKind(screen: Screen): RequestKind | null {
  const m = screen.match(/^request-(izin|sakit|cuti|wfh|dinas)-form$/);
  return m ? (SLUG_KIND[m[1]] ?? null) : null;
}

export function isRequestListScreen(screen: Screen): boolean {
  return listScreenToKind(screen) != null;
}

export function isRequestFormScreen(screen: Screen): boolean {
  return formScreenToKind(screen) != null;
}

export function isRequestScreen(screen: Screen): boolean {
  return (
    isRequestListScreen(screen) ||
    isRequestFormScreen(screen) ||
    screen === "request-inbox" ||
    screen === "request-history"
  );
}

export function requestKindToLeaveType(kind: RequestKind): LeaveType {
  return kind;
}
