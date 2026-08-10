import type { ChatMember } from "@/services/chat.service";

export type MessageSegment =
  | { type: "text"; value: string }
  | { type: "mention"; value: string; userId: number };

export function getActiveMentionQuery(text: string, cursorPos: number): string | null {
  const before = text.slice(0, cursorPos);
  const at = before.lastIndexOf("@");
  if (at === -1) return null;
  const chunk = before.slice(at + 1);
  if (chunk.includes("\n")) return null;
  return chunk;
}

export function filterMembersForMention(members: ChatMember[], query: string, currentUserId?: number) {
  const q = query.trim().toLowerCase();
  return members
    .filter((m) => m.id !== currentUserId)
    .filter((m) => {
      if (!q) return true;
      return (
        m.fullname.toLowerCase().includes(q) ||
        m.employeeId.toLowerCase().includes(q) ||
        (m.department ?? "").toLowerCase().includes(q)
      );
    })
    .slice(0, 8);
}

export function insertMention(
  text: string,
  cursorPos: number,
  member: ChatMember
): { text: string; cursor: number } {
  const before = text.slice(0, cursorPos);
  const after = text.slice(cursorPos);
  const at = before.lastIndexOf("@");
  const prefix = at >= 0 ? before.slice(0, at) : before;
  const mention = `@${member.fullname} `;
  const next = `${prefix}${mention}${after}`;
  return { text: next, cursor: (prefix + mention).length };
}

/** Sisipkan @nama dari panel anggota (tanpa perlu ketik @ dulu). */
export function appendMemberMention(
  text: string,
  cursorPos: number,
  member: ChatMember
): { text: string; cursor: number } {
  const before = text.slice(0, cursorPos);
  const after = text.slice(cursorPos);
  const needsSpace = before.length > 0 && !/\s$/.test(before);
  const mention = `${needsSpace ? " " : ""}@${member.fullname} `;
  const next = `${before}${mention}${after}`;
  return { text: next, cursor: before.length + mention.length };
}

export function getMentionsInDraft(draft: string, members: ChatMember[]): ChatMember[] {
  const sorted = [...members].sort((a, b) => b.fullname.length - a.fullname.length);
  const found: ChatMember[] = [];
  const used = new Set<number>();
  for (const m of sorted) {
    if (draft.includes(`@${m.fullname}`) && !used.has(m.id)) {
      found.push(m);
      used.add(m.id);
    }
  }
  return found;
}

export function removeMentionFromDraft(draft: string, member: ChatMember): string {
  return draft.replace(`@${member.fullname}`, "").replace(/\s{2,}/g, " ").trimStart();
}

export function parseMessageSegments(body: string, members: ChatMember[]): MessageSegment[] {
  const segments: MessageSegment[] = [];
  const sorted = [...members].sort((a, b) => b.fullname.length - a.fullname.length);
  let i = 0;

  while (i < body.length) {
    if (body[i] === "@") {
      let matched = false;
      for (const m of sorted) {
        const tag = `@${m.fullname}`;
        if (body.slice(i).startsWith(tag)) {
          segments.push({ type: "mention", value: m.fullname, userId: m.id });
          i += tag.length;
          matched = true;
          break;
        }
      }
      if (!matched) {
        let j = i + 1;
        while (j < body.length && body[j] !== "@" && body[j] !== "\n") j++;
        segments.push({ type: "text", value: body.slice(i, j) });
        i = j;
      }
    } else {
      let j = i + 1;
      while (j < body.length && body[j] !== "@") j++;
      segments.push({ type: "text", value: body.slice(i, j) });
      i = j;
    }
  }

  return segments;
}

export function memberInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
