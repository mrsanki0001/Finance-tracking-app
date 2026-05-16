import { Link } from "wouter";
import { TrendingUp, BarChart3, Shield, Zap, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-5 border-b border-border max-w-7xl mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-semibold text-lg text-foreground">SpendWise</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/sign-in">
            <Button variant="ghost" data-testid="link-signin">Sign in</Button>
          </Link>
          <Link href="/sign-up">
            <Button data-testid="link-signup">Get started</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="max-w-7xl mx-auto px-8 py-24 text-center">
        <div className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-4 py-1.5 rounded-full text-sm font-medium mb-8">
          <Zap className="w-3.5 h-3.5" />
          Smart expense tracking for individuals
        </div>
        <h1 className="text-5xl font-bold text-foreground tracking-tight mb-6 max-w-3xl mx-auto leading-tight">
          Know exactly where your money goes
        </h1>
        <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
          SpendWise gives you a clear view of your spending with beautiful charts, automatic categorization, and monthly summaries — without the complexity.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/sign-up">
            <Button size="lg" data-testid="button-getstarted" className="gap-2 px-8">
              Start for free <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button size="lg" variant="outline" data-testid="button-signin-hero">
              Sign in
            </Button>
          </Link>
        </div>
      </main>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: TrendingUp,
              title: "Monthly line charts",
              desc: "Visualize your spending trends across months with a clean, interactive line graph.",
            },
            {
              icon: BarChart3,
              title: "Category breakdown",
              desc: "See exactly which categories eat up your budget — food, transport, housing, and more.",
            },
            {
              icon: Shield,
              title: "Secure by default",
              desc: "Your financial data is encrypted and protected. Access it only from your account.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-card border border-card-border rounded-xl p-6">
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-accent-foreground" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Plans preview */}
      <section className="max-w-7xl mx-auto px-8 py-16 border-t border-border">
        <h2 className="text-2xl font-bold text-foreground text-center mb-12">Simple, transparent pricing</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {[
            { name: "Free", price: "$0", features: ["50 expenses/month", "Basic chart", "Email support"], popular: false },
            { name: "Pro", price: "$9/mo", features: ["Unlimited expenses", "Advanced analytics", "CSV export", "Priority support"], popular: true },
            { name: "Premium", price: "$19/mo", features: ["Everything in Pro", "AI insights", "Multi-currency", "Dedicated support"], popular: false },
          ].map(({ name, price, features, popular }) => (
            <div
              key={name}
              className={`rounded-xl border p-6 ${popular ? "border-primary ring-2 ring-primary/20 bg-accent/30" : "border-border bg-card"}`}
            >
              {popular && (
                <div className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">Most popular</div>
              )}
              <div className="font-bold text-foreground text-xl mb-1">{name}</div>
              <div className="text-3xl font-bold text-foreground mb-4">{price}</div>
              <ul className="space-y-2">
                {features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-muted-foreground text-sm">
        &copy; {new Date().getFullYear()} SpendWise. All rights reserved.
      </footer>
    </div>
  );
}
