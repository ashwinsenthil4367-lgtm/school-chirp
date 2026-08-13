import { format } from "date-fns";
import { FileDown, Star, Users } from "lucide-react";
import { catMeta, audienceLabel, type Category, type Audience } from "@/lib/categories";
import { Button } from "@/components/ui/button";

export interface Notice {
  id: string;
  title: string;
  description: string;
  category: Category;
  notice_date: string;
  is_important: boolean;
  pdf_url: string | null;
  pdf_name: string | null;
  expires_at: string | null;
  audience: Audience;
}

export function NoticeCard({ notice }: { notice: Notice }) {
  const meta = catMeta(notice.category);
  const Icon = meta.icon;
  return (
    <article
      className={`group relative flex flex-col rounded-xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        notice.is_important ? "border-cat-emergency/40 ring-1 ring-cat-emergency/20" : "border-border"
      }`}
    >
      {notice.is_important && (
        <span className="absolute -top-2 right-4 flex items-center gap-1 rounded-full bg-cat-emergency px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow">
          <Star className="h-3 w-3 fill-current" /> Important
        </span>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.bg} ${meta.color}`}>
            <Icon className="h-3.5 w-3.5" />
            {meta.label}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            <Users className="h-3 w-3" />
            {audienceLabel(notice.audience)}
          </span>
        </div>
        <time className="text-xs text-muted-foreground">{format(new Date(notice.notice_date), "MMM d, yyyy")}</time>
      </div>
      <h3 className="mb-2 line-clamp-2 text-base font-semibold leading-snug text-foreground">{notice.title}</h3>
      <p className="line-clamp-3 flex-1 text-sm text-muted-foreground">{notice.description}</p>
      {notice.pdf_url && (
        <a href={notice.pdf_url} target="_blank" rel="noreferrer" className="mt-4">
          <Button size="sm" variant="outline" className="w-full gap-2">
            <FileDown className="h-4 w-4" /> {notice.pdf_name || "Attachment"}
          </Button>
        </a>
      )}
    </article>
  );
}
