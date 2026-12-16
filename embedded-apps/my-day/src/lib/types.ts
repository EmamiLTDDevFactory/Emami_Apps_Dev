export interface Person { name: string; email: string }

export interface MailItem {
  id: string; subject: string; from: Person; received: string; preview: string; link: string;
  importance: string; flagged: boolean; isRead: boolean; toMe: boolean; ccOnly: boolean; recipients: number; why?: string;
}
export interface EventItem {
  id: string; subject: string; start: string; end: string; isAllDay: boolean; organizer: Person; location: string;
  joinUrl: string; link: string; response: string; isOrganizer: boolean; isCancelled: boolean;
}
export interface ChatItem { id: string; topic: string; chatType: string; from: string; at: string; preview: string; unread: boolean; link: string }
export interface AppItem { id: string; app: string; kind: string; title: string; body: string; link: string | null; at: string }

/** Each part of the page loads on its own: a missing permission blanks only that part. */
export type Section<T> = { items: T; error?: undefined; code?: undefined } | { items?: undefined; error: string; code: 'not_connected' | 'permission' | 'failed' };

export interface Summary {
  connected: boolean;
  days: number;
  generatedAt?: string;
  mail: Section<{ needsReply: MailItem[]; fyi: MailItem[] }>;
  calendar: Section<{ meetings: EventItem[]; invites: EventItem[] }>;
  teams: Section<ChatItem[]>;
  emamiApps: Section<AppItem[]>;
}

export interface Status { configured: boolean; connected: boolean; msEmail: string; connectedAt: string | null; scopes: string[]; redirectUri: string }
