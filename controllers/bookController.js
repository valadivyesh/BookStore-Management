const crud = require("../utils/crud");
const { fail } = crud;
const Book = require("../models/Book");
const Order = require("../models/Order");
const Category = require("../models/Category");
const Author = require("../models/Author");

module.exports = crud({
    Model: Book, key: "book", plural: "books", label: "Book",
    fields: ["title", "isbn", "categoryId", "authorId", "price", "stock"],
    blockers: [[Order, "bookId", "orders"]],
    populate: ["categoryId", "authorId"],
    file: { field: "cover", dir: "covers" },
    prepare: async (d) => {
        if (d.categoryId && !(await Category.exists({ _id: d.categoryId }))) throw fail(404, "Category not found");
        if (d.authorId && !(await Author.exists({ _id: d.authorId }))) throw fail(404, "Author not found");
    }
});
