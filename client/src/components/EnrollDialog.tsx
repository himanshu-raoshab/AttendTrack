import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiGet, apiPost, errorMessage } from "@/lib/api";
import type { CourseDetail, User } from "@/lib/types";

function EnrollForm({ course, onDone }: { course: CourseDetail; onDone: () => void }) {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const students = useQuery({
    queryKey: ["users", "student", ""],
    queryFn: () => apiGet<{ users: User[] }>("/users?role=student"),
  });

  const enrolled = useMemo(() => new Set(course.students.map((s) => s._id)), [course.students]);
  const available = (students.data?.users ?? []).filter(
    (s) =>
      !enrolled.has(s._id) &&
      (!q || `${s.name} ${s.email} ${s.rollNumber ?? ""}`.toLowerCase().includes(q.toLowerCase()))
  );

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const mutation = useMutation({
    mutationFn: () => apiPost<{ added: number }>(`/courses/${course._id}/enroll`, { studentIds: [...selected] }),
    onSuccess: ({ added }) => {
      toast.success(`${added} student(s) enrolled in ${course.code}`);
      void qc.invalidateQueries({ queryKey: ["course", course._id] });
      void qc.invalidateQueries({ queryKey: ["courses"] });
      onDone();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or roll no." className="pl-9" data-testid="enroll-search-input" />
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span data-testid="enroll-available-count">{available.length} available</span>
        <button
          type="button"
          className="font-semibold text-indigo-700 hover:underline"
          onClick={() => setSelected(new Set(available.map((s) => s._id)))}
          data-testid="enroll-select-all-button"
        >
          Select all shown
        </button>
      </div>
      <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-800">
        {students.isLoading && <p className="p-3 text-sm text-slate-500">Loading students…</p>}
        {!students.isLoading && available.length === 0 && (
          <p className="p-3 text-sm text-slate-500" data-testid="enroll-empty">Every matching student is already enrolled.</p>
        )}
        {available.map((s) => (
          <label
            key={s._id}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800"
            data-testid={`enroll-row-${s.rollNumber}`}
          >
            <Checkbox checked={selected.has(s._id)} onCheckedChange={(c) => toggle(s._id, c === true)} data-testid={`enroll-checkbox-${s.rollNumber}`} />
            <span className="flex-1">
              <span className="block text-sm font-medium">{s.name}</span>
              <span className="block text-xs text-slate-500">{s.email}</span>
            </span>
            <span className="font-mono text-xs text-slate-500">{s.rollNumber}</span>
          </label>
        ))}
      </div>
      <DialogFooter>
        <Button onClick={() => mutation.mutate()} disabled={selected.size === 0 || mutation.isPending} data-testid="enroll-submit-button">
          {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
          Enrol {selected.size || ""} student{selected.size === 1 ? "" : "s"}
        </Button>
      </DialogFooter>
    </div>
  );
}

export default function EnrollDialog({ open, onOpenChange, course }: { open: boolean; onOpenChange: (o: boolean) => void; course: CourseDetail }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Enrol students in {course.code}</DialogTitle>
          <DialogDescription>{course.name} · {course.className}</DialogDescription>
        </DialogHeader>
        {open && <EnrollForm course={course} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
