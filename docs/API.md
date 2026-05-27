# API Documentation

## Auth

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login and receive JWT
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/preferences` - Update preferences
- `PUT /api/auth/change-password` - Change password

## Buses

- `GET /api/buses` - Search buses
- `GET /api/buses/popular-routes` - Get popular routes
- `GET /api/buses/recommendations` - AI route recommendations
- `GET /api/buses/fare-prediction` - Fare estimates
- `GET /api/buses/route-optimization` - Route optimization
- `GET /api/buses/:id` - Get bus details
- `GET /api/buses/:id/seats` - Get available seats
- `GET /api/buses/:id/seat-suggestions` - AI seat suggestions

## Bookings

- `POST /api/bookings` - Create booking
- `GET /api/bookings/my-bookings` - Get user bookings
- `GET /api/bookings/:id` - Get booking details
- `PUT /api/bookings/:id/cancel` - Cancel booking
- `GET /api/bookings/stats` - Get booking stats

## Payments

- `POST /api/payments/initialize` - Initialize payment
- `POST /api/payments/stripe` - Process Stripe payment
- `GET /api/payments/verify/:transactionId` - Verify payment
- `GET /api/payments/my-payments` - User payment history
- `POST /api/payments/:id/refund` - Initiate refund

## AI

- `POST /api/ai/chat` - Send message to AI assistant
- `POST /api/ai/recommendations` - Get AI recommendations
- `POST /api/ai/fare-prediction` - Get fare prediction
- `POST /api/ai/route-optimization` - Get route optimization
- `POST /api/ai/seat-suggestions` - Get seat suggestions
- `POST /api/ai/cancellation-assistance` - Get cancellation assistance

## Notifications

- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
