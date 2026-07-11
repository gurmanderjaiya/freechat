import prisma from "../config/database";

interface SendMessageInput {
  conversationId: string;
  senderId: string;
  content?: string;
  type?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}

export async function sendMessage(input: SendMessageInput) {
  const message = await prisma.message.create({
    data: {
      conversationId: input.conversationId,
      senderId: input.senderId,
      content: input.content,
      type: input.type || "text",
      fileUrl: input.fileUrl,
      fileName: input.fileName,
      fileSize: input.fileSize,
    },
    include: {
      sender: { select: { id: true, username: true, avatar: true } },
    },
  });

  // Update conversation's updatedAt
  await prisma.conversation.update({
    where: { id: input.conversationId },
    data: { updatedAt: new Date() },
  });

  return message;
}

export async function getMessages(conversationId: string, cursor?: string, limit = 50) {
  const messages = await prisma.message.findMany({
    where: { conversationId },
    include: {
      sender: { select: { id: true, username: true, avatar: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    ...(cursor
      ? {
          cursor: { id: cursor },
          skip: 1,
        }
      : {}),
  });

  return messages.reverse();
}

export async function markAsRead(conversationId: string, userId: string, messageId: string) {
  await prisma.message.updateMany({
    where: {
      conversationId,
      senderId: { not: userId },
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  await prisma.conversationParticipant.updateMany({
    where: {
      conversationId,
      userId,
    },
    data: {
      lastReadAt: new Date(),
    },
  });
}

export async function getUnreadCount(conversationId: string, userId: string) {
  const count = await prisma.message.count({
    where: {
      conversationId,
      senderId: { not: userId },
      isRead: false,
    },
  });

  return count;
}
