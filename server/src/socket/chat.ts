import { Server as SocketIOServer } from "socket.io";
import { AuthenticatedSocket } from "./index";
import { sendMessage, getMessages, markAsRead } from "../services/message.service";
import { isParticipant, getUserConversations } from "../services/conversation.service";

export function registerChatHandlers(io: SocketIOServer, socket: AuthenticatedSocket) {
  const userId = socket.userId!;

  // Send message
  socket.on("message:send", async (data, callback) => {
    try {
      const { conversationId, content, type, fileUrl, fileName, fileSize } = data;

      // Verify user is a participant
      const participant = await isParticipant(conversationId, userId);
      if (!participant) {
        return callback?.({ error: "Not a participant" });
      }

      // Create message
      const message = await sendMessage({
        conversationId,
        senderId: userId,
        content,
        type,
        fileUrl,
        fileName,
        fileSize,
      });

      // Notify all participants
      const conversation = await isParticipant(conversationId, userId);
      if (conversation) {
        // Get all participants' socket IDs and emit
        const participants = await getUserConversations(userId);
        const conv = participants.find((p) => p.id === conversationId);

        if (conv) {
          for (const participant of conv.participants) {
            if (participant.userId !== userId) {
              io.to(`user:${participant.userId}`).emit("message:new", {
                message,
                conversationId,
              });
            }
          }
        }
      }

      callback?.({ success: true, message });
    } catch (error: any) {
      callback?.({ error: error.message });
    }
  });

  // Mark messages as read
  socket.on("message:read", async (data, callback) => {
    try {
      const { conversationId, messageId } = data;

      await markAsRead(conversationId, userId, messageId);

      // Notify the sender that messages were read
      socket.to(`conversation:${conversationId}`).emit("message:read", {
        conversationId,
        readBy: userId,
        messageId,
      });

      callback?.({ success: true });
    } catch (error: any) {
      callback?.({ error: error.message });
    }
  });

  // Typing indicators
  socket.on("typing:start", (data) => {
    const { conversationId } = data;
    socket.to(`conversation:${conversationId}`).emit("typing:started", {
      userId,
      conversationId,
    });
  });

  socket.on("typing:stop", (data) => {
    const { conversationId } = data;
    socket.to(`conversation:${conversationId}`).emit("typing:stopped", {
      userId,
      conversationId,
    });
  });

  // Join conversation room
  socket.on("conversation:join", (data) => {
    const { conversationId } = data;
    socket.join(`conversation:${conversationId}`);
  });

  // Leave conversation room
  socket.on("conversation:leave", (data) => {
    const { conversationId } = data;
    socket.leave(`conversation:${conversationId}`);
  });
}
