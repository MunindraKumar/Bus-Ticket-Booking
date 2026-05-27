import React, { useEffect, useState } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import { getBusDetails, getAvailableSeats } from '../../services/booking.js';

export default function SeatSelection() {
  const { busId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [bus, setBus] = useState(location.state?.bus || null);
  const [availableSeats, setAvailableSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!bus) {
          const res = await getBusDetails(busId);
          setBus(res.data.data);
        }
        const seatRes = await getAvailableSeats(busId);
        setAvailableSeats(seatRes.data.data.seats || []);
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Unable to load seats');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [busId, bus]);

  const toggleSeat = (seatNumber) => {
    if (selectedSeats.includes(seatNumber)) {
      setSelectedSeats(selectedSeats.filter((seat) => seat !== seatNumber));
    } else {
      setSelectedSeats([...selectedSeats, seatNumber]);
    }
  };

  const handleContinue = () => {
    if (selectedSeats.length === 0) {
      setError('Please select at least one seat');
      return;
    }
    navigate(`/booking/${busId}`, {
      state: { bus, seats: selectedSeats },
    });
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-2xl font-semibold">Seat Selection</h2>
            <p className="text-gray-600 dark:text-gray-300 mt-2">Choose the best seats for your journey.</p>
          </div>
          {bus && <div className="text-right">
            <div className="text-lg font-semibold">{bus.busName}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">{bus.source} → {bus.destination}</div>
          </div>}
        </div>

        {loading ? (
          <div className="text-gray-500">Loading bus details...</div>
        ) : bus ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {availableSeats.map((seat) => (
                <button
                  key={seat.seatNumber}
                  type="button"
                  onClick={() => toggleSeat(seat.seatNumber)}
                  className={`px-4 py-3 rounded-lg text-sm font-medium transition ${selectedSeats.includes(seat.seatNumber)
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}
                  `}
                >
                  {seat.seatNumber}
                </button>
              ))}
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Selected seats: {selectedSeats.join(', ') || 'None'}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Available seats: {availableSeats.length}</p>
              </div>
              <button onClick={handleContinue} className="btn-gradient px-5 py-3 rounded-lg font-semibold">
                Continue to booking
              </button>
            </div>
            {error && <div className="text-red-500 mt-3">{error}</div>}
          </>
        ) : (
          <div className="text-red-500">Unable to find bus information.</div>
        )}
      </div>
    </div>
  );
}
