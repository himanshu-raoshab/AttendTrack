import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ClipboardCheck, Pencil, UserMinus, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Panel } from "@/components/common";
import CourseFormDialog from "@/components/CourseFormDialog";
import EnrollDialog from "@/components/EnrollDialog";
import { apiDelete, apiGet, errorMessage } from "@/lib/api";
import { TONE_TEXT, pctTone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CourseDetail, PercentageRow, User } from "@/lib/types";

export default function AdminCourse() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  const course = useQuery({ queryKey: ["course", id], queryFn: () => apiGet<{ course: CourseDetail }>(`/courses/${id}`) });
  const teachers = useQuery({ queryKey: ["users", "teacher", ""], queryFn: () => apiGet<{ users: User[] }>("/users?role=teacher") });
  const pct = useQuery({
    queryKey: ["reports", "percentage", id],
    queryFn: () => apiGet<{ rows: PercentageRow[] }>(`/reports/percentage?courseId=${id}`),
  });

  const unenroll = useMutation({
    mutationFn: (studentId: string) => apiDelete(`/courses/${id}/enroll/${studentId}`),
    onSuccess: () => {
      toast.success("Student removed from course");
      void qc.invalidateQueries({ queryKey: ["course", id] });
      void qc.invalidateQueries({ queryKey: ["courses"] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const c = course.isError ? undefined : course.data?.course;
  const byStudent = new Map((pct.data?.rows ?? []).map((r) => [r.studentId, r]));

  return (
    <div>
      <Link to="/admin" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900" data-testid="back-to-admin-link">
        <ChevronLeft className="size-4" /> All courses
      </Link>
      <PageHeader
        eyebrow={c ? `${c.className}${c.semester ? ` · Semester ${c.semester}` : ""}` : "Course"}
        title={c ? `${c.code} · ${c.name}` : course.isError ? "Course unavailable" : "Loading…"}
        description={c ? `Taught by ${c.teacher?.name ?? "—"} · minimum ${c.requiredPercentage}% attendance` : undefined}
        actions={
          c && (
            <>
              <Button variant="outline" onClick={() => setEditing(true)} data-testid="edit-course-button">
                <Pencil className="size-4" /> Edit course
              </Button>
              <Link to={`/attendance/${c._id}`} className={buttonVariants({ variant: "outline" })} data-testid="course-mark-attendance-link">
                <ClipboardCheck className="size-4" /> Attendance
              </Link>
              <Button onClick={() => setEnrolling(true)} data-testid="open-enroll-button">
                <UserPlus className="size-4" /> Enrol students
              </Button>
            </>
          )
        }
      />

      {c && c.description && <p className="-mt-4 mb-6 max-w-3xl text-sm text-slate-500">{c.description}</p>}

      <Panel title={`Enrolled students (${c?.students.length ?? 0})`} testId="enrolled-students-panel">
        {c && c.students.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Users} title="No students enrolled" description="Use “Enrol students” to add the class roster." testId="enrolled-empty" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Roll no.</TableHead>
                <TableHead>Student</TableHead>
                <TableHead className="text-right">Attended</TableHead>
                <TableHead className="text-right">Percentage</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(c?.students ?? []).map((s) => {
                const row = byStudent.get(s._id);
                return (
                  <TableRow key={s._id} data-testid={`enrolled-row-${s.rollNumber}`}>
                    <TableCell className="pl-5 font-mono text-sm">{s.rollNumber}</TableCell>
                    <TableCell>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">{row ? `${row.attended}/${row.total}` : "—"}</TableCell>
                    <TableCell className={cn("text-right font-mono text-sm font-semibold", row && TONE_TEXT[pctTone(row.percentage, row.requiredPercentage)])}>
                      {row ? `${row.percentage}%` : "—"}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Button variant="ghost" size="sm" onClick={() => unenroll.mutate(s._id)} disabled={unenroll.isPending} data-testid={`unenroll-button-${s.rollNumber}`}>
                        <UserMinus className="size-4 text-red-600" /> Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Panel>

      {c && (
        <>
          <CourseFormDialog open={editing} onOpenChange={setEditing} teachers={teachers.data?.users ?? []} initial={c} />
          <EnrollDialog open={enrolling} onOpenChange={setEnrolling} course={c} />
        </>
      )}
    </div>
  );
}
