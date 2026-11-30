import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, ClipboardCheck, GraduationCap, Percent, Plus, Search, Settings2, ShieldAlert, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Panel, StatCard } from "@/components/common";
import ConfirmDialog from "@/components/ConfirmDialog";
import CourseFormDialog from "@/components/CourseFormDialog";
import UserFormDialog from "@/components/UserFormDialog";
import { useAuth } from "@/context/AuthContext";
import { apiDelete, apiGet, apiPatch, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Course, Overview, Role, User } from "@/lib/types";

const ROLE_FILTERS: Record<string, string> = { all: "All roles", admin: "Admins", teacher: "Teachers", student: "Students" };
const ROLE_PILL: Record<Role, string> = {
  admin: "bg-slate-900 text-white",
  teacher: "bg-indigo-100 text-indigo-700",
  student: "bg-emerald-100 text-emerald-700",
};

function CoursesTab() {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const courses = useQuery({ queryKey: ["courses"], queryFn: () => apiGet<{ courses: Course[] }>("/courses") });
  const teachers = useQuery({ queryKey: ["users", "teacher", ""], queryFn: () => apiGet<{ users: User[] }>("/users?role=teacher") });

  const del = useMutation({
    mutationFn: (id: string) => apiDelete<{ message: string }>(`/courses/${id}`),
    onSuccess: (r) => {
      toast.success(r.message);
      setDeleting(null);
      for (const key of ["courses", "overview", "reports"]) void qc.invalidateQueries({ queryKey: [key] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const list = courses.isError ? [] : courses.data?.courses ?? [];

  return (
    <Panel
      title="Course catalogue"
      action={
        <Button size="sm" onClick={() => setCreating(true)} data-testid="new-course-button">
          <Plus className="size-4" /> New course
        </Button>
      }
      testId="admin-courses-panel"
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Code</TableHead>
            <TableHead>Course</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Teacher</TableHead>
            <TableHead className="text-right">Students</TableHead>
            <TableHead className="text-right">Min %</TableHead>
            <TableHead className="pr-5 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.length === 0 && (
            <TableRow><TableCell colSpan={7} className="py-8 text-center text-slate-500">No courses yet.</TableCell></TableRow>
          )}
          {list.map((c) => (
            <TableRow key={c._id} data-testid={`admin-course-row-${c.code}`}>
              <TableCell className="pl-5 font-mono text-sm font-semibold text-indigo-700">{c.code}</TableCell>
              <TableCell className="font-medium">{c.name}</TableCell>
              <TableCell className="text-sm text-slate-600">{c.className}{c.semester ? ` · S${c.semester}` : ""}</TableCell>
              <TableCell className="text-sm">{c.teacher?.name ?? "—"}</TableCell>
              <TableCell className="text-right font-mono text-sm">{c.students.length}</TableCell>
              <TableCell className="text-right font-mono text-sm">{c.requiredPercentage}%</TableCell>
              <TableCell className="pr-5">
                <div className="flex justify-end gap-1">
                  <Link to={`/admin/courses/${c._id}`} className={buttonVariants({ variant: "outline", size: "sm" })} data-testid={`manage-course-link-${c.code}`}>
                    <Settings2 className="size-4" /> Manage
                  </Link>
                  <Link to={`/attendance/${c._id}`} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label={`Mark attendance for ${c.code}`} data-testid={`admin-mark-attendance-link-${c.code}`}>
                    <ClipboardCheck className="size-4" />
                  </Link>
                  <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(c)} aria-label={`Delete ${c.code}`} data-testid={`delete-course-button-${c.code}`}>
                    <Trash2 className="size-4 text-red-600" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <CourseFormDialog open={creating} onOpenChange={setCreating} teachers={teachers.data?.users ?? []} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.code ?? ""}?`}
        description="This permanently deletes the course and all of its attendance records."
        pending={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting._id)}
      />
    </Panel>
  );
}

function UsersTab() {
  const qc = useQueryClient();
  const { user: me } = useAuth();
  const [role, setRole] = useState("all");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);

  const params = new URLSearchParams();
  if (role !== "all") params.set("role", role);
  if (q.trim()) params.set("q", q.trim());
  const users = useQuery({
    queryKey: ["users", role, q.trim()],
    queryFn: () => apiGet<{ users: User[] }>(`/users?${params.toString()}`),
  });

  const invalidate = () => {
    for (const key of ["users", "overview", "courses", "reports"]) void qc.invalidateQueries({ queryKey: [key] });
  };
  const toggle = useMutation({
    mutationFn: (u: User) => apiPatch<{ user: User }>(`/users/${u._id}`, { isActive: !u.isActive }),
    onSuccess: ({ user }) => {
      toast.success(`${user.name} ${user.isActive ? "activated" : "deactivated"}`);
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const del = useMutation({
    mutationFn: (id: string) => apiDelete(`/users/${id}`),
    onSuccess: () => {
      toast.success("User deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const list = users.isError ? [] : users.data?.users ?? [];

  return (
    <Panel
      title="Users"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-8 w-44 pl-8" data-testid="user-search-input" />
          </div>
          <Select value={role} onValueChange={(v: string) => setRole(v)}>
            <SelectTrigger size="sm" className="w-32" data-testid="user-role-filter">
              <SelectValue>{(v) => ROLE_FILTERS[v as string]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(ROLE_FILTERS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={() => setCreating(true)} data-testid="new-user-button">
            <Plus className="size-4" /> New user
          </Button>
        </div>
      }
      testId="admin-users-panel"
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Roll no.</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="pr-5 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.length === 0 && (
            <TableRow><TableCell colSpan={6} className="py-8 text-center text-slate-500">No users match.</TableCell></TableRow>
          )}
          {list.map((u) => (
            <TableRow key={u._id} data-testid={`user-row-${u.email}`}>
              <TableCell className="pl-5 font-medium">{u.name}</TableCell>
              <TableCell className="text-sm text-slate-600">{u.email}</TableCell>
              <TableCell>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider", ROLE_PILL[u.role])}>{u.role}</span>
              </TableCell>
              <TableCell className="font-mono text-sm">{u.rollNumber ?? "—"}</TableCell>
              <TableCell>
                <span className={cn("text-xs font-semibold", u.isActive ? "text-green-700" : "text-slate-400")} data-testid={`user-status-${u.email}`}>
                  {u.isActive ? "Active" : "Inactive"}
                </span>
              </TableCell>
              <TableCell className="pr-5">
                <div className="flex justify-end gap-1">
                  {u._id !== me?._id && (
                    <>
                      <Button variant="outline" size="xs" onClick={() => toggle.mutate(u)} data-testid={`toggle-user-button-${u.email}`}>
                        {u.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => setDeleting(u)} aria-label={`Delete ${u.name}`} data-testid={`delete-user-button-${u.email}`}>
                        <Trash2 className="size-3.5 text-red-600" />
                      </Button>
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <UserFormDialog open={creating} onOpenChange={setCreating} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ""}?`}
        description="The user is removed from all courses and their attendance records are deleted."
        pending={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting._id)}
      />
    </Panel>
  );
}

export default function AdminDashboard() {
  const overview = useQuery({ queryKey: ["overview"], queryFn: () => apiGet<Overview>("/reports/overview") });
  const o = overview.isError ? undefined : overview.data;

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Institution overview"
        description="Manage courses, classes, enrolments and user accounts."
        actions={
          <Link to="/shortage" className={buttonVariants({ variant: "outline" })} data-testid="admin-shortage-link">
            <ShieldAlert className="size-4" /> Shortage list
          </Link>
        }
      />
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Courses" value={o?.courses ?? "—"} icon={BookOpen} testId="stat-courses" />
        <StatCard label="Students" value={o?.students ?? "—"} icon={GraduationCap} testId="stat-students" />
        <StatCard label="Teachers" value={o?.teachers ?? "—"} icon={Users} testId="stat-teachers" />
        <StatCard label="Avg attendance" value={o?.averagePercentage != null ? `${o.averagePercentage}%` : "—"} icon={Percent} tone="ok" testId="stat-average" />
        <StatCard label="Shortage cases" value={o?.shortageCount ?? "—"} icon={ShieldAlert} tone={o?.shortageCount ? "danger" : "ok"} testId="stat-shortage" />
      </div>

      <Tabs defaultValue="courses">
        <TabsList className="mb-4">
          <TabsTrigger value="courses" data-testid="admin-tab-courses">Courses & enrolment</TabsTrigger>
          <TabsTrigger value="users" data-testid="admin-tab-users">Users</TabsTrigger>
        </TabsList>
        <TabsContent value="courses"><CoursesTab /></TabsContent>
        <TabsContent value="users"><UsersTab /></TabsContent>
      </Tabs>
    </div>
  );
}
