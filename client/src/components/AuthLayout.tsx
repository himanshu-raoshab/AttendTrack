import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ClipboardCheck } from "lucide-react";

// Split auth layout: dark indigo brand panel on the left, form on the right.
export default function AuthLayout({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-indigo-950 p-12 text-indigo-50 lg:flex lg:flex-col">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />
        <div className="pointer-events-none absolute -bottom-32 -right-24 size-[28rem] rounded-full bg-indigo-500/25 blur-3xl" />
        <Link to="/" className="relative flex items-center gap-2.5" data-testid="auth-brand-link">
          <span className="grid size-10 place-items-center rounded-xl bg-white text-indigo-700">
            <ClipboardCheck className="size-5" />
          </span>
          <span className="font-heading text-xl font-semibold">AttendTrack</span>
        </Link>
        <div className="relative mt-auto">{aside}</div>
      </aside>
      <main className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md animate-rise">{children}</div>
      </main>
    </div>
  );
}
