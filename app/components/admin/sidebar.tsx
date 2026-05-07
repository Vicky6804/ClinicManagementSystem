'use client'; // <-- This is the required fix. Must be the very first line.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  FaChartLine,
  FaUsersCog,
  FaUserTie,
  FaUserMd,
  FaBox,
  FaSignOutAlt
} from 'react-icons/fa';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { name: 'Dashboard', href: '/admin', icon: <FaChartLine className="mr-3" /> },
    { name: 'Manage Roles', href: '/admin/staff-roles', icon: <FaUsersCog className="mr-3" /> },
    { name: 'Manage Staffs', href: '/admin/staffs/manage', icon: <FaUserTie className="mr-3" /> },
    { name: 'Manage Doctor', href: '/admin/doctors/manage', icon: <FaUserMd className="mr-3" /> },
    { name: 'Products', href: '/admin/products', icon: <FaBox className="mr-3" /> },
  ];

  const handleLogout = () => {
    localStorage.removeItem('idToken');
    router.replace('/');
  };

  return (
    <div className="fixed top-0 left-0 flex flex-col w-64 bg-white text-gray-800 h-full p-4 shadow-lg pt-20">
      <nav className="flex-1">
        <ul>
          {navItems.map((item) => (
            <li key={item.name} className="mb-2">
              <Link
                href={item.href}
                className={`flex items-center py-2 px-4 rounded-md transition-colors duration-200 ${
                  pathname === item.href
                    ? 'bg-blue-600 text-white'
                    : 'hover:bg-gray-100 text-gray-800'
                }`}
              >
                {item.icon}
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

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