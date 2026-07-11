import { Server as SocketIOServer } from "socket.io";
import { AuthenticatedSocket } from "./index";

export function registerPresenceHandlers(io: SocketIOServer, socket: AuthenticatedSocket) {
  // Get online status of multiple users
  socket.on("presence:get", (data, callback) => {
    const { userIds } = data;
    // Presence is tracked via Redis and broadcast on connect/disconnect
    // This is a simple check - in production, you'd batch this with Redis
    callback?.({ userIds });
  });
}
