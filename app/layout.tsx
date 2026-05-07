'use client'; // Make this a client component

import './globals.css';
import Header from '@/app/components/Header'; // Import the Header component
import { AuthProvider } from '@/app/context/AuthContext'; // Import AuthProvider
import { usePathname } from 'next/navigation'; // Import usePathname

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/'; // Check if current path is the root (login page)

  return (
    <html lang="en">
      <body>
        <AuthProvider> {/* Wrap the entire application with AuthProvider */}
          {!isLoginPage && <Header />} {/* Conditionally render the Header */}
          <div className={`w-full ${!isLoginPage ? 'pt-16' : ''}`}>
            {/* Conditionally add padding-top to prevent content overlap with fixed header */}
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}