import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BookOpen, CheckCircle2, Clock, History, ShieldAlert, XCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Panel, PercentRing, StatusPill } from "@/components/common";
import { useAuth } from "@/context/AuthContext";
import { apiGet } from "@/lib/api";
import { TONE_TEXT, fmtDate, pctTone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MyRecord, MyReport, SubjectStat } from "@/lib/types";

function SubjectCard({ s, index }: { s: SubjectStat; index: number }) {
  const tone = pctTone(s.percentage, s.requiredPercentage);
  return (
    <article
      className={cn(
        "rounded-2xl border bg-white p-5 shadow-xs transition-transform duration-200 ease-out animate-rise hover:-translate-y-0.5 dark:bg-slate-900",
        s.isShortage ? "border-red-200 dark:border-red-900" : "border-slate-200/80 dark:border-slate-800"
      )}
      style={{ animationDelay: `${index * 60}ms` }}
      data-testid={`subject-card-${s.courseCode}`}
    >
      <div className="flex items-start gap-4">
        <PercentRing value={s.percentage} required={s.requiredPercentage} testId={`subject-ring-${s.courseCode}`} />
        <div className="min-w-0 flex-1">
          <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300">{s.courseCode}</span>
          <h3 className="truncate text-lg font-semibold">{s.courseName}</h3>
          <p className="text-xs text-slate-500">{s.teacherName ?? "—"} · {s.className}</p>
          <p className="mt-2 font-mono text-sm text-slate-600 dark:text-slate-300" data-testid={`subject-count-${s.courseCode}`}>
            {s.attended}/{s.total} classes · min {s.requiredPercentage}%
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-green-50 py-1.5 dark:bg-green-950/40"><p className="font-mono text-sm font-semibold text-green-700">{s.present}</p><p className="text-[10px] uppercase tracking-wider text-green-700/80">Present</p></div>
        <div className="rounded-lg bg-amber-50 py-1.5 dark:bg-amber-950/40"><p className="font-mono text-sm font-semibold text-amber-700">{s.late}</p><p className="text-[10px] uppercase tracking-wider text-amber-700/80">Late</p></div>
        <div className="rounded-lg bg-red-50 py-1.5 dark:bg-red-950/40"><p className="font-mono text-sm font-semibold text-red-700">{s.absent}</p><p className="text-[10px] uppercase tracking-wider text-red-700/80">Absent</p></div>
      </div>
      {s.isShortage ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200" data-testid={`shortage-badge-${s.courseCode.toLowerCase()}`}>
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>Shortage.</strong>{" "}
            {s.classesNeeded != null ? `Attend the next ${s.classesNeeded} class${s.classesNeeded === 1 ? "" : "es"} in a row to reach ${s.requiredPercentage}%.` : "Requirement cannot be reached."}
          </span>
        </p>
      ) : (
        <p className={cn("mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800", TONE_TEXT[tone])} data-testid={`safe-badge-${s.courseCode.toLowerCase()}`}>
          <CheckCircle2 className="size-4 shrink-0" />
          {s.total === 0 ? "No classes recorded yet." : `On track — you can miss ${s.canMiss} more class${s.canMiss === 1 ? "" : "es"}.`}
        </p>
      )}
    </article>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [courseFilter, setCourseFilter] = useState("all");
  const report = useQuery({ queryKey: ["reports", "me"], queryFn: () => apiGet<MyReport>("/reports/me") });
  const history = useQuery({ queryKey: ["my-attendance"], queryFn: () => apiGet<{ records: MyRecord[] }>("/attendance/me") });

  const r = report.isError ? undefined : report.data;
  const subjects = r?.subjects ?? [];
  const shortages = subjects.filter((s) => s.isShortage);
  const records = (history.isError ? [] : history.data?.records ?? []).filter((x) => courseFilter === "all" || x.course._id === courseFilter);
  const courseLabels: Record<string, string> = { all: "All subjects", ...Object.fromEntries(subjects.map((s) => [s.courseId, s.courseCode])) };

  return (
    <div>
      <PageHeader
        eyebrow={`Student · ${user?.rollNumber ?? ""}`}
        title="My attendance"
        description="Your attendance percentage per subject, updated as soon as your teacher marks a class."
        actions={
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-right dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overall</p>
            <p className="font-heading text-3xl font-semibold" data-testid="student-overall-percentage">
              {r?.overallPercentage != null ? `${r.overallPercentage}%` : "—"}
            </p>
          </div>
        }
      />

      {shortages.length > 0 && (
        <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900 animate-rise sm:flex-row sm:items-center dark:border-red-900 dark:bg-red-950 dark:text-red-100" data-testid="student-shortage-alert">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-600 text-white animate-pulse-ring">
            <ShieldAlert className="size-5" />
          </span>
          <div>
            <p className="font-heading text-lg font-semibold">Attendance shortage in {shortages.length} subject{shortages.length > 1 ? "s" : ""}</p>
            <p className="text-sm text-red-800 dark:text-red-200">
              {shortages.map((s) => `${s.courseCode} (${s.percentage}% of ${s.requiredPercentage}% required)`).join(" · ")}. You may be barred from exams if this is not cleared.
            </p>
          </div>
        </div>
      )}

      {report.isLoading && <p className="text-sm text-slate-500">Loading your subjects…</p>}
      {!report.isLoading && subjects.length === 0 && (
        <EmptyState icon={BookOpen} title="Not enrolled in any course yet" description="Your admin will enrol you in your class subjects." testId="student-no-courses" />
      )}
      <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((s, i) => <SubjectCard key={s.courseId} s={s} index={i} />)}
      </div>

      <Panel
        title={<span className="flex items-center gap-2"><History className="size-4" /> Attendance history</span>}
        action={
          <Select value={courseFilter} onValueChange={(v: string) => setCourseFilter(v)}>
            <SelectTrigger size="sm" className="w-40" data-testid="history-course-filter">
              <SelectValue>{(v) => courseLabels[v as string] ?? "All subjects"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subjects</SelectItem>
              {subjects.map((s) => <SelectItem key={s.courseId} value={s.courseId}>{s.courseCode}</SelectItem>)}
            </SelectContent>
          </Select>
        }
        testId="student-history-panel"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Date</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Note</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 && (
              <TableRow><TableCell colSpan={4} className="py-8 text-center text-slate-500">No records yet.</TableCell></TableRow>
            )}
            {records.slice(0, 60).map((x) => (
              <TableRow key={x._id} data-testid={`history-row-${x._id}`}>
                <TableCell className="pl-5 font-mono text-sm">{fmtDate(x.date)}</TableCell>
                <TableCell><span className="font-mono text-xs text-indigo-700">{x.course.code}</span> <span className="text-sm">{x.course.name}</span></TableCell>
                <TableCell><StatusPill status={x.status} /></TableCell>
                <TableCell className="pr-5 text-right text-xs text-slate-500">
                  {x.edited ? <span className="inline-flex items-center gap-1 text-indigo-600"><Clock className="size-3" /> corrected</span> : x.status === "absent" ? <XCircle className="ml-auto size-4 text-red-300" /> : ""}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}
