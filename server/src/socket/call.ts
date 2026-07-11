import { Server as SocketIOServer } from "socket.io";
import { AuthenticatedSocket } from "./index";
import prisma from "../config/database";
import { isParticipant } from "../services/conversation.service";

interface CallState {
  callId: string;
  callerId: string;
  receiverId: string;
  conversationId: string;
  type: "audio" | "video";
  status: "ringing" | "active" | "ended";
}

const activeCalls = new Map<string, CallState>();

export function registerCallHandlers(io: SocketIOServer, socket: AuthenticatedSocket) {
  const userId = socket.userId!;

  // Initiate a call
  socket.on("call:initiate", async (data, callback) => {
    try {
      const { receiverId, conversationId, type } = data;

      // Find or create conversation
      let finalConversationId = conversationId;

      if (!finalConversationId) {
        // Create a direct conversation
        const conversation = await prisma.conversation.create({
          data: {
            isGroup: false,
            participants: {
              create: [{ userId }, { userId: receiverId }],
            },
          },
        });
        finalConversationId = conversation.id;
      }

      // Create call record
      const call = await prisma.call.create({
        data: {
          type,
          status: "ringing",
          conversationId: finalConversationId,
          callerId: userId,
          receiverId,
        },
        include: {
          caller: { select: { id: true, username: true, avatar: true } },
          receiver: { select: { id: true, username: true, avatar: true } },
        },
      });

      // Store active call
      activeCalls.set(call.id, {
        callId: call.id,
        callerId: userId,
        receiverId,
        conversationId: finalConversationId,
        type,
        status: "ringing",
      });

      // Join call room
      socket.join(`call:${call.id}`);

      // Notify receiver
      io.to(`user:${receiverId}`).emit("call:incoming", {
        call,
        conversationId: finalConversationId,
      });

      callback?.({ success: true, call });
    } catch (error: any) {
      callback?.({ error: error.message });
    }
  });

  // Accept a call
  socket.on("call:accept", async (data, callback) => {
    try {
      const { callId } = data;

      const callState = activeCalls.get(callId);
      if (!callState) {
        return callback?.({ error: "Call not found" });
      }

      // Update call status
      await prisma.call.update({
        where: { id: callId },
        data: { status: "active" },
      });

      callState.status = "active";

      // Join call room
      socket.join(`call:${callId}`);

      // Notify caller that call was accepted
      io.to(`user:${callState.callerId}`).emit("call:accepted", {
        callId,
        conversationId: callState.conversationId,
      });

      callback?.({ success: true });
    } catch (error: any) {
      callback?.({ error: error.message });
    }
  });

  // Reject a call
  socket.on("call:reject", async (data, callback) => {
    try {
      const { callId } = data;

      const callState = activeCalls.get(callId);
      if (!callState) {
        return callback?.({ error: "Call not found" });
      }

      // Update call status
      await prisma.call.update({
        where: { id: callId },
        data: { status: "missed" },
      });

      // Notify caller that call was rejected
      io.to(`user:${callState.callerId}`).emit("call:rejected", {
        callId,
      });

      activeCalls.delete(callId);
      callback?.({ success: true });
    } catch (error: any) {
      callback?.({ error: error.message });
    }
  });

  // End a call
  socket.on("call:end", async (data, callback) => {
    try {
      const { callId } = data;

      const callState = activeCalls.get(callId);
      if (!callState) {
        return callback?.({ error: "Call not found" });
      }

      const call = await prisma.call.findUnique({ where: { id: callId } });
      const duration = call?.startedAt
        ? Math.floor((Date.now() - call.startedAt.getTime()) / 1000)
        : 0;

      // Update call status
      await prisma.call.update({
        where: { id: callId },
        data: {
          status: "ended",
          endedAt: new Date(),
          duration,
        },
      });

      // Notify both parties
      io.to(`user:${callState.callerId}`).emit("call:ended", {
        callId,
        duration,
      });
      io.to(`user:${callState.receiverId}`).emit("call:ended", {
        callId,
        duration,
      });

      activeCalls.delete(callId);
      callback?.({ success: true, duration });
    } catch (error: any) {
      callback?.({ error: error.message });
    }
  });

  // WebRTC signaling - ICE candidates
  socket.on("signal:ice", (data) => {
    const { callId, candidate, targetUserId } = data;
    io.to(`user:${targetUserId}`).emit("signal:ice", {
      callId,
      candidate,
      senderId: userId,
    });
  });

  // WebRTC signaling - SDP offer/answer
  socket.on("signal:sdp", (data) => {
    const { callId, sdp, targetUserId } = data;
    io.to(`user:${targetUserId}`).emit("signal:sdp", {
      callId,
      sdp,
      senderId: userId,
    });
  });
}
