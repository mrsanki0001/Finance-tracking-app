import { useGetExpenseOverview, useGetCategorySummary, useGetProfile } from "@workspace/api-client-react";
import { CategoryIcon } from "@/components/category-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { formatWithCurrency } from "@/lib/currency";
import { TrendingUp, TrendingDown, Minus, CalendarDays, Target } from "lucide-react";

const currentMonth = new Date().toISOString().slice(0, 7);

export function MonthlyHighlightPanel() {
  const { data: overview, isLoading: ovLoading } = useGetExpenseOverview();
  const { data: cats, isLoading: catLoading } = useGetCategorySummary({ month: currentMonth });
  const { data: profile } = useGetProfile();

  const currency = profile?.currency ?? "USD";

  const pctChange =
    overview && overview.totalLastMonth > 0
      ? ((overview.totalThisMonth - overview.totalLastMonth) / overview.totalLastMonth) * 100
      : null;

  const TrendIcon =
    pctChange == null ? Minus : pctChange > 0 ? TrendingUp : TrendingDown;
  const trendColor =
    pctChange == null
      ? "text-muted-foreground"
      : pctChange > 0
      ? "text-destructive"
      : "text-primary";

  const topCats = (cats ?? []).slice(0, 4);

  return (
    <aside className="w-64 shrink-0 flex flex-col gap-4">
      {/* Month label */}
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium uppercase tracking-wider px-1">
        <CalendarDays className="w-3.5 h-3.5" />
        {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
      </div>

      {/* Total this month */}
      <div className="bg-card border border-card-border rounded-xl p-4">
        <p className="text-xs text-muted-foreground font-medium mb-1">Total spent</p>
        {ovLoading ? (
          <Skeleton className="h-8 w-28 mb-1" />
        ) : (
          <p className="text-2xl font-bold text-foreground leading-none mb-1.5">
            {formatWithCurrency(overview?.totalThisMonth ?? 0, currency)}
          </p>
        )}
        {pctChange != null && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trendColor}`}>
            <TrendIcon className="w-3.5 h-3.5" />
            {Math.abs(pctChange).toFixed(1)}% vs last month
          </div>
        )}
      </div>

      {/* Budget bar */}
      {overview?.budgetUsedPercent != null && (
        <div className="bg-card border border-card-border rounded-xl p-4">
          <div className="flex items-center gap-1.5 mb-2">
            <Target className="w-3.5 h-3.5 text-muted-foreground" />
            <p className="text-xs text-muted-foreground font-medium">Budget</p>
          </div>
          <div className="w-full h-2 bg-secondary rounded-full overflow-hidden mb-1.5">
            <div
              className={`h-full rounded-full transition-all ${
                overview.budgetUsedPercent > 100 ? "bg-destructive" : "bg-primary"
              }`}
              style={{ width: `${Math.min(overview.budgetUsedPercent, 100)}%` }}
            />
          </div>
          <p
            className={`text-xs font-semibold ${
              overview.budgetUsedPercent > 100 ? "text-destructive" : "text-primary"
            }`}
          >
            {overview.budgetUsedPercent}% used
          </p>
        </div>
      )}

      {/* Top categories */}
      <div className="bg-card border border-card-border rounded-xl p-4">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">
          Top categories
        </p>
        {catLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className="w-7 h-7 rounded-lg" />
                <div className="flex-1">
                  <Skeleton className="h-3 w-16 mb-1" />
                  <Skeleton className="h-1.5 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : topCats.length === 0 ? (
          <p className="text-xs text-muted-foreground">No data this month</p>
        ) : (
          <div className="space-y-3">
            {topCats.map((c) => (
              <div key={c.category}>
                <div className="flex items-center gap-2 mb-1">
                  <CategoryIcon category={c.category} size="sm" className="w-7 h-7" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline gap-1">
                      <span className="text-xs font-medium text-foreground truncate">
                        {c.category}
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {c.percentage}%
                      </span>
                    </div>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden ml-9">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${c.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Last month comparison */}
      <div className="bg-card border border-card-border rounded-xl p-4">
        <p className="text-xs text-muted-foreground font-medium mb-2">Last month</p>
        {ovLoading ? (
          <Skeleton className="h-6 w-24" />
        ) : (
          <p className="text-lg font-bold text-foreground">
            {formatWithCurrency(overview?.totalLastMonth ?? 0, currency)}
          </p>
        )}
      </div>
    </aside>
  );
}
