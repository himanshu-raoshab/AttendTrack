import mongoose from "mongoose";
import Attendance from "../models/Attendance.js";
import Course from "../models/Course.js";

const dateKeyOf = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
};

export async function getCourseAttendance(req, res, next) {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (req.user.role === "teacher" && !course.teacher.equals(req.user._id)) return res.status(403).json({ message: "Not your course" });
    const dateKey = req.query.date || new Date().toISOString().slice(0, 10);
    const records = await Attendance.find({ course: course._id, dateKey }).populate("student", "name email studentId").sort({ "student.name": 1 });
    res.json({ dateKey, records });
  } catch (e) { next(e); }
}

export async function bulkMarkAttendance(req, res, next) {
  try {
    const { courseId, date, records } = req.body;
    const dateKey = dateKeyOf(date);
    if (!dateKey || !Array.isArray(records) || records.length === 0) return res.status(400).json({ message: "Valid date and non-empty records array required" });
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (req.user.role === "teacher" && !course.teacher.equals(req.user._id)) return res.status(403).json({ message: "Not your course" });
    const ops = [];
    for (const item of records) {
      if (!["present", "absent", "late"].includes(item.status)) return res.status(400).json({ message: "Status must be present, absent or late" });
      if (!course.students.some(id => id.toString() === String(item.studentId))) return res.status(400).json({ message: `Student ${item.studentId} is not enrolled in this course` });
      ops.push({
        updateOne: {
          filter: { course: course._id, student: item.studentId, dateKey },
          update: { $set: { course: course._id, student: item.studentId, date: new Date(`${dateKey}T00:00:00.000Z`), dateKey, status: item.status, markedBy: req.user._id } },
          upsert: true
        }
      });
    }
    await Attendance.bulkWrite(ops);
    const saved = await Attendance.find({ course: course._id, dateKey }).populate("student", "name email studentId");
    res.json({ message: "Attendance saved", records: saved });
  } catch (e) { next(e); }
}

export async function editAttendance(req, res, next) {
  try {
    const { status, reason } = req.body;
    if (!["present", "absent", "late"].includes(status)) return res.status(400).json({ message: "Invalid attendance status" });
    const record = await Attendance.findById(req.params.id);
    if (!record) return res.status(404).json({ message: "Attendance record not found" });
    const course = await Course.findById(record.course);
    if (req.user.role === "teacher" && !course.teacher.equals(req.user._id)) return res.status(403).json({ message: "Not your course" });
    const oldStatus = record.status;
    if (oldStatus !== status) record.auditTrail.push({ changedBy: req.user._id, oldStatus, newStatus: status, reason: reason || "" });
    record.status = status;
    record.markedBy = req.user._id;
    await record.save();
    res.json({ message: "Attendance updated", record });
  } catch (e) { next(e); }
}

export async function mySummary(req, res, next) {
  try {
    const rows = await Attendance.aggregate([
      { $match: { student: new mongoose.Types.ObjectId(req.user._id) } },
      { $group: { _id: "$course", total: { $sum: 1 }, present: { $sum: { $cond: [{ $in: ["$status", ["present", "late"]] }, 1, 0] } }, absent: { $sum: { $cond: [{ $eq: ["$status", "absent"] }, 1, 0] } } } },
      { $lookup: { from: "courses", localField: "_id", foreignField: "_id", as: "course" } },
      { $unwind: "$course" },
      { $project: { _id: 0, courseId: "$course._id", title: "$course.title", subject: "$course.subject", code: "$course.code", total: 1, present: 1, absent: 1, percentage: { $round: [{ $multiply: [{ $divide: ["$present", "$total"] }, 100] }, 2] } } },
      { $sort: { subject: 1 } }
    ]);
    res.json({ summary: rows });
  } catch (e) { next(e); }
}

export async function shortageList(req, res, next) {
  try {
    const threshold = Math.min(100, Math.max(0, Number(req.query.threshold || process.env.REQUIRED_ATTENDANCE_PERCENT || 75)));
    const rows = await Attendance.aggregate([
      { $group: { _id: { student: "$student", course: "$course" }, total: { $sum: 1 }, present: { $sum: { $cond: [{ $in: ["$status", ["present", "late"]] }, 1, 0] } } } },
      { $project: { student: "$_id.student", course: "$_id.course", total: 1, present: 1, percentage: { $multiply: [{ $divide: ["$present", "$total"] }, 100] } } },
      { $match: { percentage: { $lt: threshold } } },
      { $lookup: { from: "users", localField: "student", foreignField: "_id", as: "studentInfo" } },
      { $unwind: "$studentInfo" },
      { $lookup: { from: "courses", localField: "course", foreignField: "_id", as: "courseInfo" } },
      { $unwind: "$courseInfo" },
      { $project: { _id: 0, studentId: "$studentInfo._id", studentName: "$studentInfo.name", email: "$studentInfo.email", courseId: "$courseInfo._id", subject: "$courseInfo.subject", course: "$courseInfo.title", total: 1, present: 1, percentage: { $round: ["$percentage", 2] } } },
      { $sort: { percentage: 1 } }
    ]);
    res.json({ threshold, shortage: rows });
  } catch (e) { next(e); }
}
