import { NavLink, Outlet } from "react-router-dom";
import { ClipboardCheck, History, LayoutDashboard, LogOut, ShieldAlert, UserCheck } from "lucide-react";
import type { ComponentType } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  id: string;
}

const NAV: Record<Role, NavItem[]> = {
  admin: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, id: "dashboard" },
    { to: "/shortage", label: "Shortage list", icon: ShieldAlert, id: "shortage" },
    { to: "/audit", label: "Audit trail", icon: History, id: "audit" },
  ],
  teacher: [
    { to: "/teacher", label: "My classes", icon: LayoutDashboard, id: "dashboard" },
    { to: "/shortage", label: "Shortage list", icon: ShieldAlert, id: "shortage" },
    { to: "/audit", label: "Audit trail", icon: History, id: "audit" },
  ],
  student: [{ to: "/student", label: "My attendance", icon: UserCheck, id: "dashboard" }],
};

const ROLE_BADGE: Record<Role, string> = {
  admin: "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900",
  teacher: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  student: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
};

export default function AppShell() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
          <NavLink to={ROLE_HOME[user.role]} className="flex items-center gap-2.5" data-testid="nav-brand-link">
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
              <ClipboardCheck className="size-5" />
            </span>
            <span className="font-heading text-lg font-semibold tracking-tight">AttendTrack</span>
          </NavLink>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV[user.role].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                data-testid={`nav-${item.id}-link`}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150",
                    isActive
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  )
                }
              >
                <item.icon className="size-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight" data-testid="nav-user-name">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.rollNumber ?? user.email}</p>
            </div>
            <span
              className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider", ROLE_BADGE[user.role])}
              data-testid="nav-user-role"
            >
              {user.role}
            </span>
            <Button variant="outline" size="sm" onClick={() => void logout()} data-testid="logout-button">
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
        {/* mobile nav */}
        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
          {NAV[user.role].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              data-testid={`mobile-nav-${item.id}-link`}
              className={({ isActive }) =>
                cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium",
                  isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600"
                )
              }
            >
              <item.icon className="size-3.5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
