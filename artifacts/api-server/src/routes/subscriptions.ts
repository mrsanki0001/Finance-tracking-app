import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, subscriptionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    interval: "month",
    stripePriceId: "",
    isPopular: false,
    features: [
      "Up to 50 expenses per month",
      "Basic monthly chart",
      "1 expense category",
      "Email support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: 9,
    interval: "month",
    stripePriceId: process.env.STRIPE_PRICE_PRO ?? "",
    isPopular: true,
    features: [
      "Unlimited expenses",
      "Advanced analytics",
      "All categories",
      "CSV export",
      "Priority support",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    price: 19,
    interval: "month",
    stripePriceId: process.env.STRIPE_PRICE_PREMIUM ?? "",
    isPopular: false,
    features: [
      "Everything in Pro",
      "AI spending insights",
      "Multi-currency support",
      "Custom categories",
      "Dedicated support",
    ],
  },
];

router.get("/subscriptions/plans", async (_req, res) => {
  return res.json(PLANS);
});

router.get("/subscriptions/current", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const [sub] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, clerkId));
  if (!sub) {
    return res.status(404).json({ error: "No active subscription" });
  }
  return res.json({
    id: sub.id,
    userId: sub.userId,
    planId: sub.planId,
    status: sub.status,
    currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
    stripeSubscriptionId: sub.stripeSubscriptionId,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
  });
});

export default router;
