const router = require('express').Router();
const c = require('../controllers/testimonialController');
const { protectStaff } = require('../middleware/authMiddleware');

// Public: what the website shows.
router.get('/public', c.getPublicTestimonials); // must stay above /:id

router.use(protectStaff);
router.route('/').get(c.getTestimonials).post(c.createTestimonial);
router.route('/:id').get(c.getTestimonial).put(c.updateTestimonial).delete(c.deleteTestimonial);

module.exports = router;
