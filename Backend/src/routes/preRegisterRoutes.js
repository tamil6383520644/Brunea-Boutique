const router = require('express').Router();
const c = require('../controllers/preRegisterController');
const { protectCustomer, protectStaff } = require('../middleware/authMiddleware');

// Public: what the website shows (only items with slots left).
router.get('/items/public', c.getPublicItems); // must stay above /items/:id
router.get('/items/public/:id', c.getPublicItem);

// Customer: reserve, list and cancel their own pre-registrations.
router.post('/', protectCustomer, c.createRegistration);
router.get('/mine', protectCustomer, c.getMyRegistrations);
router.put('/mine/:id/cancel', protectCustomer, c.cancelMyRegistration);

// Staff.
router.route('/items').get(protectStaff, c.getItems).post(protectStaff, c.createItem);
router
  .route('/items/:id')
  .get(protectStaff, c.getItem)
  .put(protectStaff, c.updateItem)
  .delete(protectStaff, c.deleteItem);
router.get('/registrations', protectStaff, c.getRegistrations);
router.put('/registrations/:id', protectStaff, c.updateRegistration);

module.exports = router;
