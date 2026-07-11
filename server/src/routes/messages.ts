import { Router, Response } from "express";
import { authenticate, AuthRequest } from "../middleware/auth";
import { getMessages, markAsRead, getUnreadCount } from "../services/message.service";
import { isParticipant } from "../services/conversation.service";

const router = Router();

router.get("/:conversationId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { conversationId } = req.params;
    const cursor = req.query.cursor as string | undefined;
    const limit = parseInt(req.query.limit as string) || 50;

    const participant = await isParticipant(conversationId, req.userId!);
    if (!participant) {
      return res.status(403).json({ error: "Not a participant of this conversation" });
    }

    const messages = await getMessages(conversationId, cursor, limit);
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:conversationId/read", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { conversationId } = req.params;
    const { messageId } = req.body;

    const participant = await isParticipant(conversationId, req.userId!);
    if (!participant) {
      return res.status(403).json({ error: "Not a participant of this conversation" });
    }

    await markAsRead(conversationId, req.userId!, messageId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:conversationId/unread", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { conversationId } = req.params;

    const count = await getUnreadCount(conversationId, req.userId!);
    res.json({ count });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
