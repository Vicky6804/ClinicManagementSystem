'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation'; // <-- Import useRouter
import {
  FaChartLine,
  FaUserInjured,
  FaUserPlus,
  FaSignOutAlt // <-- Import a logout icon
} from 'react-icons/fa';

export default function DoctorSidebar() {
  const pathname = usePathname();
  const router = useRouter(); // <-- Initialize the router

  const navLinks = [
    { name: 'Dashboard', href: '/doctor', icon: <FaChartLine className="mr-3" /> },
    { name: 'Patients', href: '/doctor/patients', icon: <FaUserPlus className="mr-3" /> },
    { name: 'Attended Patients', href: '/doctor/attended-patients', icon: <FaUserInjured className="mr-3" /> },
  ];

  // --- 1. Create the Logout Handler ---
  // This function will clear the user's token and redirect them.
  const handleLogout = () => {
    // Remove the authentication token from localStorage
    localStorage.removeItem('idToken');

    // You can also clear any other session-related data here

    // Redirect the user to the login page
    // Using router.replace('/') prevents the user from going back to the dashboard with the browser's back button.
    router.replace('/'); // Or your designated login page, e.g., '/login'
  };


  return (
    // The main container is already a flex column, which helps push the logout button to the bottom.
    <div className="fixed top-0 left-0 flex flex-col w-64 bg-white text-gray-800 h-full p-4 shadow-lg pt-20">
      <nav className="flex-1"> {/* flex-1 makes this nav section take up all available space */}
        <ul>
          {navLinks.map((link) => (
            <li key={link.name} className="mb-2">
              <Link
                href={link.href}
                className={`flex items-center py-2 px-4 rounded-md transition-colors duration-200 ${
                  pathname === link.href
                    ? 'bg-blue-600 text-white' // Updated active style for better contrast
                    : 'hover:bg-gray-100 text-gray-800'
                }`}
              >
                {link.icon}
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* --- 2. Add the Logout Button --- */}
      {/* This div is placed after the nav, so it appears at the bottom */}
      <div>
        <button
          onClick={handleLogout}
          className="flex items-center w-full py-2 px-4 rounded-md text-gray-800 hover:bg-red-100 hover:text-red-700 transition-colors duration-200"
        >
          <FaSignOutAlt className="mr-3" />
          Logout
        </button>
      </div>
    </div>
  );
}