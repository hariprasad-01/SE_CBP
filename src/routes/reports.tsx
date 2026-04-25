import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { format, subDays, startOfDay } from "date-fns";

export const Route = createFileRoute("/reports")({
  component: () => (
    <ProtectedRoute>
      <ReportsPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "Reports — Stock.Ops" }] }),
});

interface Tx {
  type: "purchase" | "sale" | "adjustment";
  quantity: number;
  unit_price: number | null;
  created_at: string;
  product_id: string;
  products: { name: string; category: string | null } | null;
}

const COLORS = ["oklch(0.82 0.16 195)", "oklch(0.72 0.18 155)", "oklch(0.78 0.17 75)", "oklch(0.7 0.2 305)", "oklch(0.65 0.22 22)"];

function ReportsPage() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [range, setRange] = useState<7 | 30 | 90>(30);

  useEffect(() => {
    const since = subDays(new Date(), range).toISOString();
    supabase
      .from("transactions")
      .select("type, quantity, unit_price, created_at, product_id, products(name, category)")
      .gte("created_at", since)
      .then(({ data }) => setTxs((data ?? []) as unknown as Tx[]));
  }, [range]);

  const dailySeries = useMemo(() => {
    const days: { day: string; sales: number; purchases: number }[] = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = startOfDay(subDays(new Date(), i));
      days.push({ day: format(d, range > 30 ? "MMM d" : "MMM d"), sales: 0, purchases: 0 });
    }
    txs.forEach((t) => {
      const d = startOfDay(new Date(t.created_at));
      const idx = range - 1 - Math.floor((Date.now() - d.getTime()) / 86400000);
      if (idx < 0 || idx >= days.length) return;
      const value = t.quantity * Number(t.unit_price ?? 0);
      if (t.type === "sale") days[idx].sales += value;
      if (t.type === "purchase") days[idx].purchases += value;
    });
    return days;
  }, [txs, range]);

  const topProducts = useMemo(() => {
    const m = new Map<string, { name: string; units: number; revenue: number }>();
    txs.filter((t) => t.type === "sale").forEach((t) => {
      const key = t.product_id;
      const cur = m.get(key) ?? { name: t.products?.name ?? "—", units: 0, revenue: 0 };
      cur.units += t.quantity;
      cur.revenue += t.quantity * Number(t.unit_price ?? 0);
      m.set(key, cur);
    });
    return Array.from(m.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [txs]);

  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    txs.filter((t) => t.type === "sale").forEach((t) => {
      const cat = t.products?.category ?? "Uncategorized";
      m.set(cat, (m.get(cat) ?? 0) + t.quantity * Number(t.unit_price ?? 0));
    });
    return Array.from(m.entries()).map(([name, value]) => ({ name, value }));
  }, [txs]);

  const totalSales = dailySeries.reduce((s, d) => s + d.sales, 0);
  const totalPurchases = dailySeries.reduce((s, d) => s + d.purchases, 0);

  return (
    <>
      <PageHeader
        tag="// analytics"
        title="Reports"
        subtitle={`Last ${range} days · ${txs.length} transactions`}
        action={
          <div className="flex gap-1 rounded-md border border-border p-1 bg-card">
            {([7, 30, 90] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 text-xs font-mono uppercase rounded ${
                  range === r ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}d
              </button>
            ))}
          </div>
        }
      />

      <div className="p-6 space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Total sales</div>
            <div className="text-3xl font-mono mt-2 text-success">${totalSales.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
          </div>
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Total purchases</div>
            <div className="text-3xl font-mono mt-2 text-primary">${totalPurchases.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">// daily activity</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.3 0.03 245)" />
                <XAxis dataKey="day" stroke="oklch(0.68 0.025 230)" fontSize={11} />
                <YAxis stroke="oklch(0.68 0.025 230)" fontSize={11} />
                <Tooltip contentStyle={{ background: "oklch(0.22 0.028 245)", border: "1px solid oklch(0.3 0.03 245)", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="sales" fill="oklch(0.72 0.18 155)" name="Sales $" />
                <Bar dataKey="purchases" fill="oklch(0.82 0.16 195)" name="Purchases $" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">// top products by revenue</div>
            {topProducts.length === 0 ? (
              <div className="text-sm text-muted-foreground py-8 text-center">No sales in this period.</div>
            ) : (
              <ul className="space-y-3">
                {topProducts.map((p, i) => {
                  const max = topProducts[0].revenue;
                  const pct = (p.revenue / max) * 100;
                  return (
                    <li key={p.name + i}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="truncate">{i + 1}. {p.name}</span>
                        <span className="font-mono text-success">${p.revenue.toFixed(2)}</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-success" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">{p.units} units</div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">// sales by category</div>
            {byCategory.length === 0 ? (
              <div className="text-sm text-muted-foreground py-8 text-center">No sales in this period.</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" outerRadius={80} innerRadius={40}>
                      {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "oklch(0.22 0.028 245)", border: "1px solid oklch(0.3 0.03 245)", borderRadius: 8, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
