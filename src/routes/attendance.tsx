import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { format } from "date-fns";
import { Loader2, Search, GraduationCap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicHeader } from "@/components/PublicHeader";

export const Route = createFileRoute("/attendance")({
  component: StudentAttendance,
  head: () => ({
    meta: [
      { title: "My Attendance | School Notice Board" },
      { name: "description", content: "Students and parents can look up attendance records securely using admission number and date of birth." },
    ],
  }),
});

type Row = {
  student_id: string;
  full_name: string;
  grade: number;
  section_name: string | null;
  attendance_date: string;
  status: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  leave_days: number;
  attendance_percentage: number;
};

function StudentAttendance() {
  const [admissionNo, setAdmissionNo] = useState("");
  const [dob, setDob] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admissionNo.trim() || !dob) return;
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.rpc("get_student_attendance", {
      _admission_no: admissionNo.trim(),
      _dob: dob,
    });
    setLoading(false);
    if (error) { setError(error.message); return; }
    setRows((data ?? []) as Row[]);
    if (!data || data.length === 0) setError("No matching record found. Check admission number and date of birth.");
  };

  const summary = rows && rows[0];
  const pct = summary ? Number(summary.attendance_percentage) : 0;
  const tone = pct >= 75 ? "text-green-600" : pct >= 60 ? "text-amber-600" : "text-red-600";

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">My Attendance</h1>
          <p className="mt-1 text-sm text-muted-foreground">Enter admission number and date of birth to view attendance.</p>
        </div>

        <form onSubmit={submit} className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-3">
          <div>
            <Label>Admission No.</Label>
            <Input value={admissionNo} onChange={(e) => setAdmissionNo(e.target.value)} placeholder="e.g. ADM2024001" required />
          </div>
          <div>
            <Label>Date of Birth</Label>
            <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} required />
          </div>
          <div className="flex items-end">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              View Attendance
            </Button>
          </div>
        </form>

        {error && <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>}

        {summary && (
          <div className="mt-6 space-y-5">
            <div className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-lg font-semibold">{summary.full_name}</div>
                  <div className="text-sm text-muted-foreground">Grade {summary.grade}{summary.section_name ? ` · Section ${summary.section_name}` : ""}</div>
                </div>
                <div className="text-right">
                  <div className={`text-3xl font-bold ${tone}`}>{pct}%</div>
                  <div className="text-xs text-muted-foreground">Attendance</div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-3 text-center">
                <Stat label="Total" value={summary.total_days} />
                <Stat label="Present" value={summary.present_days} tone="green" />
                <Stat label="Absent" value={summary.absent_days} tone="red" />
                <Stat label="Leave" value={summary.leave_days} tone="amber" />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-4 py-2 text-sm font-medium">Recent records</div>
              <div className="max-h-[400px] overflow-y-auto divide-y divide-border">
                {rows!.map((r, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-2 text-sm">
                    <span>{format(new Date(r.attendance_date), "PPP")}</span>
                    <span className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${r.status === "present" ? "bg-green-100 text-green-700" : r.status === "absent" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "green" | "amber" | "red" }) {
  const color = tone === "green" ? "text-green-600" : tone === "amber" ? "text-amber-600" : tone === "red" ? "text-red-600" : "text-foreground";
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <div className={`text-xl font-semibold ${color}`}>{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
