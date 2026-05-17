import { useEffect, useRef, useCallback } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetProfile, useUpsertProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Form, FormField, FormItem, FormLabel, FormControl,
  FormMessage, FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { User, RefreshCw } from "lucide-react";
import { convertAmount, getCurrencySymbol } from "@/lib/currency";

const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "INR", "BRL", "MXN"];

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  currency: z.string().min(1, "Currency is required"),
  monthlyBudget: z.coerce.number().min(0).optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export default function Profile() {
  const { user } = useUser();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: profile, isLoading } = useGetProfile();
  const upsert = useUpsertProfile();

  // Track the previous currency so we know what to convert FROM
  const prevCurrencyRef = useRef<string>("USD");
  const isConverting = useRef(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      currency: "USD",
      monthlyBudget: "",
    },
  });

  // Populate form when profile loads
  useEffect(() => {
    if (profile) {
      prevCurrencyRef.current = profile.currency;
      form.reset({
        name: profile.name,
        email: profile.email,
        currency: profile.currency,
        monthlyBudget: profile.monthlyBudget ?? "",
      });
    } else if (user) {
      form.reset({
        name: user.fullName ?? "",
        email: user.emailAddresses?.[0]?.emailAddress ?? "",
        currency: "USD",
        monthlyBudget: "",
      });
    }
  }, [profile, user, form]);

  // Watch currency field for changes
  const selectedCurrency = useWatch({ control: form.control, name: "currency" });

  // When currency changes, auto-convert the monthly budget
  const handleCurrencyConvert = useCallback(
    async (newCurrency: string) => {
      const fromCurrency = prevCurrencyRef.current;
      if (newCurrency === fromCurrency || isConverting.current) return;

      const rawBudget = form.getValues("monthlyBudget");
      const budget = rawBudget === "" || rawBudget == null ? null : Number(rawBudget);
      if (!budget || budget <= 0) {
        prevCurrencyRef.current = newCurrency;
        return;
      }

      isConverting.current = true;
      toast({
        title: "Converting budget…",
        description: `${fromCurrency} → ${newCurrency}`,
      });

      try {
        const converted = await convertAmount(budget, fromCurrency, newCurrency);
        form.setValue("monthlyBudget", converted, { shouldValidate: true });
        toast({
          title: "Budget converted",
          description: `${getCurrencySymbol(fromCurrency)}${budget.toFixed(2)} → ${getCurrencySymbol(newCurrency)}${converted.toFixed(2)}`,
        });
      } catch {
        toast({
          title: "Could not convert budget",
          description: "Please update it manually.",
          variant: "destructive",
        });
      } finally {
        prevCurrencyRef.current = newCurrency;
        isConverting.current = false;
      }
    },
    [form, toast],
  );

  // Trigger conversion whenever selectedCurrency changes (after initial render)
  const didMount = useRef(false);
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    if (selectedCurrency) {
      void handleCurrencyConvert(selectedCurrency);
    }
  }, [selectedCurrency, handleCurrencyConvert]);

  function onSubmit(values: FormValues) {
    upsert.mutate(
      {
        data: {
          name: values.name,
          email: values.email,
          currency: values.currency,
          monthlyBudget: values.monthlyBudget !== "" ? Number(values.monthlyBudget) : null,
          avatarUrl: profile?.avatarUrl ?? user?.imageUrl ?? null,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Profile saved" });
          qc.invalidateQueries({ queryKey: getGetProfileQueryKey() });
        },
        onError: () =>
          toast({ title: "Failed to save profile", variant: "destructive" }),
      }
    );
  }

  const currentCurrency = form.watch("currency");
  const symbol = getCurrencySymbol(currentCurrency);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-2xl mx-auto px-8 py-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground">Profile</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage your account and preferences
            </p>
          </div>

          {/* Avatar card */}
          <Card className="border-card-border mb-6">
            <CardContent className="p-6 flex items-center gap-5">
              <Avatar className="w-16 h-16">
                <AvatarImage src={user?.imageUrl} />
                <AvatarFallback className="bg-accent text-accent-foreground text-xl">
                  {user?.firstName?.[0] ?? <User className="w-6 h-6" />}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-foreground text-lg">
                  {user?.fullName ?? user?.emailAddresses?.[0]?.emailAddress ?? "User"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Member since{" "}
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })
                    : "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Profile form */}
          <Card className="border-card-border">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Account details</CardTitle>
              <CardDescription>
                Update your name, email, and spending preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">

                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full name</FormLabel>
                          <FormControl>
                            <Input
                              data-testid="input-name"
                              placeholder="Your name"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email address</FormLabel>
                          <FormControl>
                            <Input
                              data-testid="input-email"
                              type="email"
                              placeholder="you@example.com"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="currency"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Currency</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-currency">
                                <SelectValue placeholder="Select currency" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CURRENCIES.map((c) => (
                                <SelectItem key={c} value={c}>
                                  <span className="flex items-center gap-2">
                                    <span className="w-8 text-xs font-mono text-muted-foreground">
                                      {getCurrencySymbol(c)}
                                    </span>
                                    {c}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription className="flex items-center gap-1.5 text-xs">
                            <RefreshCw className="w-3 h-3" />
                            Changing currency auto-converts your monthly budget using live rates
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="monthlyBudget"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Monthly budget
                            {currentCurrency !== "USD" && (
                              <Badge variant="secondary" className="ml-2 text-xs font-normal">
                                {currentCurrency}
                              </Badge>
                            )}
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none pointer-events-none">
                                {symbol}
                              </span>
                              <Input
                                data-testid="input-budget"
                                type="number"
                                step="0.01"
                                placeholder={`e.g. ${symbol}2000`}
                                className="pl-7"
                                {...field}
                                value={field.value ?? ""}
                              />
                            </div>
                          </FormControl>
                          <FormDescription>
                            Set a monthly spending limit to track your budget on the dashboard
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      data-testid="button-save-profile"
                      className="w-full"
                      disabled={upsert.isPending}
                    >
                      {upsert.isPending ? "Saving…" : "Save changes"}
                    </Button>

                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
