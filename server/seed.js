/* Seeds demo users, courses, enrolments and ~4 weeks of attendance history.
 * Usage: npm run seed              (no-op if demo data already exists)
 *        npm run seed -- --reset   (wipes AttendTrack collections first - demo data only!) */
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Course = require('./models/Course');
const Attendance = require('./models/Attendance');
const { todayISO, parseDay } = require('./utils/date');

const STUDENTS = [
  ['Aarav Sharma', 'student@attendtrack.edu', 'CSE21001'],
  ['Diya Patel', 'diya@attendtrack.edu', 'CSE21002'],
  ['Kabir Mehta', 'kabir@attendtrack.edu', 'CSE21003'],
  ['Ananya Iyer', 'ananya@attendtrack.edu', 'CSE21004'],
  ['Rohan Verma', 'rohan@attendtrack.edu', 'CSE21005'],
  ['Saanvi Reddy', 'saanvi@attendtrack.edu', 'CSE21006'],
  ['Vihaan Gupta', 'vihaan@attendtrack.edu', 'CSE21007'],
  ['Ishita Nair', 'ishita@attendtrack.edu', 'CSE21008'],
  ['Arjun Singh', 'arjun@attendtrack.edu', 'CSE21009'],
  ['Meera Joshi', 'meera@attendtrack.edu', 'CSE21010'],
  ['Kunal Desai', 'kunal@attendtrack.edu', 'CSE21011'],
  ['Priya Menon', 'priya@attendtrack.edu', 'CSE21012'],
];

// Deterministic pseudo-random so every seed produces the same history.
let seed = 42;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

// Past weekdays (oldest first), excluding today.
const pastWeekdays = (count) => {
  const days = [];
  const d = parseDay(todayISO());
  while (days.length < count) {
    d.setUTCDate(d.getUTCDate() - 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) days.unshift(new Date(d));
  }
  return days;
};

const run = async () => {
  await connectDB();
  const reset = process.argv.includes('--reset');
  if (!reset && (await User.exists({ email: 'admin@attendtrack.edu' }))) {
    console.log('Demo data already present - skipping. Run `npm run seed -- --reset` to wipe and reseed.');
    await mongoose.disconnect();
    return;
  }
  if (reset) {
    // Explicit, opt-in wipe of the demo collections only.
    await Promise.all([User.deleteMany({}), Course.deleteMany({}), Attendance.deleteMany({})]);
  }
  await Promise.all([User.syncIndexes(), Course.syncIndexes(), Attendance.syncIndexes()]);

  const admin = await User.create({ name: 'Asha Admin', email: 'admin@attendtrack.edu', password: 'Admin@123', role: 'admin', department: 'Administration' });
  const teacher = await User.create({ name: 'Dr. Rajesh Kumar', email: 'teacher@attendtrack.edu', password: 'Teacher@123', role: 'teacher', department: 'Computer Science' });
  const teacher2 = await User.create({ name: 'Prof. Neha Kapoor', email: 'neha@attendtrack.edu', password: 'Teacher@123', role: 'teacher', department: 'Computer Science' });

  const students = [];
  for (const [name, email, rollNumber] of STUDENTS) {
    // eslint-disable-next-line no-await-in-loop
    students.push(await User.create({ name, email, password: 'Student@123', role: 'student', rollNumber, department: 'Computer Science' }));
  }
  const ids = students.map((s) => s._id);

  const courses = await Course.create([
    { code: 'CS101', name: 'Data Structures', className: 'CSE-3A', semester: 3, teacher: teacher._id, students: ids, requiredPercentage: 75, description: 'Arrays, linked lists, trees, graphs and hashing.' },
    { code: 'CS102', name: 'Operating Systems', className: 'CSE-3A', semester: 3, teacher: teacher._id, students: ids.slice(0, 10), requiredPercentage: 75, description: 'Processes, scheduling, memory and file systems.' },
    { code: 'CS103', name: 'Database Systems', className: 'CSE-3A', semester: 3, teacher: teacher2._id, students: ids, requiredPercentage: 80, description: 'Relational model, SQL, indexing and transactions.' },
  ]);

  // Per-student attendance tendency per course (index 0 = demo student).
  const tendency = (courseIdx, studentIdx) => {
    if (studentIdx === 0) return [0.9, 0.58, 0.86][courseIdx]; // demo student: shortage in CS102
    if (studentIdx === 4 || studentIdx === 9) return 0.62; // chronic shortage
    return 0.78 + rand() * 0.2;
  };

  const days = pastWeekdays(20);
  const docs = [];
  courses.forEach((course, ci) => {
    days.forEach((date) => {
      course.students.forEach((sid) => {
        const si = ids.findIndex((x) => x.equals(sid));
        const r = rand();
        const p = tendency(ci, si);
        const status = r < p - 0.06 ? 'present' : r < p ? 'late' : 'absent';
        docs.push({ course: course._id, student: sid, date, status, markedBy: course.teacher, auditTrail: [] });
      });
    });
  });

  // A couple of edited records so the audit trail has history.
  const edit = docs.find((d) => d.course.equals(courses[0]._id) && d.student.equals(ids[1]) && d.status === 'absent');
  if (edit) {
    edit.auditTrail.push({ previousStatus: 'absent', newStatus: 'present', reason: 'Student was present - marked absent by mistake', changedBy: teacher._id, changedAt: new Date() });
    edit.status = 'present';
  }
  const edit2 = docs.find((d) => d.course.equals(courses[1]._id) && d.student.equals(ids[2]) && d.status === 'present');
  if (edit2) {
    edit2.auditTrail.push({ previousStatus: 'present', newStatus: 'late', reason: 'Arrived 20 minutes after roll call', changedBy: admin._id, changedAt: new Date() });
    edit2.status = 'late';
  }

  await Attendance.insertMany(docs);
  console.log(`Seeded: ${3 + students.length} users, ${courses.length} courses, ${docs.length} attendance records`);
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
