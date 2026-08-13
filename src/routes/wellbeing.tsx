import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { HeartHandshake, CheckCircle2 } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { submitSupportRequest } from "@/lib/wellbeing.functions";

export const Route = createFileRoute("/wellbeing")({
  head: () => ({
    meta: [
      { title: "Student Wellbeing & Support — School Notice Board" },
      { name: "description", content: "Submit a confidential support request about any concern you are facing at school." },
    ],
  }),
  component: WellbeingPage,
});

const MAX = 1000;

function WellbeingPage() {
  const submit = useServerFn(submitSupportRequest);
  const [form, setForm] = useState({ student_name: "", grade: "", section: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.student_name.trim() || !form.grade.trim() || !form.section.trim() || !form.description.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    setBusy(true);
    try {
      await submit({ data: form });
      setDone(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <section className="mx-auto max-w-2xl px-4 py-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <HeartHandshake className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">Student Wellbeing & Support</h1>
            <p className="text-sm text-muted-foreground">Share any concern — academic, personal, or facility-related. Your message goes directly to the Principal.</p>
          </div>
        </div>

        {done ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
            <h2 className="mt-3 text-lg font-semibold">Request submitted</h2>
            <p className="mt-2 text-sm text-muted-foreground">Thank you for reaching out. The Principal will review your message.</p>
            <div className="mt-6 flex justify-center gap-2">
              <Button variant="outline" onClick={() => { setForm({ student_name: "", grade: "", section: "", description: "" }); setDone(false); }}>
                Submit another
              </Button>
              <Link to="/"><Button>Back to Home</Button></Link>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div>
              <Label htmlFor="student_name">Student Name</Label>
              <Input id="student_name" value={form.student_name} onChange={update("student_name")} maxLength={100} required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="grade">Grade</Label>
                <Input id="grade" value={form.grade} onChange={update("grade")} maxLength={20} placeholder="e.g. 10" required />
              </div>
              <div>
                <Label htmlFor="section">Section</Label>
                <Input id="section" value={form.section} onChange={update("section")} maxLength={20} placeholder="e.g. A" required />
              </div>
            </div>
            <div>
              <Label htmlFor="description">Problem Description</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={update("description")}
                maxLength={MAX}
                rows={8}
                placeholder="Describe your concern in your own words..."
                required
              />
              <div className="mt-1 text-right text-xs text-muted-foreground">{form.description.length}/{MAX}</div>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Submitting..." : "Submit Request"}
            </Button>
            <p className="text-xs text-muted-foreground">Your submission is confidential and reviewed only by the Principal.</p>
          </form>
        )}
      </section>
    </div>
  );
}
