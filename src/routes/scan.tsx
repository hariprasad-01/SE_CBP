import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { toast } from "sonner";
import { Camera, X, Plus, Minus, Loader2 } from "lucide-react";

export const Route = createFileRoute("/scan")({
  component: () => (
    <ProtectedRoute>
      <ScanPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "Scanner — Stock.Ops" }] }),
});

interface Product {
  id: string; name: string; barcode: string | null; quantity: number; price: number; cost: number;
}

function ScanPage() {
  const { user } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);

  const lookup = async (barcode: string) => {
    setNotFound(false);
    const { data } = await supabase
      .from("products")
      .select("id, name, barcode, quantity, price, cost")
      .eq("barcode", barcode)
      .maybeSingle();
    if (!data) {
      setProduct(null);
      setNotFound(true);
    } else {
      setProduct(data);
    }
  };

  const startScan = async () => {
    setScanning(true);
    const reader = new BrowserMultiFormatReader();
    try {
      const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current!, (result) => {
        if (result) {
          const text = result.getText();
          setCode(text);
          lookup(text);
          stopScan();
        }
      });
      controlsRef.current = controls;
    } catch (e) {
      toast.error("Could not access camera");
      setScanning(false);
    }
  };

  const stopScan = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => stopScan(), []);

  const recordTx = async (type: "sale" | "purchase") => {
    if (!product) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("transactions").insert({
        product_id: product.id,
        type,
        quantity: qty,
        unit_price: type === "sale" ? Number(product.price) : Number(product.cost),
        performed_by: user?.id,
      });
      if (error) throw error;
      toast.success(`${type === "sale" ? "Sale" : "Purchase"} recorded — ${qty} unit(s)`);
      // refresh product
      lookup(product.barcode ?? "");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader tag="// scanner" title="Barcode scanner" subtitle="Scan to look up products and record transactions instantly." />
      <div className="p-6 grid lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">// camera feed</div>
          <div className="relative aspect-video bg-black rounded-md overflow-hidden border border-border">
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            {!scanning && (
              <div className="absolute inset-0 grid place-items-center text-muted-foreground text-sm font-mono">
                [ camera idle ]
              </div>
            )}
            {scanning && (
              <div className="absolute inset-x-0 top-1/2 h-px bg-primary shadow-[0_0_12px_var(--primary)] animate-pulse" />
            )}
          </div>
          <div className="flex gap-2">
            {!scanning ? (
              <Button onClick={startScan} className="flex-1">
                <Camera className="size-4" /> Start scan
              </Button>
            ) : (
              <Button onClick={stopScan} variant="outline" className="flex-1">
                <X className="size-4" /> Stop
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Or enter barcode manually</Label>
            <div className="flex gap-2">
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="0000000000000" className="font-mono" />
              <Button variant="outline" onClick={() => code && lookup(code)}>Lookup</Button>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">// result</div>
          {!product && !notFound && (
            <div className="text-sm text-muted-foreground py-12 text-center">
              Scan or enter a barcode to begin.
            </div>
          )}
          {notFound && (
            <div className="rounded-md border border-warning/30 bg-warning/5 p-4 text-sm">
              <div className="font-mono text-warning text-xs">// NO MATCH</div>
              <p className="mt-1">No product found with barcode <span className="font-mono">{code}</span>.</p>
            </div>
          )}
          {product && (
            <div className="space-y-4">
              <div className="rounded-md border border-primary/30 bg-primary/5 p-4">
                <div className="font-mono text-primary text-xs">// MATCH</div>
                <div className="text-lg font-semibold mt-1">{product.name}</div>
                <div className="text-xs text-muted-foreground font-mono">{product.barcode}</div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-xs text-muted-foreground">Stock</div>
                    <div className="font-mono">{product.quantity}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Price</div>
                    <div className="font-mono">${Number(product.price).toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Cost</div>
                    <div className="font-mono">${Number(product.cost).toFixed(2)}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 justify-center">
                <Button variant="outline" size="icon" onClick={() => setQty(Math.max(1, qty - 1))}><Minus className="size-4" /></Button>
                <Input type="number" value={qty} onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))} className="w-20 text-center font-mono" />
                <Button variant="outline" size="icon" onClick={() => setQty(qty + 1)}><Plus className="size-4" /></Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => recordTx("sale")} disabled={busy} className="bg-success text-success-foreground hover:bg-success/90">
                  {busy && <Loader2 className="size-4 animate-spin" />} Record sale
                </Button>
                <Button onClick={() => recordTx("purchase")} disabled={busy} variant="outline">
                  Record purchase
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
