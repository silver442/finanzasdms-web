export type SupportStatus = 'OPEN' | 'RESOLVED';

export interface SupportMessage {
  id: string;
  isAdmin: boolean;
  content: string;
  readAt: string | null;
  createdAt: string;
  sender?: { id: string; name: string | null }; // solo en la bandeja de admin
}

export interface SupportConversation {
  id: string;
  status: SupportStatus;
  lastMessageAt: string;
}

export interface AdminConversation extends SupportConversation {
  user: { id: string; name: string | null; email: string; level: string };
}

export interface AdminConversationRow extends AdminConversation {
  lastMessage: SupportMessage | null;
  unreadCount: number;
}

export const MAX_SUPPORT_MESSAGE_LENGTH = 2000;
export const CHAT_POLL_MS = 10_000;

// Abre el chat flotante del usuario (lo usa la campana)
export const OPEN_SUPPORT_CHAT_EVENT = 'open-support-chat';
// Cambió lo pendiente de la bandeja de admin: el Sidebar refresca su badge
export const SUPPORT_UPDATED_EVENT = 'support-updated';
