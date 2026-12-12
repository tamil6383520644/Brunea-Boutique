const router = require('express').Router();
const c = require('../controllers/userController');
const { protectStaff, adminOnly } = require('../middleware/authMiddleware');

router.post('/login', c.login);
router.get('/me', protectStaff, c.getMe);

router.use(protectStaff, adminOnly);
router.route('/').post(c.createUser).get(c.getUsers);
router.route('/:id').get(c.getUser).put(c.updateUser).delete(c.deleteUser);

module.exports = router;
