import { useState } from "react";
import { useGetExpenseOverview, useGetMonthlySummary, useListExpenses, useGetProfile } from "@workspace/api-client-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  TrendingUp, TrendingDown, DollarSign, Receipt, Plus, ArrowUpRight,
  PanelLeftOpen, PanelLeftClose,
} from "lucide-react";
import { Link } from "wouter";
import AddExpenseDialog from "@/components/add-expense-dialog";
import { CategoryIcon } from "@/components/category-icon";
import { MonthlyHighlightPanel } from "@/components/monthly-highlight-panel";
import { formatWithCurrency } from "@/lib/currency";

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function formatMonth(yyyyMM: string) {
  const [, m] = yyyyMM.split("-");
  return MONTH_NAMES[parseInt(m, 10) - 1] ?? yyyyMM;
}

export default function Dashboard() {
  const [addOpen, setAddOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);

  const { data: overview, isLoading: overviewLoading } = useGetExpenseOverview();
  const { data: monthly, isLoading: monthlyLoading } = useGetMonthlySummary({ months: 12 });
  const { data: recent, isLoading: recentLoading } = useListExpenses({ limit: 5 });
  const { data: profile } = useGetProfile();

  const currency = profile?.currency ?? "USD";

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
        <div className="px-8 py-8 max-w-screen-xl mx-auto">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              {/* Toggle panel button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPanelOpen((p) => !p)}
                data-testid="button-toggle-panel"
                className="gap-2 text-muted-foreground"
                title={panelOpen ? "Close highlights panel" : "Open highlights panel"}
              >
                {panelOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">
                  {panelOpen ? "Close" : "Highlights"}
                </span>
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
                <p className="text-muted-foreground text-sm">Your spending overview</p>
              </div>
            </div>
            <Button onClick={() => setAddOpen(true)} data-testid="button-add-expense" className="gap-2">
              <Plus className="w-4 h-4" /> Add expense
            </Button>
          </div>

          {/* Main layout — panel + content */}
          <div className="flex gap-6 items-start">

            {/* ── LEFT HIGHLIGHT PANEL ── */}
            {panelOpen && (
              <div
                data-testid="monthly-highlight-panel"
                className="animate-in slide-in-from-left-4 duration-200"
              >
                <MonthlyHighlightPanel />
              </div>
            )}

            {/* ── MAIN CONTENT ── */}
            <div className="flex-1 min-w-0 space-y-6">

              {/* Stats row */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    label: "This month",
                    value: overviewLoading ? null : formatWithCurrency(overview?.totalThisMonth ?? 0, currency),
                    icon: DollarSign,
                    sub: pctChange != null
                      ? `${pctChange > 0 ? "+" : ""}${pctChange.toFixed(1)}% vs last month`
                      : "vs last month",
                    up: pctChange != null && pctChange > 0,
                    testid: "stat-this-month",
                  },
                  {
                    label: "Last month",
                    value: overviewLoading ? null : formatWithCurrency(overview?.totalLastMonth ?? 0, currency),
                    icon: TrendingDown,
                    sub: "previous month total",
                    testid: "stat-last-month",
                  },
                  {
                    label: "This year",
                    value: overviewLoading ? null : formatWithCurrency(overview?.totalThisYear ?? 0, currency),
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
                        <div data-testid={testid} className="text-2xl font-bold text-foreground mb-1">
                          {value}
                        </div>
                      )}
                      <p className={`text-xs ${up ? "text-primary" : "text-muted-foreground"}`}>{sub}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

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
                            formatter={(v: number) => [formatWithCurrency(v, currency), "Total"]}
                          />
                          <Area
                            type="monotone" dataKey="total" stroke="#2c9c6e" strokeWidth={2.5}
                            fill="url(#colorTotal)" dot={{ r: 3, fill: "#2c9c6e", strokeWidth: 0 }} activeDot={{ r: 5 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>

                {/* Recent expenses */}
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
                          <div
                            key={e.id}
                            data-testid={`expense-row-${e.id}`}
                            className="flex items-center gap-3 py-2.5 border-b border-border last:border-0"
                          >
                            <CategoryIcon category={e.category} size="sm" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">{e.description}</p>
                              <p className="text-xs text-muted-foreground">{e.category}</p>
                            </div>
                            <span className="text-sm font-semibold text-foreground">
                              {formatWithCurrency(e.amount, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

            </div>{/* end main content */}
          </div>{/* end panel + content */}

        </div>
      </main>

      <AddExpenseDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
