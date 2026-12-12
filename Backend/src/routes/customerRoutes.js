const router = require('express').Router();
const c = require('../controllers/customerController');
const { protectCustomer, protectStaff } = require('../middleware/authMiddleware');

router.post('/register', c.register);
router.post('/login', c.login);
router.post('/forgot-password', c.forgotPassword);
router.post('/reset-password', c.resetPassword);
router.route('/me').get(protectCustomer, c.getMe).put(protectCustomer, c.updateMe);

router.get('/', protectStaff, c.getCustomers);
router.get('/:id', protectStaff, c.getCustomer);
router.put('/:id/status', protectStaff, c.updateStatus);

module.exports = router;
