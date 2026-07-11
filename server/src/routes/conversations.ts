import { Router, Response } from "express";
import { authenticate, AuthRequest } from "../middleware/auth";
import { getUserConversations, createConversation, getConversationById, addParticipant } from "../services/conversation.service";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const conversations = await getUserConversations(req.userId!);
    res.json(conversations);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { participantIds, name } = req.body;

    if (!participantIds || !Array.isArray(participantIds) || participantIds.length === 0) {
      return res.status(400).json({ error: "At least one participant is required" });
    }

    // Ensure current user is included
    const allParticipants = Array.from(new Set([req.userId!, ...participantIds]));

    const conversation = await createConversation(allParticipants, name);
    res.status(201).json(conversation);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await getConversationById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    res.json(conversation);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:id/participants", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const participant = await addParticipant(req.params.id, userId);
    res.status(201).json(participant);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
