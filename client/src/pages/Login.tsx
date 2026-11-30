import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, Loader2, ShieldCheck, UserCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthLayout from "@/components/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import { errorMessage } from "@/lib/api";
import { ROLE_HOME } from "@/lib/format";

const DEMO = [
  { role: "admin", label: "Admin", email: "admin@attendtrack.edu", password: "Admin@123", icon: ShieldCheck },
  { role: "teacher", label: "Teacher", email: "teacher@attendtrack.edu", password: "Teacher@123", icon: Users },
  { role: "student", label: "Student", email: "student@attendtrack.edu", password: "Student@123", icon: UserCheck },
] as const;

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading)
    return (
      <div className="grid min-h-screen place-items-center" data-testid="auth-restoring">
        <Loader2 className="size-6 animate-spin text-indigo-600" />
      </div>
    );
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.name.split(" ")[0]}`);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== "/" ? from : ROLE_HOME[u.role], { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to sign in"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      aside={
        <>
          <h2 className="max-w-md text-4xl font-semibold leading-tight text-white">
            Every class, every student, accounted for.
          </h2>
          <p className="mt-4 max-w-md text-indigo-200">
            Mark daily attendance in seconds, keep a full audit trail of every correction, and catch shortages before exams do.
          </p>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            {[
              ["75%", "default minimum"],
              ["1-click", "bulk marking"],
              ["100%", "edits audited"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur">
                <p className="font-mono text-lg font-semibold text-white">{v}</p>
                <p className="text-xs text-indigo-200">{l}</p>
              </div>
            ))}
          </div>
        </>
      }
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Sign in</p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-900" data-testid="login-title">Welcome back</h1>
      <p className="mt-2 text-slate-500">Use your institutional email to access your dashboard.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" data-testid="login-form">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@college.edu"
            className="h-11"
            data-testid="login-email-input"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
            className="h-11"
            data-testid="login-password-input"
          />
        </div>

        {error && (
          <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" data-testid="login-error">
            <AlertTriangle className="size-4" /> {error}
          </p>
        )}

        <Button type="submit" className="h-11 w-full" disabled={submitting} data-testid="login-submit-button">
          {submitting ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
          Sign in
        </Button>
      </form>

      <div className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Demo accounts</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEMO.map((d) => (
            <button
              key={d.role}
              type="button"
              onClick={() => setForm({ email: d.email, password: d.password })}
              className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-white p-3 text-left transition-colors duration-150 hover:border-indigo-300 hover:bg-indigo-50/60"
              data-testid={`demo-login-${d.role}`}
            >
              <d.icon className="size-4 text-indigo-600" />
              <span className="text-sm font-semibold text-slate-900">{d.label}</span>
              <span className="truncate font-mono text-[10px] text-slate-500">{d.password}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-8 text-sm text-slate-500">
        New here?{" "}
        <Link to="/register" className="font-semibold text-indigo-700 hover:underline" data-testid="go-to-register-link">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
