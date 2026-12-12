const router = require('express').Router();
const c = require('../controllers/orderController');
const { protectCustomer, protectStaff, protectAny } = require('../middleware/authMiddleware');

router.route('/').post(protectCustomer, c.createOrder).get(protectStaff, c.getAllOrders);
router.get('/my', protectCustomer, c.getMyOrders); // must stay above /:id
router.get('/stats', protectStaff, c.getOrderStats); // must stay above /:id
router.get('/:id', protectAny, c.getOrder);
router.put('/:id/status', protectStaff, c.updateOrderStatus);
router.put('/:id/cancel', protectCustomer, c.cancelOrder);

module.exports = router;
