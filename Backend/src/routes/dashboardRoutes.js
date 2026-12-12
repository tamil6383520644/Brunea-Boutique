const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { protectStaff } = require('../middleware/authMiddleware');

router.get('/', protectStaff, c.getDashboard);

module.exports = router;
