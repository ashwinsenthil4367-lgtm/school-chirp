import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pencil, Trash2, Star, Plus, FileDown } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { catMeta } from "@/lib/categories";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Notice } from "@/components/NoticeCard";

export const Route = createFileRoute("/_admin/admin/notices/")({
  component: NoticesAdmin,
});

function NoticesAdmin() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [del, setDel] = useState<Notice | null>(null);

  const { data: notices = [], isLoading } = useQuery({
    queryKey: ["admin", "notices"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notices").select("*").order("notice_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Notice[];
    },
  });

  const confirmDelete = async () => {
    if (!del) return;
    const { error } = await supabase.from("notices").delete().eq("id", del.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Notice deleted");
    setDel(null);
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["notices"] });
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Manage Notices</h1>
          <p className="text-sm text-muted-foreground">{notices.length} total notices</p>
        </div>
        <Link to="/admin/notices/$id" params={{ id: "new" }}><Button className="gap-2"><Plus className="h-4 w-4" /> New Notice</Button></Link>
      </div>

      <div className="rounded-xl border border-border bg-card">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
        ) : notices.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-medium">No notices yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Create your first notice to get started.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {notices.map((n) => {
              const m = catMeta(n.category);
              return (
                <li key={n.id} className="flex flex-wrap items-center gap-3 p-4">
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs ${m.bg} ${m.color}`}>{m.label}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">{n.title}</span>
                      {n.is_important && <Star className="h-3.5 w-3.5 shrink-0 fill-cat-emergency text-cat-emergency" />}
                      {n.pdf_url && (
                        <a
                          href={n.pdf_url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-primary hover:underline"
                          title={n.pdf_name ?? "Open PDF"}
                        >
                          <FileDown className="h-3 w-3" />
                          <span className="max-w-[160px] truncate">{n.pdf_name ?? "PDF"}</span>
                        </a>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(n.notice_date), "MMM d, yyyy")}
                      {n.expires_at && ` · expires ${format(new Date(n.expires_at), "MMM d, yyyy")}`}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => navigate({ to: "/admin/notices/$id", params: { id: n.id } })}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => setDel(n)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AlertDialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this notice?</AlertDialogTitle>
            <AlertDialogDescription>"{del?.title}" will be permanently removed. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
