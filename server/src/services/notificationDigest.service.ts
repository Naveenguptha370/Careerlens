export interface NotificationItemInput {
  id: string;
  type: string;
  title: string;
  isRead: boolean;
  createdAt: Date | string;
}

export interface NotificationDigest {
  unreadCount: number;
  byType: Record<string, number>;
  recentUnreadTitles: string[];
}

/**
 * Summarize unread notifications grouped by category for dashboard badges and digests.
 */
export function buildNotificationDigest(items: NotificationItemInput[], maxTitles = 5): NotificationDigest {
  const byType: Record<string, number> = {};
  const unread = items
    .filter((n) => !n.isRead)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  for (const item of unread) {
    byType[item.type] = (byType[item.type] ?? 0) + 1;
  }

  return {
    unreadCount: unread.length,
    byType,
    recentUnreadTitles: unread.slice(0, maxTitles).map((n) => n.title),
  };
}
