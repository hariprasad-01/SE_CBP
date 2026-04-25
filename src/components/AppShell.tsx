import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  Boxes,
  ArrowLeftRight,
  BarChart3,
  Sparkles,
  ScanBarcode,
  LogOut,
  Radio,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { to: "/products", label: "Products", icon: Package, adminOnly: false },
  { to: "/products/new", label: "Add Product", icon: PackagePlus, adminOnly: true },
  { to: "/stock", label: "Stock View", icon: Boxes, adminOnly: false },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight, adminOnly: false },
  { to: "/scan", label: "Scanner", icon: ScanBarcode, adminOnly: false },
  { to: "/reports", label: "Reports", icon: BarChart3, adminOnly: false },
  { to: "/insights", label: "AI Insights", icon: Sparkles, adminOnly: false },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { user, role, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="px-6 py-5 border-b border-sidebar-border flex items-center gap-2">
          <div className="size-8 rounded-md bg-primary/10 grid place-items-center">
            <Radio className="size-4 text-primary" />
          </div>
          <div>
            <div className="font-mono text-sm tracking-wider text-sidebar-foreground">STOCK_Mon</div>
            <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest">
              monitoring
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav
            .filter((n) => !n.adminOnly || role === "admin")
            .map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground border border-sidebar-border"
                      : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                  )}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                  {active && (
                    <span className="ml-auto size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
                  )}
                </Link>
              );
            })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <div className="px-3 py-2 mb-2">
            <div className="text-xs text-muted-foreground font-mono">OPERATOR</div>
            <div className="text-sm text-sidebar-foreground truncate">{user?.email}</div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-primary mt-0.5">
              {role ?? "—"}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground"
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* mobile header */}
        <div className="md:hidden flex items-center justify-between border-b border-border px-4 py-3 bg-sidebar">
          <div className="flex items-center gap-2">
            <Radio className="size-4 text-primary" />
            <span className="font-mono text-sm tracking-wider">STOCK.OPS</span>
          </div>
          <Button variant="ghost" size="sm" onClick={handleSignOut}>
            <LogOut className="size-4" />
          </Button>
        </div>

        {/* mobile nav strip */}
        <div className="md:hidden overflow-x-auto border-b border-border bg-sidebar/50">
          <div className="flex gap-1 px-2 py-2 min-w-max">
            {nav
              .filter((n) => !n.adminOnly || role === "admin")
              .map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs whitespace-nowrap",
                      active
                        ? "bg-primary/10 text-primary border border-primary/30"
                        : "text-muted-foreground"
                    )}
                  >
                    <Icon className="size-3.5" />
                    {item.label}
                  </Link>
                );
              })}
          </div>
        </div>

        <div className="flex-1 overflow-auto">{children}</div>
      </main>
    </div>
  );
}
