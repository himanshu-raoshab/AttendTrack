const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Course = require('../models/Course');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { loadAccessibleCourse } = require('./courseController');

/**
 * Aggregation pipeline: attendance percentage per student per subject.
 * Late counts as attended. `threshold` (optional) overrides each course's requiredPercentage.
 */
const percentagePipeline = (match, threshold) => [
  { $match: match },
  {
    $group: {
      _id: { student: '$student', course: '$course' },
      total: { $sum: 1 },
      present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
      absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
    },
  },
  { $lookup: { from: 'users', localField: '_id.student', foreignField: '_id', as: 'student' } },
  { $lookup: { from: 'courses', localField: '_id.course', foreignField: '_id', as: 'course' } },
  { $unwind: '$student' },
  { $unwind: '$course' },
  {
    $addFields: {
      attended: { $add: ['$present', '$late'] },
      requiredPercentage: threshold ?? '$course.requiredPercentage',
    },
  },
  {
    $addFields: {
      percentage: { $round: [{ $multiply: [{ $divide: ['$attended', '$total'] }, 100] }, 2] },
    },
  },
  { $addFields: { isShortage: { $lt: ['$percentage', '$requiredPercentage'] } } },
  {
    $project: {
      _id: 0,
      studentId: '$student._id',
      studentName: '$student.name',
      rollNumber: '$student.rollNumber',
      email: '$student.email',
      courseId: '$course._id',
      courseCode: '$course.code',
      courseName: '$course.name',
      className: '$course.className',
      total: 1,
      present: 1,
      late: 1,
      absent: 1,
      attended: 1,
      percentage: 1,
      requiredPercentage: 1,
      isShortage: 1,
    },
  },
];

// Classes a student must attend consecutively to reach the requirement, or may still miss.
const withForecast = (row) => {
  const req = row.requiredPercentage;
  let classesNeeded = 0;
  let canMiss = 0;
  if (row.percentage < req) {
    classesNeeded = req >= 100 ? null : Math.ceil((req * row.total - 100 * row.attended) / (100 - req));
  } else if (req > 0) {
    canMiss = Math.floor((100 * row.attended - req * row.total) / req);
  }
  return { ...row, classesNeeded, canMiss };
};

const parseThreshold = (value) => {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1 || n > 100) throw ApiError.badRequest('threshold must be between 1 and 100');
  return n;
};

// Builds the $match for teacher/admin reports, optionally narrowed to one course.
const scopedMatch = async (req) => {
  if (req.query.courseId) {
    const course = await loadAccessibleCourse(req.query.courseId, req.user);
    return { course: course._id };
  }
  if (req.user.role === 'teacher') {
    const own = await Course.find({ teacher: req.user._id }).distinct('_id');
    return { course: { $in: own } };
  }
  return {};
};

// GET /api/reports/percentage?courseId=  (teacher, admin)
exports.getPercentages = asyncHandler(async (req, res) => {
  const match = await scopedMatch(req);
  const rows = await Attendance.aggregate([
    ...percentagePipeline(match),
    { $sort: { courseCode: 1, rollNumber: 1 } },
  ]);
  res.json({ success: true, count: rows.length, rows: rows.map(withForecast) });
});

// GET /api/reports/shortage?courseId=&threshold=  (teacher, admin)
exports.getShortage = asyncHandler(async (req, res) => {
  const threshold = parseThreshold(req.query.threshold);
  const match = await scopedMatch(req);
  const rows = await Attendance.aggregate([
    ...percentagePipeline(match, threshold),
    { $match: { isShortage: true } },
    { $sort: { percentage: 1, rollNumber: 1 } },
  ]);
  res.json({ success: true, threshold: threshold ?? null, count: rows.length, rows: rows.map(withForecast) });
});

// GET /api/reports/me  (student) - own percentage per enrolled subject + shortage alerts
exports.getMyReport = asyncHandler(async (req, res) => {
  const studentId = new mongoose.Types.ObjectId(String(req.user._id));
  const [courses, rows] = await Promise.all([
    Course.find({ students: studentId }).populate('teacher', 'name').sort({ code: 1 }),
    Attendance.aggregate(percentagePipeline({ student: studentId })),
  ]);
  const byCourse = new Map(rows.map((r) => [r.courseId.toString(), r]));

  const subjects = courses.map((c) => {
    const row = byCourse.get(c._id.toString());
    const base = row || {
      total: 0, present: 0, late: 0, absent: 0, attended: 0, percentage: 100,
      requiredPercentage: c.requiredPercentage, isShortage: false,
    };
    return withForecast({
      ...base,
      courseId: c._id,
      courseCode: c.code,
      courseName: c.name,
      className: c.className,
      teacherName: c.teacher ? c.teacher.name : null,
      requiredPercentage: c.requiredPercentage,
    });
  });

  const totals = subjects.reduce((a, s) => ({ total: a.total + s.total, attended: a.attended + s.attended }), { total: 0, attended: 0 });
  res.json({
    success: true,
    overallPercentage: totals.total ? Math.round((totals.attended / totals.total) * 10000) / 100 : null,
    shortageCount: subjects.filter((s) => s.isShortage).length,
    subjects,
  });
});

// GET /api/reports/overview  (teacher, admin) - dashboard counters
exports.getOverview = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const courseFilter = isAdmin ? {} : { teacher: req.user._id };
  const courses = await Course.find(courseFilter).select('_id students');
  const courseIds = courses.map((c) => c._id);
  const studentIds = new Set(courses.flatMap((c) => c.students.map(String)));

  const [sessionAgg, rows, roleCounts] = await Promise.all([
    Attendance.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: { course: '$course', date: '$date' } } },
      { $count: 'sessions' },
    ]),
    Attendance.aggregate(percentagePipeline({ course: { $in: courseIds } })),
    isAdmin ? User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]) : Promise.resolve([]),
  ]);

  const total = rows.reduce((a, r) => a + r.total, 0);
  const attended = rows.reduce((a, r) => a + r.attended, 0);
  res.json({
    success: true,
    courses: courses.length,
    students: isAdmin ? (roleCounts.find((r) => r._id === 'student')?.count ?? 0) : studentIds.size,
    teachers: isAdmin ? (roleCounts.find((r) => r._id === 'teacher')?.count ?? 0) : null,
    sessions: sessionAgg[0]?.sessions ?? 0,
    averagePercentage: total ? Math.round((attended / total) * 10000) / 100 : null,
    shortageCount: rows.filter((r) => r.isShortage).length,
  });
});
