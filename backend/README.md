# Backend setup

Copy `.env.example` to `.env`, then set the MongoDB connection string and Razorpay test API credentials. Never commit `.env` or expose `RAZORPAY_KEY_SECRET` to the frontend.

## Razorpay Route payments

- Enable Razorpay Route for the merchant account and use Test Mode API keys while developing.
- Property hosts must accept the linked-account terms and provide their settlement destination when publishing a listing.
- Test Mode supports bank-account settlement. Razorpay does not support creating UPI/VPA settlement accounts with Test Mode keys; host UPI settlement requires approved Live Mode VPA settlements.
- Guests pay through Razorpay Checkout. The backend creates an order with a Route transfer to the property's linked account, verifies the Checkout signature, and confirms the payment is captured before saving the booking.
- Switch to Live Mode only after Razorpay approves the account and Route/VPA settlement setup. Do not use live payment credentials for development.
