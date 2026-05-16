import { useListPlans, useGetCurrentSubscription, useCreateCheckoutSession, useCreateBillingPortalSession } from "@workspace/api-client-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Zap, Crown, Gift } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PLAN_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  free: Gift,
  pro: Zap,
  premium: Crown,
};

function formatCurrency(n: number) {
  return n === 0 ? "Free" : `$${n}`;
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export default function Subscription() {
  const { data: plans, isLoading: plansLoading } = useListPlans();
  const { data: current, isLoading: currentLoading } = useGetCurrentSubscription();
  const checkout = useCreateCheckoutSession();
  const portal = useCreateBillingPortalSession();
  const { toast } = useToast();

  function handleUpgrade(planId: string) {
    checkout.mutate(
      { data: { planId } },
      {
        onSuccess: (data) => { window.location.href = data.url; },
        onError: () => toast({ title: "Payment integration coming soon", description: "Stripe will be connected shortly." }),
      }
    );
  }

  function handlePortal() {
    portal.mutate(undefined, {
      onSuccess: (data) => { window.location.href = data.url; },
      onError: () => toast({ title: "Billing portal coming soon" }),
    });
  }

  const currentPlanId = current?.planId ?? "free";

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground">Subscription plans</h1>
            <p className="text-muted-foreground text-sm mt-1">Choose the plan that fits your needs</p>
          </div>

          {/* Current plan banner */}
          {!currentLoading && current && (
            <div className="bg-accent border border-accent-foreground/10 rounded-xl px-6 py-4 mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Current plan: <span className="text-accent-foreground font-semibold capitalize">{current.planId}</span>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Status: <span className="capitalize">{current.status}</span>
                  {current.currentPeriodEnd && ` · Renews ${formatDate(current.currentPeriodEnd)}`}
                </p>
              </div>
              {current.planId !== "free" && (
                <Button variant="outline" size="sm" onClick={handlePortal} data-testid="button-manage-billing">
                  Manage billing
                </Button>
              )}
            </div>
          )}

          {/* Plans */}
          {plansLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(plans ?? []).map((plan) => {
                const Icon = PLAN_ICONS[plan.id] ?? Gift;
                const isCurrent = plan.id === currentPlanId;
                const isPopular = plan.isPopular;

                return (
                  <Card
                    key={plan.id}
                    data-testid={`plan-${plan.id}`}
                    className={`relative border-2 transition-all ${
                      isPopular
                        ? "border-primary shadow-lg"
                        : isCurrent
                        ? "border-primary/40"
                        : "border-border"
                    }`}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="bg-primary text-primary-foreground px-3 text-xs">Most popular</Badge>
                      </div>
                    )}
                    {isCurrent && !isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge variant="secondary" className="px-3 text-xs">Current plan</Badge>
                      </div>
                    )}

                    <CardHeader className="pb-4 pt-6">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isPopular ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">{plan.name}</p>
                          <p className="text-xs text-muted-foreground">{plan.interval === "month" ? "per month" : plan.interval}</p>
                        </div>
                      </div>
                      <div className="text-3xl font-bold text-foreground">
                        {formatCurrency(plan.price)}
                        {plan.price > 0 && <span className="text-base font-normal text-muted-foreground">/mo</span>}
                      </div>
                    </CardHeader>

                    <CardContent className="pt-0">
                      <ul className="space-y-2.5 mb-6">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                            <Check className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                            {f}
                          </li>
                        ))}
                      </ul>

                      {isCurrent ? (
                        <Button variant="outline" className="w-full" disabled data-testid={`button-current-${plan.id}`}>
                          Current plan
                        </Button>
                      ) : plan.price === 0 ? (
                        <Button variant="outline" className="w-full" disabled data-testid={`button-downgrade-${plan.id}`}>
                          Downgrade
                        </Button>
                      ) : (
                        <Button
                          className="w-full"
                          onClick={() => handleUpgrade(plan.id)}
                          disabled={checkout.isPending}
                          data-testid={`button-upgrade-${plan.id}`}
                        >
                          {checkout.isPending ? "Loading..." : `Upgrade to ${plan.name}`}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          <p className="text-center text-sm text-muted-foreground mt-8">
            Payment processing coming soon. Plans shown for preview.
          </p>
        </div>
      </main>
    </div>
  );
}
