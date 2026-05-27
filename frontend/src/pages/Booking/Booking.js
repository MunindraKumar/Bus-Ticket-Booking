import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { createBooking, getBusDetails } from '../../services/booking.js';

export default function BookingPage() {
  const { busId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [bus, setBus] = useState(location.state?.bus || null);
  const [seats, setSeats] = useState(location.state?.seats || []);
  const [passengers, setPassengers] = useState([{ name: '', email: '', phone: '', age: '' }]);
  const [specialRequests, setSpecialRequests] = useState('');
  const [boardingPoint, setBoardingPoint] = useState('');
  const [droppingPoint, setDroppingPoint] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!bus) {
      const loadBus = async () => {
        try {
          const res = await getBusDetails(busId);
          setBus(res.data.data);
        } catch (err) {
          setError(err.response?.data?.message || err.message || 'Unable to load bus details');
        }
      };
      loadBus();
    }
  }, [bus, busId]);

  const handleChange = (index, field, value) => {
    const updated = passengers.map((p, i) => (i === index ? { ...p, [field]: value } : p));
    setPassengers(updated);
  };

  const handleAdd = () => setPassengers([...passengers, { name: '', email: '', phone: '', age: '' }]);
  const handleRemove = (index) => setPassengers(passengers.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (seats.length === 0) {
      setError('Please select at least one seat.');
      return;
    }
    if (passengers.some((p) => !p.name || !p.email || !p.phone || !p.age)) {
      setError('Please fill passenger details for all passengers.');
      return;
    }

    const journey = {
      source: { name: bus?.source || '', city: bus?.source || '' },
      destination: { name: bus?.destination || '', city: bus?.destination || '' },
      departureDate: bus?.journeyDate,
      departureTime: bus?.departureTime,
      arrivalTime: bus?.arrivalTime,
      duration: bus?.duration,
    };

    setError(null);
    setLoading(true);

    try {
      const response = await createBooking({
        busId,
        seats,
        passengers,
        journey,
        specialRequests,
        boardingPoint,
        droppingPoint,
      });
      navigate(`/payment/${response.data.data._id}`, {
        state: { booking: response.data.data },
      });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to create booking');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card max-w-4xl mx-auto">
      <div className="flex flex-col lg:flex-row justify-between items-start gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-semibold mb-2">Booking Details</h2>
          <p className="text-gray-600 dark:text-gray-300">Review selected seats and fill passenger information.</p>
        </div>
        {bus && (
          <div className="text-right text-sm text-gray-500 dark:text-gray-400">
            <p>{bus.busName}</p>
            <p>{bus.source} → {bus.destination}</p>
            <p>{new Date(bus.journeyDate).toLocaleDateString()}</p>
          </div>
        )}
      </div>

      <div className="space-y-5">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900">
          <h3 className="text-lg font-semibold mb-3">Trip summary</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">Seats selected: {seats.join(', ') || 'None'}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">Estimated fare per seat: ₹{bus?.price}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {passengers.map((passenger, index) => (
            <div key={index} className="rounded-2xl border border-gray-200 p-5 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Passenger {index + 1}</h3>
                {index > 0 && (
                  <button type="button" onClick={() => handleRemove(index)} className="text-red-500">
                    Remove
                  </button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  value={passenger.name}
                  onChange={(e) => handleChange(index, 'name', e.target.value)}
                  placeholder="Full name"
                  className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
                  required
                />
                <input
                  value={passenger.email}
                  onChange={(e) => handleChange(index, 'email', e.target.value)}
                  type="email"
                  placeholder="Email"
                  className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
                  required
                />
                <input
                  value={passenger.phone}
                  onChange={(e) => handleChange(index, 'phone', e.target.value)}
                  placeholder="Phone"
                  className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
                  required
                />
                <input
                  value={passenger.age}
                  onChange={(e) => handleChange(index, 'age', e.target.value)}
                  type="number"
                  placeholder="Age"
                  className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
                  required
                />
              </div>
            </div>
          ))}

          <div className="grid gap-4 md:grid-cols-2">
            <input
              value={boardingPoint}
              onChange={(e) => setBoardingPoint(e.target.value)}
              placeholder="Boarding point"
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            />
            <input
              value={droppingPoint}
              onChange={(e) => setDroppingPoint(e.target.value)}
              placeholder="Dropping point"
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            />
          </div>
          <textarea
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Special requests (optional)"
            className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            rows="4"
          />

          <button type="submit" className="btn-gradient px-6 py-3 rounded-lg font-semibold" disabled={loading}>
            {loading ? 'Processing...' : 'Book & Continue'}
          </button>
          {error && <div className="text-red-500">{error}</div>}
        </form>
      </div>
    </div>
  );
}
