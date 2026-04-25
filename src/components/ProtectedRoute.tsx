import { useAuth } from "@/lib/auth";
import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AppShell } from "./AppShell";

export function ProtectedRoute({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { user, loading, role } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="font-mono text-sm text-muted-foreground animate-pulse">
          [ initializing operator console... ]
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (adminOnly && role !== "admin") {
    return (
      <AppShell>
        <div className="p-8">
          <div className="max-w-md mx-auto mt-12 rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center">
            <h2 className="font-mono text-destructive">// ACCESS DENIED</h2>
            <p className="text-sm text-muted-foreground mt-2">
              This page is restricted to admin operators.
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
