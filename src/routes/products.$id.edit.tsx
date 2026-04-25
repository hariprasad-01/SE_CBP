import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { ProductForm, type ProductFormValues } from "@/components/ProductForm";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/products/$id/edit")({
  component: () => (
    <ProtectedRoute adminOnly>
      <EditProductPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "Edit product — Stock.Ops" }] }),
});

function EditProductPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [initial, setInitial] = useState<ProductFormValues | null>(null);

  useEffect(() => {
    supabase.from("products").select("*").eq("id", id).single().then(({ data }) => {
      if (data) setInitial({
        name: data.name,
        sku: data.sku ?? "",
        barcode: data.barcode ?? "",
        category: data.category ?? "",
        price: Number(data.price),
        cost: Number(data.cost),
        quantity: data.quantity,
        low_stock_threshold: data.low_stock_threshold,
      });
    });
  }, [id]);

  return (
    <>
      <PageHeader tag="// catalog / edit" title="Edit product" />
      <div className="p-6">
        {initial && <ProductForm productId={id} initial={initial} onSaved={() => navigate({ to: "/products" })} />}
      </div>
    </>
  );
}
