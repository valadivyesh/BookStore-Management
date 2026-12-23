const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    title: {type:String,required:true,trim:true},
    isbn: {type:String,required:true,unique:true,trim:true},
    categoryId: {type:mongoose.Schema.Types.ObjectId,ref:"Category",required:true},
    authorId: {type:mongoose.Schema.Types.ObjectId,ref:"Author",required:true},
    price: {type:Number,required:true,min:0},
    stock: {type:Number,required:true,min:0},
    cover: {type:String,default:""}
}, { timestamps: true });

module.exports = mongoose.model("Book", schema);
