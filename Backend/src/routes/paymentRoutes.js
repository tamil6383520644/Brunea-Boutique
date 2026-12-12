const router = require('express').Router();
const c = require('../controllers/paymentController');
const { protectStaff, protectAny } = require('../middleware/authMiddleware');

router.post('/create', protectAny, c.createPayment);
router.post('/verify', protectStaff, c.verifyPayment);
router.get('/order/:orderId', protectAny, c.getPaymentByOrder); // must stay above /:id
router.get('/:id', protectAny, c.getPayment);
router.put('/:id/refund', protectStaff, c.refundPayment);

module.exports = router;
