import {Property} from "../Models/PropertyModel.js";
import {Booking} from "../Models/bookingModel.js";
import {User} from "../Models/userModel.js";

const isValidDateRange = (fromDate,toDate) => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    return Number.isFinite(start.getTime()) &&
        Number.isFinite(end.getTime()) &&
        start < end;
};

const hasDateConflict = (property,fromDate,toDate) =>
    property.currentBookings.some((booking) =>
        new Date(fromDate) < new Date(booking.toDate) &&
        new Date(toDate) > new Date(booking.fromDate)
    );

//create booking
const createBooking = async(req,res)=>{
    try{
        const {propertyId,fromDate,toDate,guests} = req.body;
        const paymentReference = String(req.body.paymentReference || "").trim();
        if(!propertyId || !isValidDateRange(fromDate,toDate) || !Number.isInteger(Number(guests)) || Number(guests) < 1){
            return res.status(400).json({
                success:false,
                message:"Complete booking details are required"
            });
        }
        if(paymentReference.length < 6 || paymentReference.length > 64){
            return res.status(400).json({
                success:false,
                message:"Enter a valid UPI transaction reference"
            });
        }

        const property = await Property.findById(propertyId);
        if(!property){
            return res.status(404).json({success:false,message:"Property not found"});
        }
        const propertyOwner = await User.findById(property.userId).select("upiId");
        const effectiveUpiId = String(propertyOwner?.upiId || property.upiId || "").trim();
        if(!effectiveUpiId){
            return res.status(400).json({
                success:false,
                message:"The host has not added a UPI payment ID for this property"
            });
        }
        if(Number(guests) > property.maximumGuest){
            return res.status(400).json({success:false,message:"Guest count exceeds this property's limit"});
        }
        if(hasDateConflict(property,fromDate,toDate)){
            return res.status(409).json({success:false,message:"These dates are no longer available"});
        }

        const nights = Math.ceil((new Date(toDate) - new Date(fromDate)) / 86400000);
        const newBooking = await Booking.create({
            user:req.user._id,
            property:property._id,
            price:property.price * nights,
            fromDate:new Date(fromDate),
            toDate:new Date(toDate),
            guests:Number(guests),
            numberOfnights:nights,
            paid:false,
            paymentStatus:"pending",
            paymentReference
        });

        property.currentBookings.push({
            bookingId:newBooking._id,
            fromDate:new Date(fromDate),
            toDate:new Date(toDate),
            userId:req.user._id
        });
        await property.save();

        return res.status(201).json({
            success:true,
            message:"Booking request submitted. Payment is pending host verification.",
            booking:newBooking
        });
    }catch(error){
        return res.status(400).json({
            success:false,
            message:error.message
        });
    }
}

//get my bookings
const getUserBookings = async(req,res)=>{
    try{
       const bookings = await Booking.find({
           user:req.user._id,
           paid:true
       });

       res.status(200).json({
          status:"success",
          data:{
           bookings
          }
       })

    }catch(error){
       res.status(401).json({
          status:"Fail",
          message:error.message
       })
    }
}

//get one booking details
const getBookingDetails = async(req,res)=>{
    try{
       const booking = await Booking.findById(req.params.bookingId);
       if(!booking){
           return res.status(404).json({status:"Fail",message:"Booking not found"});
       }

       const propertyId = booking.property?._id || booking.property;
       const isBookingOwner = booking.paid &&
           String(booking.user?._id || booking.user) === String(req.user._id);
       const isPropertyOwner = await Property.exists({
           _id:propertyId,
           userId:req.user._id
       });
       if(!isBookingOwner && !isPropertyOwner){
           return res.status(403).json({status:"Fail",message:"You are not allowed to view this booking"});
       }

       res.status(200).json({
          status:"success",
          data:{
             bookings:booking
          }
       })

    }catch(error){
        res.status(401).json({
          status:"Fail",
          message:error.message
        })
    }
}

const getHostPendingBookings = async(req,res)=>{
    try{
        const propertyIds = await Property.distinct("_id",{userId:req.user._id});
        const bookings = await Booking.find({
            property:{$in:propertyIds},
            $or:[
                {paymentStatus:"pending"},
                {paymentStatus:{$exists:false},paid:false}
            ]
        }).sort({createdAt:-1});

        return res.status(200).json({
            success:true,
            data:{bookings}
        });
    }catch(error){
        return res.status(500).json({success:false,message:error.message});
    }
};

const updateHostPayment = async(req,res)=>{
    try{
        const {action} = req.params;
        if(!["confirm","reject"].includes(action)){
            return res.status(400).json({success:false,message:"Invalid payment action"});
        }

        const booking = await Booking.findById(req.params.bookingId);
        if(!booking){
            return res.status(404).json({success:false,message:"Booking not found"});
        }

        const propertyId = booking.property?._id || booking.property;
        const property = await Property.findOne({
            _id:propertyId,
            userId:req.user._id
        });
        if(!property){
            return res.status(403).json({success:false,message:"Only the property host can update this payment"});
        }

        const paymentStatus = booking.paymentStatus || (booking.paid ? "confirmed" : "pending");
        if(paymentStatus !== "pending"){
            return res.status(409).json({success:false,message:"This payment request has already been resolved"});
        }

        if(action === "confirm"){
            booking.paid = true;
            booking.paymentStatus = "confirmed";
        }else{
            booking.paid = false;
            booking.paymentStatus = "rejected";
            property.currentBookings = property.currentBookings.filter(
                (currentBooking) => String(currentBooking.bookingId) !== String(booking._id)
            );
            await property.save();
        }
        await booking.save();

        return res.status(200).json({
            success:true,
            message:action === "confirm" ? "Payment confirmed" : "Payment request rejected",
            booking
        });
    }catch(error){
        return res.status(400).json({success:false,message:error.message});
    }
};

export{
    getBookingDetails,
    getUserBookings,
    createBooking,
    getHostPendingBookings,
    updateHostPayment
};