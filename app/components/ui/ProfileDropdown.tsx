'use client';

import { useState, useEffect, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, Transition } from '@headlessui/react';
import { jwtDecode } from 'jwt-decode';

export default function ProfileDropdown() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    // This code runs only on the client-side to safely access localStorage
    const token = localStorage.getItem('idToken');
    if (token) {
      try {
        const decodedToken: { email?: string } = jwtDecode(token);
        setUserEmail(decodedToken.email || 'user');
      } catch (error) {
        console.error("Failed to decode token:", error);
        setUserEmail('user'); // Fallback email
      }
    }
  }, []);

  const handleLogout = () => {
    // Clear the authentication token from local storage
    localStorage.removeItem('idToken');
    // Force a full reload to clear any cached state and redirect to the login page
    window.location.href = '/'; 
  };

  return (
    <div className="relative">
      <Menu as="div" className="relative inline-block text-left">
        <div>
          <Menu.Button className="inline-flex items-center justify-center w-full px-4 py-2 text-sm text-gray-700 bg-white rounded-md hover:bg-gray-50 focus:outline-none">
            Logged in as: <span className="font-bold ml-1">{userEmail || '...'}</span>
          </Menu.Button>
        </div>
        <Transition
          as={Fragment}
          enter="transition ease-out duration-100"
          enterFrom="transform opacity-0 scale-95"
          enterTo="transform opacity-100 scale-100"
          leave="transition ease-in duration-75"
          leaveFrom="transform opacity-100 scale-100"
          leaveTo="transform opacity-0 scale-95"
        >
          <Menu.Items className="absolute right-0 mt-2 w-56 origin-top-right bg-white divide-y divide-gray-100 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
            <div className="px-1 py-1 ">
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={handleLogout}
                    className={`${
                      active ? 'bg-blue-600 text-white' : 'text-gray-900'
                    } group flex w-full items-center rounded-md px-2 py-2 text-sm`}
                  >
                    Logout
                  </button>
                )}
              </Menu.Item>
            </div>
          </Menu.Items>
        </Transition>
      </Menu>
    </div>
  );
}