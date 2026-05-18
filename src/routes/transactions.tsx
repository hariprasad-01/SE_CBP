import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/transactions")({
  component: () => (
    <ProtectedRoute>
      <TransactionsPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "Transactions — Stock.Ops" }] }),
});

interface Product { id: string; name: string; quantity: number; price: number; cost: number }
interface TxRow {
  id: string; type: "purchase" | "sale" | "adjustment";
  quantity: number; unit_price: number | null; note: string | null;
  created_at: string; products: { name: string } | null;
}

function TransactionsPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [type, setType] = useState<"purchase" | "sale" | "adjustment">("sale");
  const [productId, setProductId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [{ data: ps }, { data: ts }] = await Promise.all([
      supabase.from("products").select("id, name, quantity, price, cost").order("name"),
      supabase
        .from("transactions")
        .select("id, type, quantity, unit_price, note, created_at, products(name)")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    setProducts(ps ?? []);
    setTxs((ts ?? []) as unknown as TxRow[]);
  };
  useEffect(() => { load(); }, []);

  // Auto-fill unit price when product / type changes
  useEffect(() => {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    if (type === "sale") setUnitPrice(Number(p.price));
    else if (type === "purchase") setUnitPrice(Number(p.cost));
    else setUnitPrice(0);
  }, [productId, type, products]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) return toast.error("Pick a product");
    if (qty === 0) return toast.error("Quantity must be non-zero");
    setBusy(true);

    try {
      const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !currentUser) {
        throw new Error("User not authenticated.");
      }

      const payload = {
        product_id: productId,
        type,
        quantity: type === "adjustment" ? qty : Math.abs(qty),
        unit_price: unitPrice || 0,
        note: note.trim(),
        performed_by: currentUser.id,
      };

      const { error } = await supabase.from("transactions").insert(payload);
      if (error) {
        console.error("Transaction Error:", error.message, error.details, error);
        throw error;
      }
      
      toast.success("Transaction recorded");
      setQty(1); 
      setNote("");
      load();
    } catch (err: unknown) {
      console.error("Caught Error:", err);
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader tag="// ledger" title="Transactions" subtitle="Record sales, purchases, and stock adjustments." />
      <div className="p-6 grid lg:grid-cols-[1fr_2fr] gap-6">
        <form onSubmit={onSubmit} className="rounded-lg border border-border bg-card p-5 space-y-4 h-fit">
          <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">// new entry</div>

          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sale">Sale (decrease stock)</SelectItem>
                <SelectItem value="purchase">Purchase (increase stock)</SelectItem>
                <SelectItem value="adjustment">Adjustment (+/- stock)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Product</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name} (stock: {p.quantity})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Quantity {type === "adjustment" && "(+/-)"}</Label>
              <Input type="number" value={qty} onChange={(e) => setQty(parseInt(e.target.value) || 0)} />
            </div>
            <div className="space-y-1.5">
              <Label>Unit price</Label>
              <Input type="number" step="0.01" value={unitPrice}
                onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Note</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} />
          </div>

          <Button type="submit" disabled={busy} className="w-full">
            {busy && <Loader2 className="size-4 animate-spin" />} Record transaction
          </Button>
        </form>

        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="px-5 py-3 border-b border-border text-xs font-mono uppercase tracking-wider text-muted-foreground">
            // recent (50)
          </div>
          <div className="overflow-x-auto max-h-[70vh]">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-xs font-mono uppercase tracking-wider text-muted-foreground sticky top-0">
                <tr>
                  <th className="text-left px-4 py-2">When</th>
                  <th className="text-left px-4 py-2">Product</th>
                  <th className="text-left px-4 py-2">Type</th>
                  <th className="text-right px-4 py-2">Qty</th>
                  <th className="text-right px-4 py-2">Unit $</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {txs.map((t) => {
                  const color = t.type === "sale" ? "text-success" : t.type === "purchase" ? "text-primary" : "text-warning";
                  return (
                    <tr key={t.id}>
                      <td className="px-4 py-2 font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(t.created_at), "MMM d HH:mm")}
                      </td>
                      <td className="px-4 py-2">{t.products?.name ?? "—"}</td>
                      <td className={`px-4 py-2 font-mono text-xs uppercase ${color}`}>{t.type}</td>
                      <td className="px-4 py-2 text-right font-mono">{t.quantity}</td>
                      <td className="px-4 py-2 text-right font-mono text-muted-foreground">
                        {t.unit_price != null ? `$${Number(t.unit_price).toFixed(2)}` : "—"}
                      </td>
                    </tr>
                  );
                })}
                {txs.length === 0 && (
                  <tr><td colSpan={5} className="text-center text-muted-foreground py-8">No transactions yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
