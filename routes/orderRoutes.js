const router = require("express").Router();
const c = require("../controllers/orderController");
const verifyToken = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const staff = authorize("Admin", "Manager", "Cashier");
const editors = authorize("Admin", "Manager", "Cashier");

router.get("/", verifyToken, staff, c.list);
router.get("/:id", verifyToken, staff, c.get);
router.post("/", verifyToken, editors, c.add);
router.put("/:id", verifyToken, editors, c.update);
router.patch("/:id/status", verifyToken, editors, c.changeStatus);
router.delete("/:id", verifyToken, authorize("Admin"), c.remove);

module.exports = router;
