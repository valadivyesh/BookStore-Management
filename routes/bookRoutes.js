const router = require("express").Router();
const c = require("../controllers/bookController");
const verifyToken = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const staff = authorize("Admin", "Manager", "Cashier");
const editors = authorize("Admin", "Manager");

router.get("/", verifyToken, staff, c.list);
router.get("/:id", verifyToken, staff, c.get);
router.post("/", verifyToken, editors, upload.single("cover"), c.add);
router.put("/:id", verifyToken, editors, upload.single("cover"), c.update);
router.delete("/:id", verifyToken, authorize("Admin"), c.remove);

module.exports = router;
