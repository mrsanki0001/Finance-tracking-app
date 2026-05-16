import { useState } from "react";
import {
  useListExpenses, useDeleteExpense,
  getListExpensesQueryKey, getGetExpenseOverviewQueryKey,
  getGetMonthlySummaryQueryKey, getGetCategorySummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import AddExpenseDialog from "@/components/add-expense-dialog";
import { Plus, Search, Trash2, Tag } from "lucide-react";

const CATEGORIES = ["Food", "Transport", "Housing", "Entertainment", "Health", "Shopping", "Utilities", "Other"];

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#2c9c6e", Transport: "#38b2ac", Housing: "#3182ce",
  Entertainment: "#805ad5", Health: "#e53e3e", Shopping: "#d69e2e",
  Utilities: "#6b7280", Other: "#9f7aea",
};

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function Expenses() {
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | undefined>(undefined);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: expenses, isLoading } = useListExpenses(
    category ? { category } : {},
    { query: { queryKey: getListExpensesQueryKey(category ? { category } : {}) } }
  );

  const deleteExpense = useDeleteExpense();

  function handleDelete(id: number) {
    deleteExpense.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Expense deleted" });
          qc.invalidateQueries({ queryKey: getListExpensesQueryKey() });
          qc.invalidateQueries({ queryKey: getGetExpenseOverviewQueryKey() });
          qc.invalidateQueries({ queryKey: getGetMonthlySummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getGetCategorySummaryQueryKey() });
        },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
      }
    );
  }

  const filtered = (expenses ?? []).filter((e) =>
    search === "" ||
    e.description.toLowerCase().includes(search.toLowerCase()) ||
    e.category.toLowerCase().includes(search.toLowerCase())
  );

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Expenses</h1>
              <p className="text-muted-foreground text-sm mt-1">
                {filtered.length} expense{filtered.length !== 1 ? "s" : ""} — {formatCurrency(total)} total
              </p>
            </div>
            <Button onClick={() => setAddOpen(true)} data-testid="button-add-expense" className="gap-2">
              <Plus className="w-4 h-4" /> Add expense
            </Button>
          </div>

          {/* Filters */}
          <div className="flex gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                data-testid="input-search"
                className="pl-9"
                placeholder="Search expenses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              value={category ?? "all"}
              onValueChange={(v) => setCategory(v === "all" ? undefined : v)}
            >
              <SelectTrigger data-testid="select-filter-category" className="w-44">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* List */}
          <div className="bg-card border border-card-border rounded-xl overflow-hidden">
            {isLoading ? (
              <div className="divide-y divide-border">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-6 py-4">
                    <Skeleton className="w-10 h-10 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-5 w-20" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mx-auto mb-3">
                  <Receipt className="w-6 h-6 text-accent-foreground" />
                </div>
                <p className="text-foreground font-medium">No expenses found</p>
                <p className="text-muted-foreground text-sm mt-1">
                  {search || category ? "Try changing your filters" : "Add your first expense to get started"}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filtered.map((e) => (
                  <div key={e.id} data-testid={`expense-item-${e.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-muted/30 transition-colors group">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: `${CATEGORY_COLORS[e.category] ?? "#6b7280"}18` }}
                    >
                      <Tag className="w-4 h-4" style={{ color: CATEGORY_COLORS[e.category] ?? "#6b7280" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm">{e.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">{formatDate(e.date)}</span>
                        <Badge variant="secondary" className="text-xs h-4 px-1.5">{e.category}</Badge>
                      </div>
                      {e.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate">{e.notes}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-foreground">{formatCurrency(e.amount)}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`button-delete-${e.id}`}
                        className="opacity-0 group-hover:opacity-100 w-8 h-8 p-0 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(e.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <AddExpenseDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

function Receipt(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect width="12" height="8" x="6" y="14" rx="1" />
    </svg>
  );
}
