export interface User {
  id: string;
  email: string;
  username: string;
  avatar?: string;
  status: "online" | "offline";
  lastSeen?: string;
}

export interface Message {
  id: string;
  content?: string;
  type: "text" | "image" | "file" | "audio" | "video";
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  sender: User;
  senderId: string;
}

export interface Conversation {
  id: string;
  name?: string;
  isGroup: boolean;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
  participants: Participant[];
  messages: Message[];
}

export interface Participant {
  id: string;
  userId: string;
  user: User;
  joinedAt: string;
}

export interface Contact {
  id: string;
  userId: string;
  contactId: string;
  nickname?: string;
  contact: User;
  createdAt: string;
}

export interface Call {
  id: string;
  type: "audio" | "video";
  status: "ringing" | "active" | "missed" | "ended";
  startedAt: string;
  endedAt?: string;
  duration?: number;
  callerId: string;
  caller: User;
  receiverId: string;
  receiver: User;
  conversationId: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}
