const crud = require("../utils/crud");
const { fail } = crud;
const Author = require("../models/Author");
const Book = require("../models/Book");

module.exports = crud({
    Model: Author, key: "author", plural: "authors", label: "Author",
    fields: ["name", "country", "email"],
    blockers: [[Book, "authorId", "books"]]
});
