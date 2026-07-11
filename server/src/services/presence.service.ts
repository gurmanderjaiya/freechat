import { getRedisClient } from "../config/redis";

const ONLINE_PREFIX = "user:";
const STATUS_SUFFIX = ":status";
const SOCKET_PREFIX = "socket:";
const USER_SOCKETS_PREFIX = "user_sockets:";

export async function setUserOnline(userId: string, socketId: string) {
  const redis = await getRedisClient();

  await redis.set(`${ONLINE_PREFIX}${userId}${STATUS_SUFFIX}`, "online");
  await redis.set(`${SOCKET_PREFIX}${socketId}`, userId);
  await redis.sAdd(`${USER_SOCKETS_PREFIX}${userId}`, socketId);
}

export async function setUserOffline(userId: string, socketId: string) {
  const redis = await getRedisClient();

  await redis.del(`${SOCKET_PREFIX}${socketId}`);
  await redis.sRem(`${USER_SOCKETS_PREFIX}${userId}`, socketId);

  // Check if user has any other active sockets
  const remainingSockets = await redis.sMembers(`${USER_SOCKETS_PREFIX}${userId}`);

  if (remainingSockets.length === 0) {
    await redis.set(`${ONLINE_PREFIX}${userId}${STATUS_SUFFIX}`, "offline");
  }
}

export async function getUserStatus(userId: string): Promise<string> {
  const redis = await getRedisClient();
  const status = await redis.get(`${ONLINE_PREFIX}${userId}${STATUS_SUFFIX}`);
  return status || "offline";
}

export async function isUserOnline(userId: string): Promise<boolean> {
  const status = await getUserStatus(userId);
  return status === "online";
}

export async function getUserSocketIds(userId: string): Promise<string[]> {
  const redis = await getRedisClient();
  return redis.sMembers(`${USER_SOCKETS_PREFIX}${userId}`);
}

export async function getUserIdFromSocket(socketId: string): Promise<string | null> {
  const redis = await getRedisClient();
  return redis.get(`${SOCKET_PREFIX}${socketId}`);
}
