import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { Pencil, Trash2, Plus, Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/products")({
  component: () => (
    <ProtectedRoute>
      <ProductsPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "Products — Stock.Ops" }] }),
});

interface Product {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  category: string | null;
  price: number;
  cost: number;
  quantity: number;
  low_stock_threshold: number;
}

function ProductsPage() {
  const { role } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("products").select("*").order("name");
    setProducts(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = products.filter((p) => {
    const t = q.toLowerCase();
    return (
      p.name.toLowerCase().includes(t) ||
      (p.sku ?? "").toLowerCase().includes(t) ||
      (p.barcode ?? "").toLowerCase().includes(t) ||
      (p.category ?? "").toLowerCase().includes(t)
    );
  });

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This will also remove its transaction history.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Product deleted");
    load();
  };

  return (
    <>
      <PageHeader
        tag="// catalog"
        title="Manage products"
        subtitle={`${products.length} products in catalog`}
        action={
          role === "admin" && (
            <Button asChild>
              <Link to="/products/new"><Plus className="size-4" /> Add product</Link>
            </Button>
          )
        }
      />

      <div className="p-6 space-y-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, SKU, barcode, category..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-xs font-mono uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3">Product</th>
                  <th className="text-left px-4 py-3">SKU</th>
                  <th className="text-left px-4 py-3">Category</th>
                  <th className="text-right px-4 py-3">Price</th>
                  <th className="text-right px-4 py-3">Stock</th>
                  <th className="text-right px-4 py-3">Threshold</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && (
                  <tr><td colSpan={7} className="text-center text-muted-foreground py-8">Loading...</td></tr>
                )}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan={7} className="text-center text-muted-foreground py-8">No products found.</td></tr>
                )}
                {filtered.map((p) => {
                  const low = p.quantity <= p.low_stock_threshold;
                  return (
                    <tr key={p.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <div className="font-medium">{p.name}</div>
                        {p.barcode && <div className="text-xs text-muted-foreground font-mono">{p.barcode}</div>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{p.sku ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.category ?? "—"}</td>
                      <td className="px-4 py-3 text-right font-mono">${Number(p.price).toFixed(2)}</td>
                      <td className={`px-4 py-3 text-right font-mono ${low ? "text-warning" : ""}`}>{p.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">{p.low_stock_threshold}</td>
                      <td className="px-4 py-3 text-right">
                        {role === "admin" && (
                          <div className="flex gap-1 justify-end">
                            <Button asChild variant="ghost" size="sm">
                              <Link to="/products/$id/edit" params={{ id: p.id }}><Pencil className="size-3.5" /></Link>
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(p.id, p.name)}>
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
