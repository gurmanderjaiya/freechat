import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { Message, User } from "../types";

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  onlineUsers: Set<string>;
  typingUsers: Map<string, string[]>;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [typingUsers, setTypingUsers] = useState<Map<string, string[]>>(new Map());
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem("accessToken");
    if (!token) return;

    const API_URL = import.meta.env.VITE_API_URL || window.location.origin;
    const newSocket = io(API_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    newSocket.on("connect", () => {
      setConnected(true);
    });

    newSocket.on("disconnect", () => {
      setConnected(false);
    });

    newSocket.on("user:online", (data: { userId: string }) => {
      setOnlineUsers((prev) => new Set(prev).add(data.userId));
    });

    newSocket.on("user:offline", (data: { userId: string }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(data.userId);
        return next;
      });
    });

    newSocket.on("message:new", (data: { message: Message; conversationId: string }) => {
      setMessages((prev) => [...prev, data.message]);
    });

    newSocket.on("typing:started", (data: { userId: string; conversationId: string }) => {
      setTypingUsers((prev) => {
        const next = new Map(prev);
        const users = next.get(data.conversationId) || [];
        if (!users.includes(data.userId)) {
          next.set(data.conversationId, [...users, data.userId]);
        }
        return next;
      });
    });

    newSocket.on("typing:stopped", (data: { userId: string; conversationId: string }) => {
      setTypingUsers((prev) => {
        const next = new Map(prev);
        const users = next.get(data.conversationId) || [];
        next.set(
          data.conversationId,
          users.filter((u) => u !== data.userId)
        );
        return next;
      });
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  return (
    <SocketContext.Provider
      value={{ socket, connected, onlineUsers, typingUsers, messages, setMessages }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
