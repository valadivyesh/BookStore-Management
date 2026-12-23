const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    customerId: {type:mongoose.Schema.Types.ObjectId,ref:"Customer",required:true},
    bookId: {type:mongoose.Schema.Types.ObjectId,ref:"Book",required:true},
    quantity: {type:Number,required:true,min:1},
    price: {type:Number,required:true,min:0},
    total: {type:Number,required:true,min:0},
    status: {type:String,enum:["Pending","Shipped","Delivered","Cancelled"],default:"Pending"}
}, { timestamps: true });

module.exports = mongoose.model("Order", schema);
