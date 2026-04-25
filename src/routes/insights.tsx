import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2, TrendingUp, Package, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/insights")({
  component: () => (
    <ProtectedRoute>
      <InsightsPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "AI Insights — Stock.Ops" }] }),
});

interface Insights {
  summary: string;
  top_sellers: { name: string; reason: string }[];
  reorder_suggestions: { name: string; suggested_quantity: number; reason: string }[];
  demand_forecast: { name: string; forecast_next_7_days: number; trend: "up" | "down" | "flat"; reason: string }[];
}

function InsightsPage() {
  const [data, setData] = useState<Insights | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    setData(null);
    try {
      const { data: result, error } = await supabase.functions.invoke("ai-insights", { body: {} });
      if (error) throw error;
      if (result?.error) throw new Error(result.error);
      setData(result as Insights);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to generate insights");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        tag="// machine-learning"
        title="AI Insights"
        subtitle="Demand forecasts, reorder suggestions and top-seller analysis."
        action={
          <Button onClick={generate} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {loading ? "Analyzing..." : "Generate insights"}
          </Button>
        }
      />

      <div className="p-6 space-y-6">
        {!data && !loading && (
          <div className="rounded-lg border border-border bg-card p-12 text-center">
            <Sparkles className="size-10 text-primary mx-auto opacity-60" />
            <h3 className="mt-4 text-lg font-semibold">Inventory intelligence on demand</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
              Tap "Generate insights" to analyze your last 90 days of transactions. The AI will surface
              top sellers, suggest reorder quantities, and forecast demand.
            </p>
          </div>
        )}

        {loading && (
          <div className="rounded-lg border border-border bg-card p-12 text-center space-y-3">
            <Loader2 className="size-8 animate-spin mx-auto text-primary" />
            <div className="font-mono text-sm text-muted-foreground">[ analyzing transaction history... ]</div>
          </div>
        )}

        {data && (
          <>
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-primary mb-2">// executive summary</div>
              <p className="text-sm leading-relaxed">{data.summary}</p>
            </div>

            <Section title="Top sellers" icon={TrendingUp} accent="text-success">
              {data.top_sellers.map((t, i) => (
                <div key={i} className="rounded-md border border-border bg-card p-4">
                  <div className="flex items-baseline justify-between">
                    <div className="font-medium">{t.name}</div>
                    <div className="text-xs font-mono text-success">#{i + 1}</div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{t.reason}</p>
                </div>
              ))}
            </Section>

            <Section title="Reorder suggestions" icon={Package} accent="text-warning">
              {data.reorder_suggestions.map((r, i) => (
                <div key={i} className="rounded-md border border-border bg-card p-4">
                  <div className="flex items-baseline justify-between">
                    <div className="font-medium">{r.name}</div>
                    <div className="text-sm font-mono text-warning">+{r.suggested_quantity} units</div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{r.reason}</p>
                </div>
              ))}
            </Section>

            <Section title="7-day demand forecast" icon={AlertTriangle} accent="text-primary">
              {data.demand_forecast.map((f, i) => {
                const tIcon = f.trend === "up" ? "↑" : f.trend === "down" ? "↓" : "→";
                const tColor = f.trend === "up" ? "text-success" : f.trend === "down" ? "text-destructive" : "text-muted-foreground";
                return (
                  <div key={i} className="rounded-md border border-border bg-card p-4">
                    <div className="flex items-baseline justify-between">
                      <div className="font-medium">{f.name}</div>
                      <div className={`font-mono text-sm ${tColor}`}>
                        {tIcon} ~{f.forecast_next_7_days} units
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{f.reason}</p>
                  </div>
                );
              })}
            </Section>
          </>
        )}
      </div>
    </>
  );
}

function Section({ title, icon: Icon, accent, children }: { title: string; icon: React.ElementType; accent: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Icon className={`size-4 ${accent}`} />
        <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground">{title}</h2>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">{children}</div>
    </div>
  );
}
