const mongoose = require('mongoose');
const Course = require('../models/Course');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const TEACHER_FIELDS = 'name email department';
const STUDENT_FIELDS = 'name email rollNumber department';

// Loads a course and checks the current user may see it (admin / owning teacher / enrolled student).
const loadAccessibleCourse = async (courseId, user) => {
  const course = await Course.findById(courseId);
  if (!course) throw ApiError.notFound('Course not found');
  const isOwner = course.teacher.equals(user._id);
  const isEnrolled = course.students.some((s) => s.equals(user._id));
  if (user.role === 'admin' || (user.role === 'teacher' && isOwner) || (user.role === 'student' && isEnrolled)) {
    return course;
  }
  throw ApiError.forbidden('You do not have access to this course');
};

const assertTeacher = async (teacherId) => {
  if (!mongoose.Types.ObjectId.isValid(teacherId)) throw ApiError.badRequest('A valid teacher id is required');
  const teacher = await User.findById(teacherId);
  if (!teacher || teacher.role !== 'teacher') throw ApiError.badRequest('Assigned user must be a teacher');
};

// GET /api/courses  (protected) - scoped by role
exports.getCourses = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'teacher') filter.teacher = req.user._id;
  if (req.user.role === 'student') filter.students = req.user._id;
  const courses = await Course.find(filter).populate('teacher', TEACHER_FIELDS).sort({ code: 1 });
  res.json({ success: true, count: courses.length, courses });
});

// GET /api/courses/:id  (protected)
exports.getCourse = asyncHandler(async (req, res) => {
  const course = await loadAccessibleCourse(req.params.id, req.user);
  await course.populate([
    { path: 'teacher', select: TEACHER_FIELDS },
    { path: 'students', select: STUDENT_FIELDS, options: { sort: { rollNumber: 1 } } },
  ]);
  // Students only see their own enrolment, not classmates' details.
  if (req.user.role === 'student') course.students = course.students.filter((s) => s._id.equals(req.user._id));
  res.json({ success: true, course });
});

// POST /api/courses  (admin)
exports.createCourse = asyncHandler(async (req, res) => {
  const { code, name, className, semester, description, teacher, requiredPercentage } = req.body;
  await assertTeacher(teacher);
  const course = await Course.create({ code, name, className, semester, description, teacher, requiredPercentage });
  await course.populate('teacher', TEACHER_FIELDS);
  res.status(201).json({ success: true, course });
});

// PUT /api/courses/:id  (admin)
exports.updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw ApiError.notFound('Course not found');
  if (req.body.teacher) await assertTeacher(req.body.teacher);

  for (const key of ['code', 'name', 'className', 'semester', 'description', 'teacher', 'requiredPercentage']) {
    if (req.body[key] !== undefined) course[key] = req.body[key];
  }
  await course.save();
  await course.populate('teacher', TEACHER_FIELDS);
  res.json({ success: true, course });
});

// DELETE /api/courses/:id  (admin) - also removes its attendance records
exports.deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw ApiError.notFound('Course not found');
  const { deletedCount } = await Attendance.deleteMany({ course: course._id });
  await course.deleteOne();
  res.json({ success: true, message: `Course deleted with ${deletedCount} attendance record(s)` });
});

// POST /api/courses/:id/enroll  { studentIds: [] }  (admin)
exports.enrollStudents = asyncHandler(async (req, res) => {
  const { studentIds } = req.body;
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw ApiError.badRequest('studentIds must be a non-empty array');
  }
  if (studentIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
    throw ApiError.badRequest('studentIds contains an invalid id');
  }
  const course = await Course.findById(req.params.id);
  if (!course) throw ApiError.notFound('Course not found');

  const students = await User.find({ _id: { $in: studentIds }, role: 'student' }).select('_id');
  if (students.length !== new Set(studentIds.map(String)).size) {
    throw ApiError.badRequest('Every id must belong to an existing student');
  }
  const before = course.students.length;
  course.students.addToSet(...students.map((s) => s._id));
  await course.save();
  await course.populate([
    { path: 'teacher', select: TEACHER_FIELDS },
    { path: 'students', select: STUDENT_FIELDS, options: { sort: { rollNumber: 1 } } },
  ]);
  res.json({ success: true, added: course.students.length - before, course });
});

// DELETE /api/courses/:id/enroll/:studentId  (admin)
exports.unenrollStudent = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndUpdate(
    req.params.id,
    { $pull: { students: req.params.studentId } },
    { new: true }
  ).populate([
    { path: 'teacher', select: TEACHER_FIELDS },
    { path: 'students', select: STUDENT_FIELDS, options: { sort: { rollNumber: 1 } } },
  ]);
  if (!course) throw ApiError.notFound('Course not found');
  res.json({ success: true, course });
});

exports.loadAccessibleCourse = loadAccessibleCourse;
