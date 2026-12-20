import React, { useEffect, useState } from "react";
import "../../css/Accomodation.css";
import ProgressSteps from "../ProgressSteps";
import MyAccomodation from "./MyAccomodation";
import { Link } from "react-router-dom";
import LoadingSpinner from "../LoadingSpinner";
import { axiosInstance } from "../../utils/axios";
import toast from "react-hot-toast";

const Accomodation = () => {
  const [accomodation, setAccomodation] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingBookingId, setUpdatingBookingId] = useState(null);

  useEffect(() => {
    const fetchAccomodations = async () => {
      try {
        const [propertiesResponse, pendingResponse] = await Promise.all([
          axiosInstance.get("/v1/rent/listing/my-properties"),
          axiosInstance.get("/v1/rent/user/booking/host/pending"),
        ]);
        setAccomodation(propertiesResponse.data.data);
        setPendingBookings(pendingResponse.data.data.bookings);
      } catch (error) {
        toast.error(
          error?.response?.data?.message || "Could not load your accommodations"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAccomodations();
  }, []);

  const handlePaymentReview = async (bookingId, action) => {
    setUpdatingBookingId(bookingId);
    try {
      await axiosInstance.patch(
        `/v1/rent/user/booking/${bookingId}/payment/${action}`
      );
      setPendingBookings((bookings) =>
        bookings.filter((booking) => booking._id !== bookingId)
      );
      toast.success(
        action === "confirm"
          ? "Payment verified and booking confirmed"
          : "Payment request rejected"
      );
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not update this payment"
      );
    } finally {
      setUpdatingBookingId(null);
    }
  };

  return (
    <>
      <ProgressSteps accomodation />
      <div className="accom-container">
        <Link to="/accomodationform">
          <button className="add-new-place">+ Add new place</button>
        </Link>
        {loading && <LoadingSpinner />}
        {accomodation.length === 0 && !loading && (
          <p>Accomodation not available</p>
        )}
        {accomodation.length > 0 && !loading && (
          <MyAccomodation accomodation={accomodation} loading={loading} />
        )}
        {!loading && pendingBookings.length > 0 && (
          <section className="pending-booking-requests">
            <h2>Pending UPI payment requests</h2>
            <p>
              Verify each transfer in your UPI/bank app before confirming it.
            </p>
            {pendingBookings.map((booking) => (
              <article className="pending-booking-card" key={booking._id}>
                <div>
                  <strong>{booking.property.propertyName}</strong>
                  <p>Guest: {booking.user.name}</p>
                  <p>
                    Stay: {new Date(booking.fromDate).toLocaleDateString()} –{" "}
                    {new Date(booking.toDate).toLocaleDateString()}
                  </p>
                  <p>
                    Amount: ₹{Number(booking.price).toLocaleString("en-IN")}
                  </p>
                  <p>
                    UPI reference: {booking.paymentReference || "Not provided"}
                  </p>
                </div>
                <div className="pending-booking-actions">
                  <button
                    type="button"
                    disabled={updatingBookingId === booking._id}
                    onClick={() => handlePaymentReview(booking._id, "confirm")}
                  >
                    {updatingBookingId === booking._id
                      ? "Updating..."
                      : "Confirm payment"}
                  </button>
                  <button
                    type="button"
                    disabled={updatingBookingId === booking._id}
                    onClick={() => handlePaymentReview(booking._id, "reject")}
                  >
                    Reject request
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </>
  );
};

export default Accomodation;
