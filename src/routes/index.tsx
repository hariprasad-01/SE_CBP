import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="font-mono text-sm text-muted-foreground animate-pulse">[ booting... ]</div>
      </div>
    );
  }
  return <Navigate to={user ? "/dashboard" : "/login"} />;
}
