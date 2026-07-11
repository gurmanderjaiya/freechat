import { Router, Response } from "express";
import { authenticate, AuthRequest } from "../middleware/auth";
import prisma from "../config/database";

const router = Router();

// Get call history
router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const calls = await prisma.call.findMany({
      where: {
        OR: [{ callerId: req.userId! }, { receiverId: req.userId! }],
      },
      include: {
        caller: { select: { id: true, username: true, avatar: true } },
        receiver: { select: { id: true, username: true, avatar: true } },
        conversation: { select: { id: true } },
      },
      orderBy: { startedAt: "desc" },
      take: 50,
    });

    res.json(calls);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
