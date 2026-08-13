import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, startOfWeek, endOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight, Calendar as CalIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/PublicHeader";
import { Button } from "@/components/ui/button";
import { catMeta, type Category } from "@/lib/categories";

interface EventRow { id: string; title: string; description: string | null; event_date: string; category: Category; }

export const Route = createFileRoute("/calendar")({
  head: () => ({ meta: [{ title: "Event Calendar — School Notice Board" }, { name: "description", content: "View upcoming exams, school events and holidays." }] }),
  component: CalendarPage,
});

function CalendarPage() {
  const [month, setMonth] = useState(new Date());

  // Fetch a 3-month window around the viewed month (prev/current/next) so
  // calendar navigation and "upcoming" list stay fast even with many events.
  const rangeStart = format(startOfMonth(addMonths(month, -1)), "yyyy-MM-dd");
  const rangeEnd = format(endOfMonth(addMonths(month, 1)), "yyyy-MM-dd");
  const { data: events = [], isLoading } = useQuery({
    queryKey: ["events", rangeStart, rangeEnd],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id,title,description,event_date,category")
        .gte("event_date", rangeStart)
        .lte("event_date", rangeEnd)
        .order("event_date");
      if (error) throw error;
      return (data ?? []) as EventRow[];
    },
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
  });

  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const upcoming = [...events]
    .filter((e) => new Date(e.event_date) >= new Date(new Date().toDateString()))
    .slice(0, 8);

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8">
          <h1 className="flex items-center gap-2 text-3xl font-bold"><CalIcon className="h-7 w-7 text-primary" /> Event Calendar</h1>
          <p className="mt-1 text-sm text-muted-foreground">Exams, school events and holidays at a glance</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                {format(month, "MMMM yyyy")}
                {isLoading && <span className="text-xs font-normal text-muted-foreground" aria-live="polite">Loading events…</span>}
              </h2>
              <div className="flex gap-1">
                <Button size="icon" className="min-h-11 min-w-11" variant="outline" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft className="h-4 w-4" /></Button>
                <Button size="sm" className="min-h-11" variant="outline" onClick={() => setMonth(new Date())}>Today</Button>
                <Button size="icon" className="min-h-11 min-w-11" variant="outline" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
              {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <div key={d} className="py-2">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const dayEvents = events.filter((e) => isSameDay(new Date(e.event_date), day));
                const isToday = isSameDay(day, new Date());
                const dim = !isSameMonth(day, month);
                return (
                  <div key={day.toISOString()} className={`min-h-[72px] rounded-md border p-1.5 text-left ${dim ? "border-transparent bg-muted/20 text-muted-foreground/50" : "border-border bg-background"} ${isToday ? "ring-2 ring-primary" : ""}`}>
                    <div className="text-xs font-medium">{format(day, "d")}</div>
                    <div className="mt-1 space-y-0.5">
                      {dayEvents.slice(0, 2).map((e) => {
                        const m = catMeta(e.category);
                        return <div key={e.id} className={`truncate rounded px-1 py-0.5 text-[10px] font-medium ${m.bg} ${m.color}`} title={e.title}>{e.title}</div>;
                      })}
                      {dayEvents.length > 2 && <div className="text-[10px] text-muted-foreground">+{dayEvents.length - 2}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-4 text-lg font-semibold">Upcoming Events</h2>
            {isLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/40" />)}</div>
            ) : upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming events.</p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((e) => {
                  const m = catMeta(e.category);
                  const Icon = m.icon;
                  return (
                    <li key={e.id} className="flex gap-3 rounded-lg border border-border p-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${m.bg}`}>
                        <Icon className={`h-5 w-5 ${m.color}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{e.title}</div>
                        <div className="text-xs text-muted-foreground">{format(new Date(e.event_date), "EEE, MMM d, yyyy")}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
