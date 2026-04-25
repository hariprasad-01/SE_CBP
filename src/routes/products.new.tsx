import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/PageHeader";
import { ProductForm } from "@/components/ProductForm";

export const Route = createFileRoute("/products/new")({
  component: () => (
    <ProtectedRoute adminOnly>
      <NewProductPage />
    </ProtectedRoute>
  ),
  head: () => ({ meta: [{ title: "Add product — Stock.Ops" }] }),
});

function NewProductPage() {
  const navigate = useNavigate();
  return (
    <>
      <PageHeader tag="// catalog / new" title="Add product" subtitle="Register a new SKU in the inventory." />
      <div className="p-6">
        <ProductForm onSaved={() => navigate({ to: "/products" })} />
      </div>
    </>
  );
}
