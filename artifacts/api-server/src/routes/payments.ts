import { Router } from "express";
import { requireAuth } from "@clerk/express";

const router = Router();

router.post("/payments/checkout", requireAuth(), async (_req, res) => {
  return res.status(503).json({ error: "Payment integration coming soon" });
});

router.post("/payments/portal", requireAuth(), async (_req, res) => {
  return res.status(503).json({ error: "Payment integration coming soon" });
});

router.post("/payments/webhook", async (_req, res) => {
  return res.json({ received: true });
});

export default router;
