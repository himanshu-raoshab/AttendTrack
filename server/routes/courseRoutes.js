const router = require('express').Router();
const ctrl = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);

router.route('/').get(ctrl.getCourses).post(authorize('admin'), ctrl.createCourse);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(ctrl.getCourse)
  .put(authorize('admin'), ctrl.updateCourse)
  .delete(authorize('admin'), ctrl.deleteCourse);

router.post('/:id/enroll', validateObjectId('id'), authorize('admin'), ctrl.enrollStudents);
router.delete('/:id/enroll/:studentId', validateObjectId('id', 'studentId'), authorize('admin'), ctrl.unenrollStudent);

module.exports = router;
