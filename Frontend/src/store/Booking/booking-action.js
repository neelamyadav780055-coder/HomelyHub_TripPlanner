import {axiosInstance} from '../../utils/axios.js';
import {
    setBookingDetails,
    setBookingError,
    setBookingRequest,
    setBookings,
} from './booking-slice.js';

export const createBooking = async (bookingData) => {
    const response = await axiosInstance.post(
        '/v1/rent/user/booking/create',
        bookingData
    );
    return response.data;
}

//fetch booking details
export const fetchBookingDetails = (bookingId) => async (dispatch) => {
    try {
        const response = await axiosInstance.get(`/v1/rent/user/booking/${bookingId}`)
        dispatch(setBookingDetails(response.data.data));
    } catch (error) {
        console.error('Error fetching booking details:', error);
    }
}

//fetch user bookings
export const fetchUserBookings = () => async (dispatch) => {
    dispatch(setBookingRequest());
    try {
        const response = await axiosInstance.get(
            '/v1/rent/user/booking/my-bookings'
        );
        dispatch(setBookings(response.data.data.bookings));
    } catch (error) {
        console.error('Error fetching bookings', error);
        dispatch(
            setBookingError(
                error.response?.data?.message || error.message || 'Could not load bookings'
            )
        );
    }
}