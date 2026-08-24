import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Archive } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/PublicHeader";
import { NoticeCard, type Notice } from "@/components/NoticeCard";

export const Route = createFileRoute("/archive")({
  head: () => ({ meta: [{ title: "Notice Archive — School Notice Board" }, { name: "description", content: "Browse expired and past school notices." }] }),
  component: ArchivePage,
});

function ArchivePage() {
  const { data: notices = [], isLoading } = useQuery({
    queryKey: ["notices", "archive"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const { data, error } = await supabase
        .from("notices")
        .select("*")
        .not("expires_at", "is", null)
        .lt("expires_at", today)
        .order("notice_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Notice[];
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="flex items-center gap-2 text-3xl font-bold"><Archive className="h-7 w-7 text-primary" /> Notice Archive</h1>
        <p className="mt-1 mb-8 text-sm text-muted-foreground">Notices that have passed their expiry date</p>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-xl border border-border bg-muted/40" />)}
          </div>
        ) : notices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-16 text-center">
            <Archive className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-medium">Archive is empty</p>
            <p className="text-sm text-muted-foreground">No expired notices yet.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 opacity-80">
            {notices.map((n) => <NoticeCard key={n.id} notice={n} />)}
          </div>
        )}
      </div>
    </div>
  );
}
