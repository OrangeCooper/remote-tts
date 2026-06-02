export interface RemoteMessage {
  id: string;
  roomCode: string;
  text: string;
  senderId: string;
  senderName: string;
  createdAt: number;
}

export interface PresenceState {
  listenerOnline: boolean;
  senderCount: number;
}

export interface RoomAck {
  ok: boolean;
  error?: string;
  roomCode?: string;
  listenerOnline?: boolean;
  senderCount?: number;
  history?: RemoteMessage[];
}

export interface SendAck {
  ok: boolean;
  error?: string;
  messageId?: string;
  clientMessageId?: string;
  listenerOnline?: boolean;
}

export interface DeliveryReceipt {
  messageId: string;
  clientMessageId: string;
  delivered: boolean;
  reason: string;
}

export interface SentMessage {
  clientMessageId: string;
  text: string;
  createdAt: number;
  status: "sending" | "sent" | "delivered" | "offline" | "failed";
  statusText: string;
}
