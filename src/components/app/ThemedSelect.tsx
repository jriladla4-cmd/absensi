"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ThemedSelectOption {
  value: string;
  label: string;
}

interface ThemedSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ThemedSelectOption[];
  placeholder?: string;
  darkMode: boolean;
  color: string;
  borderColor: string;
  disabled?: boolean;
}

const EMPTY_VALUE = "__empty__";

export function ThemedSelect({
  value,
  onChange,
  options,
  placeholder = "— Pilih —",
  darkMode,
  color,
  borderColor,
  disabled,
}: ThemedSelectProps) {
  const triggerBg = darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)";
  const panelBg = darkMode ? "rgba(15,23,42,0.98)" : "rgba(255,255,255,0.98)";
  const mutedColor = darkMode ? "rgba(148,163,184,0.9)" : "rgba(100,116,139,0.9)";

  const hasEmpty = options.some((o) => o.value === "");
  const selectValue = value === "" ? EMPTY_VALUE : value;

  const handleChange = (next: string) => {
    onChange(next === EMPTY_VALUE ? "" : next);
  };

  const itemClass =
    "rounded-lg cursor-pointer text-sm outline-none data-[highlighted]:bg-indigo-500/25 data-[state=checked]:bg-indigo-500/35 data-[highlighted]:text-inherit focus:text-inherit";

  return (
    <Select value={selectValue} onValueChange={handleChange} disabled={disabled}>
      <SelectTrigger
        className="w-full rounded-xl border shadow-none outline-none focus:ring-2 focus:ring-indigo-500/35 data-[size=default]:h-auto [&_svg]:opacity-70"
        style={{
          background: triggerBg,
          border: `1px solid ${borderColor}`,
          color,
          padding: "0.625rem 0.75rem",
          fontSize: "0.875rem",
        }}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        sideOffset={6}
        className="z-[250] rounded-xl border p-1 shadow-xl [&_[data-slot=select-item]]:text-inherit"
        style={{
          background: panelBg,
          border: `1px solid ${borderColor}`,
          color,
          backdropFilter: "blur(12px)",
        }}
      >
        {hasEmpty && (
          <SelectItem
            value={EMPTY_VALUE}
            className={itemClass}
            style={{ color: mutedColor }}
          >
            {placeholder}
          </SelectItem>
        )}
        {options
          .filter((o) => o.value !== "")
          .map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              className={itemClass}
              style={{ color }}
            >
              {opt.label}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}
