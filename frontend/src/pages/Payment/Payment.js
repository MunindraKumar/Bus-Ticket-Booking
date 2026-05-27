import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { initializePayment, getBookingDetails } from '../../services/booking.js';

export default function PaymentPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!booking) {
      const loadBooking = async () => {
        try {
          const res = await getBookingDetails(bookingId);
          setBooking(res.data.data);
        } catch (err) {
          setError(err.response?.data?.message || err.message || 'Unable to load booking');
        }
      };
      loadBooking();
    }
  }, [booking, bookingId]);

  const handlePay = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await initializePayment(booking?._id || bookingId, paymentMethod);
      setMessage(`Payment initialized: ${res.data.message}. Your transaction ID is ${res.data.data.transactionId}.`);
      setTimeout(() => navigate('/profile'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card max-w-xl mx-auto">
      <h2 className="text-2xl font-semibold mb-4">Checkout</h2>
      {booking ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900">
            <p className="font-semibold">Booking ID:</p>
            <p className="text-gray-700 dark:text-gray-200">{booking.bookingId}</p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Total: ₹{booking.fare.totalFare}</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Status: {booking.paymentStatus}</p>
          </div>

          <form onSubmit={handlePay} className="space-y-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payment method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded border border-gray-200 bg-white px-4 py-3 dark:bg-gray-800"
            >
              <option value="upi">UPI</option>
              <option value="credit_card">Credit Card</option>
              <option value="debit_card">Debit Card</option>
              <option value="netbanking">Netbanking</option>
            </select>

            <button type="submit" className="btn-gradient w-full px-4 py-3 rounded-lg font-semibold" disabled={loading}>
              {loading ? 'Processing...' : 'Pay ₹' + booking.fare.totalFare}
            </button>
          </form>

          {message && <div className="text-green-500">{message}</div>}
          {error && <div className="text-red-500">{error}</div>}
        </div>
      ) : (
        <p>Loading payment details...</p>
      )}
    </div>
  );
}
