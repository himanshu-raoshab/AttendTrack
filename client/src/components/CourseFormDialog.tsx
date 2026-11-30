import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiPost, apiPut, errorMessage } from "@/lib/api";
import type { Course, CourseDetail, User } from "@/lib/types";

type CourseLike = Course | CourseDetail;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teachers: User[];
  initial?: CourseLike;
}

function CourseForm({ teachers, initial, onDone }: { teachers: User[]; initial?: CourseLike; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    code: initial?.code ?? "",
    name: initial?.name ?? "",
    className: initial?.className ?? "",
    semester: initial?.semester ? String(initial.semester) : "",
    description: initial?.description ?? "",
    teacher: initial?.teacher._id ?? "",
    requiredPercentage: String(initial?.requiredPercentage ?? 75),
  });
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const teacherNames = Object.fromEntries(teachers.map((t) => [t._id, t.name]));

  const mutation = useMutation({
    mutationFn: () => {
      const body = {
        ...form,
        semester: form.semester ? Number(form.semester) : undefined,
        requiredPercentage: Number(form.requiredPercentage),
      };
      return initial
        ? apiPut<{ course: Course }>(`/courses/${initial._id}`, body)
        : apiPost<{ course: Course }>("/courses", body);
    },
    onSuccess: ({ course }) => {
      toast.success(initial ? `${course.code} updated` : `${course.code} created`);
      void qc.invalidateQueries({ queryKey: ["courses"] });
      void qc.invalidateQueries({ queryKey: ["course", course._id] });
      void qc.invalidateQueries({ queryKey: ["overview"] });
      void qc.invalidateQueries({ queryKey: ["reports"] });
      onDone();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.teacher) return toast.error("Assign a teacher");
    mutation.mutate();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" data-testid="course-form">
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="c-code">Code</Label>
          <Input id="c-code" required value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="CS104" className="font-mono" data-testid="course-code-input" />
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="c-name">Name</Label>
          <Input id="c-name" required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Computer Networks" data-testid="course-name-input" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="c-class">Class / section</Label>
          <Input id="c-class" required value={form.className} onChange={(e) => set("className", e.target.value)} placeholder="CSE-3A" data-testid="course-class-input" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="c-sem">Semester</Label>
          <Input id="c-sem" type="number" min={1} max={12} value={form.semester} onChange={(e) => set("semester", e.target.value)} data-testid="course-semester-input" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="c-req">Required %</Label>
          <Input id="c-req" type="number" min={1} max={100} required value={form.requiredPercentage} onChange={(e) => set("requiredPercentage", e.target.value)} data-testid="course-required-input" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Teacher</Label>
        <Select value={form.teacher} onValueChange={(v: string) => set("teacher", v)}>
          <SelectTrigger className="w-full" data-testid="course-teacher-select">
            <SelectValue>{(v) => (v ? teacherNames[v as string] ?? "Select a teacher" : "Select a teacher")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {teachers.map((t) => (
              <SelectItem key={t._id} value={t._id} data-testid={`course-teacher-option-${t._id}`}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="c-desc">Description</Label>
        <Textarea id="c-desc" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} data-testid="course-description-input" />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={mutation.isPending} data-testid="course-form-submit-button">
          {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
          {initial ? "Save changes" : "Create course"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function CourseFormDialog({ open, onOpenChange, teachers, initial }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? `Edit ${initial.code}` : "New course"}</DialogTitle>
          <DialogDescription>Courses belong to a class/section and are taught by one teacher.</DialogDescription>
        </DialogHeader>
        {open && <CourseForm key={initial?._id ?? "new"} teachers={teachers} initial={initial} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
