"use client";

interface EmpHubTabsProps {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
  glass: React.CSSProperties;
  dim: string;
}

export function EmpHubTabs({ tabs, active, onChange, glass, dim }: EmpHubTabsProps) {
  return (
    <div className="px-5 mb-4">
      <div className="flex gap-1 p-1 rounded-2xl" style={glass}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className="flex-1 py-2 rounded-xl text-xs font-bold"
            style={{
              background:
                active === tab.id ? "linear-gradient(135deg,#4338ca,#6d28d9)" : "transparent",
              color: active === tab.id ? "#fff" : dim,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
