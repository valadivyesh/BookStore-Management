const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { fail } = require("../utils/crud");

const safe = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });
const checkPassword = (p) => {
    if (typeof p !== "string" || p.length < 6) throw fail(400, "Password must be at least 6 characters");
};

const register = async (req, res) => {
    const { name, email, password, mobile, role } = req.body;
    checkPassword(password);
    const mail = String(email || "").trim().toLowerCase();
    if (await User.exists({ email: mail })) throw fail(409, "Email already exists");

    // First user becomes Admin. After that only an Admin can assign roles.
    let finalRole = "Customer";
    if (!(await User.exists({}))) finalRole = "Admin";
    else {
        try {
            const token = req.headers.authorization?.split(" ")[1];
            if (jwt.verify(token, process.env.JWT_SECRET).role === "Admin") finalRole = role || "Customer";
        } catch {}
    }
    const user = await User.create({ name, email: mail, mobile, role: finalRole, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ success: true, message: "Registration successful", user: safe(user) });
};

const login = async (req, res) => {
    const email = String(req.body.email || "").trim();
    const user = await User.findOne({ email: { $in: [email, email.toLowerCase()] } });
    if (!user || !(await bcrypt.compare(String(req.body.password || ""), user.password)))
        throw fail(401, "Invalid email or password");
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || "7d" });
    res.json({ success: true, token, user: safe(user) });
};

const changePassword = async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    checkPassword(newPassword);
    const user = await User.findById(req.user.id);
    if (!user || !(await bcrypt.compare(String(oldPassword || ""), user.password)))
        throw fail(400, "Old password is incorrect");
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ success: true, message: "Password changed" });
};

module.exports = { register, login, changePassword };
