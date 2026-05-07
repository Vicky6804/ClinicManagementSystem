'use client';

import { useState, useEffect } from 'react';

// Define a type for a single staff role for type safety
interface StaffRole {
  Role_id: string;
  Role_name: string;
}

export default function RolesDisplay() {
  // State to store the list of roles
  const [roles, setRoles] = useState<StaffRole[]>([]);
  // State to handle loading status
  const [isLoading, setIsLoading] = useState(true);
  // State to handle any potential errors during the API call
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Define an async function to fetch roles
    const fetchRoles = async () => {
      try {
        setError(null); // Reset error state
        setIsLoading(true); // Set loading to true before fetching
        const response = await fetch('/api/staffs_role-get');
        if (!response.ok) {
          // If the server response is not OK, throw an error
          throw new Error(`Failed to fetch roles. Status: ${response.status}`);
        }
        const data: StaffRole[] = await response.json();
        setRoles(data); // Set the fetched roles into state
      } catch (err) {
        // Catch any errors (network, parsing, etc.)
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('An unexpected error occurred.');
        }
      } finally {
        // Set loading to false after the fetch is complete (success or fail)
        setIsLoading(false);
      }
    };

    fetchRoles();
  }, []); // The empty dependency array ensures this effect runs only once on mount

  // Render a loading message while fetching data
  if (isLoading) {
    return <p>Loading roles...</p>;
  }

  // Render an error message if the fetch failed
  if (error) {
    return <p className="text-red-500">Error: {error}</p>;
  }

  // Render the list of roles
  return (
    <div className="mt-6">
      <h2 className="text-xl font-semibold mb-3">Current Staff Roles</h2>
      {roles.length > 0 ? (
        <div className="bg-gray-100 p-4 rounded-md">
          <ul className="space-y-2">
            {roles.map((role) => (
              <li key={role.Role_id} className="p-2 border-b border-gray-200 text-black">
                <span className="font-bold">{role.Role_id}:</span> {role.Role_name}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p>No staff roles found. You can add roles in the 'Staff Roles' section.</p>
      )}
    </div>
  );
}