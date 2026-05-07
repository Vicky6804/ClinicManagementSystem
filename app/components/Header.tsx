'use client';

import Image from 'next/image';
import { useAuth } from '@/app/context/AuthContext';
import logo from '@/assets/logo.jpg';
import name from '@/assets/name.jpg';
import right_logo from '@/assets/logo-right.jpg';

export default function Header() {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  return (
    <header className="flex justify-between items-center px-6 py-1 bg-white shadow-md fixed top-0 left-0 w-full z-20">
      
      {/* Left Side: Logo + Name Image */}
      <div className="flex items-center gap-6">
        {/* Main Logo */}
        <div className="h-15 w-15 relative">
            <Image 
                src={logo} 
                alt="Clinic Logo" 
                fill
                className="object-contain"
            />
        </div>

        {/* Name Image (Replaces Text) */}
        <div className="h-15 w-55 relative">
            <Image 
                src={name} 
                alt="Thangam Clinic" 
                fill
                className="object-contain object-left"
            />
        </div>
      </div>

      {/* Right Side: User Info + Right Logo */}
      <div className="flex items-center gap-6">
        <div className="text-gray-700 text-sm md:text-base">
            Logged in as: <span className="font-semibold text-blue-900">{user ? user.email : 'Guest'}</span>
        </div>
        
        {/* Right Logo */}
        <div className="h-15 w-15 relative">
            <Image 
                src={right_logo} 
                alt="Right Logo" 
                fill
                className="object-contain"
            />
        </div>
      </div>

    </header>
  );
}