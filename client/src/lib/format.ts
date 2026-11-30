import { format, parseISO } from "date-fns";
import type { Role, Status } from "./types";

export const fmtDate = (iso: string) => format(parseISO(iso.slice(0, 10)), "dd MMM yyyy");
export const fmtDay = (iso: string) => format(parseISO(iso.slice(0, 10)), "EEE, dd MMM");
export const fmtDateTime = (iso: string) => format(new Date(iso), "dd MMM yyyy, HH:mm");

export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};

export const STATUS_META: Record<Status, { label: string; short: string; pill: string; solid: string }> = {
  present: {
    label: "Present",
    short: "P",
    pill: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    solid: "bg-green-600 text-white border-green-600",
  },
  absent: {
    label: "Absent",
    short: "A",
    pill: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    solid: "bg-red-600 text-white border-red-600",
  },
  late: {
    label: "Late",
    short: "L",
    pill: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    solid: "bg-amber-500 text-white border-amber-500",
  },
};

export const STATUSES: Status[] = ["present", "absent", "late"];

export type Tone = "ok" | "warn" | "danger";
export const pctTone = (pct: number, required: number): Tone =>
  pct < required ? "danger" : pct < required + 5 ? "warn" : "ok";

export const TONE_TEXT: Record<Tone, string> = {
  ok: "text-green-700 dark:text-green-400",
  warn: "text-amber-600 dark:text-amber-400",
  danger: "text-red-600 dark:text-red-400",
};

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
