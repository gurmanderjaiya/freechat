import { useState, useEffect } from "react";
import { useSocket } from "../../contexts/SocketContext";
import { useCall } from "../../contexts/CallContext";
import { useAuth } from "../../contexts/AuthContext";
import api from "../../api/client";
import { Message, Conversation, User } from "../../types";
import { Avatar } from "../Common/Avatar";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { TypingIndicator } from "./TypingIndicator";
import { Phone, Video, MoreVertical } from "lucide-react";

interface ChatLayoutProps {
  conversationId: string;
}

export function ChatLayout({ conversationId }: ChatLayoutProps) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const { socket, onlineUsers, typingUsers } = useSocket();
  const { initiateCall } = useCall();
  const { user } = useAuth();

  useEffect(() => {
    if (!conversationId) return;

    fetchConversation();
    fetchMessages();

    if (socket) {
      socket.emit("conversation:join", { conversationId });
    }

    return () => {
      if (socket) {
        socket.emit("conversation:leave", { conversationId });
      }
    };
  }, [conversationId, socket]);

  useEffect(() => {
    if (!socket) return;

    const handleMessageNew = (data: { message: Message; conversationId: string }) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) => [...prev, data.message]);
      }
    };

    const handleMessageRead = (data: { conversationId: string; readBy: string }) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) =>
          prev.map((msg) => (msg.senderId !== data.readBy ? { ...msg, isRead: true } : msg))
        );
      }
    };

    socket.on("message:new", handleMessageNew);
    socket.on("message:read", handleMessageRead);

    return () => {
      socket.off("message:new", handleMessageNew);
      socket.off("message:read", handleMessageRead);
    };
  }, [socket, conversationId]);

  const fetchConversation = async () => {
    try {
      const res = await api.get(`/conversations/${conversationId}`);
      setConversation(res.data);
    } catch (error) {
      console.error("Failed to fetch conversation:", error);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await api.get(`/messages/${conversationId}`);
      setMessages(res.data);
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    }
  };

  const handleSendMessage = async (
    content: string,
    type = "text",
    fileUrl?: string,
    fileName?: string,
    fileSize?: number
  ) => {
    if (!socket) return;

    socket.emit(
      "message:send",
      {
        conversationId,
        content,
        type,
        fileUrl,
        fileName,
        fileSize,
      },
      (response: { message?: Message; error?: string }) => {
        if (response.message) {
          setMessages((prev) => [...prev, response.message!]);
        }
      }
    );
  };

  const getOtherParticipant = (): User | undefined => {
    return conversation?.participants.find((p) => p.userId !== user?.id)?.user;
  };

  const otherUser = getOtherParticipant();
  const conversationTypingUsers = typingUsers.get(conversationId) || [];

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading conversation...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {otherUser && (
            <>
              <Avatar
                username={otherUser.username}
                size="md"
                online={onlineUsers.has(otherUser.id)}
              />
              <div>
                <h2 className="font-semibold text-gray-900">{otherUser.username}</h2>
                <p className="text-xs text-gray-500">
                  {onlineUsers.has(otherUser.id) ? "Online" : "Offline"}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {otherUser && (
            <>
              <button
                onClick={() => initiateCall(otherUser.id, "audio")}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
              >
                <Phone size={20} />
              </button>
              <button
                onClick={() => initiateCall(otherUser.id, "video")}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
              >
                <Video size={20} />
              </button>
            </>
          )}
          <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full">
            <MoreVertical size={20} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <MessageList messages={messages} />

      {/* Typing indicator */}
      <TypingIndicator
        usernames={conversationTypingUsers
          .map((userId) => conversation.participants.find((p) => p.userId === userId)?.user.username)
          .filter(Boolean) as string[]}
      />

      {/* Input */}
      <MessageInput conversationId={conversationId} onSendMessage={handleSendMessage} />
    </div>
  );
}
