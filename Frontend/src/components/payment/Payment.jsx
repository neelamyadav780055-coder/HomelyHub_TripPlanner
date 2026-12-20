import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import "../../css/Payment.css";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { createBooking } from "../../store/Booking/booking-action";

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { propertyId } = useParams();
  const [loading, setLoading] = useState(false);
  const [paymentReference, setPaymentReference] = useState("");
  const paymentDetails = location.state?.paymentDetails;
  const upiId = paymentDetails?.upiId?.trim();
  const amount = Number(paymentDetails?.totalPrice || 0);
  const merchantName = paymentDetails?.propertyName || "Property host";
  const upiLink = upiId ? `upi://pay?${new URLSearchParams({
    pa: upiId,
    pn: merchantName,
    am: amount.toFixed(2),
    cu: "INR",
    tn: `HomelyHub booking - ${paymentDetails?.propertyName || ""}`,
  }).toString()}` : "";

  const handleBooking = async () => {
    if (!paymentDetails) {
      toast.error("Booking details are missing. Please select your dates again.");
      return;
    }
    if (!upiId) {
      toast.error("This property has no UPI payment scanner yet.");
      return;
    }
    if (paymentReference.trim().length < 6 || paymentReference.trim().length > 64) {
      toast.error("Enter the UPI transaction reference from your payment app.");
      return;
    }

    setLoading(true);
    try {
      await createBooking({
        propertyId,
        fromDate: paymentDetails.checkinDate,
        toDate: paymentDetails.checkoutDate,
        guests: paymentDetails.guests,
        paymentReference: paymentReference.trim(),
      });
      toast.success("Booking request submitted. The host will confirm after verifying payment.");
      navigate("/user/mybookings");
    } catch (paymentError) {
      toast.error(
        paymentError.response?.data?.message ||
          paymentError.message ||
        "Could not submit the booking"
      );
      setLoading(false);
    }
  };

  if (!paymentDetails) {
    return (
      <div className="payment-container">
        <h1>Booking details unavailable</h1>
        <p>Please choose the stay dates again before paying.</p>
        <button
          className="book-now-btn"
          onClick={() => navigate(`/propertylist/${propertyId}`)}
        >
          Return to property
        </button>
      </div>
    );
  }

  return (
    <div className="payment-container">
      <div className="payment-header">
        <h1>Complete Your Booking</h1>
        <p>{paymentDetails.propertyName}</p>
      </div>

      <div className="payment-content">
        <div className="booking-summary-card">
          <h3>Booking Details</h3>
          <div className="detail-row">
            <span>Check-in:</span>
            <span>{paymentDetails.checkinDate}</span>
          </div>
          <div className="detail-row">
            <span>Check-out:</span>
            <span>{paymentDetails.checkoutDate}</span>
          </div>
          <div className="detail-row">
            <span>Guests:</span>
            <span>{paymentDetails.guests}</span>
          </div>
          <div className="detail-row">
            <span>Nights:</span>
            <span>{paymentDetails.nights}</span>
          </div>
          <div className="detail-row total-row">
            <strong>Total Amount:</strong>
            <strong>₹{Number(paymentDetails.totalPrice).toLocaleString("en-IN")}</strong>
          </div>
        </div>

        {upiId ? (
          <div className="upi-payment">
            <h3>Pay this property's host using UPI</h3>
            <div className="upi-qr">
              <QRCodeSVG value={upiLink} size={210} />
            </div>
            <p>UPI ID: {upiId}</p>
            <p>Amount: ₹{amount.toLocaleString("en-IN")}</p>
            <a className="book-now-btn" href={upiLink}>
              Open UPI app
            </a>
            <label className="upi-reference-field">
              UPI transaction reference
              <input
                type="text"
                value={paymentReference}
                maxLength={64}
                autoComplete="off"
                placeholder="Enter UTR / transaction ID"
                onChange={(event) => setPaymentReference(event.target.value)}
              />
            </label>
            <p className="upi-note">
              After completing the transfer, confirm below. UPI transfers are
              not automatically verified by this app.
            </p>
          </div>
        ) : (
          <p className="upi-note">
            This property host has not added a UPI payment scanner yet. Please
            contact the host before booking.
          </p>
        )}

        <div className="payment-action">
          <button
            onClick={handleBooking}
            disabled={loading || !upiId}
            className="book-now-btn"
          >
            {loading
              ? "Submitting booking..."
              : upiId
                ? "I've completed payment — confirm booking"
                : "UPI payment unavailable"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Payment;
