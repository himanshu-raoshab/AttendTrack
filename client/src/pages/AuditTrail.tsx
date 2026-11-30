import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, History } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Panel, StatusPill } from "@/components/common";
import { apiGet } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { AuditLogEntry, Course } from "@/lib/types";

export default function AuditTrail() {
  const [params, setParams] = useSearchParams();
  const courseId = params.get("courseId") ?? "all";

  const courses = useQuery({ queryKey: ["courses"], queryFn: () => apiGet<{ courses: Course[] }>("/courses") });
  const audit = useQuery({
    queryKey: ["audit", courseId],
    queryFn: () => apiGet<{ entries: AuditLogEntry[] }>(`/attendance/audit${courseId !== "all" ? `?courseId=${courseId}` : ""}`),
  });

  const courseList = courses.data?.courses ?? [];
  const labels: Record<string, string> = { all: "All courses", ...Object.fromEntries(courseList.map((c) => [c._id, `${c.code} · ${c.name}`])) };
  const entries = audit.isError ? [] : audit.data?.entries ?? [];

  return (
    <div>
      <PageHeader
        eyebrow="Accountability"
        title="Audit trail"
        description="Every change to a saved attendance record — who changed it, when, from what, and why."
        actions={
          <Select value={courseId} onValueChange={(v: string) => setParams(v === "all" ? {} : { courseId: v })}>
            <SelectTrigger className="w-64" data-testid="audit-course-filter">
              <SelectValue>{(v) => labels[v as string] ?? "All courses"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All courses</SelectItem>
              {courseList.map((c) => <SelectItem key={c._id} value={c._id}>{c.code} · {c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        }
      />

      {!audit.isLoading && entries.length === 0 ? (
        <EmptyState icon={History} title="No edits recorded" description="Edits made to saved attendance will appear here." testId="audit-empty" />
      ) : (
        <Panel testId="audit-table-panel">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Changed at</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Class date</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead className="pr-5">By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((e) => (
                <TableRow key={e._id} data-testid={`audit-row-${e._id}`}>
                  <TableCell className="pl-5 font-mono text-xs">{fmtDateTime(e.changedAt)}</TableCell>
                  <TableCell className="font-mono text-xs text-indigo-700">{e.courseCode}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{e.studentName}</p>
                    <p className="font-mono text-[11px] text-slate-500">{e.rollNumber}</p>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{fmtDate(e.date)}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1.5">
                      <StatusPill status={e.previousStatus} /> <ArrowRight className="size-3 text-slate-400" /> <StatusPill status={e.newStatus} />
                    </span>
                  </TableCell>
                  <TableCell className="max-w-xs whitespace-normal text-sm text-slate-600 dark:text-slate-300" data-testid={`audit-reason-${e._id}`}>{e.reason}</TableCell>
                  <TableCell className="pr-5 text-sm">
                    {e.changedByName}
                    {e.changedByRole && <span className="ml-1 text-[11px] uppercase text-slate-400">{e.changedByRole}</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}
    </div>
  );
}
