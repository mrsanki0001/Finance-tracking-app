import {
  useGetMonthlySummary, getGetMonthlySummaryQueryKey,
  useGetCategorySummary, getGetCategorySummaryQueryKey,
} from "@workspace/api-client-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import { CategoryIcon, getCategoryColor } from "@/components/category-icon";
import { CandlestickChart } from "@/components/candlestick-chart";

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function formatMonth(yyyyMM: string) {
  const [, m] = yyyyMM.split("-");
  return MONTH_NAMES[parseInt(m, 10) - 1] ?? yyyyMM;
}
function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);
}

const currentMonth = new Date().toISOString().slice(0, 7);

export default function Analytics() {
  const { data: monthly, isLoading: monthlyLoading } = useGetMonthlySummary(
    { months: 12 },
    { query: { queryKey: getGetMonthlySummaryQueryKey({ months: 12 }) } }
  );

  const { data: categories, isLoading: catLoading } = useGetCategorySummary(
    { month: currentMonth },
    { query: { queryKey: getGetCategorySummaryQueryKey({ month: currentMonth }) } }
  );

  const chartData = (monthly ?? []).map((m) => ({ month: formatMonth(m.month), total: m.total, count: m.count }));
  const catData = (categories ?? []).map((c) => ({
    ...c,
    color: getCategoryColor(c.category),
  }));

  const avgMonthly = chartData.length > 0
    ? chartData.reduce((s, m) => s + m.total, 0) / chartData.length
    : 0;

  const maxMonth = chartData.length > 0
    ? chartData.reduce((m, c) => c.total > m.total ? c : m, chartData[0])
    : null;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto px-8 py-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
            <p className="text-muted-foreground text-sm mt-1">Trends and breakdowns of your spending</p>
          </div>

          {/* Summary stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[
              { label: "Avg monthly spend", value: monthlyLoading ? null : formatCurrency(avgMonthly) },
              { label: "Highest month", value: monthlyLoading || !maxMonth ? null : `${maxMonth.month} — ${formatCurrency(maxMonth.total)}` },
              { label: "Top category (this month)", value: catLoading ? null : catData[0]?.category ?? "—" },
            ].map(({ label, value }) => (
              <Card key={label} className="border-card-border">
                <CardContent className="p-5">
                  <p className="text-sm text-muted-foreground mb-1">{label}</p>
                  {value == null ? <Skeleton className="h-6 w-32" /> : (
                    <p className="text-lg font-bold text-foreground">{value}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Monthly trend */}
          <Card className="mb-6 border-card-border">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Monthly spending trend (12 months)</CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : chartData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                  No data available yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2c9c6e" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#2c9c6e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(150 15% 88%)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#7a9a8a" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: "#7a9a8a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                    <Tooltip
                      contentStyle={{ background: "#fff", border: "1px solid hsl(150 15% 88%)", borderRadius: 8, fontSize: 13 }}
                      formatter={(v: number, n: string) => [n === "total" ? formatCurrency(v) : v, n === "total" ? "Total" : "Expenses"]}
                    />
                    <Area type="monotone" dataKey="total" stroke="#2c9c6e" strokeWidth={2.5} fill="url(#grad)" dot={{ r: 3, fill: "#2c9c6e", strokeWidth: 0 }} activeDot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Candlestick chart */}
          <div className="mb-6">
            <CandlestickChart months={12} />
          </div>

          {/* Category breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-card-border">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Category breakdown — this month</CardTitle>
              </CardHeader>
              <CardContent>
                {catLoading ? (
                  <Skeleton className="h-48 w-full" />
                ) : catData.length === 0 ? (
                  <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data this month</div>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={catData} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#7a9a8a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                      <YAxis type="category" dataKey="category" tick={{ fontSize: 12, fill: "#0d2218" }} axisLine={false} tickLine={false} width={80} />
                      <Tooltip
                        contentStyle={{ background: "#fff", border: "1px solid hsl(150 15% 88%)", borderRadius: 8, fontSize: 13 }}
                        formatter={(v: number) => [formatCurrency(v), "Spent"]}
                      />
                      <Bar dataKey="total" radius={[0, 4, 4, 0]}>
                        {catData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="border-card-border">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Category percentages</CardTitle>
              </CardHeader>
              <CardContent>
                {catLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
                  </div>
                ) : catData.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm">No data this month</div>
                ) : (
                  <div className="space-y-3">
                    {catData.map((c) => (
                      <div key={c.category} data-testid={`cat-row-${c.category}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <CategoryIcon category={c.category} size="sm" />
                            <span className="text-sm font-medium text-foreground">{c.category}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-muted-foreground">{formatCurrency(c.total)}</span>
                            <span className="text-sm font-semibold text-foreground w-8 text-right">{c.percentage}%</span>
                          </div>
                        </div>
                        <div className="w-full h-2 bg-secondary rounded-full overflow-hidden ml-10">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${c.percentage}%`, background: c.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
