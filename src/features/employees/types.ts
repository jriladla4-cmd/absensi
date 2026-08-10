import type { PublicUser } from "@/types/user";

export interface EmployeeUiStyle {
  txt: string;
  sub: string;
  dim: string;
  divC: string;
  darkMode: boolean;
  glass: React.CSSProperties;
  rowDivider: (show: boolean) => React.CSSProperties;
  withAccentLeft: (color: string) => React.CSSProperties;
}
