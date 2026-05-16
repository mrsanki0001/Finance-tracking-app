import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpsertProfileBody } from "@workspace/api-zod";

const router = Router();

router.get("/profile", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));
  if (!user) {
    return res.status(404).json({ error: "Profile not found" });
  }
  return res.json({
    id: user.id,
    clerkId: user.clerkId,
    name: user.name,
    email: user.email,
    currency: user.currency,
    avatarUrl: user.avatarUrl,
    monthlyBudget: user.monthlyBudget ? parseFloat(user.monthlyBudget) : null,
    createdAt: user.createdAt.toISOString(),
  });
});

router.put("/profile", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = UpsertProfileBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input" });
  }
  const { name, email, currency, avatarUrl, monthlyBudget } = parsed.data;

  const existing = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));
  let user;
  if (existing.length === 0) {
    [user] = await db.insert(usersTable).values({
      clerkId,
      name,
      email,
      currency: currency ?? "USD",
      avatarUrl: avatarUrl ?? null,
      monthlyBudget: monthlyBudget != null ? String(monthlyBudget) : null,
    }).returning();
  } else {
    [user] = await db.update(usersTable)
      .set({
        name,
        email,
        currency: currency ?? existing[0].currency,
        avatarUrl: avatarUrl ?? existing[0].avatarUrl,
        monthlyBudget: monthlyBudget != null ? String(monthlyBudget) : existing[0].monthlyBudget,
      })
      .where(eq(usersTable.clerkId, clerkId))
      .returning();
  }
  return res.json({
    id: user.id,
    clerkId: user.clerkId,
    name: user.name,
    email: user.email,
    currency: user.currency,
    avatarUrl: user.avatarUrl,
    monthlyBudget: user.monthlyBudget ? parseFloat(user.monthlyBudget) : null,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
