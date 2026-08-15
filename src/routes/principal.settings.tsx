import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { changePrincipalPassword, principalStatus } from "@/lib/principal.functions";

export const Route = createFileRoute("/principal/settings")({
  head: () => ({ meta: [{ title: "Principal Settings" }, { name: "robots", content: "noindex" }] }),
  component: PrincipalSettings,
});

function PrincipalSettings() {
  const navigate = useNavigate();
  const status = useServerFn(principalStatus);
  const change = useServerFn(changePrincipalPassword);
  const auth = useQuery({ queryKey: ["principal-status"], queryFn: () => status(), staleTime: 60_000 });

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  if (auth.isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading...</div>;
  if (!auth.data?.authed) {
    void navigate({ to: "/principal", replace: true });
    return null;
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return toast.error("New password must be at least 8 characters");
    if (next !== confirm) return toast.error("New passwords do not match");
    setBusy(true);
    try {
      const res = await change({ data: { current_password: current, new_password: next } });
      if (!res.ok) {
        toast.error(res.message ?? "Password change failed");
      } else {
        toast.success("Password changed successfully");
        setCurrent(""); setNext(""); setConfirm("");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Link to="/principal/dashboard"><Button variant="ghost" size="sm" className="gap-1"><ArrowLeft className="h-4 w-4" />Back</Button></Link>
            <h1 className="text-lg font-semibold">Settings</h1>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 py-8">
        <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold">Change Password</h2>
          <div>
            <Label htmlFor="current">Current Password</Label>
            <Input id="current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
          </div>
          <div>
            <Label htmlFor="new">New Password</Label>
            <Input id="new" type="password" value={next} onChange={(e) => setNext(e.target.value)} required autoComplete="new-password" minLength={8} />
          </div>
          <div>
            <Label htmlFor="confirm">Confirm New Password</Label>
            <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" minLength={8} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Updating..." : "Update Password"}</Button>
        </form>
      </main>
    </div>
  );
}
