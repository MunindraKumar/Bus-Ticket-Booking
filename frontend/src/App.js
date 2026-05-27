import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home/Home'
import Login from './pages/Login/Login'
import Register from './pages/Register/Register'
import Search from './pages/Search/Search'
import SeatSelection from './pages/SeatSelection/SeatSelection'
import BookingPage from './pages/Booking/Booking'
import PaymentPage from './pages/Payment/Payment'
import Profile from './pages/Profile/Profile'
import Navbar from './components/Navbar/Navbar'
import Footer from './components/Footer/Footer'
import AIChat from './components/AIChat/AIChat'
import { useUIStore } from './store'

export default function App() {
  const { darkMode, aiChatOpen } = useUIStore()

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/search" element={<Search />} />
            <Route path="/seat-selection/:busId" element={<SeatSelection />} />
            <Route path="/booking/:bookingId" element={<BookingPage />} />
            <Route path="/payment/:bookingId" element={<PaymentPage />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </main>
        <Footer />
        {aiChatOpen && <AIChat />}
      </div>
    </div>
  )
}
