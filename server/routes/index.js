const router = require('express').Router();
const { todayISO } = require('../utils/date');

router.get('/', (_req, res) => res.json({ success: true, message: 'AttendTrack API' }));
router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', today: todayISO() }));

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/courses', require('./courseRoutes'));
router.use('/attendance', require('./attendanceRoutes'));
router.use('/reports', require('./reportRoutes'));

module.exports = router;
