import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchBuses } from '../../services/booking.js';

export default function Search() {
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await searchBuses(source, destination, departureDate);
      setResults(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to search buses');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-2xl font-semibold mb-4">Search for buses</h2>
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Source city"
            className="px-4 py-3 rounded border border-gray-200 bg-gray-50 dark:bg-gray-700"
            required
          />
          <input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Destination city"
            className="px-4 py-3 rounded border border-gray-200 bg-gray-50 dark:bg-gray-700"
            required
          />
          <input
            value={departureDate}
            onChange={(e) => setDepartureDate(e.target.value)}
            type="date"
            className="px-4 py-3 rounded border border-gray-200 bg-gray-50 dark:bg-gray-700"
            required
          />
          <button type="submit" className="btn-gradient px-4 py-3 rounded font-semibold">
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
        {error && <div className="text-red-500 mt-3">{error}</div>}
      </div>

      <div className="grid gap-4">
        {results.length === 0 && !loading && (
          <div className="card text-center text-gray-600 dark:text-gray-300">No buses found. Try changing your route or date.</div>
        )}

        {results.map((bus) => (
          <div key={bus._id} className="card flex flex-col lg:flex-row justify-between gap-4 items-center">
            <div>
              <h3 className="text-xl font-semibold">{bus.busName}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{bus.source} → {bus.destination}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Departure: {bus.departureTime} | Arrival: {bus.arrivalTime}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Available seats: {bus.availableSeats}</p>
            </div>
            <div className="flex flex-col items-start lg:items-end gap-3">
              <div className="text-2xl font-bold">₹{bus.price}</div>
              <button
                onClick={() => navigate(`/seat-selection/${bus._id}`, { state: { bus } })}
                className="btn-gradient px-4 py-2 rounded font-semibold"
              >
                Select Seats
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
