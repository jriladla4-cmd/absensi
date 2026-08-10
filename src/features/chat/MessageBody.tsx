"use client";

import type { ChatMember } from "@/services/chat.service";
import { parseMessageSegments } from "./utils";

interface MessageBodyProps {
  body: string;
  members: ChatMember[];
  mine?: boolean;
  darkMode: boolean;
}

export function MessageBody({ body, members, mine, darkMode }: MessageBodyProps) {
  const segments = parseMessageSegments(body, members);

  return (
    <span>
      {segments.map((seg, i) => {
        if (seg.type === "mention") {
          return (
            <span
              key={`${i}-${seg.userId}`}
              className="font-bold rounded px-0.5"
              style={{
                color: mine ? "#fde68a" : darkMode ? "#a5b4fc" : "#4338ca",
                background: mine
                  ? "rgba(255,255,255,0.15)"
                  : darkMode
                    ? "rgba(99,102,241,0.2)"
                    : "rgba(99,102,241,0.12)",
              }}
            >
              @{seg.value}
            </span>
          );
        }
        return <span key={i}>{seg.value}</span>;
      })}
    </span>
  );
}
