import { createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, AUDIENCES, type Category, type Audience } from "@/lib/categories";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_admin/admin/notices/$id")({
  component: NoticeForm,
});

function NoticeForm() {
  const { id } = useParams({ from: "/_admin/admin/notices/$id" });
  const isNew = id === "new";
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("events");
  const [audience, setAudience] = useState<Audience>("all");
  const [noticeDate, setNoticeDate] = useState(new Date().toISOString().split("T")[0]);
  const [expiresAt, setExpiresAt] = useState("");
  const [isImportant, setIsImportant] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfName, setPdfName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: existing } = useQuery({
    queryKey: ["notice", id],
    enabled: !isNew,
    queryFn: async () => {
      const { data, error } = await supabase.from("notices").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setDescription(existing.description);
      setCategory(existing.category as Category);
      setAudience(((existing as { audience?: Audience }).audience ?? "all") as Audience);
      setNoticeDate(existing.notice_date);
      setExpiresAt(existing.expires_at ?? "");
      setIsImportant(existing.is_important);
      setPdfUrl(existing.pdf_url);
      setPdfName(existing.pdf_name);
    }
  }, [existing]);

  const handlePdfSelect = (file: File | null) => {
    if (!file) { setPdfFile(null); return; }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files are allowed");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("PDF must be smaller than 25 MB");
      return;
    }
    setPdfFile(file);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let finalPdfUrl = pdfUrl;
      let finalPdfName = pdfName;

      if (pdfFile) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          const msg = "Not signed in — please log in again before uploading.";
          console.error("[PDF upload] No session");
          toast.error(msg, { duration: 10000 });
          throw new Error(msg);
        }
        console.log("[PDF upload] user:", sessionData.session.user.email, "size:", pdfFile.size, "type:", pdfFile.type);

        const safeName = pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
        console.log("[PDF upload] path:", path);

        const { data: upData, error: upErr } = await supabase.storage
          .from("notice-pdfs")
          .upload(path, pdfFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: "application/pdf",
          });

        if (upErr) {
          console.error("[PDF upload] storage error:", upErr);
          const e2 = upErr as { message?: string; error?: string; statusCode?: string | number };
          const detail = e2.message ?? e2.error ?? JSON.stringify(upErr);
          toast.error(`PDF upload failed: ${detail}`, { duration: 12000 });
          throw upErr;
        }
        console.log("[PDF upload] uploaded:", upData);

        const { data: pub } = supabase.storage.from("notice-pdfs").getPublicUrl(path);
        console.log("[PDF upload] publicUrl:", pub?.publicUrl);
        if (!pub?.publicUrl) {
          toast.error("Could not retrieve PDF URL", { duration: 10000 });
          throw new Error("No public URL");
        }
        finalPdfUrl = pub.publicUrl;
        finalPdfName = pdfFile.name;
        toast.success("PDF uploaded successfully");
      }

      const payload = {
        title, description, category, audience,
        notice_date: noticeDate,
        expires_at: expiresAt || null,
        is_important: isImportant,
        pdf_url: finalPdfUrl,
        pdf_name: finalPdfName,
        created_by: user?.id ?? null,
      };

      if (isNew) {
        const { error } = await supabase.from("notices").insert(payload);
        if (error) { console.error("[PDF upload] insert error:", error); throw error; }
        toast.success("Notice created");
      } else {
        const { error } = await supabase.from("notices").update(payload).eq("id", id);
        if (error) { console.error("[PDF upload] update error:", error); throw error; }
        toast.success("Notice updated");
      }
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["notices"] });
      navigate({ to: "/admin/notices" });
    } catch (err) {
      console.error("[PDF upload] save failed:", err);
      const msg = err instanceof Error ? err.message : typeof err === "string" ? err : JSON.stringify(err);
      toast.error(msg, { duration: 10000 });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-2xl font-bold">{isNew ? "Create Notice" : "Edit Notice"}</h1>
      <p className="mb-6 text-sm text-muted-foreground">Fill in the details below to publish.</p>

      <form onSubmit={onSubmit} className="space-y-5 rounded-xl border border-border bg-card p-6">
        <div className="space-y-1.5">
          <Label htmlFor="title">Title *</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="desc">Description *</Label>
          <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} required rows={5} maxLength={2000} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Category *</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="date">Notice Date *</Label>
            <Input id="date" type="date" value={noticeDate} onChange={(e) => setNoticeDate(e.target.value)} required />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Audience *</Label>
          <Select value={audience} onValueChange={(v) => setAudience(v as Audience)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {AUDIENCES.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Choose who this notice is for.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="exp">Expires On (optional)</Label>
          <Input id="exp" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          <p className="text-xs text-muted-foreground">After this date, the notice moves to the archive.</p>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border p-4">
          <div>
            <Label htmlFor="imp" className="text-base">Mark as Important</Label>
            <p className="text-xs text-muted-foreground">Highlighted with a red badge for urgent notices.</p>
          </div>
          <Switch id="imp" checked={isImportant} onCheckedChange={setIsImportant} />
        </div>

        <div className="space-y-1.5">
          <Label>PDF Attachment (optional)</Label>
          {pdfUrl && !pdfFile && (
            <div className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
              <a href={pdfUrl} target="_blank" rel="noreferrer" className="truncate text-primary hover:underline">{pdfName || "Current PDF"}</a>
              <Button type="button" size="icon" variant="ghost" onClick={() => { setPdfUrl(null); setPdfName(null); }}><X className="h-4 w-4" /></Button>
            </div>
          )}
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background p-6 text-sm text-muted-foreground hover:bg-accent">
            <Upload className="h-4 w-4" />
            {pdfFile ? pdfFile.name : "Click to upload a PDF"}
            <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => handlePdfSelect(e.target.files?.[0] ?? null)} />
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => navigate({ to: "/admin/notices" })}>Cancel</Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isNew ? "Publish Notice" : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
