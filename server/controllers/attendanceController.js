const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Course = require('../models/Course');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { todayISO, parseDay, toISODay } = require('../utils/date');
const { loadAccessibleCourse } = require('./courseController');

const { STATUSES } = Attendance;

// Teachers may only manage attendance for their own courses; admins for all.
const loadManagedCourse = async (courseId, user) => {
  const course = await loadAccessibleCourse(courseId, user);
  if (user.role === 'student') throw ApiError.forbidden('Students cannot manage attendance');
  return course;
};

const assertNotFuture = (day) => {
  if (day > todayISO()) throw ApiError.badRequest('Attendance cannot be marked for a future date');
};

// GET /api/attendance/course/:courseId?date=YYYY-MM-DD  (teacher, admin)
// Returns the course roster merged with that day's attendance records.
exports.getRoster = asyncHandler(async (req, res) => {
  const day = req.query.date || todayISO();
  const date = parseDay(day);
  const course = await loadManagedCourse(req.params.courseId, req.user);
  await course.populate({ path: 'students', select: 'name email rollNumber', options: { sort: { rollNumber: 1 } } });

  const records = await Attendance.find({ course: course._id, date }).populate('auditTrail.changedBy', 'name role');
  const byStudent = new Map(records.map((r) => [r.student.toString(), r]));

  const roster = course.students.map((s) => {
    const rec = byStudent.get(s._id.toString());
    return {
      student: s,
      recordId: rec ? rec._id : null,
      status: rec ? rec.status : null,
      auditTrail: rec ? rec.auditTrail : [],
    };
  });

  res.json({
    success: true,
    date: day,
    today: todayISO(),
    isMarked: records.length > 0,
    course: {
      _id: course._id,
      code: course.code,
      name: course.name,
      className: course.className,
      requiredPercentage: course.requiredPercentage,
    },
    roster,
  });
});

// POST /api/attendance/course/:courseId  (teacher, admin)
// Body: { date, records: [{ studentId, status }], reason? } - bulk create/update in one bulkWrite.
exports.markBulk = asyncHandler(async (req, res) => {
  const { date: day, records, reason } = req.body;
  const date = parseDay(day);
  assertNotFuture(day);
  if (!Array.isArray(records) || records.length === 0) throw ApiError.badRequest('records must be a non-empty array');

  const course = await loadManagedCourse(req.params.courseId, req.user);
  const enrolled = new Set(course.students.map(String));
  for (const r of records) {
    if (!r || !mongoose.Types.ObjectId.isValid(r.studentId)) throw ApiError.badRequest('Each record needs a valid studentId');
    if (!STATUSES.includes(r.status)) throw ApiError.badRequest(`Invalid status '${r.status}' for student ${r.studentId}`);
    if (!enrolled.has(String(r.studentId))) throw ApiError.badRequest(`Student ${r.studentId} is not enrolled in ${course.code}`);
  }

  const existing = await Attendance.find({ course: course._id, date }).select('student status');
  const current = new Map(existing.map((e) => [e.student.toString(), e.status]));
  const editReason = (reason && String(reason).trim()) || 'Bulk attendance update';

  let created = 0;
  let updated = 0;
  let unchanged = 0;
  const ops = [];
  for (const r of records) {
    const prev = current.get(String(r.studentId));
    if (prev === undefined) {
      created += 1;
      ops.push({
        updateOne: {
          filter: { course: course._id, date, student: r.studentId },
          update: { $setOnInsert: { status: r.status, markedBy: req.user._id, auditTrail: [] } },
          upsert: true,
        },
      });
    } else if (prev !== r.status) {
      updated += 1;
      ops.push({
        updateOne: {
          filter: { course: course._id, date, student: r.studentId },
          update: {
            $set: { status: r.status },
            $push: {
              auditTrail: {
                previousStatus: prev,
                newStatus: r.status,
                reason: editReason,
                changedBy: req.user._id,
                changedAt: new Date(),
              },
            },
          },
        },
      });
    } else {
      unchanged += 1;
    }
  }
  if (ops.length) await Attendance.bulkWrite(ops, { ordered: false });

  res.status(created ? 201 : 200).json({ success: true, date: day, created, updated, unchanged });
});

// GET /api/attendance/course/:courseId/sessions  (teacher, admin) - aggregation of daily counts
exports.getSessions = asyncHandler(async (req, res) => {
  const course = await loadManagedCourse(req.params.courseId, req.user);
  const sessions = await Attendance.aggregate([
    { $match: { course: course._id } },
    {
      $group: {
        _id: '$date',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        edits: { $sum: { $size: '$auditTrail' } },
      },
    },
    { $sort: { _id: -1 } },
    { $limit: 120 },
  ]);
  res.json({
    success: true,
    sessions: sessions.map(({ _id, ...rest }) => ({ date: toISODay(_id), ...rest })),
  });
});

// PATCH /api/attendance/:id  { status, reason }  (teacher, admin) - edit with audit trail
exports.updateRecord = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  if (!STATUSES.includes(status)) throw ApiError.badRequest('Status must be present, absent or late');
  if (!reason || String(reason).trim().length < 3) throw ApiError.badRequest('A reason (min 3 characters) is required');

  const record = await Attendance.findById(req.params.id);
  if (!record) throw ApiError.notFound('Attendance record not found');
  await loadManagedCourse(record.course, req.user);
  if (record.status === status) throw ApiError.badRequest(`Status is already '${status}'`);

  record.auditTrail.push({
    previousStatus: record.status,
    newStatus: status,
    reason: String(reason).trim(),
    changedBy: req.user._id,
  });
  record.status = status;
  await record.save();
  await record.populate([
    { path: 'student', select: 'name rollNumber' },
    { path: 'auditTrail.changedBy', select: 'name role' },
  ]);
  res.json({ success: true, record });
});

// GET /api/attendance/audit?courseId=  (teacher, admin) - flattened audit trail via aggregation
exports.getAuditTrail = asyncHandler(async (req, res) => {
  const match = {};
  if (req.query.courseId) {
    await loadManagedCourse(req.query.courseId, req.user);
    match.course = new mongoose.Types.ObjectId(String(req.query.courseId));
  } else if (req.user.role === 'teacher') {
    const own = await Course.find({ teacher: req.user._id }).distinct('_id');
    match.course = { $in: own };
  }
  match['auditTrail.0'] = { $exists: true };

  const entries = await Attendance.aggregate([
    { $match: match },
    { $unwind: '$auditTrail' },
    { $sort: { 'auditTrail.changedAt': -1 } },
    { $limit: 300 },
    { $lookup: { from: 'users', localField: 'student', foreignField: '_id', as: 'student' } },
    { $lookup: { from: 'users', localField: 'auditTrail.changedBy', foreignField: '_id', as: 'changedBy' } },
    { $lookup: { from: 'courses', localField: 'course', foreignField: '_id', as: 'course' } },
    { $unwind: '$student' },
    { $unwind: '$course' },
    { $unwind: { path: '$changedBy', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: '$auditTrail._id',
        recordId: '$_id',
        date: 1,
        currentStatus: '$status',
        previousStatus: '$auditTrail.previousStatus',
        newStatus: '$auditTrail.newStatus',
        reason: '$auditTrail.reason',
        changedAt: '$auditTrail.changedAt',
        changedByName: { $ifNull: ['$changedBy.name', 'Deleted user'] },
        changedByRole: '$changedBy.role',
        studentName: '$student.name',
        rollNumber: '$student.rollNumber',
        courseCode: '$course.code',
        courseName: '$course.name',
      },
    },
  ]);
  res.json({
    success: true,
    count: entries.length,
    entries: entries.map((e) => ({ ...e, date: toISODay(e.date) })),
  });
});

// GET /api/attendance/me?courseId=  (student) - own attendance history
exports.getMyAttendance = asyncHandler(async (req, res) => {
  const filter = { student: req.user._id };
  if (req.query.courseId) {
    if (!mongoose.Types.ObjectId.isValid(req.query.courseId)) throw ApiError.badRequest('Invalid courseId');
    filter.course = req.query.courseId;
  }
  const records = await Attendance.find(filter)
    .populate('course', 'code name')
    .sort({ date: -1 })
    .limit(200);
  res.json({
    success: true,
    records: records.map((r) => ({
      _id: r._id,
      date: toISODay(r.date),
      status: r.status,
      course: r.course,
      edited: r.auditTrail.length > 0,
    })),
  });
});
