//managing bookings
import {createSlice} from '@reduxjs/toolkit';

const initialState = {
    bookings: [],
    bookingDetails: {},
    loading: false,
    error: null,
}

const bookingSlice = createSlice({
    name: 'booking',
    initialState,
    reducers: {
        setBookingRequest(state){
            state.loading = true;
            state.error = null;
        },

        //store the bookings recieved from the api
        setBookings(state,action){
            state.bookings = action.payload;
            state.loading = false;
            state.error = null;
        },

        setBookingError(state, action) {
            state.loading = false;
            state.error = action.payload;
        },
        addBooking:(state,action)=>{
            state.bookings.push(action.payload);
        },
        setBookingDetails(state,action){
            state.bookingDetails = action.payload.bookings;
            state.loading = false;
        }
    }
});

export const {
    setBookingRequest,
    setBookingError,
    setBookings,
    addBooking,
    setBookingDetails,
} = bookingSlice.actions;
export default bookingSlice;