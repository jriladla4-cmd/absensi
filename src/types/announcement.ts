export interface AnnouncementItem {
  id: number;
  title: string;
  body: string;
  priority: "normal" | "important" | "urgent";
  status: "draft" | "published" | "archived";
  authorName?: string;
  publishedAt: string | null;
  createdAt: string;
}
