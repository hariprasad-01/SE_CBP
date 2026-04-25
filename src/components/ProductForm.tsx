import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export interface ProductFormValues {
  name: string;
  sku: string;
  barcode: string;
  category: string;
  price: number;
  cost: number;
  quantity: number;
  low_stock_threshold: number;
}

const empty: ProductFormValues = {
  name: "",
  sku: "",
  barcode: "",
  category: "",
  price: 0,
  cost: 0,
  quantity: 0,
  low_stock_threshold: 10,
};

interface Props {
  productId?: string;
  initial?: ProductFormValues;
  onSaved?: () => void;
}

export function ProductForm({ productId, initial, onSaved }: Props) {
  const { user } = useAuth();
  const [v, setV] = useState<ProductFormValues>(initial ?? empty);
  const [busy, setBusy] = useState(false);

  const update = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) =>
    setV((p) => ({ ...p, [k]: val }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.name.trim()) return toast.error("Name is required");
    setBusy(true);
    try {
      const payload = {
        name: v.name.trim(),
        sku: v.sku.trim() || null,
        barcode: v.barcode.trim() || null,
        category: v.category.trim() || null,
        price: v.price,
        cost: v.cost,
        quantity: v.quantity,
        low_stock_threshold: v.low_stock_threshold,
      };
      if (productId) {
        const { error } = await supabase.from("products").update(payload).eq("id", productId);
        if (error) throw error;
        toast.success("Product updated");
      } else {
        const { error } = await supabase.from("products").insert({ ...payload, created_by: user?.id });
        if (error) throw error;
        toast.success("Product added");
      }
      onSaved?.();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-5 rounded-lg border border-border bg-card p-6">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2 space-y-1.5">
          <Label htmlFor="name">Product name *</Label>
          <Input id="name" value={v.name} onChange={(e) => update("name", e.target.value)} required maxLength={200} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" value={v.sku} onChange={(e) => update("sku", e.target.value)} maxLength={64} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="barcode">Barcode</Label>
          <Input id="barcode" value={v.barcode} onChange={(e) => update("barcode", e.target.value)} maxLength={64} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <Input id="category" value={v.category} onChange={(e) => update("category", e.target.value)} maxLength={64} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="price">Price ($)</Label>
          <Input id="price" type="number" step="0.01" min="0" value={v.price}
            onChange={(e) => update("price", parseFloat(e.target.value) || 0)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cost">Cost ($)</Label>
          <Input id="cost" type="number" step="0.01" min="0" value={v.cost}
            onChange={(e) => update("cost", parseFloat(e.target.value) || 0)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qty">Initial quantity</Label>
          <Input id="qty" type="number" min="0" value={v.quantity}
            onChange={(e) => update("quantity", parseInt(e.target.value) || 0)}
            disabled={!!productId} />
          {productId && <p className="text-xs text-muted-foreground">Use transactions to adjust stock.</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="threshold">Low stock threshold</Label>
          <Input id="threshold" type="number" min="0" value={v.low_stock_threshold}
            onChange={(e) => update("low_stock_threshold", parseInt(e.target.value) || 0)} />
        </div>
      </div>

      <div className="flex gap-2 justify-end pt-2 border-t border-border">
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {productId ? "Save changes" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
