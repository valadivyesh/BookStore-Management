const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const fs = require("fs");

dotenv.config();
if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error("Set MONGO_URI and JWT_SECRET in .env (see .env.example)");
    process.exit(1);
}
["covers"].forEach((d) => fs.mkdirSync(path.join(__dirname, "uploads", d), { recursive: true }));

const app = express();
require("./config/db")();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads/covers", express.static(path.join(__dirname, "uploads/covers")));

app.use("/api", require("./routes/authRoutes"));
Object.entries({ categories: "category", authors: "author", books: "book", customers: "customer", orders: "order" })
    .forEach(([url, name]) => app.use(`/api/${url}`, require(`./routes/${name}Routes`)));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));

app.use((req, res) => res.status(404).json({ success: false, message: "API Not Found" }));

app.use((err, req, res, next) => {
    if (req.file) fs.unlink(req.file.path, () => {});
    let status = err.status || 500;
    let message = err.message;
    if (["ValidationError", "CastError", "MulterError"].includes(err.name) || /^Only /.test(message)) status = 400;
    if (err.code === 11000) { status = 409; message = "This record already exists"; }
    if (status === 500) { console.error(err); message = "Something went wrong"; }
    res.status(status).json({ success: false, message });
});

const PORT = process.env.PORT || 9000;
app.listen(PORT, () => console.log(`Server Running on http://localhost:${PORT}`));
