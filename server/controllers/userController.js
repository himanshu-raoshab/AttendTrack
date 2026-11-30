const User = require('../models/User');
const Course = require('../models/Course');
const Attendance = require('../models/Attendance');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/users?role=student&q=ana   (admin)
exports.listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) {
    if (!User.ROLES.includes(req.query.role)) throw ApiError.badRequest('Unknown role filter');
    filter.role = req.query.role;
  }
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { rollNumber: rx }];
  }
  const users = await User.find(filter).sort({ role: 1, name: 1 }).limit(500);
  res.json({ success: true, count: users.length, users });
});

// POST /api/users   (admin) - can create any role, including admin
exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, rollNumber, department } = req.body;
  const user = await User.create({
    name,
    email,
    password,
    role,
    rollNumber: role === 'student' ? rollNumber : undefined,
    department,
  });
  res.status(201).json({ success: true, user });
});

// PATCH /api/users/:id   (admin)
exports.updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const allowed = ['name', 'email', 'role', 'rollNumber', 'department', 'isActive', 'password'];
  for (const key of allowed) {
    if (req.body[key] !== undefined && req.body[key] !== '') user[key] = req.body[key];
  }
  if (user._id.equals(req.user._id) && (user.role !== 'admin' || user.isActive === false)) {
    throw ApiError.badRequest('You cannot demote or deactivate your own admin account');
  }
  if (user.role !== 'student') user.rollNumber = undefined;
  await user.save(); // runs schema validation + password hashing
  res.json({ success: true, user });
});

// DELETE /api/users/:id   (admin)
exports.deleteUser = asyncHandler(async (req, res) => {
  if (req.user._id.equals(req.params.id)) throw ApiError.badRequest('You cannot delete your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  if (user.role === 'teacher') {
    const teaching = await Course.countDocuments({ teacher: user._id });
    if (teaching) throw ApiError.conflict(`Reassign this teacher's ${teaching} course(s) before deleting`);
  }
  await Course.updateMany({ students: user._id }, { $pull: { students: user._id } });
  await Attendance.deleteMany({ student: user._id });
  await user.deleteOne();
  res.json({ success: true, message: 'User deleted' });
});
