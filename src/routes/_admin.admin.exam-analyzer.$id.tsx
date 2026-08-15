import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Loader2,
  FileText,
  ExternalLink,
  Download,
  BarChart3,
  Target,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  Layers,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import jsPDF from "jspdf";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import type { ExamAnalysis } from "@/lib/exam-analyzer.functions";

export const Route = createFileRoute("/_admin/admin/exam-analyzer/$id")({
  component: ExamAnalysisView,
});

/** Normalizes any AI-returned value into a clean string list. */
function toList(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) {
    return value
      .map((v) =>
        typeof v === "string"
          ? v
          : typeof v === "number" || typeof v === "boolean"
            ? String(v)
            : v && typeof v === "object"
              ? String(
                  (v as Record<string, unknown>).text ??
                    (v as Record<string, unknown>).question ??
                    (v as Record<string, unknown>).item ??
                    JSON.stringify(v),
                )
              : "",
      )
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.toLowerCase() !== "none" && s.toLowerCase() !== "n/a");
  }
  if (typeof value === "string") {
    const s = value.trim();
    if (!s || s.toLowerCase() === "none" || s.toLowerCase() === "n/a") return [];
    return [s];
  }
  if (typeof value === "object") return toList(Object.values(value as Record<string, unknown>));
  return [String(value)];
}

/** Normalizes Bloom's taxonomy into a chartable array. */
function toBlooms(value: unknown): Array<{ level: string; percentage: number; notes?: string }> {
  const raw = Array.isArray(value)
    ? value
    : value && typeof value === "object"
      ? Object.entries(value as Record<string, unknown>).map(([level, percentage]) => ({
          level,
          percentage,
        }))
      : [];
  return raw
    .map((b) => {
      const o = (b ?? {}) as Record<string, unknown>;
      return {
        level: String(o.level ?? o.name ?? ""),
        percentage: Number(o.percentage ?? o.value ?? 0) || 0,
        notes: typeof o.notes === "string" ? o.notes : undefined,
      };
    })
    .filter((b) => b.level.length > 0);
}

function ExamAnalysisView() {
  const { id } = useParams({ from: "/_admin/admin/exam-analyzer/$id" });
  const [opening, setOpening] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["exam-analysis", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exam_analyses")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading)
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  if (error || !data)
    return (
      <div className="p-6">
        <p className="text-sm text-destructive">Could not load this analysis.</p>
        <Link to="/admin/exam-analyzer" className="mt-3 inline-block text-sm text-primary hover:underline">
          ← Back to analyzer
        </Link>
      </div>
    );

  const analysis = (data.analysis ?? {}) as ExamAnalysis;
  const score = Number(analysis.overall_quality_score ?? 0);
  // The AI occasionally returns a single string (or object) where an array is expected.
  const strengths = toList(analysis.strengths);
  const weaknesses = toList(analysis.weaknesses);
  const topicsCovered = toList(analysis.topics_covered);
  const missingConcepts = toList(analysis.missing_concepts);
  const suggestions = toList(analysis.suggestions);
  const repeatedQuestions = toList(analysis.repeated_questions);
  const blooms = toBlooms(analysis.blooms_taxonomy);
  const scoreColor =
    score >= 80 ? "text-emerald-600" : score >= 60 ? "text-amber-600" : "text-red-600";
  const scoreBg =
    score >= 80 ? "bg-emerald-100" : score >= 60 ? "bg-amber-100" : "bg-red-100";

  const openPdf = async () => {
    setOpening(true);
    try {
      const { data: signed, error } = await supabase.storage
        .from("exam-papers")
        .createSignedUrl(data.pdf_url, 60 * 10);
      if (error || !signed?.signedUrl) throw new Error(error?.message ?? "No link");
      window.open(signed.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open PDF");
    } finally {
      setOpening(false);
    }
  };

  const downloadReport = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 40;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = margin;

    const addLine = (text: string, size = 11, bold = false, gap = 4) => {
      doc.setFontSize(size);
      doc.setFont("helvetica", bold ? "bold" : "normal");
      const wrapped = doc.splitTextToSize(text, pageWidth - margin * 2);
      for (const line of wrapped) {
        if (y > pageHeight - margin) {
          doc.addPage();
          y = margin;
        }
        doc.text(line, margin, y);
        y += size + gap;
      }
    };

    addLine("AI Exam Paper Analysis Report", 18, true, 8);
    addLine(`${data.subject} — ${data.class_name}`, 13, true, 4);
    addLine(`Teacher: ${data.teacher_name}`, 10);
    addLine(`Uploaded: ${new Date(data.created_at).toLocaleString()}`, 10);
    addLine(`File: ${data.pdf_name}`, 10, false, 12);

    addLine(`Overall Quality Score: ${score}/100`, 12, true);
    addLine(`Difficulty: ${analysis.difficulty_level ?? "-"}`, 11);
    addLine(`Estimated Quality: ${analysis.estimated_exam_quality ?? "-"}`, 11, false, 10);

    const section = (title: string, items?: string[]) => {
      if (!items || items.length === 0) return;
      addLine(title, 12, true, 6);
      items.forEach((it) => addLine(`• ${it}`, 11));
      y += 6;
    };

    addLine("Summary", 12, true, 6);
    addLine(analysis.summary ?? "-", 11, false, 10);

    section("Strengths", analysis.strengths);
    section("Weaknesses", analysis.weaknesses);
    section("Topics Covered", analysis.topics_covered);
    section("Missing Important Concepts", analysis.missing_concepts);
    section("Suggestions for Improvement", analysis.suggestions);
    section("Repeated Questions", analysis.repeated_questions);

    if (analysis.blooms_taxonomy?.length) {
      addLine("Bloom's Taxonomy Distribution", 12, true, 6);
      analysis.blooms_taxonomy.forEach((b) =>
        addLine(`• ${b.level}: ${b.percentage}%${b.notes ? ` — ${b.notes}` : ""}`, 11),
      );
      y += 6;
    }

    addLine(`Balanced Questions: ${analysis.balanced_questions ? "Yes" : "No"}`, 11, true);
    addLine(analysis.balance_comment ?? "-", 11, false, 8);
    addLine(
      `Learning Outcomes Covered: ${analysis.learning_outcomes_covered ? "Yes" : "No"}`,
      11,
      true,
    );
    addLine(analysis.learning_outcomes_comment ?? "-", 11);

    doc.save(`analysis-${data.subject}-${data.class_name}.pdf`.replace(/\s+/g, "_"));
  };

  const chartData = (analysis.blooms_taxonomy ?? []).map((b) => ({
    name: b.level,
    value: Number(b.percentage) || 0,
  }));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/admin/exam-analyzer"
            className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <h1 className="text-2xl font-bold">
            {data.subject} — {data.class_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {data.teacher_name} • {new Date(data.created_at).toLocaleString()}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={openPdf} disabled={opening} className="gap-2">
            {opening ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {data.pdf_name}
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
          <Button onClick={downloadReport} className="gap-2">
            <Download className="h-4 w-4" /> Download Report
          </Button>
        </div>
      </div>

      {/* Score + key stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className={`rounded-xl border border-border bg-card p-6 ${scoreBg}`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Overall Quality</span>
            <Target className={`h-5 w-5 ${scoreColor}`} />
          </div>
          <div className={`mt-2 text-5xl font-bold ${scoreColor}`}>{score}</div>
          <div className="text-xs text-muted-foreground">out of 100</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Difficulty</span>
            <BarChart3 className="h-5 w-5 text-primary" />
          </div>
          <div className="mt-2 text-3xl font-bold">{analysis.difficulty_level ?? "-"}</div>
          <div className="text-xs text-muted-foreground">{analysis.estimated_exam_quality ?? ""}</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Balance</span>
            <Layers className="h-5 w-5 text-primary" />
          </div>
          <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
            {analysis.balanced_questions ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Balanced
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5 text-amber-600" /> Needs Balance
              </>
            )}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">{analysis.balance_comment ?? ""}</div>
        </div>
      </div>

      {/* Summary */}
      {analysis.summary && (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="mb-2 flex items-center gap-2 font-semibold">
            <BookOpen className="h-4 w-4 text-primary" /> Summary
          </h2>
          <p className="text-sm text-muted-foreground">{analysis.summary}</p>
        </div>
      )}

      {/* Bloom's chart */}
      {chartData.length > 0 && (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 flex items-center gap-2 font-semibold">
            <BarChart3 className="h-4 w-4 text-primary" /> Bloom's Taxonomy Distribution
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis unit="%" fontSize={12} />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <ListCard title="Strengths" icon={CheckCircle2} tone="emerald" items={analysis.strengths} />
        <ListCard title="Weaknesses" icon={AlertTriangle} tone="amber" items={analysis.weaknesses} />
        <ListCard title="Topics Covered" icon={BookOpen} tone="blue" items={analysis.topics_covered} />
        <ListCard title="Missing Concepts" icon={AlertTriangle} tone="red" items={analysis.missing_concepts} />
        <ListCard title="Suggestions" icon={Lightbulb} tone="violet" items={analysis.suggestions} />
        <ListCard title="Repeated Questions" icon={RefreshCw} tone="slate" items={analysis.repeated_questions} />
      </div>

      <div className="mt-6 rounded-xl border border-border bg-card p-6">
        <h2 className="mb-2 flex items-center gap-2 font-semibold">
          <Target className="h-4 w-4 text-primary" /> Learning Outcomes
        </h2>
        <div className="flex items-center gap-2 text-sm">
          {analysis.learning_outcomes_covered ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          )}
          <span className="font-medium">
            {analysis.learning_outcomes_covered ? "Covered" : "Partially covered"}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {analysis.learning_outcomes_comment ?? "-"}
        </p>
      </div>
    </div>
  );
}

const toneClasses = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  red: "bg-red-50 text-red-700 border-red-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  slate: "bg-slate-50 text-slate-700 border-slate-200",
} as const;

function ListCard({
  title,
  icon: Icon,
  tone,
  items,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: keyof typeof toneClasses;
  items?: string[];
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center gap-2">
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${toneClasses[tone]}`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="font-semibold">{title}</h3>
      </div>
      {items && items.length > 0 ? (
        <ul className="space-y-1.5 text-sm">
          {items.map((it, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">None reported.</p>
      )}
    </div>
  );
}
