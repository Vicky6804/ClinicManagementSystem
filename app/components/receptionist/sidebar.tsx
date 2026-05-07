'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation'; // <-- Import useRouter
import {
  FaCalendarAlt,
  FaUserPlus,
  FaNotesMedical,
  FaChartLine,
  FaSignOutAlt // <-- Import a logout icon
} from 'react-icons/fa';

export default function ReceptionistSidebar() {
  const pathname = usePathname();
  const router = useRouter(); // <-- Initialize the router

  const navLinks = [
    { name: 'Dashboard', href: '/receptionist', icon: <FaChartLine className="mr-3" /> },
    { name: 'Patients', href: '/receptionist/patients', icon: <FaUserPlus className="mr-3" /> },
    { name: 'Appointments', href: '/receptionist/appointments', icon: <FaCalendarAlt className="mr-3" /> },
    { name: 'Add Vitals', href: '/receptionist/add-vitals', icon: <FaNotesMedical className="mr-3" /> },
  ];

  // --- 1. Create the Logout Handler ---
  const handleLogout = () => {
    // Clear the authentication token from local storage
    localStorage.removeItem('idToken');

    // Redirect to the login page and prevent going back
    router.replace('/'); // Change '/' to your login page if it's different
  };


  return (
    <div className="fixed top-0 left-0 flex flex-col w-64 bg-white text-gray-800 h-full p-4 shadow-lg pt-20">
      <nav className="flex-1"> {/* This makes the nav grow and push the button down */}
        <ul>
          {navLinks.map((link) => (
            <li key={link.name} className="mb-2">
              <Link
                href={link.href}
                className={`flex items-center py-2 px-4 rounded-md transition-colors duration-200 ${
                  pathname === link.href
                    ? 'bg-blue-600 text-white' // Better active style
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

      {/* --- 2. Add the Logout Button at the bottom --- */}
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