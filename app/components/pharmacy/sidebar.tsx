// components/PharmacySidebar.tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  FaChartLine,
  FaPills,            // For Products
  FaTruck,            // For Vendors
  FaFileInvoiceDollar,// For Purchase Orders
  FaSignOutAlt,
  FaFileInvoice
} from 'react-icons/fa';

export default function PharmacySidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const navLinks = [
    { name: 'Dashboard', href: '/pharmacy', icon: <FaChartLine className="mr-3" /> },
    { name: 'Products', href: '/pharmacy/products', icon: <FaPills className="mr-3" /> },
    { name: 'Vendors', href: '/pharmacy/vendors', icon: <FaTruck className="mr-3" /> },
    { name: 'Purchase Orders', href: '/pharmacy/purchase-orders', icon: <FaFileInvoiceDollar className="mr-3" /> },
    { name: 'Invoices', href: '/pharmacy/invoices', icon: <FaFileInvoice className="mr-3" /> },
  ];

  const handleLogout = () => {
    // Clear token
    localStorage.removeItem('idToken');
    // Redirect to login
    router.replace('/'); 
  };

  return (
    <div className="fixed top-0 left-0 flex flex-col w-64 bg-white text-gray-800 h-full p-4 shadow-lg pt-20 border-r border-gray-200">

      
      <nav className="flex-1">
        <ul>
          {navLinks.map((link) => (
            <li key={link.name} className="mb-2">
              <Link
                href={link.href}
                className={`flex items-center py-2 px-4 rounded-md transition-colors duration-200 ${
                  pathname === link.href
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                {link.icon}
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t pt-4">
        <button
          onClick={handleLogout}
          className="flex items-center w-full py-2 px-4 rounded-md text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors duration-200"
        >
          <FaSignOutAlt className="mr-3" />
          Logout
        </button>
      </div>
    </div>
  );
}