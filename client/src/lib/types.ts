// Hand-written mirrors of the Express/Mongoose API responses (keep in sync with server/).
export type Role = "admin" | "teacher" | "student";
export type Status = "present" | "absent" | "late";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  rollNumber?: string;
  department?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  success: boolean;
  user: User;
  accessToken: string;
}

export interface UserRef {
  _id: string;
  name: string;
  email: string;
  rollNumber?: string;
  department?: string;
}

export interface Course {
  _id: string;
  code: string;
  name: string;
  className: string;
  semester?: number;
  description?: string;
  teacher: UserRef;
  students: string[];
  requiredPercentage: number;
  createdAt: string;
}

export interface CourseDetail extends Omit<Course, "students"> {
  students: UserRef[];
}

export interface AuditEntry {
  _id: string;
  previousStatus: Status;
  newStatus: Status;
  reason: string;
  changedBy: { _id: string; name: string; role: Role } | null;
  changedAt: string;
}

export interface RosterItem {
  student: UserRef;
  recordId: string | null;
  status: Status | null;
  auditTrail: AuditEntry[];
}

export interface RosterResponse {
  success: boolean;
  date: string;
  today: string;
  isMarked: boolean;
  course: { _id: string; code: string; name: string; className: string; requiredPercentage: number };
  roster: RosterItem[];
}

export interface BulkResult {
  success: boolean;
  date: string;
  created: number;
  updated: number;
  unchanged: number;
}

export interface Session {
  date: string;
  total: number;
  present: number;
  late: number;
  absent: number;
  edits: number;
}

export interface AuditLogEntry {
  _id: string;
  recordId: string;
  date: string;
  currentStatus: Status;
  previousStatus: Status;
  newStatus: Status;
  reason: string;
  changedAt: string;
  changedByName: string;
  changedByRole?: Role;
  studentName: string;
  rollNumber?: string;
  courseCode: string;
  courseName: string;
}

interface AttendanceStats {
  total: number;
  present: number;
  late: number;
  absent: number;
  attended: number;
  percentage: number;
  requiredPercentage: number;
  isShortage: boolean;
  classesNeeded: number | null;
  canMiss: number;
}

export interface PercentageRow extends AttendanceStats {
  studentId: string;
  studentName: string;
  rollNumber?: string;
  email: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  className: string;
}

export interface SubjectStat extends AttendanceStats {
  courseId: string;
  courseCode: string;
  courseName: string;
  className: string;
  teacherName: string | null;
}

export interface MyReport {
  success: boolean;
  overallPercentage: number | null;
  shortageCount: number;
  subjects: SubjectStat[];
}

export interface MyRecord {
  _id: string;
  date: string;
  status: Status;
  course: { _id: string; code: string; name: string };
  edited: boolean;
}

export interface Overview {
  success: boolean;
  courses: number;
  students: number;
  teachers: number | null;
  sessions: number;
  averagePercentage: number | null;
  shortageCount: number;
}
