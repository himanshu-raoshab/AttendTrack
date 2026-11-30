const router = require('express').Router();
const ctrl = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/me', authorize('student'), ctrl.getMyReport);
router.get('/overview', authorize('teacher', 'admin'), ctrl.getOverview);
router.get('/percentage', authorize('teacher', 'admin'), ctrl.getPercentages);
router.get('/shortage', authorize('teacher', 'admin'), ctrl.getShortage);

module.exports = router;
