import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  History,
  Loader2,
  PencilLine,
  RotateCcw,
  Save,
  XCircle,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeader, Panel } from "@/components/common";
import EditRecordDialog from "@/components/EditRecordDialog";
import { useAuth } from "@/context/AuthContext";
import { apiGet, apiPost, errorMessage } from "@/lib/api";
import { ROLE_HOME, STATUSES, STATUS_META, fmtDate, fmtDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BulkResult, Course, RosterItem, RosterResponse, Session, Status } from "@/lib/types";

type Draft = Record<string, Status | null>;

function RosterEditor({ data, courseId }: { data: RosterResponse; courseId: string }) {
  const qc = useQueryClient();
  const saved: Draft = Object.fromEntries(data.roster.map((r) => [r.student._id, r.status]));
  const [draft, setDraft] = useState<Draft>(saved);
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState<RosterItem | null>(null);

  const values = Object.values(draft);
  const counts = {
    present: values.filter((v) => v === "present").length,
    late: values.filter((v) => v === "late").length,
    absent: values.filter((v) => v === "absent").length,
    unmarked: values.filter((v) => v === null).length,
  };
  const changed = data.roster.filter((r) => r.status !== null && draft[r.student._id] !== r.status).length;
  const marked = values.length - counts.unmarked;
  const rate = marked ? Math.round(((counts.present + counts.late) / marked) * 100) : 0;
  const dirty = data.roster.some((r) => draft[r.student._id] !== r.status);

  const setAll = (s: Status | null) => setDraft(Object.fromEntries(data.roster.map((r) => [r.student._id, s])));

  const mutation = useMutation({
    mutationFn: () =>
      apiPost<BulkResult>(`/attendance/course/${courseId}`, {
        date: data.date,
        reason: reason || undefined,
        records: Object.entries(draft)
          .filter(([, s]) => s !== null)
          .map(([studentId, status]) => ({ studentId, status })),
      }),
    onSuccess: (r) => {
      toast.success(`Attendance saved for ${fmtDate(r.date)}`, {
        description: `${r.created} new · ${r.updated} updated · ${r.unchanged} unchanged`,
      });
      for (const key of ["roster", "sessions", "audit", "reports", "overview"]) void qc.invalidateQueries({ queryKey: [key] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  if (data.roster.length === 0) {
    return <EmptyState icon={XCircle} title="No students enrolled" description="Ask an admin to enrol students in this course." testId="roster-empty" />;
  }

  return (
    <>
      {/* Bulk action bar */}
      <div className="sticky top-16 z-30 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 p-3 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90">
        <Button size="sm" onClick={() => setAll("present")} aria-label="Mark all students present" data-testid="mark-all-present-btn">
          <CheckCheck className="size-4" /> Mark all present
        </Button>
        <Button size="sm" variant="outline" onClick={() => setAll("absent")} data-testid="mark-all-absent-btn">
          Mark all absent
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDraft(saved)} disabled={!dirty} data-testid="reset-draft-btn">
          <RotateCcw className="size-4" /> Reset
        </Button>

        <div className="mx-2 hidden h-6 w-px bg-slate-200 sm:block" />
        <div className="flex items-center gap-3 font-mono text-xs" data-testid="roster-live-counts">
          <span className="text-green-700">P {counts.present}</span>
          <span className="text-amber-600">L {counts.late}</span>
          <span className="text-red-600">A {counts.absent}</span>
          {counts.unmarked > 0 && <span className="text-slate-400">— {counts.unmarked} unmarked</span>}
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-700" data-testid="roster-present-rate">{rate}% present</span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {data.isMarked && changed > 0 && (
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for changes (audit)"
              className="h-8 w-56"
              data-testid="bulk-reason-input"
            />
          )}
          <Button
            size="sm"
            onClick={() => mutation.mutate()}
            disabled={counts.unmarked > 0 || !dirty || mutation.isPending}
            data-testid="save-attendance-btn"
          >
            {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {data.isMarked ? "Update attendance" : "Save attendance"}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 border-b border-slate-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:grid-cols-[3.5rem_1fr_9rem_auto] dark:border-slate-800">
          <span>#</span>
          <span>Student</span>
          <span className="hidden sm:block">Roll no.</span>
          <span className="text-right">Status</span>
        </div>
        <ul>
          {data.roster.map((r, i) => {
            const value = draft[r.student._id];
            const isChanged = r.status !== null && value !== r.status;
            return (
              <li
                key={r.student._id}
                className={cn(
                  "grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 border-b border-slate-100 px-5 py-3 transition-colors duration-150 last:border-0 sm:grid-cols-[3.5rem_1fr_9rem_auto] dark:border-slate-800",
                  isChanged && "bg-amber-50/60 dark:bg-amber-950/20"
                )}
                data-testid={`roster-row-${r.student.rollNumber}`}
              >
                <span className="font-mono text-xs text-slate-400">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900 dark:text-slate-100">{r.student.name}</p>
                  <p className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono sm:hidden">{r.student.rollNumber}</span>
                    {r.auditTrail.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-indigo-600" data-testid={`roster-edited-badge-${r.student.rollNumber}`}>
                        <History className="size-3" /> edited ×{r.auditTrail.length}
                      </span>
                    )}
                  </p>
                </div>
                <span className="hidden font-mono text-sm text-slate-600 sm:block">{r.student.rollNumber}</span>
                <div className="flex items-center gap-1.5">
                  <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700" role="radiogroup" aria-label={`Attendance for ${r.student.name}`}>
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={value === s}
                        aria-label={STATUS_META[s].label}
                        onClick={() => setDraft((d) => ({ ...d, [r.student._id]: s }))}
                        className="relative grid size-8 place-items-center rounded-md text-xs font-bold"
                        data-testid={`status-${s}-${r.student.rollNumber}`}
                      >
                        {value === s && (
                          <motion.span
                            layoutId={`pill-${r.student._id}`}
                            className={cn("absolute inset-0 rounded-md", STATUS_META[s].solid)}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                          />
                        )}
                        <span className={cn("relative", value === s ? "text-white" : "text-slate-500")}>{STATUS_META[s].short}</span>
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={!r.recordId}
                    onClick={() => setEditing(r)}
                    aria-label={`Edit saved attendance for ${r.student.name}`}
                    title={r.recordId ? "Edit with reason (audit trail)" : "Save attendance first"}
                    data-testid={`edit-record-btn-${r.student.rollNumber}`}
                  >
                    <PencilLine className="size-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <EditRecordDialog item={editing} date={data.date} onOpenChange={(o) => !o && setEditing(null)} />
    </>
  );
}

export default function MarkAttendance() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [date, setDate] = useState("");

  const courses = useQuery({ queryKey: ["courses"], queryFn: () => apiGet<{ courses: Course[] }>("/courses") });
  const roster = useQuery({
    queryKey: ["roster", courseId, date || "today"],
    queryFn: () => apiGet<RosterResponse>(`/attendance/course/${courseId}${date ? `?date=${date}` : ""}`),
  });
  const sessions = useQuery({
    queryKey: ["sessions", courseId],
    queryFn: () => apiGet<{ sessions: Session[] }>(`/attendance/course/${courseId}/sessions`),
  });

  const data = roster.isError ? undefined : roster.data;
  const course = data?.course;
  const courseList = courses.data?.courses ?? [];
  const courseLabels = Object.fromEntries(courseList.map((c) => [c._id, `${c.code} · ${c.name}`]));
  const activeDate = date || data?.date || "";

  return (
    <div>
      <Link to={user ? ROLE_HOME[user.role] : "/"} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900" data-testid="back-to-dashboard-link">
        <ChevronLeft className="size-4" /> Back
      </Link>
      <PageHeader
        eyebrow="Daily attendance"
        title={course ? `${course.code} · ${course.name}` : "Mark attendance"}
        description={course ? `${course.className} · minimum ${course.requiredPercentage}% attendance required` : "Select a date and mark each student."}
        actions={
          <>
            {courseList.length > 1 && (
              <Select value={courseId} onValueChange={(v: string) => navigate(`/attendance/${v}`)}>
                <SelectTrigger className="w-60" data-testid="attendance-course-select">
                  <SelectValue>{(v) => courseLabels[v as string] ?? "Course"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {courseList.map((c) => (
                    <SelectItem key={c._id} value={c._id}>{c.code} · {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="date"
                value={activeDate}
                max={data?.today}
                onChange={(e) => setDate(e.target.value)}
                className="w-48 pl-9 font-mono"
                data-testid="attendance-date-input"
              />
            </div>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {data && (
            <p className="mb-3 text-sm text-slate-500" data-testid="attendance-session-state">
              {fmtDay(data.date)} —{" "}
              {data.isMarked ? (
                <span className="font-semibold text-green-700">already marked · changes are audited</span>
              ) : (
                <span className="font-semibold text-indigo-700">not marked yet</span>
              )}
            </p>
          )}
          {roster.isLoading && (
            <div className="grid h-64 place-items-center rounded-2xl border border-slate-200 bg-white" data-testid="roster-loading">
              <Loader2 className="size-6 animate-spin text-indigo-600" />
            </div>
          )}
          {roster.isError && (
            <EmptyState icon={XCircle} title="Could not load roster" description={errorMessage(roster.error)} testId="roster-error" />
          )}
          {data && <RosterEditor key={`${courseId}-${data.date}-${roster.dataUpdatedAt}`} data={data} courseId={courseId} />}
        </div>

        <Panel title="Session history" className="lg:col-span-4 self-start" testId="session-history-panel">
          <ul className="max-h-[32rem] overflow-y-auto p-2">
            {(sessions.data?.sessions ?? []).length === 0 && (
              <li className="p-4 text-sm text-slate-500">No sessions recorded yet.</li>
            )}
            {(sessions.data?.sessions ?? []).map((s) => {
              const pct = Math.round(((s.present + s.late) / s.total) * 100);
              return (
                <li key={s.date}>
                  <button
                    type="button"
                    onClick={() => setDate(s.date)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800",
                      s.date === activeDate && "bg-indigo-50 dark:bg-indigo-950"
                    )}
                    data-testid={`session-item-${s.date}`}
                  >
                    <span>
                      <span className="block text-sm font-medium">{fmtDay(s.date)}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        P{s.present} · L{s.late} · A{s.absent}
                        {s.edits > 0 && <span className="text-indigo-600"> · {s.edits} edit{s.edits > 1 ? "s" : ""}</span>}
                      </span>
                    </span>
                    <span className={cn("font-mono text-sm font-semibold", pct < 75 ? "text-red-600" : "text-slate-700 dark:text-slate-200")}>{pct}%</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-slate-100 p-3 dark:border-slate-800">
            <Link to={`/audit?courseId=${courseId}`} className={buttonVariants({ variant: "outline", size: "sm", className: "w-full" })} data-testid="view-course-audit-link">
              <History className="size-4" /> View audit trail
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
