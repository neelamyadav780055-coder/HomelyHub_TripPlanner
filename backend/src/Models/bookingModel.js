//which property?
// by which user?
//price
//dates
//guests
//paid

import mongoose from "mongoose";
import { type } from "node:os";
// import { toDate } from "validator";

const bookingSchema = new mongoose.Schema(
    {
        property:{
            type:mongoose.Schema.ObjectId,
            ref:"Property",
            required:[true,"Booking must belong to a Property"]
        },

        user:{
            type:mongoose.Schema.ObjectId,
            ref:"User",
            required:[true,"Booking must belong to a User"]
        },

        price:{
            type:Number,
            required:[true,"Booking must have a price"]
        },

        createdAt:{
            type:Date,
            default:Date.now()
        },

        paid:{
            type:Boolean,
            default:true
        },
        paymentStatus:{
            type:String,
            enum:["pending","confirmed","rejected"]
        },
        paymentReference:{
            type:String,
            trim:true,
            maxlength:64
        },

        fromDate:{
            type:Date
        },

        toDate:{
            type:Date
        },

        guests:{
            type:Number
        },

        numberOfnights:{
            type:Number
        },
    },

    {timestamps:true}
);

bookingSchema.pre(/^find/,function(){
    this.populate("user");
    
        this.populate({
        path:"property",
        select:"maximumGuest images propertyName address"
    });
})

const Booking = mongoose.model("Booking",bookingSchema);

export{Booking};
