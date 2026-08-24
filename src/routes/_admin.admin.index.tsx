import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, Star, CalendarDays, Archive, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { catMeta } from "@/lib/categories";
import { format } from "date-fns";
import type { Notice } from "@/components/NoticeCard";

export const Route = createFileRoute("/_admin/admin/")({
  component: Dashboard,
});

function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const [total, important, upcoming, archived, recent] = await Promise.all([
        supabase.from("notices").select("*", { count: "exact", head: true }),
        supabase.from("notices").select("*", { count: "exact", head: true }).eq("is_important", true),
        supabase.from("events").select("*", { count: "exact", head: true }).gte("event_date", today),
        supabase.from("notices").select("*", { count: "exact", head: true }).not("expires_at", "is", null).lt("expires_at", today),
        supabase.from("notices").select("*").order("created_at", { ascending: false }).limit(5),
      ]);
      return {
        total: total.count ?? 0,
        important: important.count ?? 0,
        upcoming: upcoming.count ?? 0,
        archived: archived.count ?? 0,
        recent: (recent.data ?? []) as Notice[],
      };
    },
  });

  const cards = [
    { label: "Total Notices", value: stats?.total ?? 0, icon: Bell, color: "text-primary", bg: "bg-primary/10" },
    { label: "Important", value: stats?.important ?? 0, icon: Star, color: "text-cat-emergency", bg: "bg-cat-emergency/10" },
    { label: "Upcoming Events", value: stats?.upcoming ?? 0, icon: CalendarDays, color: "text-cat-events", bg: "bg-cat-events/10" },
    { label: "Archived", value: stats?.archived ?? 0, icon: Archive, color: "text-muted-foreground", bg: "bg-muted" },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of all school communications</p>
        </div>
        <Link to="/admin/notices/$id" params={{ id: "new" }}><Button className="gap-2">Create Notice <ArrowRight className="h-4 w-4" /></Button></Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{c.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${c.bg}`}><Icon className={`h-4 w-4 ${c.color}`} /></div>
              </div>
              <div className="mt-3 text-3xl font-bold">{c.value}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border p-5">
          <h2 className="font-semibold">Recent Notices</h2>
          <Link to="/admin/notices" className="text-sm font-medium text-primary hover:underline">Manage all →</Link>
        </div>
        <ul className="divide-y divide-border">
          {(stats?.recent ?? []).length === 0 && <li className="p-8 text-center text-sm text-muted-foreground">No notices yet.</li>}
          {stats?.recent.map((n) => {
            const m = catMeta(n.category);
            return (
              <li key={n.id} className="flex items-center gap-4 p-4">
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs ${m.bg} ${m.color}`}>{m.label}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{n.title}</div>
                  <div className="text-xs text-muted-foreground">{format(new Date(n.notice_date), "MMM d, yyyy")}</div>
                </div>
                {n.is_important && <Star className="h-4 w-4 fill-cat-emergency text-cat-emergency" />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
