const router = require('express').Router();
const c = require('../controllers/reviewController');
const { protectCustomer, protectStaff, protectAny } = require('../middleware/authMiddleware');

router.route('/').get(protectStaff, c.getReviews).post(protectCustomer, c.createReview);
router.get('/item/:itemId', c.getItemReviews);
router.get('/my', protectCustomer, c.getMyReviews); // must stay above /:id
router.route('/:id').put(protectCustomer, c.updateReview).delete(protectAny, c.deleteReview);
router.put('/:id/reply', protectStaff, c.replyToReview);
router.put('/:id/status', protectStaff, c.updateReviewStatus);

module.exports = router;
