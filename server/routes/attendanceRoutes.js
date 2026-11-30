const router = require('express').Router();
const ctrl = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);

// Student
router.get('/me', authorize('student'), ctrl.getMyAttendance);

// Teacher / admin
router.get('/audit', authorize('teacher', 'admin'), ctrl.getAuditTrail);
router
  .route('/course/:courseId')
  .all(validateObjectId('courseId'), authorize('teacher', 'admin'))
  .get(ctrl.getRoster)
  .post(ctrl.markBulk);
router.get('/course/:courseId/sessions', validateObjectId('courseId'), authorize('teacher', 'admin'), ctrl.getSessions);
router.patch('/:id', validateObjectId('id'), authorize('teacher', 'admin'), ctrl.updateRecord);

module.exports = router;
