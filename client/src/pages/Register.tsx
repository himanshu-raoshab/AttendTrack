import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, GraduationCap, Loader2, Presentation } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthLayout from "@/components/AuthLayout";
import { useAuth, type RegisterInput } from "@/context/AuthContext";
import { errorMessage } from "@/lib/api";
import { ROLE_HOME } from "@/lib/format";
import { cn } from "@/lib/utils";

const ROLE_OPTIONS = [
  { value: "student", label: "Student", hint: "View attendance & alerts", icon: GraduationCap },
  { value: "teacher", label: "Teacher", hint: "Mark & manage classes", icon: Presentation },
] as const;

export default function Register() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<RegisterInput>({
    name: "",
    email: "",
    password: "",
    role: "student",
    rollNumber: "",
    department: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading)
    return (
      <div className="grid min-h-screen place-items-center" data-testid="auth-restoring">
        <Loader2 className="size-6 animate-spin text-indigo-600" />
      </div>
    );
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;

  const set = (key: keyof RegisterInput, value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.password.length < 6) return setError("Password must be at least 6 characters");
    setSubmitting(true);
    try {
      const u = await register({
        ...form,
        rollNumber: form.role === "student" ? form.rollNumber : undefined,
      });
      toast.success("Account created");
      navigate(ROLE_HOME[u.role], { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to register"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      aside={
        <>
          <h2 className="max-w-md text-4xl font-semibold leading-tight text-white">Join your institution on AttendTrack.</h2>
          <ul className="mt-8 max-w-md space-y-4 text-indigo-100">
            <li className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="font-semibold text-white">Students</p>
              <p className="text-sm text-indigo-200">See your attendance % per subject and exactly how many classes you need to clear the requirement.</p>
            </li>
            <li className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="font-semibold text-white">Teachers</p>
              <p className="text-sm text-indigo-200">Courses are assigned by your admin. Mark attendance in bulk and correct records with an audit trail.</p>
            </li>
          </ul>
        </>
      }
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Create account</p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-900" data-testid="register-title">Get started</h1>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" data-testid="register-form">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
          {ROLE_OPTIONS.map((r) => (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={form.role === r.value}
              onClick={() => set("role", r.value)}
              className={cn(
                "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors duration-150",
                form.role === r.value ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500" : "border-slate-200 hover:border-slate-300"
              )}
              data-testid={`register-role-${r.value}`}
            >
              <r.icon className={cn("mt-0.5 size-5", form.role === r.value ? "text-indigo-600" : "text-slate-400")} />
              <span>
                <span className="block text-sm font-semibold text-slate-900">{r.label}</span>
                <span className="block text-xs text-slate-500">{r.hint}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" required value={form.name} onChange={(e) => set("name", e.target.value)} className="h-11" data-testid="register-name-input" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reg-email">Email</Label>
          <Input id="reg-email" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} className="h-11" data-testid="register-email-input" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {form.role === "student" && (
            <div className="space-y-2">
              <Label htmlFor="roll">Roll number</Label>
              <Input id="roll" required value={form.rollNumber ?? ""} onChange={(e) => set("rollNumber", e.target.value.toUpperCase())} placeholder="CSE21099" className="h-11 font-mono" data-testid="register-roll-input" />
            </div>
          )}
          <div className={cn("space-y-2", form.role !== "student" && "col-span-2")}>
            <Label htmlFor="dept">Department</Label>
            <Input id="dept" value={form.department ?? ""} onChange={(e) => set("department", e.target.value)} placeholder="Computer Science" className="h-11" data-testid="register-department-input" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reg-password">Password</Label>
          <Input id="reg-password" type="password" required minLength={6} value={form.password} onChange={(e) => set("password", e.target.value)} className="h-11" data-testid="register-password-input" />
          <p className="text-xs text-slate-500">At least 6 characters. Stored as a bcrypt hash.</p>
        </div>

        {error && (
          <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" data-testid="register-error">
            <AlertTriangle className="size-4 shrink-0" /> {error}
          </p>
        )}

        <Button type="submit" className="h-11 w-full" disabled={submitting} data-testid="register-submit-button">
          {submitting ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
          Create account
        </Button>
      </form>

      <p className="mt-8 text-sm text-slate-500">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-indigo-700 hover:underline" data-testid="go-to-login-link">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
