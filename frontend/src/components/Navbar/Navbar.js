import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore, useUIStore } from '../../store'

export default function Navbar(){
  const navigate = useNavigate()
  const { user, logoutUser } = useAuthStore()
  const { toggleDarkMode, toggleAIChat } = useUIStore()

  const handleLogout = () => {
    logoutUser()
    navigate('/login')
  }

  return (
    <nav className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-800">
      <div className="container mx-auto px-4 py-3 flex flex-col gap-3 md:flex-row md:justify-between md:items-center">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="text-xl font-semibold tracking-tight">AI Bus Booking</Link>
          <button onClick={toggleDarkMode} className="px-3 py-1 rounded bg-gray-100 dark:bg-gray-700 text-sm">
            Toggle Theme
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/search" className="text-sm text-gray-700 dark:text-gray-200">Search Buses</Link>
          {user ? (
            <>
              <span className="text-sm text-gray-700 dark:text-gray-200">Hi, {user.firstName || 'Traveler'}</span>
              <Link to="/profile" className="text-sm text-gray-700 dark:text-gray-200">Profile</Link>
              <button onClick={handleLogout} className="text-sm text-red-500">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-gray-700 dark:text-gray-200">Login</Link>
              <Link to="/register" className="text-sm text-gray-700 dark:text-gray-200">Register</Link>
            </>
          )}
          <button onClick={toggleAIChat} className="px-3 py-1 rounded bg-blue-500 text-white text-sm">AI Assistant</button>
        </div>
      </div>
    </nav>
  )
}
