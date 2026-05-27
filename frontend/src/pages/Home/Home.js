import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="card bg-gradient-to-r from-sky-600 via-cyan-500 to-teal-500 text-white">
        <div className="grid gap-6 lg:grid-cols-2 items-center">
          <div>
            <h1 className="text-4xl font-bold">AI-powered bus booking, reimagined.</h1>
            <p className="mt-4 text-gray-100 max-w-xl">Search routes, reserve the best seats, pay securely, and let the travel assistant recommend the smartest journeys.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/search" className="btn-gradient px-5 py-3 rounded-lg font-semibold">Search Buses</Link>
              <Link to="/profile" className="px-5 py-3 rounded-lg border border-white/30">My Dashboard</Link>
            </div>
          </div>

          <div className="rounded-3xl bg-white/10 p-6 backdrop-blur-lg">
            <p className="text-sm uppercase tracking-[0.25em] text-white/80">AI Travel Assistant</p>
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="font-semibold">Smart route optimization</p>
                <p className="text-sm text-white/80">Receive the best stops, traffic-aware timing, and comfort-first recommendations.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="font-semibold">Fare predictions</p>
                <p className="text-sm text-white/80">Compare fares and choose the ideal seat for your budget.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="font-semibold">Instant trip support</p>
                <p className="text-sm text-white/80">Handle cancellations, refunds, and route changes with friendly AI guidance.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card">
          <h2 className="text-xl font-semibold">Modern search</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-300">Find the best buses on your route with smart filtering and fast results.</p>
        </div>
        <div className="card">
          <h2 className="text-xl font-semibold">Seat selection</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-300">Choose premium seats with a clean layout and live availability.</p>
        </div>
        <div className="card">
          <h2 className="text-xl font-semibold">Secure checkout</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-300">Pay through trusted gateways and get instant booking confirmation.</p>
        </div>
      </section>

      <section className="card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-2xl font-semibold">Ready to plan your next trip?</h3>
            <p className="text-gray-600 dark:text-gray-300 mt-1">Use the AI assistant for smarter travel recommendations and smoother bookings.</p>
          </div>
          <Link to="/search" className="btn-gradient px-4 py-3 rounded-lg font-semibold">Start planning</Link>
        </div>
      </section>
    </div>
  );
}
