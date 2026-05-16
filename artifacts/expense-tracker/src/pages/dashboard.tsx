import { useState } from "react";
import { useGetExpenseOverview, useGetMonthlySummary, useListExpenses } from "@workspace/api-client-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart,
} from "recharts";
import {
  TrendingUp, TrendingDown, DollarSign, Receipt, Tag, Plus, ArrowUpRight,
} from "lucide-react";
import { Link } from "wouter";
import AddExpenseDialog from "@/components/add-expense-dialog";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatMonth(yyyyMM: string) {
  const [, m] = yyyyMM.split("-");
  return MONTH_NAMES[parseInt(m, 10) - 1] ?? yyyyMM;
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#2c9c6e", Transport: "#38b2ac", Housing: "#3182ce",
  Entertainment: "#805ad5", Health: "#e53e3e", Shopping: "#d69e2e",
  Utilities: "#6b7280", Other: "#9f7aea",
};

export default function Dashboard() {
  const [addOpen, setAddOpen] = useState(false);
  const { data: overview, isLoading: overviewLoading } = useGetExpenseOverview();
  const { data: monthly, isLoading: monthlyLoading } = useGetMonthlySummary({ months: 12 });
  const { data: recent, isLoading: recentLoading } = useListExpenses({ limit: 5 });

  const chartData = (monthly ?? []).map((m) => ({
    month: formatMonth(m.month),
    total: m.total,
  }));

  const pctChange = overview
    ? overview.totalLastMonth > 0
      ? ((overview.totalThisMonth - overview.totalLastMonth) / overview.totalLastMonth) * 100
      : null
    : null;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto px-8 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
              <p className="text-muted-foreground text-sm mt-1">Your spending overview</p>
            </div>
            <Button onClick={() => setAddOpen(true)} data-testid="button-add-expense" className="gap-2">
              <Plus className="w-4 h-4" /> Add expense
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: "This month",
                value: overviewLoading ? null : formatCurrency(overview?.totalThisMonth ?? 0),
                icon: DollarSign,
                sub: pctChange != null ? `${pctChange > 0 ? "+" : ""}${pctChange.toFixed(1)}% vs last month` : "vs last month",
                up: pctChange != null && pctChange > 0,
                testid: "stat-this-month",
              },
              {
                label: "Last month",
                value: overviewLoading ? null : formatCurrency(overview?.totalLastMonth ?? 0),
                icon: TrendingDown,
                sub: "previous month total",
                testid: "stat-last-month",
              },
              {
                label: "This year",
                value: overviewLoading ? null : formatCurrency(overview?.totalThisYear ?? 0),
                icon: TrendingUp,
                sub: "year-to-date total",
                testid: "stat-this-year",
              },
              {
                label: "Expenses",
                value: overviewLoading ? null : String(overview?.expenseCount ?? 0),
                icon: Receipt,
                sub: overview?.topCategory ? `Top: ${overview.topCategory}` : "this month",
                testid: "stat-expense-count",
              },
            ].map(({ label, value, icon: Icon, sub, up, testid }) => (
              <Card key={label} className="border-card-border">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-muted-foreground font-medium">{label}</span>
                    <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                      <Icon className="w-4 h-4 text-accent-foreground" />
                    </div>
                  </div>
                  {value == null ? (
                    <Skeleton className="h-7 w-24 mb-1" />
                  ) : (
                    <div data-testid={testid} className="text-2xl font-bold text-foreground mb-1">{value}</div>
                  )}
                  <p className={`text-xs ${up ? "text-primary" : "text-muted-foreground"}`}>{sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Budget bar */}
          {overview?.budgetUsedPercent != null && (
            <Card className="mb-8 border-card-border">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">Monthly budget</span>
                  <span className={`text-sm font-semibold ${overview.budgetUsedPercent > 100 ? "text-destructive" : "text-primary"}`}>
                    {overview.budgetUsedPercent}% used
                  </span>
                </div>
                <div className="w-full h-2.5 bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${overview.budgetUsedPercent > 100 ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: `${Math.min(overview.budgetUsedPercent, 100)}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Chart + Recent */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 border-card-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-foreground">Monthly spending</CardTitle>
              </CardHeader>
              <CardContent>
                {monthlyLoading ? (
                  <Skeleton className="h-56 w-full" />
                ) : chartData.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-muted-foreground text-sm">
                    No data yet — add your first expense
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2c9c6e" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#2c9c6e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(150 15% 88%)" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#7a9a8a" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "#7a9a8a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                      <Tooltip
                        contentStyle={{ background: "#fff", border: "1px solid hsl(150 15% 88%)", borderRadius: 8, fontSize: 13 }}
                        formatter={(v: number) => [formatCurrency(v), "Total"]}
                      />
                      <Area type="monotone" dataKey="total" stroke="#2c9c6e" strokeWidth={2.5} fill="url(#colorTotal)" dot={{ r: 3, fill: "#2c9c6e", strokeWidth: 0 }} activeDot={{ r: 5 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Recent */}
            <Card className="border-card-border">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-base font-semibold text-foreground">Recent</CardTitle>
                <Link href="/expenses">
                  <Button variant="ghost" size="sm" className="gap-1 text-xs text-muted-foreground h-7 px-2">
                    View all <ArrowUpRight className="w-3 h-3" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="px-4">
                {recentLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
                  </div>
                ) : !recent || recent.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground text-sm">No expenses yet</div>
                ) : (
                  <div className="space-y-1">
                    {recent.map((e) => (
                      <div key={e.id} data-testid={`expense-row-${e.id}`} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: `${CATEGORY_COLORS[e.category] ?? "#6b7280"}18` }}
                        >
                          <Tag className="w-3.5 h-3.5" style={{ color: CATEGORY_COLORS[e.category] ?? "#6b7280" }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{e.description}</p>
                          <p className="text-xs text-muted-foreground">{e.category}</p>
                        </div>
                        <span className="text-sm font-semibold text-foreground">{formatCurrency(e.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <AddExpenseDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
