export interface AdminDashboard {
  totalEmployees: number;
  todayStats: Record<string, number>;
  pendingLeaves: number;
  pendingReimbursements: number;
  pendingOvertime: number;
  weeklyChart: { day: string; hadir: number; telat: number }[];
  monthlyChart: { month: string; value: number }[];
}

export interface NotifItem {
  type: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}
