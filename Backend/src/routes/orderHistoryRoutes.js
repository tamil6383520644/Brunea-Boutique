const router = require('express').Router();
const c = require('../controllers/orderHistoryController');
const { protectStaff, protectAny } = require('../middleware/authMiddleware');

router.get('/', protectStaff, c.getAllHistory);
router.get('/:orderId', protectAny, c.getOrderHistory);
router.post('/', protectStaff, c.addHistoryEntry);

module.exports = router;
