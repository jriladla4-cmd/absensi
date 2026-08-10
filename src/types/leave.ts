export type LeaveType =
  | "Sakit"
  | "Izin"
  | "Cuti"
  | "WFH"
  | "Dinas"
  | "Izin Mendadak"
  | "Cuti Khusus";

export interface LeaveRequest {
  id: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  duration: number;
  reason: string;
  attachment?: string;
  notes?: string;
  status: "draft" | "pending" | "approved" | "rejected";
  createdAt: string;
  decisionReason?: string;
  employeeName?: string;
}

export interface ApiLeave {
  id: number;
  userId: number;
  fullname?: string;
  leaveType: string;
  reason: string;
  startDate: string;
  endDate: string;
  attachment: string | null;
  status: string;
  decisionNote: string | null;
  createdAt: string;
}
