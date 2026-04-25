import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Search, AlertTriangle, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/stock")({
  component: () => (
    <ProtectedRoute>
      <StockPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "Stock View — Stock.Ops" }] }),
});

interface Row {
  id: string;
  name: string;
  category: string | null;
  quantity: number;
  low_stock_threshold: number;
  price: number;
}

function StockPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");

  useEffect(() => {
    supabase
      .from("products")
      .select("id, name, category, quantity, low_stock_threshold, price")
      .order("quantity", { ascending: true })
      .then(({ data }) => setRows(data ?? []));
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const t = q.toLowerCase();
      const matchQ = !t || r.name.toLowerCase().includes(t) || (r.category ?? "").toLowerCase().includes(t);
      const matchF =
        filter === "all" ||
        (filter === "low" && r.quantity > 0 && r.quantity <= r.low_stock_threshold) ||
        (filter === "out" && r.quantity === 0);
      return matchQ && matchF;
    });
  }, [rows, q, filter]);

  return (
    <>
      <PageHeader
        tag="// inventory / live"
        title="Stock view"
        subtitle="Real-time stock levels with low-stock telemetry."
      />
      <div className="p-6 space-y-4">
        <div className="flex gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input placeholder="Search stock..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          <div className="flex gap-1 rounded-md border border-border p-1 bg-card">
            {(["all", "low", "out"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 text-xs font-mono uppercase rounded ${
                  filter === f ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f === "all" ? "All" : f === "low" ? "Low stock" : "Out of stock"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((r) => {
            const out = r.quantity === 0;
            const low = !out && r.quantity <= r.low_stock_threshold;
            const pct = Math.min(100, (r.quantity / Math.max(1, r.low_stock_threshold * 2)) * 100);
            const status = out ? "OUT OF STOCK" : low ? "LOW STOCK" : "OK";
            const statusColor = out ? "text-destructive" : low ? "text-warning" : "text-success";
            const Icon = out || low ? AlertTriangle : CheckCircle2;
            return (
              <div key={r.id} className="rounded-lg border border-border bg-card p-4 relative overflow-hidden">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{r.name}</div>
                    <div className="text-xs text-muted-foreground">{r.category ?? "Uncategorized"}</div>
                  </div>
                  <Icon className={`size-4 shrink-0 ${statusColor}`} />
                </div>
                <div className="mt-4">
                  <div className="flex items-baseline justify-between">
                    <div className="font-mono text-2xl">{r.quantity}</div>
                    <div className={`text-[10px] font-mono uppercase tracking-widest ${statusColor}`}>{status}</div>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full transition-all ${out ? "bg-destructive" : low ? "bg-warning" : "bg-success"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-[10px] font-mono text-muted-foreground">
                    threshold: {r.low_stock_threshold} · ${Number(r.price).toFixed(2)}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full text-center text-muted-foreground py-12">No products match.</div>
          )}
        </div>
      </div>
    </>
  );
}
