const crud = require("../utils/crud");
const { fail } = crud;
const Customer = require("../models/Customer");
const Order = require("../models/Order");

module.exports = crud({
    Model: Customer, key: "customer", plural: "customers", label: "Customer",
    fields: ["name", "email", "mobile", "address"],
    blockers: [[Order, "customerId", "orders"]]
});
