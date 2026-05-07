'use client';

import { useState, useEffect, Fragment } from 'react'; // Ensure Fragment is imported
import { Dialog, Transition } from '@headlessui/react'; // Ensure Dialog and Transition are imported
import { useRouter } from 'next/navigation';

// Helper function to assign colors to roles for styling (can be customized)
const getRoleColor = (roleName: string) => {
  switch (roleName.toLowerCase()) {
    case 'admin':
      return 'bg-red-100 text-red-800';
    case 'receptionist':
      return 'bg-yellow-100 text-yellow-800';
    case 'nurse':
      return 'bg-teal-100 text-teal-800';
    case 'pharmacist':
        return 'bg-indigo-100 text-indigo-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};


interface Staff {
  Staff_id: number;
  Name: string;
  Email: string;
  Phn_number: string;
  Role_id: number;
  is_active?: boolean;
}

interface StaffRole {
  Role_id: number;
  Role_name: string;
}

export default function StaffManagerPage() {
  const [staffs, setStaffs] = useState<Staff[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);

  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredStaff, setFilteredStaff] = useState<Staff[]>([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [staffPerPage] = useState(10);

  const [addStaffFormData, setAddStaffFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    password: '',
    reg_number: '', // This seems to be for doctors, but kept for consistency if needed elsewhere
    specialization: '', // For doctors, not directly relevant for generic staff but kept if needed
    fee: '', // For doctors
    doj: '', // For doctors
    role_id: '',
  });
  const [addStaffError, setAddStaffError] = useState('');
  const [addStaffSuccessMessage, setAddStaffSuccessMessage] = useState('');
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  // Effect for live search
  useEffect(() => {
    const getRoleNameForSearch = (roleId: number) => {
        const role = roles.find(r => r.Role_id === roleId);
        return role ? role.Role_name.toLowerCase() : '';
    };

    const result = staffs.filter(staff =>
        staff.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.Email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getRoleNameForSearch(staff.Role_id).includes(searchQuery.toLowerCase())
    );
    setFilteredStaff(result);
    setCurrentPage(1); // Reset to the first page on new search
  }, [searchQuery, staffs, roles]);


  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [staffRes, rolesRes] = await Promise.all([
        fetch('/api/staffs'),
        fetch('/api/staffs_role'),
      ]);

      if (!staffRes.ok) throw new Error('Failed to fetch staff');
      if (!rolesRes.ok) throw new Error('Failed to fetch roles');

      const staffData = await staffRes.json();
      const rolesData = await rolesRes.json();
      
      const nonDoctorRoles = rolesData.filter((r: StaffRole) => r.Role_name.toLowerCase() !== 'doctor');
      const nonDoctorRoleIds = nonDoctorRoles.map((r: StaffRole) => r.Role_id);
      
      const filteredStaff = staffData.filter((s: Staff) => nonDoctorRoleIds.includes(s.Role_id));

      setStaffs(filteredStaff);
      setRoles(nonDoctorRoles); // Only set roles that are not 'Doctor'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    if (!editingStaff.Name.trim() || !editingStaff.Email.trim() || !editingStaff.Phn_number.trim() || !editingStaff.Role_id) {
        setError("All fields are required for updating.");
        return;
    }

    try {
      const res = await fetch('/api/staffs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingStaff),
      });
      if (!res.ok) throw new Error('Failed to update staff');
      setEditingStaff(null);
      fetchData(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while updating');
    }
  };

  const handleDeleteStaff = async (staffId: number) => {
    if (!confirm('Are you sure you want to delete this staff member?')) return;

    try {
      const res = await fetch(`/api/staffs?id=${staffId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to delete staff');
      fetchData(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleAddStaffChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setAddStaffFormData((prevData) => ({ ...prevData, [name]: value, }));
  };

  const handleEditStaffChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!editingStaff) return;
    const { name, value } = e.target;
    const updatedValue = name === 'Role_id' ? parseInt(value) : value;
    setEditingStaff({ ...editingStaff, [name]: updatedValue, });
  };

  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddStaffError('');
    setAddStaffSuccessMessage('');

    if (!addStaffFormData.email || !addStaffFormData.password || !addStaffFormData.role_id || !addStaffFormData.first_name || !addStaffFormData.last_name || !addStaffFormData.phone_number) {
      setAddStaffError('All fields are required.');
      return;
    }

    try {
      const staffResponse = await fetch('/api/staffs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Name: `${addStaffFormData.first_name} ${addStaffFormData.last_name}`,
          Phn_number: addStaffFormData.phone_number,
          Email: addStaffFormData.email,
          Role_id: addStaffFormData.role_id,
        }),
      });

      const staffData = await staffResponse.json();
      if (!staffResponse.ok) throw new Error(staffData.error || 'Failed to create staff member.');

      const selectedRole = roles.find(role => role.Role_id.toString() === addStaffFormData.role_id);
      if (!selectedRole) {
        throw new Error("Selected role not found. Please refresh and try again.");
      }

      const authResponse = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: addStaffFormData.email, password: addStaffFormData.password, role: selectedRole.Role_name }),
      });

      const authData = await authResponse.json();
      if (!authResponse.ok) throw new Error(authData.error || 'Failed to create doctor user.');

      setAddStaffSuccessMessage('Staff user created successfully!');
      setAddStaffFormData({ first_name: '', last_name: '', phone_number: '', email: '', password: '', reg_number: '', specialization: '', fee: '', doj: '', role_id: '', });
      fetchData(); // Refresh the staff list
      setShowAddStaffModal(false); // Close modal on success
    } catch (err) {
      setAddStaffError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const getRoleName = (roleId: number) => {
    const role = roles.find(r => r.Role_id === roleId);
    return role ? role.Role_name : 'Unknown Role';
  };

  // Pagination Logic
  const indexOfLastStaff = currentPage * staffPerPage;
  const indexOfFirstStaff = indexOfLastStaff - staffPerPage;
  const currentStaff = filteredStaff.slice(indexOfFirstStaff, indexOfLastStaff);
  const totalPages = Math.ceil(filteredStaff.length / staffPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));

  if (isLoading) return <p>Loading staff...</p>;
  if (error) return <p className="text-red-500">Error: {error}</p>;

  return (
    <div className="text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Staff</h1>
          <p className="text-gray-500">Add, edit, and manage staff information</p>
        </div>
        <button
          onClick={() => setShowAddStaffModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 transition flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Add New Staff
        </button>
      </div>

       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Staff</p>
            <p className="text-2xl font-bold">{staffs.length}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
             <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Active Staff</p>
            <p className="text-2xl font-bold">{staffs.length}</p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Roles</p>
            <p className="text-2xl font-bold">{roles.length}</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h11a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 012-2h4a2 2 0 012 2v1m-4 0h4"></path></svg>
          </div>
        </div>
      </div>
      
      {/* Search and Filters with functional search bar */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full sm:w-1/3">
            <input 
                type="text" 
                placeholder="Search by name, email, or role..." 
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <div className="flex items-center gap-4 w-full sm:w-auto">
             <button className="border rounded-lg p-2 flex items-center gap-2 hover:bg-gray-100 transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L12 14.414V19a1 1 0 01-1.447.894L7 18.2V14.414L3.293 6.707A1 1 0 013 6V4z"></path></svg>
              Filters
            </button>
            <button className="border rounded-lg p-2 flex items-center gap-2 hover:bg-gray-100 transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
              Export
            </button>
          </div>
        </div>
      </div>
      
      {/* Add Staff Modal - UPDATED BACKGROUND */}
      {showAddStaffModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Add New Staff</h2>
            {addStaffError && <p className="text-red-500 mb-4">Error: {addStaffError}</p>}
            <form onSubmit={handleAddStaffSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="first_name" className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <input id="first_name" name="first_name" value={addStaffFormData.first_name} onChange={handleAddStaffChange} placeholder="First Name" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="last_name" className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <input id="last_name" name="last_name" value={addStaffFormData.last_name} onChange={handleAddStaffChange} placeholder="Last Name" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input id="phone_number" name="phone_number" value={addStaffFormData.phone_number} onChange={handleAddStaffChange} placeholder="Phone Number" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input id="email" type="email" name="email" value={addStaffFormData.email} onChange={handleAddStaffChange} placeholder="Email" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input id="password" type="password" name="password" value={addStaffFormData.password} onChange={handleAddStaffChange} placeholder="Password" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="role_id" className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <select id="role_id" name="role_id" value={addStaffFormData.role_id} onChange={handleAddStaffChange} required className="w-full p-2 border rounded-md text-black">
                    <option value="">Select a role</option>
                    {roles.map((role) => (<option key={role.Role_id} value={role.Role_id}>{role.Role_name}</option>))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddStaffModal(false)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Add Staff</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Staff Modal - UPDATED BACKGROUND */}
      {editingStaff && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
            <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
                <h2 className="text-2xl font-bold mb-4">Edit Staff Information</h2>
                <form onSubmit={handleUpdateStaff} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="edit_name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                          <input id="edit_name" name="Name" value={editingStaff.Name} onChange={handleEditStaffChange} placeholder="Full Name" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                          <input id="edit_email" type="email" name="Email" value={editingStaff.Email} onChange={handleEditStaffChange} placeholder="Email" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_phn_no" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                          <input id="edit_phn_no" name="Phn_number" value={editingStaff.Phn_number} onChange={handleEditStaffChange} placeholder="Phone Number" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_role" className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                          <select id="edit_role" name="Role_id" value={editingStaff.Role_id} onChange={handleEditStaffChange} required className="w-full p-2 border rounded-md text-black">
                            {roles.map((role) => (<option key={role.Role_id} value={role.Role_id}>{role.Role_name}</option>))}
                          </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={() => setEditingStaff(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
      )}
      
      {/* Staff Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="p-4"><input type="checkbox" /></th>
              <th scope="col" className="px-6 py-3">Name</th>
              <th scope="col" className="px-6 py-3">Email</th>
              <th scope="col" className="px-6 py-3">Phone</th>
              <th scope="col" className="px-6 py-3">Role</th>
              <th scope="col" className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentStaff.length > 0 ? (
                currentStaff.map((staff) => (
                <tr key={staff.Staff_id} className="bg-white border-b hover:bg-gray-50">
                    <td className="w-4 p-4"><input type="checkbox" /></td>
                    <td className="px-6 py-4">
                        <div className="flex items-center">
                            <div>
                                <div className="font-medium text-gray-900">{staff.Name}</div>
                                <div className="text-xs text-gray-500">ID: STF-{String(staff.Staff_id).padStart(3, '0')}</div>
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-4">{staff.Email}</td>
                    <td className="px-6 py-4">{staff.Phn_number}</td>
                    <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(getRoleName(staff.Role_id))}`}>
                            {getRoleName(staff.Role_id)}
                        </span>
                    </td>
                    <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setEditingStaff({ ...staff })} className="text-gray-500 hover:text-yellow-600">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </button>
                        <button onClick={() => handleDeleteStaff(staff.Staff_id)} className="text-gray-500 hover:text-red-600">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </div>
                    </td>
                </tr>
                ))
            ) : (
                <tr>
                    <td colSpan={6} className="text-center py-10 text-gray-500">
                        No staff members found.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
        
        {/* Pagination Controls */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">
                Showing <span className="font-semibold">{filteredStaff.length > 0 ? indexOfFirstStaff + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastStaff, filteredStaff.length)}</span> of <span className="font-semibold">{filteredStaff.length}</span> staff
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