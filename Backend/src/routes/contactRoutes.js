const router = require("express").Router();
const c = require("../controllers/contactController");
const { protectStaff } = require("../middleware/authMiddleware");

// Public: the website's contact form.
router.post("/", c.createMessage);

// Staff inbox.
router.get("/", protectStaff, c.getMessages);
router.get("/unread-count", protectStaff, c.getUnreadCount); // must stay above /:id
router
  .route("/:id")
  .get(protectStaff, c.getMessage)
  .put(protectStaff, c.updateMessage)
  .delete(protectStaff, c.deleteMessage);

module.exports = router;
