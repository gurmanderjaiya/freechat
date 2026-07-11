import { Router, Response } from "express";
import { authenticate, AuthRequest } from "../middleware/auth";
import prisma from "../config/database";

const router = Router();

// Get contacts list
router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const contacts = await prisma.contact.findMany({
      where: { userId: req.userId! },
      include: {
        contact: { select: { id: true, email: true, username: true, avatar: true, status: true } },
      },
    });

    res.json(contacts);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Add contact
router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { contactId, nickname } = req.body;

    if (!contactId) {
      return res.status(400).json({ error: "Contact ID is required" });
    }

    if (contactId === req.userId) {
      return res.status(400).json({ error: "Cannot add yourself as a contact" });
    }

    // Check if contact exists
    const user = await prisma.user.findUnique({
      where: { id: contactId },
      select: { id: true },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if already a contact
    const existing = await prisma.contact.findUnique({
      where: {
        userId_contactId: { userId: req.userId!, contactId },
      },
    });

    if (existing) {
      return res.status(400).json({ error: "Already a contact" });
    }

    const contact = await prisma.contact.create({
      data: {
        userId: req.userId!,
        contactId,
        nickname,
      },
      include: {
        contact: { select: { id: true, email: true, username: true, avatar: true, status: true } },
      },
    });

    res.status(201).json(contact);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Remove contact
router.delete("/:contactId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { contactId } = req.params;

    await prisma.contact.delete({
      where: {
        userId_contactId: { userId: req.userId!, contactId },
      },
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
