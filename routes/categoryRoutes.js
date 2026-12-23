const router = require("express").Router();
const c = require("../controllers/categoryController");
const verifyToken = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const staff = authorize("Admin", "Manager", "Cashier");
const editors = authorize("Admin", "Manager");

router.get("/", verifyToken, staff, c.list);
router.get("/:id", verifyToken, staff, c.get);
router.post("/", verifyToken, editors, c.add);
router.put("/:id", verifyToken, editors, c.update);
router.delete("/:id", verifyToken, authorize("Admin"), c.remove);

module.exports = router;
