const router = require('express').Router();
const c = require('../controllers/addressController');
const { protectCustomer, protectStaff } = require('../middleware/authMiddleware');

// Staff read-only list; must stay above the customer-only routes.
router.get('/admin', protectStaff, c.adminList);

router.use(protectCustomer);
router.route('/').post(c.createAddress).get(c.getAddresses);
router.route('/:id').put(c.updateAddress).delete(c.deleteAddress);
router.put('/:id/default', c.setDefault);

module.exports = router;
