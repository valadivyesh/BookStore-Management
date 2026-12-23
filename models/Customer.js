const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    name: {type:String,required:true,trim:true},
    email: {type:String,required:true,trim:true},
    mobile: {type:String,required:true,unique:true,trim:true},
    address: {type:String,required:true,trim:true}
}, { timestamps: true });

module.exports = mongoose.model("Customer", schema);
