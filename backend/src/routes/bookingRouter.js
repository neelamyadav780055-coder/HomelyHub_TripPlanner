import express from "express";
const bookingRouter = express.Router();

import {
    getBookingDetails,
    getUserBookings,
    createBooking,
    getHostPendingBookings,
    updateHostPayment
} from "../controllers/bookingController.js";

import {protect} from "../controllers/authController.js";

bookingRouter.get("/my-bookings",protect,getUserBookings);
bookingRouter.get("/host/pending",protect,getHostPendingBookings);
bookingRouter.get("/:bookingId",protect,getBookingDetails);
bookingRouter.post("/create",protect,createBooking);
bookingRouter.patch("/:bookingId/payment/:action",protect,updateHostPayment);

export{bookingRouter};