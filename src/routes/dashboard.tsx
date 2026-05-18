import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Package, AlertTriangle, TrendingUp, Wallet, ArrowUpRight, ArrowDownRight, ArrowLeftRight } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/dashboard")({
  component: () => (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  ),
  head: () => ({
    meta: [{ title: "Dashboard — Stock.Ops" }],
  }),
});

interface Stats {
  totalProducts: number;
  totalUnits: number;
  inventoryValue: number;
  lowStockCount: number;
  todaySales: number;
  todayPurchases: number;
}

interface RecentTx {
  id: string;
  type: "purchase" | "sale" | "adjustment";
  quantity: number;
  unit_price: number | null;
  created_at: string;
  products: { name: string } | null;
}

function Dashboard() {
  const { role } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<RecentTx[]>([]);
  const [lowStock, setLowStock] = useState<{ id: string; name: string; quantity: number; low_stock_threshold: number }[]>([]);

  useEffect(() => {
    const load = async () => {
      const [{ data: products }, { data: txs }] = await Promise.all([
        supabase.from("products").select("id, name, quantity, price, low_stock_threshold"),
        supabase
          .from("transactions")
          .select("id, type, quantity, unit_price, created_at, products(name)")
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

      if (products) {
        const totalUnits = products.reduce((s, p) => s + p.quantity, 0);
        const inventoryValue = products.reduce((s, p) => s + p.quantity * Number(p.price), 0);
        const low = products
          .filter((p) => p.quantity <= p.low_stock_threshold)
          .sort((a, b) => a.quantity - b.quantity);
        setLowStock(low.slice(0, 5));

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayIso = todayStart.toISOString();
        const { data: today } = await supabase
          .from("transactions")
          .select("type, quantity, unit_price")
          .gte("created_at", todayIso);
        const todaySales = (today ?? [])
          .filter((t) => t.type === "sale")
          .reduce((s, t) => s + t.quantity * Number(t.unit_price ?? 0), 0);
        const todayPurchases = (today ?? [])
          .filter((t) => t.type === "purchase")
          .reduce((s, t) => s + t.quantity * Number(t.unit_price ?? 0), 0);

        setStats({
          totalProducts: products.length,
          totalUnits,
          inventoryValue,
          lowStockCount: low.length,
          todaySales,
          todayPurchases,
        });
      }
      if (txs) setRecent(txs as unknown as RecentTx[]);
    };
    load();
  }, []);

  const cards = [
    { label: "Total products", value: stats?.totalProducts ?? "—", icon: Package, accent: "text-primary" },
    { label: "Units in stock", value: stats?.totalUnits.toLocaleString() ?? "—", icon: TrendingUp, accent: "text-success" },
    { label: "Inventory value", value: stats ? `$${stats.inventoryValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : "—", icon: Wallet, accent: "text-primary" },
    { label: "Low stock alerts", value: stats?.lowStockCount ?? "—", icon: AlertTriangle, accent: stats && stats.lowStockCount > 0 ? "text-warning" : "text-muted-foreground" },
  ];

  return (
    <>
      <PageHeader
        tag="// command center"
        title="Operator dashboard"
        subtitle="Live inventory telemetry and recent activity."
        action={
          <div className="flex gap-2">
            {role === "admin" && (
              <Button asChild variant="outline" size="sm">
                <Link to="/products/new">Add product</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link to="/transactions">New transaction</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/scan">Scan barcode</Link>
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-6">
        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <motion.div
                key={c.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-lg border border-border bg-card p-4 relative overflow-hidden"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    {c.label}
                  </div>
                  <Icon className={`size-4 ${c.accent}`} />
                </div>
                <div className="mt-3 text-2xl font-mono font-semibold">{c.value}</div>
              </motion.div>
            );
          })}
        </div>

        {/* Today summary */}
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">
              // today
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ArrowUpRight className="size-4 text-success" /> Sales
                </div>
                <div className="text-2xl font-mono mt-1 text-success">
                  ${stats?.todaySales.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? "—"}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ArrowDownRight className="size-4 text-primary" /> Purchases
                </div>
                <div className="text-2xl font-mono mt-1 text-primary">
                  ${stats?.todayPurchases.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? "—"}
                </div>
              </div>
            </div>
          </div>

          {/* Low stock */}
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                // low stock alerts
              </div>
              <Link to="/stock" className="text-xs text-primary hover:underline">
                View all →
              </Link>
            </div>
            {lowStock.length === 0 ? (
              <div className="text-sm text-muted-foreground py-4 text-center">
                All stock levels healthy ✓
              </div>
            ) : (
              <ul className="space-y-2">
                {lowStock.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between text-sm border-l-2 border-warning pl-3 py-1"
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="font-mono text-warning shrink-0 ml-2">
                      {p.quantity} / {p.low_stock_threshold}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Recent transactions */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between">
            <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              // recent activity
            </div>
            <Link to="/transactions" className="text-xs text-primary hover:underline flex items-center gap-1">
              <ArrowLeftRight className="size-3" /> All transactions
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recent.length === 0 && (
              <div className="px-5 py-8 text-sm text-muted-foreground text-center">
                No transactions yet.
              </div>
            )}
            {recent.map((t) => {
              const color =
                t.type === "sale" ? "text-success" : t.type === "purchase" ? "text-primary" : "text-warning";
              const sign = t.type === "sale" ? "−" : "+";
              return (
                <div key={t.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{t.products?.name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {format(new Date(t.created_at), "MMM d, HH:mm")} · {t.type}
                    </div>
                  </div>
                  <div className={`font-mono ${color}`}>
                    {sign}
                    {Math.abs(t.quantity)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
