import Course from "../models/Course.js";
import User from "../models/User.js";

export async function listCourses(req, res, next) {
  try {
    const filter = req.user.role === "student"
      ? { students: req.user._id, active: true }
      : req.user.role === "teacher" ? { teacher: req.user._id } : {};
    const courses = await Course.find(filter).populate("teacher", "name email").populate("students", "name email studentId").sort({ createdAt: -1 });
    res.json({ courses });
  } catch (e) { next(e); }
}

export async function getCourse(req, res, next) {
  try {
    const course = await Course.findById(req.params.id).populate("teacher", "name").populate("students", "name email studentId");
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (req.user.role === "student" && !course.students.some(s => s._id.equals(req.user._id))) return res.status(403).json({ message: "Not enrolled in this course" });
    if (req.user.role === "teacher" && !course.teacher._id.equals(req.user._id)) return res.status(403).json({ message: "Not your course" });
    res.json({ course });
  } catch (e) { next(e); }
}

export async function createCourse(req, res, next) {
  try {
    const { title, code, subject, className, teacherId } = req.body;
    const teacher = req.user.role === "teacher" ? req.user._id : (teacherId || req.user._id);
    const teacherUser = await User.findById(teacher);
    if (!teacherUser || !["teacher", "admin"].includes(teacherUser.role)) return res.status(400).json({ message: "Select a valid teacher account" });
    const course = await Course.create({ title, code, subject, className, teacher });
    res.status(201).json({ course });
  } catch (e) { next(e); }
}

export async function enrolStudent(req, res, next) {
  try {
    const { studentId } = req.body;
    const [course, student] = await Promise.all([Course.findById(req.params.id), User.findById(studentId)]);
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (req.user.role === "teacher" && !course.teacher.equals(req.user._id)) return res.status(403).json({ message: "Not your course" });
    if (!student || student.role !== "student") return res.status(400).json({ message: "Valid student account required" });
    if (!course.students.some(id => id.equals(student._id))) course.students.push(student._id);
    await course.save();
    res.json({ message: "Student enrolled", course });
  } catch (e) { next(e); }
}
