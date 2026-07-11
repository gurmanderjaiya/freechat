import prisma from "../config/database";

export async function createConversation(participantIds: string[], name?: string) {
  // Check if a direct conversation already exists between two users
  if (participantIds.length === 2) {
    const existing = await prisma.conversation.findFirst({
      where: {
        isGroup: false,
        participants: {
          every: { userId: { in: participantIds } },
        },
      },
      include: {
        participants: { include: { user: { select: { id: true, username: true, avatar: true, status: true } } } },
      },
    });

    if (existing && existing.participants.length === participantIds.length) {
      return existing;
    }
  }

  const conversation = await prisma.conversation.create({
    data: {
      name,
      isGroup: participantIds.length > 2,
      participants: {
        create: participantIds.map((userId) => ({ userId })),
      },
    },
    include: {
      participants: { include: { user: { select: { id: true, username: true, avatar: true, status: true } } } },
    },
  });

  return conversation;
}

export async function getUserConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: {
      participants: { some: { userId } },
    },
    include: {
      participants: {
        include: { user: { select: { id: true, username: true, avatar: true, status: true } } },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { sender: { select: { id: true, username: true } } },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return conversations;
}

export async function getConversationById(conversationId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      participants: {
        include: { user: { select: { id: true, username: true, avatar: true, status: true } } },
      },
    },
  });

  return conversation;
}

export async function isParticipant(conversationId: string, userId: string): Promise<boolean> {
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      userId_conversationId: { userId, conversationId },
    },
  });

  return !!participant;
}

export async function addParticipant(conversationId: string, userId: string) {
  return prisma.conversationParticipant.create({
    data: { conversationId, userId },
    include: { user: { select: { id: true, username: true, avatar: true, status: true } } },
  });
}

export async function removeParticipant(conversationId: string, userId: string) {
  return prisma.conversationParticipant.delete({
    where: {
      userId_conversationId: { userId, conversationId },
    },
  });
}
