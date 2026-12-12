const router = require('express').Router();
const c = require('../controllers/deliveryController');
const { protectStaff, protectAny } = require('../middleware/authMiddleware');

router.get('/:orderId', protectAny, c.getDelivery);
router.put('/:orderId', protectStaff, c.updateDelivery);

module.exports = router;
