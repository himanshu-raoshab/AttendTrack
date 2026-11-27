import mongoose from "mongoose";

const auditSchema = new mongoose.Schema({
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  oldStatus: { type: String, enum: ["present", "absent", "late"], required: true },
  newStatus: { type: String, enum: ["present", "absent", "late"], required: true },
  reason: { type: String, trim: true, default: "" },
  changedAt: { type: Date, default: Date.now }
}, { _id: false });

const attendanceSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: Date, required: true },
  dateKey: { type: String, required: true },
  status: { type: String, enum: ["present", "absent", "late"], required: true },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  auditTrail: { type: [auditSchema], default: [] }
}, { timestamps: true });

attendanceSchema.index({ course: 1, student: 1, dateKey: 1 }, { unique: true });
attendanceSchema.index({ student: 1, course: 1 });
export default mongoose.model("Attendance", attendanceSchema);
