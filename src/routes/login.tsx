import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Radio, Loader2 } from "lucide-react";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({
    meta: [
      { title: "Sign in — Stock.Ops" },
      { name: "description", content: "Operator authentication for the Stock.Ops console." },
    ],
  }),
});

function LoginPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!authLoading && user) navigate({ to: "/dashboard" });
  }, [user, authLoading, navigate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: fullName },
          },
        });
        if (error) throw error;
        toast.success("Account created. You're signed in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back, operator.");
      }
      navigate({ to: "/dashboard" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* left panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 bg-sidebar border-r border-sidebar-border bg-grid overflow-hidden">
        <div className="absolute inset-0" style={{ background: "var(--gradient-glow)" }} />
        <div className="relative">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-md bg-primary/10 grid place-items-center">
              <Radio className="size-5 text-primary" />
            </div>
            <div>
              <div className="font-mono tracking-widest text-sm">STOCK.OPS</div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                operator console v1
              </div>
            </div>
          </div>
        </div>

        <div className="relative space-y-6">
          <div className="font-mono text-xs text-primary tracking-widest">// SYSTEM ONLINE</div>
          <h2 className="text-3xl font-semibold leading-tight max-w-md">
            Real-time inventory control,
            <span className="text-primary text-glow"> from the warehouse floor.</span>
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground font-mono">
            <li>› auto-sync stock on every transaction</li>
            <li>› low-stock telemetry &amp; alerts</li>
            <li>› AI demand prediction &amp; reorder hints</li>
            <li>› barcode scanner integration</li>
          </ul>
        </div>

        <div className="relative font-mono text-[10px] text-muted-foreground">
          [ secure-channel ] tls.encrypted // {new Date().getFullYear()}
        </div>
      </div>

      {/* right form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <Radio className="size-5 text-primary" />
            <span className="font-mono tracking-widest text-sm">STOCK.OPS</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">
            {mode === "signin" ? "Operator sign-in" : "Create operator account"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mode === "signin"
              ? "Authenticate to access the inventory console."
              : "First account becomes admin. Subsequent accounts are staff."}
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
            </div>

            <Button type="submit" disabled={busy} className="w-full">
              {busy && <Loader2 className="size-4 animate-spin" />}
              {mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm text-muted-foreground">
            {mode === "signin" ? "No account yet?" : "Already an operator?"}{" "}
            <button
              type="button"
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="text-primary hover:underline font-medium"
            >
              {mode === "signin" ? "Create one" : "Sign in"}
            </button>
          </div>

          <div className="mt-8 text-center">
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground font-mono">
              ← back to root
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
