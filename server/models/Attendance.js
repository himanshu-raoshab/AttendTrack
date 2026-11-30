const mongoose = require('mongoose');

const STATUSES = ['present', 'absent', 'late'];

// One entry per change made to an attendance record after it was first marked.
const auditEntrySchema = new mongoose.Schema(
  {
    previousStatus: { type: String, enum: STATUSES, required: true },
    newStatus: { type: String, enum: STATUSES, required: true },
    reason: {
      type: String,
      required: [true, 'A reason is required when editing attendance'],
      trim: true,
      minlength: [3, 'Reason must be at least 3 characters'],
      maxlength: [300, 'Reason cannot exceed 300 characters'],
    },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const attendanceSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: [true, 'Course is required'] },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Student is required'] },
    date: { type: Date, required: [true, 'Date is required'] },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be present, absent or late' },
      required: [true, 'Status is required'],
    },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    auditTrail: [auditEntrySchema],
  },
  { timestamps: true }
);

// One record per student per course per day; also serves roster lookups by course + date.
attendanceSchema.index({ course: 1, date: 1, student: 1 }, { unique: true });
// Percentage aggregation per student per subject.
attendanceSchema.index({ student: 1, course: 1 });

attendanceSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Attendance = mongoose.model('Attendance', attendanceSchema);
Attendance.STATUSES = STATUSES;
module.exports = Attendance;
