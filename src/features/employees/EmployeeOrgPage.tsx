"use client";

import { Briefcase } from "lucide-react";
import type { DepartmentOption } from "@/types/user";
import type { PublicUser } from "@/types/user";
import type { EmployeeUiStyle } from "./types";

interface EmployeeOrgPageProps {
  user: PublicUser;
  departments: DepartmentOption[];
  loading: boolean;
  ui: EmployeeUiStyle;
  noticeBanner?: React.ReactNode;
}

export function EmployeeOrgPage({
  user,
  loading,
  ui,
  noticeBanner,
}: EmployeeOrgPageProps) {
  const { txt, sub, dim, glass } = ui;

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>
            Memuat...
          </p>
        ) : (
          <div className="rounded-2xl p-5" style={glass}>
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(99,102,241,0.15)", color: "#818cf8" }}
              >
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>
                  Posisi Anda
                </p>
                <p className="text-base font-black mt-0.5 truncate" style={{ color: txt }}>
                  {user.position ?? "Belum diassign"}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
