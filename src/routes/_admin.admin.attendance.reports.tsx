import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import { Loader2, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_admin/admin/attendance/reports")({
  component: AttendanceReports,
});

function AttendanceReports() {
  const today = format(new Date(), "yyyy-MM-dd");
  const monthAgo = format(subDays(new Date(), 30), "yyyy-MM-dd");
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);
  const [grade, setGrade] = useState<number | "">("");
  const [sectionId, setSectionId] = useState<string>("");

  const { data: sections = [] } = useQuery({
    queryKey: ["sections"],
    queryFn: async () => {
      const { data, error } = await supabase.from("sections").select("id,name,grade").order("grade").order("name");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
  const grades = useMemo(() => Array.from(new Set(sections.map((s) => s.grade))).sort((a, b) => a - b), [sections]);
  const filteredSections = useMemo(() => (grade === "" ? [] : sections.filter((s) => s.grade === grade)), [sections, grade]);

  const { data: rows = [], isFetching } = useQuery({
    queryKey: ["attendance-report", grade, sectionId, from, to],
    enabled: grade !== "",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_class_attendance_summary", {
        _grade: grade as number,
        _section_id: (sectionId || null) as unknown as string,
        _from: from,
        _to: to,
      });
      if (error) throw error;
      return data ?? [];
    },
  });

  const totals = useMemo(() => {
    const t = { present: 0, absent: 0, leave: 0, days: 0 };
    for (const r of rows) {
      t.present += r.present_days ?? 0;
      t.absent += r.absent_days ?? 0;
      t.leave += r.leave_days ?? 0;
      t.days += r.total_days ?? 0;
    }
    return t;
  }, [rows]);

  const avgPct = totals.days > 0 ? Math.round((totals.present / totals.days) * 1000) / 10 : 0;

  const downloadCsv = () => {
    const header = "Roll No,Admission No,Name,Total,Present,Absent,Leave,Attendance %";
    const body = rows.map((r) => [r.roll_no, r.admission_no, JSON.stringify(r.full_name), r.total_days, r.present_days, r.absent_days, r.leave_days, r.attendance_percentage].join(",")).join("\n");
    const blob = new Blob([header + "\n" + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_grade${grade}_${from}_to_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-5">
        <div>
          <Label>From</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <Label>To</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div>
          <Label>Grade</Label>
          <select value={grade} onChange={(e) => { setGrade(e.target.value === "" ? "" : Number(e.target.value)); setSectionId(""); }} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="">Select grade</option>
            {grades.map((g) => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        </div>
        <div>
          <Label>Section</Label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} disabled={grade === ""} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50">
            <option value="">All sections</option>
            {filteredSections.map((s) => <option key={s.id} value={s.id}>Section {s.name}</option>)}
          </select>
        </div>
        <div className="flex items-end">
          <Button variant="outline" onClick={downloadCsv} disabled={rows.length === 0} className="w-full">
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      {grade !== "" && (
        <div className="grid gap-3 md:grid-cols-4">
          <StatCard label="Students" value={rows.length.toString()} />
          <StatCard label="Total attendance-days" value={totals.days.toString()} />
          <StatCard label="Present" value={totals.present.toString()} tone="green" />
          <StatCard label="Class average" value={`${avgPct}%`} tone={avgPct >= 75 ? "green" : avgPct >= 60 ? "amber" : "red"} />
        </div>
      )}

      <div className="rounded-lg border border-border bg-card">
        {grade === "" ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Select a grade to view the report.</div>
        ) : isFetching ? (
          <div className="flex items-center justify-center p-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">No students found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 text-left">Roll</th>
                  <th className="px-4 py-2 text-left">Adm. No</th>
                  <th className="px-4 py-2 text-left">Name</th>
                  <th className="px-4 py-2 text-right">Total</th>
                  <th className="px-4 py-2 text-right">Present</th>
                  <th className="px-4 py-2 text-right">Absent</th>
                  <th className="px-4 py-2 text-right">Leave</th>
                  <th className="px-4 py-2 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => {
                  const pct = Number(r.attendance_percentage) || 0;
                  const tone = pct >= 75 ? "text-green-600" : pct >= 60 ? "text-amber-600" : "text-red-600";
                  return (
                    <tr key={r.student_id}>
                      <td className="px-4 py-2">{r.roll_no}</td>
                      <td className="px-4 py-2 text-muted-foreground">{r.admission_no}</td>
                      <td className="px-4 py-2">{r.full_name}</td>
                      <td className="px-4 py-2 text-right">{r.total_days}</td>
                      <td className="px-4 py-2 text-right">{r.present_days}</td>
                      <td className="px-4 py-2 text-right">{r.absent_days}</td>
                      <td className="px-4 py-2 text-right">{r.leave_days}</td>
                      <td className={`px-4 py-2 text-right font-semibold ${tone}`}>{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, tone }: { label: string; value: string; tone?: "green" | "amber" | "red" }) {
  const color = tone === "green" ? "text-green-600" : tone === "amber" ? "text-amber-600" : tone === "red" ? "text-red-600" : "text-foreground";
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${color}`}>{value}</div>
    </div>
  );
}
