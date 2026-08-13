import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/PublicHeader";
import { NoticeCard, type Notice } from "@/components/NoticeCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CATEGORIES, AUDIENCES, type Category } from "@/lib/categories";

const searchSchema = z.object({
  q: z.string().optional().default(""),
  category: z.enum(["exams", "events", "holidays", "circulars", "emergency", ""]).optional().default(""),
  audience: z.enum(["any", "grade_11", "grade_12"]).optional().default("any"),
});



export const Route = createFileRoute("/notices")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Notices — School Notice Board" }, { name: "description", content: "Browse all school notices, filter by category and search by title." }] }),
  component: NoticesPage,
});

function NoticesPage() {
  const { q, category, audience } = Route.useSearch();
  const navigate = useNavigate({ from: "/notices" });

  const { data: notices = [], isLoading } = useQuery({
    queryKey: ["notices", "all", audience],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      let qb = supabase
        .from("notices")
        .select("id,title,description,category,audience,notice_date,is_important,pdf_url,pdf_name,expires_at,created_at")
        .or(`expires_at.is.null,expires_at.gte.${today}`);
      if (audience === "grade_11") qb = qb.in("audience", ["all", "grade_11"]);
      else if (audience === "grade_12") qb = qb.in("audience", ["all", "grade_12"]);
      const { data, error } = await qb
        .order("is_important", { ascending: false })
        .order("notice_date", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as Notice[];
    },
    staleTime: 2 * 60_000,
    gcTime: 10 * 60_000,
  });

  const filtered = notices.filter((n) => {
    const matchQ = !q || n.title.toLowerCase().includes(q.toLowerCase()) || n.description.toLowerCase().includes(q.toLowerCase());
    const matchC = !category || n.category === category;
    return matchQ && matchC;
  });

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">All Notices</h1>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {isLoading
              ? "Loading notices…"
              : `${filtered.length} ${filtered.length === 1 ? "notice" : "notices"} available`}
          </p>
        </div>

        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => navigate({ search: (p: { q: string; category: Category | ""; audience: "any" | "grade_11" | "grade_12" }) => ({ ...p, q: e.target.value }) })}
                placeholder="Search notices by title or description..."
                className="pl-9"
              />
            </div>
            <div className="relative -mx-1 flex-1 min-w-0">
              <div className="flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
                <Filter className="h-4 w-4 shrink-0 text-muted-foreground" />
                <Button
                  size="sm"
                  className="min-h-11 shrink-0"
                  variant={!category ? "default" : "outline"}
                  onClick={() => navigate({ search: (p: { q: string; category: Category | ""; audience: "any" | "grade_11" | "grade_12" }) => ({ ...p, category: "" as const }) })}
                >
                  All
                </Button>
                {CATEGORIES.map((c) => (
                  <Button
                    key={c.value}
                    size="sm"
                    className="min-h-11 shrink-0"
                    variant={category === c.value ? "default" : "outline"}
                    onClick={() => navigate({ search: (p: { q: string; category: Category | ""; audience: "any" | "grade_11" | "grade_12" }) => ({ ...p, category: c.value }) })}
                  >
                    {c.label}
                  </Button>
                ))}
              </div>
              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-card to-transparent" />
            </div>
          </div>
          <div className="relative -mx-1 border-t border-border pt-3">
            <div className="flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
              <span className="text-xs font-medium text-muted-foreground shrink-0">Class:</span>
              <Button
                size="sm"
                className="min-h-11 shrink-0"
                variant={audience === "any" ? "default" : "outline"}
                onClick={() => navigate({ search: (p: { q: string; category: Category | ""; audience: "any" | "grade_11" | "grade_12" }) => ({ ...p, audience: "any" as const }) })}
              >
                All
              </Button>
              {AUDIENCES.filter((a) => a.value !== "all").map((a) => (
                <Button
                  key={a.value}
                  size="sm"
                  className="min-h-11 shrink-0"
                  variant={audience === a.value ? "default" : "outline"}
                  onClick={() => navigate({ search: (p: { q: string; category: Category | ""; audience: "any" | "grade_11" | "grade_12" }) => ({ ...p, audience: a.value as "grade_11" | "grade_12" }) })}
                >
                  {a.short}
                </Button>
              ))}
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-card to-transparent" />
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-xl border border-border bg-muted/40" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-16 text-center">
            <Search className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-medium">No notices found</p>
            <p className="text-sm text-muted-foreground">Try adjusting your search or filter</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((n) => <NoticeCard key={n.id} notice={n} />)}
          </div>
        )}
      </div>
    </div>
  );
}
