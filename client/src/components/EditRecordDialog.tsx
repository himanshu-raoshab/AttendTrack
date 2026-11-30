import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, History, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusPill } from "@/components/common";
import { apiPatch, errorMessage } from "@/lib/api";
import { STATUSES, STATUS_META, fmtDate, fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AuditEntry, RosterItem, Status } from "@/lib/types";

function EditForm({ item, date, onDone }: { item: RosterItem; date: string; onDone: () => void }) {
  const qc = useQueryClient();
  const current = item.status as Status;
  const [status, setStatus] = useState<Status>(current);
  const [reason, setReason] = useState("");

  const mutation = useMutation({
    mutationFn: () => apiPatch(`/attendance/${item.recordId}`, { status, reason }),
    onSuccess: () => {
      toast.success(`${item.student.name}: ${STATUS_META[current].label} → ${STATUS_META[status].label}`);
      for (const key of ["roster", "sessions", "audit", "reports", "overview"]) void qc.invalidateQueries({ queryKey: [key] });
      onDone();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === current) return toast.error("Choose a different status");
    if (reason.trim().length < 3) return toast.error("Please give a reason for the change");
    mutation.mutate();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" data-testid="edit-record-form">
      <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
        <span className="text-slate-500">{fmtDate(date)}</span>
        <StatusPill status={current} />
        <ArrowRight className="size-4 text-slate-400" />
        <StatusPill status={status} testId="edit-record-new-status" />
      </div>
      <div className="space-y-2">
        <Label>New status</Label>
        <div className="grid grid-cols-3 gap-2">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm font-semibold transition-colors duration-150",
                status === s ? STATUS_META[s].solid : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700"
              )}
              data-testid={`edit-record-status-${s}`}
            >
              {STATUS_META[s].label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="reason">Reason for change (required)</Label>
        <Textarea
          id="reason"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Student had a medical certificate"
          data-testid="edit-record-reason-input"
        />
      </div>
      <AuditList entries={item.auditTrail} />
      <DialogFooter>
        <Button type="submit" disabled={mutation.isPending} data-testid="edit-record-submit-button">
          {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
          Save change
        </Button>
      </DialogFooter>
    </form>
  );
}

function AuditList({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) return null;
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <History className="size-3.5" /> Previous changes
      </p>
      <ol className="max-h-40 space-y-2 overflow-y-auto border-l border-slate-200 pl-4 dark:border-slate-700" data-testid="edit-record-audit-list">
        {[...entries].reverse().map((a) => (
          <li key={a._id} className="text-sm">
            <p className="flex items-center gap-1.5">
              <StatusPill status={a.previousStatus} /> <ArrowRight className="size-3 text-slate-400" /> <StatusPill status={a.newStatus} />
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">“{a.reason}”</p>
            <p className="text-xs text-slate-400">
              {a.changedBy?.name ?? "Unknown"} · {fmtDateTime(a.changedAt)}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function EditRecordDialog({
  item,
  date,
  onOpenChange,
}: {
  item: RosterItem | null;
  date: string;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Dialog open={!!item} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit attendance</DialogTitle>
          <DialogDescription>
            {item?.student.name} · <span className="font-mono">{item?.student.rollNumber}</span>. Every edit is written to the audit trail.
          </DialogDescription>
        </DialogHeader>
        {item && <EditForm key={item.recordId} item={item} date={date} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
