import { useState } from "react";
import {
  useListExpenses, useDeleteExpense, useGetProfile,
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import AddExpenseDialog from "@/components/add-expense-dialog";
import { Plus, Search, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { formatWithCurrency } from "@/lib/currency";

const CATEGORIES = [
  "Food", "Transport", "Housing", "Entertainment",
  "Health", "Shopping", "Utilities", "Other",
];

function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
}

export default function Expenses() {
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: profile } = useGetProfile();
  const currency = profile?.currency ?? "USD";

  const { data: expenses, isLoading } = useListExpenses(
    category ? { category } : {},
    { query: { queryKey: getListExpensesQueryKey(category ? { category } : {}) } }
  );

  const deleteExpense = useDeleteExpense();

  function confirmDelete() {
    if (pendingDeleteId == null) return;
    deleteExpense.mutate(
      { id: pendingDeleteId },
      {
        onSuccess: () => {
          toast({ title: "Expense deleted" });
          qc.invalidateQueries({ queryKey: getListExpensesQueryKey() });
          qc.invalidateQueries({ queryKey: getGetExpenseOverviewQueryKey() });
          qc.invalidateQueries({ queryKey: getGetMonthlySummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getGetCategorySummaryQueryKey() });
        },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
        onSettled: () => setPendingDeleteId(null),
      }
    );
  }

  const filtered = (expenses ?? []).filter((e) =>
    search === "" ||
    e.description.toLowerCase().includes(search.toLowerCase()) ||
    e.category.toLowerCase().includes(search.toLowerCase())
  );

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  const pendingExpense = expenses?.find((e) => e.id === pendingDeleteId);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">

          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Expenses</h1>
              <p className="text-muted-foreground text-sm mt-1">
                {filtered.length} expense{filtered.length !== 1 ? "s" : ""} —{" "}
                {formatWithCurrency(total, currency)} total
              </p>
            </div>
            <Button
              onClick={() => setAddOpen(true)}
              data-testid="button-add-expense"
              className="gap-2"
            >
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
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mx-auto mb-3">
                  <ReceiptIcon className="w-6 h-6 text-accent-foreground" />
                </div>
                <p className="text-foreground font-medium">No expenses found</p>
                <p className="text-muted-foreground text-sm mt-1">
                  {search || category
                    ? "Try changing your filters"
                    : "Add your first expense to get started"}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filtered.map((e) => (
                  <div
                    key={e.id}
                    data-testid={`expense-item-${e.id}`}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-muted/30 transition-colors"
                  >
                    <CategoryIcon category={e.category} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm">{e.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">{formatDate(e.date)}</span>
                        <Badge variant="secondary" className="text-xs h-4 px-1.5">
                          {e.category}
                        </Badge>
                      </div>
                      {e.notes && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{e.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-foreground">
                        {formatWithCurrency(e.amount, currency)}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`button-delete-${e.id}`}
                        className="w-8 h-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setPendingDeleteId(e.id)}
                        title="Delete expense"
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

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={pendingDeleteId != null}
        onOpenChange={(open) => { if (!open) setPendingDeleteId(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete expense?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingExpense ? (
                <>
                  This will permanently delete{" "}
                  <span className="font-medium text-foreground">
                    &ldquo;{pendingExpense.description}&rdquo;
                  </span>{" "}
                  ({formatWithCurrency(pendingExpense.amount, currency)}). This action cannot be undone.
                </>
              ) : (
                "This action cannot be undone."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
              data-testid="button-confirm-delete"
            >
              {deleteExpense.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ReceiptIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" rx="1" />
    </svg>
  );
}
