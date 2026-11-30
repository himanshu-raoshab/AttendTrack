import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiPost, errorMessage } from "@/lib/api";
import type { Role, User } from "@/lib/types";

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", teacher: "Teacher", student: "Student" };

function UserForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" as Role, rollNumber: "", department: "" });
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const mutation = useMutation({
    mutationFn: () => apiPost<{ user: User }>("/users", { ...form, rollNumber: form.role === "student" ? form.rollNumber : undefined }),
    onSuccess: ({ user }) => {
      toast.success(`${user.name} added as ${user.role}`);
      void qc.invalidateQueries({ queryKey: ["users"] });
      void qc.invalidateQueries({ queryKey: ["overview"] });
      onDone();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" data-testid="user-form">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="u-name">Full name</Label>
          <Input id="u-name" required value={form.name} onChange={(e) => set("name", e.target.value)} data-testid="user-name-input" />
        </div>
        <div className="space-y-1.5">
          <Label>Role</Label>
          <Select value={form.role} onValueChange={(v: string) => set("role", v)}>
            <SelectTrigger className="w-full" data-testid="user-role-select">
              <SelectValue>{(v) => ROLE_LABEL[v as Role]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <SelectItem key={r} value={r} data-testid={`user-role-option-${r}`}>
                  {ROLE_LABEL[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="u-email">Email</Label>
        <Input id="u-email" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} data-testid="user-email-input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {form.role === "student" && (
          <div className="space-y-1.5">
            <Label htmlFor="u-roll">Roll number</Label>
            <Input id="u-roll" required value={form.rollNumber} onChange={(e) => set("rollNumber", e.target.value.toUpperCase())} className="font-mono" data-testid="user-roll-input" />
          </div>
        )}
        <div className={form.role === "student" ? "space-y-1.5" : "col-span-2 space-y-1.5"}>
          <Label htmlFor="u-dept">Department</Label>
          <Input id="u-dept" value={form.department} onChange={(e) => set("department", e.target.value)} data-testid="user-department-input" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="u-pass">Temporary password</Label>
        <Input id="u-pass" type="password" required minLength={6} value={form.password} onChange={(e) => set("password", e.target.value)} data-testid="user-password-input" />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={mutation.isPending} data-testid="user-form-submit-button">
          {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
          Create user
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function UserFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New user</DialogTitle>
          <DialogDescription>Admins can create admin, teacher and student accounts.</DialogDescription>
        </DialogHeader>
        {open && <UserForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
