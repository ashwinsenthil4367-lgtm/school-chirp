import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Loader2, Save, Calendar as CalIcon, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_admin/admin/attendance/")({
  component: MarkAttendance,
});

type Status = "present" | "absent" | "leave";

function MarkAttendance() {
  const qc = useQueryClient();
  const today = format(new Date(), "yyyy-MM-dd");
  const [date, setDate] = useState(today);
  const [grade, setGrade] = useState<number | "">("");
  const [sectionId, setSectionId] = useState<string>("");
  const [drafts, setDrafts] = useState<Record<string, Status>>({});
  const [saving, setSaving] = useState(false);

  const { data: sections = [] } = useQuery({
    queryKey: ["sections"],
    queryFn: async () => {
      const { data, error } = await supabase.from("sections").select("id,name,grade").order("grade").order("name");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const filteredSections = useMemo(
    () => (grade === "" ? [] : sections.filter((s) => s.grade === grade)),
    [sections, grade],
  );

  const grades = useMemo(() => Array.from(new Set(sections.map((s) => s.grade))).sort((a, b) => a - b), [sections]);

  const { data: students = [], isFetching } = useQuery({
    queryKey: ["students-for-class", grade, sectionId],
    enabled: grade !== "" && !!sectionId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, roll_no, admission_no, full_name")
        .eq("grade", grade as number)
        .eq("section_id", sectionId)
        .order("roll_no");
      if (error) throw error;
      return data ?? [];
    },
  });

  const studentIds = useMemo(() => students.map((s) => s.id), [students]);

  const { data: existing = [] } = useQuery({
    queryKey: ["attendance-existing", date, sectionId, studentIds.length],
    enabled: studentIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("attendance")
        .select("student_id, status")
        .eq("attendance_date", date)
        .in("student_id", studentIds);
      if (error) throw error;
      return data ?? [];
    },
  });

  const existingMap = useMemo(() => {
    const m: Record<string, Status> = {};
    for (const r of existing) m[r.student_id] = r.status as Status;
    return m;
  }, [existing]);

  const setStatus = (sid: string, status: Status) => setDrafts((d) => ({ ...d, [sid]: status }));
  const markAll = (status: Status) => {
    const next: Record<string, Status> = {};
    for (const s of students) next[s.id] = status;
    setDrafts(next);
  };

  const save = async () => {
    if (students.length === 0) return;
    const rows = students.map((s) => ({
      student_id: s.id,
      attendance_date: date,
      status: drafts[s.id] ?? existingMap[s.id] ?? "present",
    }));
    setSaving(true);
    const { error } = await supabase.from("attendance").upsert(rows, {
      onConflict: "student_id,attendance_date",
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Saved attendance for ${rows.length} students`);
    setDrafts({});
    qc.invalidateQueries({ queryKey: ["attendance-existing"] });
  };

  const isPastDate = date < today;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-4">
        <div>
          <Label>Date</Label>
          <div className="relative">
            <CalIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="pl-9" />
          </div>
        </div>
        <div>
          <Label>Grade</Label>
          <select
            value={grade}
            onChange={(e) => { setGrade(e.target.value === "" ? "" : Number(e.target.value)); setSectionId(""); }}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">Select grade</option>
            {grades.map((g) => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        </div>
        <div>
          <Label>Section</Label>
          <select
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            disabled={grade === ""}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
          >
            <option value="">Select section</option>
            {filteredSections.map((s) => <option key={s.id} value={s.id}>Section {s.name}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button variant="outline" className="flex-1" onClick={() => markAll("present")} disabled={students.length === 0}>All Present</Button>
          <Button variant="outline" className="flex-1" onClick={() => markAll("absent")} disabled={students.length === 0}>All Absent</Button>
        </div>
      </div>

      {isPastDate && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4" />
          <span>Editing a past date. Only admins should correct historical attendance.</span>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card">
        {!sectionId ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Select a grade and section to begin.</div>
        ) : isFetching ? (
          <div className="flex items-center justify-center p-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : students.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">No students in this section.</div>
        ) : (
          <>
            <div className="hidden grid-cols-12 gap-2 border-b border-border px-4 py-2 text-xs font-medium uppercase text-muted-foreground md:grid">
              <div className="col-span-1">Roll</div>
              <div className="col-span-3">Adm. No</div>
              <div className="col-span-4">Name</div>
              <div className="col-span-4">Status</div>
            </div>
            <div className="divide-y divide-border">
              {students.map((s) => {
                const status = drafts[s.id] ?? existingMap[s.id] ?? "present";
                return (
                  <div key={s.id} className="grid grid-cols-1 gap-2 px-4 py-3 md:grid-cols-12 md:items-center">
                    <div className="col-span-1 text-sm font-medium">{s.roll_no}</div>
                    <div className="col-span-3 text-xs text-muted-foreground md:text-sm">{s.admission_no}</div>
                    <div className="col-span-4 text-sm">{s.full_name}</div>
                    <div className="col-span-4 flex gap-1.5">
                      {(["present", "absent", "leave"] as Status[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatus(s.id, st)}
                          className={`min-h-9 flex-1 rounded-md border px-2 py-1.5 text-xs font-medium capitalize transition-colors ${
                            status === st
                              ? st === "present"
                                ? "border-green-600 bg-green-600 text-white"
                                : st === "absent"
                                  ? "border-red-600 bg-red-600 text-white"
                                  : "border-amber-500 bg-amber-500 text-white"
                              : "border-border bg-background hover:bg-accent"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border p-4">
              <div className="text-xs text-muted-foreground">{students.length} students · {Object.keys(existingMap).length} already marked</div>
              <Button onClick={save} disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Attendance
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
