import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Brain, Upload, Loader2, Search, Trash2, FileText, ExternalLink, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { extractPdfText } from "@/lib/pdf-extract";
import { analyzeExamPaper } from "@/lib/exam-analyzer.functions";
import { format } from "date-fns";

export const Route = createFileRoute("/_admin/admin/exam-analyzer/")({
  component: ExamAnalyzerIndex,
});

function ExamAnalyzerIndex() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [subject, setSubject] = useState("");
  const [className, setClassName] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<string>("");
  const [search, setSearch] = useState("");

  const { data: history, isLoading } = useQuery({
    queryKey: ["exam-analyses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exam_analyses")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history ?? [];
    return (history ?? []).filter(
      (h) =>
        h.subject.toLowerCase().includes(q) ||
        h.class_name.toLowerCase().includes(q) ||
        h.teacher_name.toLowerCase().includes(q) ||
        (h.pdf_name ?? "").toLowerCase().includes(q),
    );
  }, [history, search]);

  const handleFile = (f: File | null) => {
    if (!f) return setFile(null);
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files are allowed");
      return;
    }
    if (f.size > 25 * 1024 * 1024) {
      toast.error("PDF must be 25 MB or smaller");
      return;
    }
    setFile(f);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error("Please choose a PDF file");
    if (!subject.trim() || !className.trim() || !teacherName.trim())
      return toast.error("Fill in subject, class, and teacher name");

    setBusy(true);
    try {
      setStep("Uploading PDF…");
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${user?.id ?? "anon"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
      const { error: upErr } = await supabase.storage
        .from("exam-papers")
        .upload(path, file, { contentType: "application/pdf", cacheControl: "3600", upsert: false });
      if (upErr) throw new Error(`Upload failed: ${upErr.message}`);

      const { data: signed, error: signErr } = await supabase.storage
        .from("exam-papers")
        .createSignedUrl(path, 60 * 60 * 24 * 365);
      if (signErr || !signed?.signedUrl) throw new Error(signErr?.message ?? "Could not create link");

      setStep("Extracting text from PDF…");
      const text = await extractPdfText(file);
      if (!text || text.length < 20)
        throw new Error("Could not extract readable text from this PDF (it may be a scan). Try a text-based PDF.");

      setStep("Analyzing with AI…");
      const analysis = await analyzeExamPaper({
        data: { text, subject: subject.trim(), className: className.trim() },
      });

      setStep("Saving…");
      const { data: inserted, error: insErr } = await supabase
        .from("exam_analyses")
        .insert({
          subject: subject.trim(),
          class_name: className.trim(),
          teacher_name: teacherName.trim(),
          pdf_url: path, // store storage path; sign on view
          pdf_name: file.name,
          extracted_text: text.slice(0, 100000),
          analysis: analysis as unknown as never,
          created_by: user?.id ?? null,
          status: "completed",
        })
        .select("id")
        .single();
      if (insErr) throw new Error(insErr.message);

      toast.success("Analysis complete");
      qc.invalidateQueries({ queryKey: ["exam-analyses"] });
      setFile(null);
      setSubject("");
      setClassName("");
      setTeacherName("");
      navigate({ to: "/admin/exam-analyzer/$id", params: { id: inserted.id } });
    } catch (err) {
      console.error("[exam-analyzer]", err);
      toast.error(err instanceof Error ? err.message : "Something went wrong", { duration: 10000 });
    } finally {
      setBusy(false);
      setStep("");
    }
  };

  const onDelete = async (id: string, pdfPath: string) => {
    if (!confirm("Delete this analysis? This cannot be undone.")) return;
    try {
      await supabase.storage.from("exam-papers").remove([pdfPath]).catch(() => {});
      const { error } = await supabase.from("exam_analyses").delete().eq("id", id);
      if (error) throw error;
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["exam-analyses"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Brain className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">AI Exam Paper Analyzer</h1>
          <p className="text-sm text-muted-foreground">
            Upload a question paper PDF and get an AI-powered quality report.
          </p>
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Physics" disabled={busy} />
          </div>
          <div>
            <Label htmlFor="class">Class</Label>
            <Input id="class" value={className} onChange={(e) => setClassName(e.target.value)} placeholder="e.g. Grade 12" disabled={busy} />
          </div>
          <div>
            <Label htmlFor="teacher">Teacher Name</Label>
            <Input id="teacher" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} placeholder="e.g. Mr. Sharma" disabled={busy} />
          </div>
        </div>

        <div className="mt-4">
          <Label>Question Paper PDF (max 25 MB)</Label>
          <label
            className={`mt-1 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-6 text-center transition-colors hover:border-primary/50 hover:bg-accent/40 ${busy ? "pointer-events-none opacity-60" : ""}`}
          >
            <Upload className="h-6 w-6 text-muted-foreground" />
            <div className="text-sm">
              {file ? (
                <span className="font-medium">{file.name}</span>
              ) : (
                <span className="text-muted-foreground">Click to choose a PDF file</span>
              )}
            </div>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
              disabled={busy}
            />
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {busy ? step : "Text-based PDFs work best. Scanned images may not extract."}
          </div>
          <Button type="submit" disabled={busy} className="gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? "Working…" : "Analyze Paper"}
          </Button>
        </div>
      </form>

      <div className="mt-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">History</h2>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, class, teacher…"
              className="w-72 pl-8"
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card">
          {isLoading ? (
            <div className="flex justify-center p-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No analyses yet. Upload a paper above to get started.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {filtered.map((h) => {
                const score =
                  h.analysis && typeof h.analysis === "object" && "overall_quality_score" in h.analysis
                    ? Number((h.analysis as { overall_quality_score?: number }).overall_quality_score ?? 0)
                    : 0;
                const diff =
                  h.analysis && typeof h.analysis === "object" && "difficulty_level" in h.analysis
                    ? String((h.analysis as { difficulty_level?: string }).difficulty_level ?? "")
                    : "";
                return (
                  <li key={h.id} className="flex flex-wrap items-center gap-4 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        to="/admin/exam-analyzer/$id"
                        params={{ id: h.id }}
                        className="truncate text-sm font-semibold hover:underline"
                      >
                        {h.subject} — {h.class_name}
                      </Link>
                      <div className="truncate text-xs text-muted-foreground">
                        {h.teacher_name} • {format(new Date(h.created_at), "MMM d, yyyy h:mm a")} • {h.pdf_name}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {diff && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">{diff}</span>
                      )}
                      <span className="text-sm font-semibold">{score}/100</span>
                      <Link to="/admin/exam-analyzer/$id" params={{ id: h.id }}>
                        <Button variant="outline" size="sm" className="gap-1">
                          <ExternalLink className="h-3.5 w-3.5" /> Open
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => onDelete(h.id, h.pdf_url)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
