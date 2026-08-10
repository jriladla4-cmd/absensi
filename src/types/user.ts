export interface PublicUser {
  id: number;
  employeeId: string;
  fullname: string;
  email: string;
  phone: string | null;
  role: "admin" | "employee";
  department: string | null;
  position: string | null;
  profilePhoto: string | null;
  joinDate: string | null;
  status: "active" | "inactive";
  employmentStatus?: EmploymentStatus;
}

export type EmploymentStatus = "active" | "cuti" | "resign" | "phk" | "probation";

export interface EmployeeRecord {
  id: number;
  employeeId: string;
  fullname: string;
  email: string;
  phone: string | null;
  nik: string | null;
  address: string | null;
  role: "admin" | "employee";
  status: "active" | "inactive";
  joinDate: string | null;
  departmentId: number | null;
  positionId: number | null;
  divisionId: number | null;
  departmentName: string | null;
  positionName: string | null;
  divisionName: string | null;
  employmentStatus?: EmploymentStatus;
}

export interface DepartmentOption {
  id: number;
  name: string;
  positions: { id: number; name: string }[];
}
