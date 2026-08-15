import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, LogOut, Search, Settings, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  listSupportRequests,
  resolveSupportRequest,
  deleteSupportRequest,
  principalLogout,
  principalStatus,
} from "@/lib/principal.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/principal/dashboard")({
  head: () => ({ meta: [{ title: "Principal Dashboard" }, { name: "robots", content: "noindex" }] }),
  component: PrincipalDashboard,
});

function PrincipalDashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const list = useServerFn(listSupportRequests);
  const status = useServerFn(principalStatus);
  const resolve = useServerFn(resolveSupportRequest);
  const del = useServerFn(deleteSupportRequest);
  const logout = useServerFn(principalLogout);

  const auth = useQuery({
    queryKey: ["principal-status"],
    queryFn: () => status(),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  // Re-verify session when the page is restored from browser back/forward cache
  useEffect(() => {
    const revalidate = () => void auth.refetch();
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) revalidate();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") revalidate();
    };
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("popstate", revalidate);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("popstate", revalidate);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [auth]);
  const { data: rows = [], isLoading, error } = useQuery({
    queryKey: ["support-requests"],
    queryFn: () => list(),
    enabled: auth.data?.authed === true,
  });

  const [q, setQ] = useState("");
  const [grade, setGrade] = useState("");
  const [section, setSection] = useState("");

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (q && !r.student_name.toLowerCase().includes(q.toLowerCase())) return false;
      if (grade && r.grade !== grade) return false;
      if (section && r.section !== section) return false;
      return true;
    });
  }, [rows, q, grade, section]);

  const grades = useMemo(() => Array.from(new Set(rows.map((r) => r.grade))).sort(), [rows]);
  const sections = useMemo(() => Array.from(new Set(rows.map((r) => r.section))).sort(), [rows]);

  if (auth.isLoading || (auth.isFetching && !auth.data)) {
    return <div className="p-8 text-sm text-muted-foreground">Loading...</div>;
  }
  if (!auth.data?.authed) {
    void navigate({ to: "/principal", replace: true });
    return null;
  }

  const onResolve = async (id: string) => {
    try {
      await resolve({ data: { id } });
      qc.invalidateQueries({ queryKey: ["support-requests"] });
      toast.success("Marked as resolved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const onDelete = async (id: string) => {
    if (!confirm("Delete this request permanently?")) return;
    try {
      await del({ data: { id } });
      qc.invalidateQueries({ queryKey: ["support-requests"] });
      toast.success("Deleted");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const onLogout = async () => {
    await logout();
    qc.clear();
    await navigate({ to: "/principal", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <h1 className="text-lg font-semibold">Principal Dashboard</h1>
          <div className="flex gap-2">
            <Link to="/principal/settings"><Button variant="outline" size="sm" className="gap-2"><Settings className="h-4 w-4" />Settings</Button></Link>
            <Button variant="ghost" size="sm" className="gap-2" onClick={onLogout}><LogOut className="h-4 w-4" />Logout</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative min-w-64 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by student name" className="pl-9" />
          </div>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className="rounded-md border border-input bg-background px-3 text-sm">
            <option value="">All Grades</option>
            {grades.map((g) => <option key={g} value={g}>Grade {g}</option>)}
          </select>
          <select value={section} onChange={(e) => setSection(e.target.value)} className="rounded-md border border-input bg-background px-3 text-sm">
            <option value="">All Sections</option>
            {sections.map((s) => <option key={s} value={s}>Section {s}</option>)}
          </select>
        </div>

        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading requests...</div>
        ) : error ? (
          <div className="text-sm text-destructive">Failed to load</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">No requests match your filters.</div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <div key={r.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">{r.student_name}</span>
                      <span className="text-muted-foreground">Grade {r.grade} • Section {r.section}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${r.status === "resolved" ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"}`}>
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{r.description}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Submitted {new Date(r.created_at).toLocaleString()}
                      {r.resolved_at && <> • Resolved {new Date(r.resolved_at).toLocaleString()}</>}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {r.status !== "resolved" && (
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => onResolve(r.id)}>
                        <Check className="h-4 w-4" />Resolve
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="gap-1 text-destructive" onClick={() => onDelete(r.id)}>
                      <Trash2 className="h-4 w-4" />Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
