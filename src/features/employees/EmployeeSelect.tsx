"use client";

import { ThemedSelect, type ThemedSelectOption } from "@/components/app/ThemedSelect";
import type { EmployeeUiStyle } from "./types";

interface EmployeeSelectProps {
  ui: EmployeeUiStyle;
  value: string;
  onChange: (value: string) => void;
  options: ThemedSelectOption[];
  placeholder?: string;
  disabled?: boolean;
}

export function EmployeeSelect({
  ui,
  value,
  onChange,
  options,
  placeholder = "— Pilih —",
  disabled,
}: EmployeeSelectProps) {
  const { txt, divC, darkMode } = ui;
  return (
    <ThemedSelect
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder}
      darkMode={darkMode}
      color={txt}
      borderColor={divC}
      disabled={disabled}
    />
  );
}
