import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, expensesTable, usersTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import {
  CreateExpenseBody,
  UpdateExpenseBody,
  ListExpensesQueryParams,
  GetMonthlySummaryQueryParams,
  GetCategorySummaryQueryParams,
} from "@workspace/api-zod";

const router = Router();

function mapExpense(e: typeof expensesTable.$inferSelect) {
  return {
    id: e.id,
    userId: e.userId,
    amount: parseFloat(e.amount),
    category: e.category,
    description: e.description,
    date: e.date,
    notes: e.notes,
    createdAt: e.createdAt.toISOString(),
  };
}

router.get("/expenses", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const query = ListExpensesQueryParams.safeParse(req.query);
  const { month, category, limit = 50, offset = 0 } = query.success ? query.data : {};

  const conditions = [eq(expensesTable.userId, clerkId)];
  if (month) {
    conditions.push(sql`to_char(${expensesTable.date}::date, 'YYYY-MM') = ${month}`);
  }
  if (category) {
    conditions.push(eq(expensesTable.category, category));
  }

  const rows = await db.select().from(expensesTable)
    .where(and(...conditions))
    .orderBy(desc(expensesTable.date))
    .limit(limit ?? 50)
    .offset(offset ?? 0);

  return res.json(rows.map(mapExpense));
});

router.post("/expenses", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input" });
  }
  const { amount, category, description, date, notes } = parsed.data;
  const [expense] = await db.insert(expensesTable).values({
    userId: clerkId,
    amount: String(amount),
    category,
    description,
    date,
    notes: notes ?? null,
  }).returning();
  return res.status(201).json(mapExpense(expense));
});

router.get("/expenses/summary/monthly", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const query = GetMonthlySummaryQueryParams.safeParse(req.query);
  const months = (query.success && query.data.months) ? query.data.months : 12;

  const rows = await db.execute(sql`
    SELECT
      to_char(date::date, 'YYYY-MM') as month,
      SUM(amount::numeric)::float as total,
      COUNT(*)::int as count
    FROM expenses
    WHERE user_id = ${clerkId}
      AND date::date >= (CURRENT_DATE - (${months} || ' months')::interval)
    GROUP BY to_char(date::date, 'YYYY-MM')
    ORDER BY month ASC
  `);

  return res.json((rows.rows as Record<string, unknown>[]).map((r) => ({
    month: r.month,
    total: r.total,
    count: r.count,
  })));
});

router.get("/expenses/summary/categories", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const query = GetCategorySummaryQueryParams.safeParse(req.query);
  const month = (query.success && query.data.month) ? query.data.month : undefined;
  const monthFilter = month ?? new Date().toISOString().slice(0, 7);

  const rows = await db.execute(sql`
    SELECT
      category,
      SUM(amount::numeric)::float as total,
      COUNT(*)::int as count
    FROM expenses
    WHERE user_id = ${clerkId}
      AND to_char(date::date, 'YYYY-MM') = ${monthFilter}
    GROUP BY category
    ORDER BY total DESC
  `);

  const grandTotal = (rows.rows as Record<string, unknown>[]).reduce(
    (sum, r) => sum + ((r.total as number) ?? 0), 0
  );

  return res.json((rows.rows as Record<string, unknown>[]).map((r) => ({
    category: r.category,
    total: r.total,
    count: r.count,
    percentage: grandTotal > 0 ? Math.round(((r.total as number) / grandTotal) * 1000) / 10 : 0,
  })));
});

router.get("/expenses/summary/overview", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const now = new Date();
  const thisMonth = now.toISOString().slice(0, 7);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonth = lastMonthDate.toISOString().slice(0, 7);
  const thisYear = now.getFullYear().toString();

  const [thisMonthResult, lastMonthResult, thisYearResult, topCategoryResult, userResult] =
    await Promise.all([
      db.execute(sql`SELECT COALESCE(SUM(amount::numeric), 0)::float as total, COUNT(*)::int as count FROM expenses WHERE user_id = ${clerkId} AND to_char(date::date, 'YYYY-MM') = ${thisMonth}`),
      db.execute(sql`SELECT COALESCE(SUM(amount::numeric), 0)::float as total FROM expenses WHERE user_id = ${clerkId} AND to_char(date::date, 'YYYY-MM') = ${lastMonth}`),
      db.execute(sql`SELECT COALESCE(SUM(amount::numeric), 0)::float as total FROM expenses WHERE user_id = ${clerkId} AND to_char(date::date, 'YYYY') = ${thisYear}`),
      db.execute(sql`SELECT category FROM expenses WHERE user_id = ${clerkId} AND to_char(date::date, 'YYYY-MM') = ${thisMonth} GROUP BY category ORDER BY SUM(amount::numeric) DESC LIMIT 1`),
      db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)),
    ]);

  const totalThisMonth = (thisMonthResult.rows[0] as Record<string, unknown>)?.total as number ?? 0;
  const expenseCount = (thisMonthResult.rows[0] as Record<string, unknown>)?.count as number ?? 0;
  const totalLastMonth = (lastMonthResult.rows[0] as Record<string, unknown>)?.total as number ?? 0;
  const totalThisYear = (thisYearResult.rows[0] as Record<string, unknown>)?.total as number ?? 0;
  const topCategory = (topCategoryResult.rows[0] as Record<string, unknown>)?.category as string ?? null;
  const budget = userResult[0]?.monthlyBudget ? parseFloat(userResult[0].monthlyBudget) : null;

  return res.json({
    totalThisMonth,
    totalLastMonth,
    totalThisYear,
    expenseCount,
    topCategory,
    budgetUsedPercent: budget && budget > 0 ? Math.round((totalThisMonth / budget) * 100) : null,
  });
});

router.get("/expenses/summary/candle", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const months = Math.min(parseInt(String(req.query.months ?? "12")), 36) || 12;

  const result = await db.execute(sql`
    WITH daily AS (
      SELECT
        date_trunc('month', date::date) AS month,
        date::date AS day,
        EXTRACT(DAY FROM date::date) AS day_num,
        SUM(amount::numeric) AS day_total
      FROM ${expensesTable}
      WHERE user_id = ${clerkId}
        AND date::date >= (date_trunc('month', NOW()) - (${months - 1} || ' months')::interval)
      GROUP BY month, day, day_num
    )
    SELECT
      TO_CHAR(month, 'YYYY-MM') AS month,
      ROUND(AVG(day_total) FILTER (WHERE day_num <= 15), 2) AS open,
      ROUND(AVG(day_total) FILTER (WHERE day_num > 15), 2)  AS close,
      ROUND(MAX(day_total), 2) AS high,
      ROUND(MIN(day_total), 2) AS low,
      ROUND(SUM(day_total), 2) AS total,
      COUNT(*) AS count
    FROM daily
    GROUP BY month
    ORDER BY month ASC
  `);

  const rows = result.rows as Array<{
    month: string;
    open: string | null;
    close: string | null;
    high: string;
    low: string;
    total: string;
    count: string;
  }>;

  return res.json(
    rows.map((r) => {
      const open = parseFloat(r.open ?? "0");
      const close = parseFloat(r.close ?? "0");
      return {
        month: r.month,
        open,
        close,
        high: parseFloat(r.high),
        low: parseFloat(r.low),
        total: parseFloat(r.total),
        count: parseInt(r.count),
        bullish: close >= open,
      };
    })
  );
});

router.get("/expenses/:id", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(String(req.params.id));
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const [expense] = await db.select().from(expensesTable)
    .where(and(eq(expensesTable.id, id), eq(expensesTable.userId, clerkId)));
  if (!expense) return res.status(404).json({ error: "Not found" });
  return res.json(mapExpense(expense));
});

router.patch("/expenses/:id", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(String(req.params.id));
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const body = UpdateExpenseBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid input" });

  const updates: Record<string, unknown> = {};
  if (body.data.amount != null) updates.amount = String(body.data.amount);
  if (body.data.category != null) updates.category = body.data.category;
  if (body.data.description != null) updates.description = body.data.description;
  if (body.data.date != null) updates.date = body.data.date;
  if (body.data.notes !== undefined) updates.notes = body.data.notes;

  const [expense] = await db.update(expensesTable)
    .set(updates)
    .where(and(eq(expensesTable.id, id), eq(expensesTable.userId, clerkId)))
    .returning();
  if (!expense) return res.status(404).json({ error: "Not found" });
  return res.json(mapExpense(expense));
});

router.delete("/expenses/:id", requireAuth(), async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(String(req.params.id));
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  await db.delete(expensesTable)
    .where(and(eq(expensesTable.id, id), eq(expensesTable.userId, clerkId)));
  return res.status(204).send();
});

export default router;
