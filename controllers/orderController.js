const crud = require("../utils/crud");
const { fail } = crud;
const Order = require("../models/Order");
const Book = require("../models/Book");
const Customer = require("../models/Customer");

// Allowed status changes
const NEXT = { Pending: ["Shipped", "Cancelled"], Shipped: ["Delivered", "Cancelled"], Delivered: [], Cancelled: [] };
const restock = (bookId, qty) => Book.updateOne({ _id: bookId }, { $inc: { stock: qty } });
// Atomic: stock can never go below zero
const reserve = async (bookId, qty) => {
    if (!Number.isInteger(qty) || qty < 1) throw fail(400, "Quantity must be a whole number, 1 or more");
    const book = await Book.findOneAndUpdate({ _id: bookId, stock: { $gte: qty } }, { $inc: { stock: -qty } });
    if (!book) throw fail(409, "Book not found or not enough stock");
    return book;
};
const find = async (id) => {
    const order = await Order.findById(id);
    if (!order) throw fail(404, "Order not found");
    return order;
};
const checkCustomer = async (id) => {
    if (!(await Customer.exists({ _id: id }))) throw fail(404, "Customer not found");
};

const c = crud({ Model: Order, key: "order", plural: "orders", label: "Order", fields: [], populate: ["customerId", "bookId"] });

c.add = async (req, res) => {
    const { customerId, bookId } = req.body;
    const quantity = Number(req.body.quantity);
    await checkCustomer(customerId);
    const book = await reserve(bookId, quantity);
    try {
        const order = await Order.create({ customerId, bookId, quantity, price: book.price, total: book.price * quantity });
        res.status(201).json({ success: true, message: "Order placed", order });
    } catch (error) {
        await restock(bookId, quantity);
        throw error;
    }
};

c.update = async (req, res) => {
    const order = await find(req.params.id);
    if (order.status !== "Pending") throw fail(400, "Only pending orders can be edited");
    const customerId = req.body.customerId || order.customerId;
    const bookId = req.body.bookId || String(order.bookId);
    const quantity = Number(req.body.quantity ?? order.quantity);
    await checkCustomer(customerId);
    await restock(order.bookId, order.quantity);
    let book;
    try {
        book = await reserve(bookId, quantity);
    } catch (error) {
        await restock(order.bookId, -order.quantity);
        throw error;
    }
    const price = String(order.bookId) === String(bookId) ? order.price : book.price;
    order.set({ customerId, bookId, quantity, price, total: price * quantity });
    await order.save();
    res.json({ success: true, message: "Order updated", order });
};

c.remove = async (req, res) => {
    const order = await find(req.params.id);
    await order.deleteOne();
    if (["Pending", "Shipped"].includes(order.status)) await restock(order.bookId, order.quantity);
    res.json({ success: true, message: "Order deleted" });
};

c.changeStatus = async (req, res) => {
    const order = await find(req.params.id);
    const { status } = req.body;
    if (!NEXT[order.status].includes(status)) throw fail(400, `Cannot change ${order.status} to ${status}`);
    const updated = await Order.findOneAndUpdate({ _id: order._id, status: order.status }, { status }, { returnDocument: "after" });
    if (!updated) throw fail(409, "Order was just changed, refresh and try again");
    if (status === "Cancelled") await restock(order.bookId, order.quantity);
    res.json({ success: true, message: "Status updated", order: updated });
};

module.exports = c;
