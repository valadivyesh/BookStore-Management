const crud = require("../utils/crud");
const { fail } = crud;
const Category = require("../models/Category");
const Book = require("../models/Book");

module.exports = crud({
    Model: Category, key: "category", plural: "categories", label: "Category",
    fields: ["name", "description"],
    blockers: [[Book, "categoryId", "books"]]
});
