const Category = require("../models/Category");
const Author = require("../models/Author");
const Book = require("../models/Book");
const Customer = require("../models/Customer");
const Order = require("../models/Order");

const getDashboard = async (req, res) => {
    const [totalCategories, totalAuthors, totalBooks, totalCustomers, totalOrders, lowStock, sales] = await Promise.all([
        Category.countDocuments(), Author.countDocuments(), Book.countDocuments(),
        Customer.countDocuments(), Order.countDocuments(), Book.countDocuments({ stock: { $lt: 5 } }),
        Order.aggregate([{ $match: { status: "Delivered" } }, { $group: { _id: null, total: { $sum: "$total" } } }])
    ]);
    res.json({ success: true, dashboard: { totalCategories, totalAuthors, totalBooks, totalCustomers, totalOrders, lowStock, revenue: sales[0]?.total || 0 } });
};

module.exports = { getDashboard };
