import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowUpRight, BookOpen, CalendarCheck, ClipboardCheck, Percent, ShieldAlert, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, StatCard } from "@/components/common";
import { useAuth } from "@/context/AuthContext";
import { apiGet } from "@/lib/api";
import { TONE_TEXT, pctTone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Course, Overview, PercentageRow } from "@/lib/types";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const overview = useQuery({ queryKey: ["overview"], queryFn: () => apiGet<Overview>("/reports/overview") });
  const courses = useQuery({ queryKey: ["courses"], queryFn: () => apiGet<{ courses: Course[] }>("/courses") });
  const shortage = useQuery({
    queryKey: ["reports", "shortage", "all", "default"],
    queryFn: () => apiGet<{ rows: PercentageRow[] }>("/reports/shortage"),
  });

  const o = overview.isError ? undefined : overview.data;
  const courseList = courses.isError ? [] : courses.data?.courses ?? [];
  const shortRows = shortage.isError ? [] : shortage.data?.rows ?? [];

  return (
    <div>
      <PageHeader
        eyebrow="Faculty dashboard"
        title={`Good day, ${user?.name.split(" ").slice(-1)[0] ?? ""}`}
        description="Pick a class to mark today's attendance, or review students at risk of shortage."
      />

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="My courses" value={o?.courses ?? "—"} icon={BookOpen} testId="stat-courses" />
        <StatCard label="Students" value={o?.students ?? "—"} icon={Users} testId="stat-students" />
        <StatCard label="Average attendance" value={o?.averagePercentage != null ? `${o.averagePercentage}%` : "—"} icon={Percent} tone="ok" testId="stat-average" />
        <StatCard label="Shortage cases" value={o?.shortageCount ?? "—"} icon={ShieldAlert} tone={o?.shortageCount ? "danger" : "ok"} testId="stat-shortage" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="mb-4 text-lg font-semibold">Assigned courses</h2>
          {courseList.length === 0 && !courses.isLoading && (
            <EmptyState icon={BookOpen} title="No courses assigned" description="An admin assigns courses to teachers." testId="teacher-no-courses" />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {courseList.map((c, i) => (
              <article
                key={c._id}
                className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-transform duration-200 ease-out animate-rise hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                style={{ animationDelay: `${i * 60}ms` }}
                data-testid={`teacher-course-card-${c.code}`}
              >
                <div className="flex items-start justify-between">
                  <span className="rounded-lg bg-indigo-50 px-2 py-1 font-mono text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{c.code}</span>
                  <span className="text-xs text-slate-500">{c.className}{c.semester ? ` · Sem ${c.semester}` : ""}</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold">{c.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{c.description}</p>
                <div className="mt-4 flex items-center gap-4 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5"><Users className="size-4" /> {c.students.length}</span>
                  <span className="flex items-center gap-1.5"><CalendarCheck className="size-4" /> min {c.requiredPercentage}%</span>
                </div>
                <Link to={`/attendance/${c._id}`} className={buttonVariants({ className: "mt-5 w-full" })} data-testid={`mark-attendance-link-${c.code}`}>
                  <ClipboardCheck className="size-4" /> Mark attendance
                </Link>
              </article>
            ))}
          </div>
        </div>

        <Panel
          className="lg:col-span-4 self-start"
          title={<span className="flex items-center gap-2"><AlertTriangle className="size-4 text-red-600" /> At risk</span>}
          action={<Link to="/shortage" className="text-sm font-semibold text-indigo-700 hover:underline" data-testid="view-shortage-link">View all</Link>}
          testId="teacher-at-risk-panel"
        >
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {shortRows.length === 0 && <li className="p-5 text-sm text-slate-500">No students below the requirement.</li>}
            {shortRows.slice(0, 7).map((r) => (
              <li key={`${r.studentId}-${r.courseId}`} className="flex items-center justify-between gap-3 px-5 py-3" data-testid={`at-risk-row-${r.rollNumber}-${r.courseCode}`}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.studentName}</p>
                  <p className="font-mono text-[11px] text-slate-500">{r.rollNumber} · {r.courseCode}</p>
                </div>
                <div className="text-right">
                  <p className={cn("font-mono text-sm font-semibold", TONE_TEXT[pctTone(r.percentage, r.requiredPercentage)])}>{r.percentage}%</p>
                  <p className="text-[11px] text-slate-500">needs {r.classesNeeded ?? "—"}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-100 p-3 dark:border-slate-800">
            <Link to="/audit" className={buttonVariants({ variant: "ghost", size: "sm", className: "w-full" })} data-testid="teacher-audit-link">
              Audit trail <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
