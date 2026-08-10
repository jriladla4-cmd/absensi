"use client";

import { Construction } from "lucide-react";

export interface ModulePlaceholderProps {
  title: string;
  description?: string;
  darkMode: boolean;
  txt: string;
  sub: string;
  glass: React.CSSProperties;
}

export function ModulePlaceholder({ title, description, darkMode, txt, sub, glass }: ModulePlaceholderProps) {
  return (
    <div className="px-5 py-8 max-w-lg mx-auto">
      <div className="rounded-3xl p-8 text-center" style={glass}>
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
          style={{ background: darkMode ? "rgba(99,102,241,0.15)" : "rgba(99,102,241,0.1)" }}
        >
          <Construction className="w-8 h-8 text-indigo-400" />
        </div>
        <h2 className="text-xl font-black mb-2" style={{ color: txt }}>
          {title}
        </h2>
        <p className="text-sm leading-relaxed mb-4" style={{ color: sub }}>
          {description ?? "Modul ini akan segera tersedia di HR System."}
        </p>
        <span
          className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full"
          style={{ background: "rgba(99,102,241,0.12)", color: "#818cf8" }}
        >
          Segera Hadir
        </span>
      </div>
    </div>
  );
}
