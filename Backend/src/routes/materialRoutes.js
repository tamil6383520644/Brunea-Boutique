const router = require('express').Router();
const c = require('../controllers/materialController');
const { protectStaff } = require('../middleware/authMiddleware');

router.route('/').get(c.getMaterials).post(protectStaff, c.createMaterial);
router.route('/:id').put(protectStaff, c.updateMaterial).delete(protectStaff, c.deleteMaterial);

module.exports = router;
