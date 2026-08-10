export interface OvertimeRequest {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  reason: string;
  attachment?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  decisionReason?: string;
  employeeName?: string;
}

export interface ApiOvertime {
  id: number;
  userId: number;
  fullname?: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  reason: string;
  attachment: string | null;
  status: string;
  decisionNote: string | null;
  createdAt: string;
}
