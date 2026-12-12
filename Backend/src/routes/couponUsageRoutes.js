const router = require('express').Router();
const c = require('../controllers/couponUsageController');
const { protectStaff } = require('../middleware/authMiddleware');

router.use(protectStaff);
router.get('/', c.getAllUsage);
router.get('/coupon/:couponId', c.getUsageByCoupon);
router.get('/customer/:customerId', c.getUsageByCustomer);

module.exports = router;
