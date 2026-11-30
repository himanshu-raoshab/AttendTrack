import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Panel } from "@/components/common";
import { apiGet } from "@/lib/api";
import { TONE_TEXT, downloadCSV, pctTone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Course, PercentageRow } from "@/lib/types";

const THRESHOLDS: Record<string, string> = {
  default: "Course requirement",
  "65": "Below 65%",
  "75": "Below 75%",
  "80": "Below 80%",
  "85": "Below 85%",
  "90": "Below 90%",
};

type Mode = "shortage" | "all";

export default function ShortageReport() {
  const [courseId, setCourseId] = useState("all");
  const [threshold, setThreshold] = useState("default");
  const [mode, setMode] = useState<Mode>("shortage");

  const courses = useQuery({ queryKey: ["courses"], queryFn: () => apiGet<{ courses: Course[] }>("/courses") });
  const qs = new URLSearchParams();
  if (courseId !== "all") qs.set("courseId", courseId);
  if (mode === "shortage" && threshold !== "default") qs.set("threshold", threshold);
  const report = useQuery({
    queryKey: ["reports", mode, courseId, threshold],
    queryFn: () => apiGet<{ rows: PercentageRow[] }>(`/reports/${mode === "shortage" ? "shortage" : "percentage"}?${qs.toString()}`),
  });

  const courseList = courses.data?.courses ?? [];
  const labels: Record<string, string> = { all: "All courses", ...Object.fromEntries(courseList.map((c) => [c._id, `${c.code} · ${c.name}`])) };
  const rows = report.isError ? [] : report.data?.rows ?? [];

  function exportCsv() {
    if (!rows.length) return toast.error("Nothing to export");
    downloadCSV(`attendtrack-${mode}-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Roll number", "Student", "Email", "Course", "Attended", "Total", "Percentage", "Required", "Classes needed"],
      ...rows.map((r) => [r.rollNumber ?? "", r.studentName, r.email, r.courseCode, r.attended, r.total, r.percentage, r.requiredPercentage, r.isShortage ? r.classesNeeded ?? "" : 0]),
    ]);
    toast.success(`Exported ${rows.length} rows`);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Risk analytics"
        title={mode === "shortage" ? "Shortage list" : "Attendance percentages"}
        description="Computed with a MongoDB aggregation over every attendance record — late counts as attended."
        actions={
          <Button variant="outline" onClick={exportCsv} data-testid="export-csv-button">
            <Download className="size-4" /> Export CSV
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(["shortage", "all"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150",
                mode === m ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300"
              )}
              data-testid={`report-mode-${m}`}
            >
              {m === "shortage" ? "Below requirement" : "All students"}
            </button>
          ))}
        </div>
        <Select value={courseId} onValueChange={(v: string) => setCourseId(v)}>
          <SelectTrigger className="w-64" data-testid="shortage-course-filter">
            <SelectValue>{(v) => labels[v as string] ?? "All courses"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All courses</SelectItem>
            {courseList.map((c) => <SelectItem key={c._id} value={c._id}>{c.code} · {c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {mode === "shortage" && (
          <Select value={threshold} onValueChange={(v: string) => setThreshold(v)}>
            <SelectTrigger className="w-52" data-testid="shortage-threshold-filter">
              <SelectValue>{(v) => THRESHOLDS[v as string]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(THRESHOLDS).map(([k, l]) => <SelectItem key={k} value={k} data-testid={`threshold-option-${k}`}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <span className="ml-auto font-mono text-sm text-slate-500" data-testid="report-row-count">{rows.length} rows</span>
      </div>

      {!report.isLoading && rows.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No students found" description="Nobody matches this filter. Great attendance!" testId="report-empty" />
      ) : (
        <Panel testId="report-table-panel">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Student</TableHead>
                <TableHead>Course</TableHead>
                <TableHead className="text-right">Attended</TableHead>
                <TableHead className="w-48">Percentage</TableHead>
                <TableHead className="text-right">Required</TableHead>
                <TableHead className="pr-5 text-right">Recovery</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const tone = pctTone(r.percentage, r.requiredPercentage);
                return (
                  <TableRow key={`${r.studentId}-${r.courseId}`} data-testid={`report-row-${r.rollNumber}-${r.courseCode}`}>
                    <TableCell className="pl-5">
                      <p className="text-sm font-medium">{r.studentName}</p>
                      <p className="font-mono text-[11px] text-slate-500">{r.rollNumber}</p>
                    </TableCell>
                    <TableCell><span className="font-mono text-xs text-indigo-700">{r.courseCode}</span> <span className="text-sm text-slate-600">{r.courseName}</span></TableCell>
                    <TableCell className="text-right font-mono text-sm">{r.attended}/{r.total}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div className={cn("h-full rounded-full", tone === "danger" ? "bg-red-500" : tone === "warn" ? "bg-amber-500" : "bg-green-500")} style={{ width: `${r.percentage}%` }} />
                          <div className="absolute top-0 h-full w-0.5 bg-slate-900 dark:bg-slate-100" style={{ left: `${r.requiredPercentage}%` }} />
                        </div>
                        <span className={cn("w-14 text-right font-mono text-sm font-semibold", TONE_TEXT[tone])} data-testid={`report-pct-${r.rollNumber}-${r.courseCode}`}>{r.percentage}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">{r.requiredPercentage}%</TableCell>
                    <TableCell className="pr-5 text-right text-sm">
                      {r.isShortage ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-600"><ShieldAlert className="size-3.5" /> attend {r.classesNeeded ?? "—"}</span>
                      ) : (
                        <span className="text-slate-500">can miss {r.canMiss}</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Panel>
      )}
    </div>
  );
}
