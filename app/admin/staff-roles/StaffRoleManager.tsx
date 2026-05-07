'use client';

import { useState, useEffect } from 'react';

interface StaffRole {
  Role_id: number;
  Role_name: string;
}

export default function StaffRoleManager() {
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [editingRole, setEditingRole] = useState<StaffRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  
  // State for Add Modal
  const [newRoleName, setNewRoleName] = useState('');

  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredRoles, setFilteredRoles] = useState<StaffRole[]>([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [rolesPerPage] = useState(10);

  useEffect(() => {
    fetchRoles();
  }, []);

  // Effect for live search
  useEffect(() => {
    const result = roles.filter(role =>
        role.Role_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredRoles(result);
    setCurrentPage(1); // Reset to the first page on new search
  }, [searchQuery, roles]);


  const fetchRoles = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/staffs_role');
      if (!res.ok) throw new Error('Failed to fetch roles');
      const data = await res.json();
      setRoles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
        setError("Role name cannot be empty.");
        return;
    };
    setError('');

    try {
      const res = await fetch('/api/staffs_role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Role_name: newRoleName }),
      });
      if (!res.ok) throw new Error('Failed to add role');
      setNewRoleName('');
      setShowAddRoleModal(false);
      fetchRoles(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleUpdateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole || !editingRole.Role_name.trim()) {
        setError("Role name cannot be empty.");
        return;
    };
    setError('');

    try {
      const res = await fetch('/api/staffs_role', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingRole),
      });
      if (!res.ok) throw new Error('Failed to update role');
      setEditingRole(null);
      fetchRoles(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleDeleteRole = async (roleId: number) => {
    if (!confirm('Are you sure you want to delete this role?')) return;
    setError('');

    try {
      const res = await fetch(`/api/staffs_role?id=${roleId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to delete role');
      fetchRoles(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  // Pagination Logic
  const indexOfLastRole = currentPage * rolesPerPage;
  const indexOfFirstRole = indexOfLastRole - rolesPerPage;
  const currentRoles = filteredRoles.slice(indexOfFirstRole, indexOfLastRole);
  const totalPages = Math.ceil(filteredRoles.length / rolesPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));


  if (isLoading) return <p>Loading roles...</p>;

  return (
    <div className="text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Staff Roles</h1>
          <p className="text-gray-500">Add, edit, and manage staff roles</p>
        </div>
        <button
          onClick={() => setShowAddRoleModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 transition flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Add New Role
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Roles</p>
            <p className="text-2xl font-bold">{roles.length}</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 012-2h4a2 2 0 012 2v1m-4 0h4"></path></svg>
          </div>
        </div>
      </div>
      
      {/* Search Bar */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="relative w-full sm:w-1/3">
          <input 
              type="text" 
              placeholder="Search by role name..." 
              className="w-full pl-10 pr-4 py-2 border rounded-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      {/* Add Role Modal */}
      {showAddRoleModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Add New Role</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <form onSubmit={handleAddRole} className="space-y-4">
              <div>
                <label htmlFor="add_role_name" className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                <input id="add_role_name" name="Role_name" value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder="e.g., Nurse" required className="w-full p-2 border rounded-md text-black" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddRoleModal(false)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Add Role</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Role Modal */}
      {editingRole && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
            <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
                <h2 className="text-2xl font-bold mb-4">Edit Role</h2>
                {error && <p className="text-red-500 mb-4">{error}</p>}
                <form onSubmit={handleUpdateRole} className="space-y-4">
                    <div>
                        <label htmlFor="edit_role_name" className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                        <input id="edit_role_name" name="Role_name" value={editingRole.Role_name} onChange={(e) => setEditingRole({...editingRole, Role_name: e.target.value})} placeholder="Role Name" required className="w-full p-2 border rounded-md text-black"/>
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={() => setEditingRole(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
      )}
      
      {/* Roles Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3">Role ID</th>
              <th scope="col" className="px-6 py-3">Role Name</th>
              <th scope="col" className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentRoles.length > 0 ? (
                currentRoles.map((role) => (
                <tr key={role.Role_id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{role.Role_id}</td>
                    <td className="px-6 py-4">{role.Role_name}</td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setEditingRole({ ...role })} className="text-gray-500 hover:text-yellow-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                            </button>
                            <button onClick={() => handleDeleteRole(role.Role_id)} className="text-gray-500 hover:text-red-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </td>
                </tr>
                ))
            ) : (
                <tr>
                    <td colSpan={3} className="text-center py-10 text-gray-500">
                        No roles found.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
        
        {/* Pagination Controls */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">
                Showing <span className="font-semibold">{filteredRoles.length > 0 ? indexOfFirstRole + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastRole, filteredRoles.length)}</span> of <span className="font-semibold">{filteredRoles.length}</span> roles
            </span>
            {totalPages > 0 && (
                <div className="flex items-center gap-2">
                    <button 
                    onClick={goToPreviousPage} 
                    disabled={currentPage === 1}
                    className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
                        <button 
                        key={number} 
                        onClick={() => paginate(number)}
                        className={`w-10 h-10 flex items-center justify-center font-semibold rounded-lg border ${currentPage === number ? 'text-white bg-blue-600 border-blue-600' : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-100'}`}>
                            {number}
                        </button>
                    ))}
                    <button 
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                    className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}