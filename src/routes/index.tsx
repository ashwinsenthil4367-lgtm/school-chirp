import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, Bell, CalendarDays, HeartHandshake, Megaphone, ShieldCheck, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/PublicHeader";
import { NoticeCard, type Notice } from "@/components/NoticeCard";
import { Button } from "@/components/ui/button";
import { CATEGORIES, AUDIENCES, type Audience } from "@/lib/categories";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home — School Notice Board" },
      { name: "description", content: "Latest school notices, events, holidays and emergency announcements." },
    ],
  }),
  component: Home,
});

function Home() {
  const [audience, setAudience] = useState<Audience | "any">("any");
  const { data: notices = [], isLoading } = useQuery({
    queryKey: ["notices", "latest", audience],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      let q = supabase
        .from("notices")
        .select("id,title,description,category,audience,notice_date,is_important,pdf_url,pdf_name,expires_at,created_at")
        .or(`expires_at.is.null,expires_at.gte.${today}`);
      if (audience === "grade_11") q = q.in("audience", ["all", "grade_11"]);
      else if (audience === "grade_12") q = q.in("audience", ["all", "grade_12"]);
      const { data, error } = await q
        .order("is_important", { ascending: false })
        .order("notice_date", { ascending: false })
        .limit(6);
      if (error) throw error;
      return (data ?? []) as Notice[];
    },
    staleTime: 2 * 60_000,
    gcTime: 10 * 60_000,
  });

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      <section className="border-b border-border bg-gradient-to-b from-accent/40 to-background">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <Bell className="h-3.5 w-3.5" /> Official School Communications
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              Your school's notice board, <span className="text-primary">digital and instant</span>
            </h1>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              Stay updated with announcements, exam schedules, holiday calendars, circulars and emergency notices — all in one place.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/notices"><Button size="lg" className="gap-2">View All Notices <ArrowRight className="h-4 w-4" /></Button></Link>
              <Link to="/calendar"><Button size="lg" variant="outline" className="gap-2"><CalendarDays className="h-4 w-4" /> Event Calendar</Button></Link>
              <Link to="/wellbeing"><Button size="lg" variant="secondary" className="gap-2"><HeartHandshake className="h-4 w-4" /> Student Wellbeing & Support</Button></Link>
            </div>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-5 gap-1.5 md:gap-4">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <Link key={c.value} to="/notices" search={{ category: c.value, q: "" }} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-2 text-center transition-all hover:-translate-y-0.5 hover:shadow-sm md:gap-2 md:p-4`}>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${c.bg}`}>
                    <Icon className={`h-5 w-5 ${c.color}`} />
                  </div>
                  <span className="w-full truncate text-[11px] font-medium md:text-sm">{c.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-semibold"><Megaphone className="h-5 w-5 text-primary" /> Latest Notices</h2>
            <p className="mt-1 text-sm text-muted-foreground">Recent updates from the school administration</p>
          </div>
          <Link to="/notices" className="hidden text-sm font-medium text-primary hover:underline md:inline">See all →</Link>
        </div>

        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground"><Users className="h-3.5 w-3.5" /> Your class:</span>
          <Button size="sm" className="min-h-11" variant={audience === "any" ? "default" : "outline"} onClick={() => setAudience("any")}>All</Button>
          {AUDIENCES.filter((a) => a.value !== "all").map((a) => (
            <Button key={a.value} size="sm" className="min-h-11" variant={audience === a.value ? "default" : "outline"} onClick={() => setAudience(a.value)}>
              {a.short}
            </Button>
          ))}
        </div>


        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 animate-pulse rounded-xl border border-border bg-muted/40" />
            ))}
          </div>
        ) : notices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <Bell className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">No notices yet. Check back soon.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {notices.map((n) => <NoticeCard key={n.id} notice={n} />)}
          </div>
        )}
      </section>

      <footer className="border-t border-border bg-card/50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground md:flex-row">
          <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Official school communications portal</p>
          <p>© {new Date().getFullYear()} School Notice Board</p>
        </div>
      </footer>
    </div>
  );
}
