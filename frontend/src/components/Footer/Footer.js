import React from 'react'

export default function Footer(){
  return (
    <footer className="bg-white dark:bg-gray-800 mt-8 border-t border-gray-200 dark:border-gray-700">
      <div className="container mx-auto px-4 py-6 text-center">
        <p className="text-sm">© {new Date().getFullYear()} AI Bus Booking. All rights reserved.</p>
      </div>
    </footer>
  )
}
