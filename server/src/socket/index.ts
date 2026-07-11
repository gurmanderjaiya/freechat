import { Server as SocketIOServer, Socket } from "socket.io";
import { authenticateSocket } from "../middleware/auth";
import { setUserOnline, setUserOffline, getUserSocketIds } from "../services/presence.service";
import { registerChatHandlers } from "./chat";
import { registerPresenceHandlers } from "./presence";
import { registerCallHandlers } from "./call";

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  username?: string;
}

export function setupSocketIO(io: SocketIOServer) {
  // Authentication middleware
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const user = authenticateSocket(token);

    if (!user) {
      return next(new Error("Invalid token"));
    }

    socket.userId = user.id;
    socket.username = user.username;
    next();
  });

  io.on("connection", async (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    console.log(`User connected: ${socket.username} (${userId})`);

    // Set user online
    await setUserOnline(userId, socket.id);

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Broadcast online status to all connected users
    socket.broadcast.emit("user:online", { userId });

    // Register handlers
    registerChatHandlers(io, socket);
    registerPresenceHandlers(io, socket);
    registerCallHandlers(io, socket);

    // Handle disconnect
    socket.on("disconnect", async () => {
      console.log(`User disconnected: ${socket.username} (${userId})`);
      await setUserOffline(userId, socket.id);

      // Check if user has any other active sockets
      const remainingSockets = await getUserSocketIds(userId);
      if (remainingSockets.length === 0) {
        socket.broadcast.emit("user:offline", { userId });
      }
    });
  });
}
