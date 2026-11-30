const router = require('express').Router();
const ctrl = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

// RBAC: every user-management route is admin-only.
router.use(protect, authorize('admin'));

router.route('/').get(ctrl.listUsers).post(ctrl.createUser);
router.route('/:id').all(validateObjectId('id')).patch(ctrl.updateUser).delete(ctrl.deleteUser);

module.exports = router;
