"use client";

import { PERMISSION_MODULES } from "@/features/settings/constants";
import type { AppRole, RolePermission } from "@/services/settings.service";
import type { SettingsUiStyle } from "../types";

const ACTIONS = [
  { key: "canView" as const, label: "V" },
  { key: "canCreate" as const, label: "C" },
  { key: "canEdit" as const, label: "E" },
  { key: "canDelete" as const, label: "D" },
];

interface SettingsPermissionsPageProps {
  roles: AppRole[];
  permissions: RolePermission[];
  loading: boolean;
  saving: boolean;
  onToggle: (
    roleId: number,
    moduleKey: string,
    patch: { canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean }
  ) => Promise<void>;
  ui: SettingsUiStyle;
  noticeBanner?: React.ReactNode;
}

export function SettingsPermissionsPage({
  roles,
  permissions,
  loading,
  saving,
  onToggle,
  ui, 
  noticeBanner,
}: SettingsPermissionsPageProps) {
  const { txt, sub, dim, divC, darkMode, glass } = ui;

  const getPerm = (roleId: number, moduleKey: string) =>
    permissions.find((p) => p.roleId === roleId && p.moduleKey === moduleKey) ?? {
      roleId,
      moduleKey,
      canView: false,
      canCreate: false,
      canEdit: false,
      canDelete: false,
    };

  const toggle = async (roleId: number, moduleKey: string, field: keyof RolePermission, role: AppRole) => {
    if (role.isSystem && role.slug === "admin") return;
    const current = getPerm(roleId, moduleKey);
    const next = { ...current, [field]: !current[field] };
    await onToggle(roleId, moduleKey, {
      canView: next.canView,
      canCreate: next.canCreate,
      canEdit: next.canEdit,
      canDelete: next.canDelete,
    });
  };

  return (
    <>
      {noticeBanner}
      <div className="px-5 pb-8 flex flex-col gap-4">
        <p className="text-xs px-1" style={{ color: sub }}>
          Matrix izin untuk role Admin & Employee — V=View, C=Create, E=Edit, D=Delete. Sesuai menu aplikasi.
        </p>

        {loading ? (
          <p className="text-center py-12 text-sm" style={{ color: sub }}>Memuat...</p>
        ) : (
          <div className="rounded-2xl overflow-hidden overflow-x-auto" style={glass}>
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr style={{ borderBottom: `1px solid ${divC}` }}>
                  <th className="text-left px-4 py-3 font-bold" style={{ color: dim }}>Fitur / Menu</th>
                  {roles.map((role) => (
                    <th key={role.id} className="text-center px-2 py-3 font-bold" style={{ color: txt }}>
                      {role.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_MODULES.map((mod) => (
                  <tr key={mod.key} style={{ borderBottom: `1px solid ${divC}` }}>
                    <td className="px-4 py-3" style={{ color: txt }}>
                      {mod.label}
                      {mod.selfOnly && (
                        <span className="block text-[10px] mt-0.5" style={{ color: dim }}>(self)</span>
                      )}
                    </td>
                    {roles.map((role) => {
                      const perm = getPerm(role.id, mod.key);
                      const locked = role.isSystem && role.slug === "admin";
                      return (
                        <td key={role.id} className="px-2 py-3 text-center">
                          <div className="flex justify-center gap-1">
                            {ACTIONS.map((action) => {
                              const on = perm[action.key];
                              return (
                                <button
                                  key={action.key}
                                  type="button"
                                  disabled={saving || locked}
                                  onClick={() => void toggle(role.id, mod.key, action.key, role)}
                                  className="w-7 h-7 rounded-lg text-[10px] font-black disabled:opacity-60"
                                  style={{
                                    background: on
                                      ? "rgba(16,185,129,0.2)"
                                      : darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.06)",
                                    color: on ? "#34d399" : dim,
                                  }}
                                  title={action.label}
                                >
                                  {on ? "✓" : "·"}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
