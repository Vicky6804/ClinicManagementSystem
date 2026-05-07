'use client';

import { useState, useEffect, Fragment } from 'react'; // Ensure Fragment is imported
import { Dialog, Transition } from '@headlessui/react'; // Ensure Dialog and Transition are imported
import { useRouter } from 'next/navigation';

// Helper function to assign colors to specializations for styling
const getSpecializationColor = (specialization: string) => {
  switch (specialization.toLowerCase()) {
    case 'cardiology':
      return 'bg-blue-100 text-blue-800';
    case 'neurology':
      return 'bg-purple-100 text-purple-800';
    case 'pediatrics':
      return 'bg-green-100 text-green-800';
    case 'orthopedics':
      return 'bg-orange-100 text-orange-800';
    case 'emergency':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};


interface Doctor {
  Doctor_id: number;
  Name: string; 
  Email: string; 
  Phn_number: string; 
  Role_id: number; 
  Reg_number: string;
  Specialization: string;
  Fee: number;
  DOJ: string;
}

interface StaffRole {
  Role_id: number;
  Role_name: string;
}

export default function DoctorManagerPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  
  const [uniqueSpecializations, setUniqueSpecializations] = useState<string[]>([]);
  const [newThisMonthCount, setNewThisMonthCount] = useState(0);

  // ===== SEARCH & FILTERING STATE =====
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [doctorsPerPage] = useState(10); 

  const [addDoctorFormData, setAddDoctorFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    password: '',
    reg_number: '',
    specialization: '',
    fee: '',
    doj: '',
    role_id: '',
  });
  const [addDoctorError, setAddDoctorError] = useState('');
  const [addDoctorSuccessMessage, setAddDoctorSuccessMessage] = useState('');
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  // ===== EFFECT FOR LIVE SEARCH =====
  useEffect(() => {
    const getRoleNameForSearch = (roleId: number) => {
        const role = roles.find(r => r.Role_id === roleId);
        return role ? role.Role_name.toLowerCase() : '';
    };

    const result = doctors.filter(doctor =>
        doctor.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.Email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.Specialization.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredDoctors(result);
    setCurrentPage(1); // Reset to the first page whenever a search is performed
  }, [searchQuery, doctors, roles]);


  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [doctorsRes, rolesRes] = await Promise.all([
        fetch('/api/doctors'),
        fetch('/api/staffs_role'),
      ]);

      if (!doctorsRes.ok) throw new Error('Failed to fetch doctors');
      if (!rolesRes.ok) throw new Error('Failed to fetch roles');

      const doctorsData = await doctorsRes.json();
      const rolesData = await rolesRes.json();

      const staffRes = await fetch('/api/staffs');
      if (!staffRes.ok) throw new Error('Failed to fetch staff data');
      const staffData = await staffRes.json();

      const combinedDoctors = doctorsData.map((doctor: any) => {
        const staffInfo = staffData.find((staff: any) => staff.Staff_id === doctor.Doctor_id);
        return {
          ...doctor,
          Name: staffInfo?.Name || 'N/A',
          Email: staffInfo?.Email || 'N/A',
          Phn_number: staffInfo?.Phn_number || 'N/A',
          Role_id: staffInfo?.Role_id || null,
        };
      });

      setDoctors(combinedDoctors);
      setRoles(rolesData);

      const specializations = [...new Set(combinedDoctors.map((doc: Doctor) => doc.Specialization).filter(Boolean))];
      setUniqueSpecializations(specializations as string[]);
      
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth();
      const currentYear = currentDate.getFullYear();
      const newCount = combinedDoctors.filter((doc: Doctor) => {
          const doj = new Date(doc.DOJ);
          return doj.getMonth() === currentMonth && doj.getFullYear() === currentYear;
      }).length;
      setNewThisMonthCount(newCount);

      const doctorRole = rolesData.find((role: StaffRole) => role.Role_name.toLowerCase() === 'doctor');
      if (doctorRole) {
        setAddDoctorFormData((prevData) => ({ ...prevData, role_id: doctorRole.Role_id.toString() }));
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoctor) return;

    if (!editingDoctor.Name.trim() || !editingDoctor.Email.trim() || !editingDoctor.Specialization.trim() || !editingDoctor.Phn_number.trim() || !editingDoctor.Role_id || !editingDoctor.Reg_number.trim() || !editingDoctor.Fee || !editingDoctor.DOJ.trim()) {
        setError("All fields are required for updating.");
        return;
    }

    try {
      const staffUpdateRes = await fetch('/api/staffs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Staff_id: editingDoctor.Doctor_id,
          Name: editingDoctor.Name,
          Email: editingDoctor.Email,
          Phn_number: editingDoctor.Phn_number,
          Role_id: editingDoctor.Role_id,
        }),
      });
      if (!staffUpdateRes.ok) throw new Error('Failed to update staff details');

      const doctorUpdateRes = await fetch('/api/doctors', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Doctor_id: editingDoctor.Doctor_id,
          Reg_number: editingDoctor.Reg_number,
          Specialization: editingDoctor.Specialization,
          Fee: editingDoctor.Fee,
          DOJ: editingDoctor.DOJ,
        }),
      });
      if (!doctorUpdateRes.ok) throw new Error('Failed to update doctor details');

      setEditingDoctor(null);
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while updating');
    }
  };

  const handleDeleteDoctor = async (doctorId: number) => {
    if (!confirm('Are you sure you want to delete this doctor?')) return;

    try {
      const res = await fetch(`/api/doctors?id=${doctorId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to delete doctor');
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleAddDoctorChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setAddDoctorFormData((prevData) => ({ ...prevData, [name]: value, }));
  };
  
  const handleEditDoctorChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!editingDoctor) return;
    const { name, value } = e.target;
    const updatedValue = name === 'Fee' || name === 'Role_id' ? parseFloat(value) : value;
    setEditingDoctor({ ...editingDoctor, [name]: updatedValue, });
  };

  const handleAddDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddDoctorError('');
    setAddDoctorSuccessMessage('');

    if (!addDoctorFormData.email || !addDoctorFormData.password || !addDoctorFormData.role_id || !addDoctorFormData.first_name || !addDoctorFormData.last_name || !addDoctorFormData.phone_number || !addDoctorFormData.reg_number || !addDoctorFormData.specialization || !addDoctorFormData.fee || !addDoctorFormData.doj) {
      setAddDoctorError('All fields are required.');
      return;
    }

    try {
      const staffResponse = await fetch('/api/staffs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Name: `${addDoctorFormData.first_name} ${addDoctorFormData.last_name}`,
          Phn_number: addDoctorFormData.phone_number,
          Email: addDoctorFormData.email,
          Role_id: addDoctorFormData.role_id,
        }),
      });

      const staffData = await staffResponse.json();
      if (!staffResponse.ok) throw new Error(staffData.error || 'Failed to create staff member.');

      const selectedRole = roles.find(role => role.Role_id.toString() === addDoctorFormData.role_id);
      if (!selectedRole) {
        throw new Error("Selected role not found. Please refresh and try again.");
      }

      const doctorResponse = await fetch('/api/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Reg_number: addDoctorFormData.reg_number,
          Specialization: addDoctorFormData.specialization,
          Fee: parseFloat(addDoctorFormData.fee),
          DOJ: addDoctorFormData.doj,
          Doctor_id: staffData.id,
        }),
      });

      const doctorData = await doctorResponse.json();
      if (!doctorResponse.ok) throw new Error(doctorData.error || 'Failed to create doctor entry.');

      const authResponse = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: addDoctorFormData.email, password: addDoctorFormData.password, role: selectedRole.Role_name }),
      });

      const authData = await authResponse.json();
      if (!authResponse.ok) throw new Error(authData.error || 'Failed to create doctor user.');

      setAddDoctorSuccessMessage('Doctor and user created successfully!');
      setAddDoctorFormData({ first_name: '', last_name: '', phone_number: '', email: '', password: '', reg_number: '', specialization: '', fee: '', doj: '', role_id: '', });
      fetchData();
      setShowAddDoctorModal(false);
    } catch (err) {
      setAddDoctorError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const getRoleName = (roleId: number) => {
    const role = roles.find(r => r.Role_id === roleId);
    return role ? role.Role_name : 'Unknown Role';
  };

  // Pagination Logic
  const indexOfLastDoctor = currentPage * doctorsPerPage;
  const indexOfFirstDoctor = indexOfLastDoctor - doctorsPerPage;
  const currentDoctors = filteredDoctors.slice(indexOfFirstDoctor, indexOfLastDoctor);
  const totalPages = Math.ceil(filteredDoctors.length / doctorsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));


  if (isLoading) return <p>Loading doctors...</p>;
  if (error) return <p className="text-red-500">Error: {error}</p>;

  return (
    <div className="text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Doctors</h1>
          <p className="text-gray-500">Add, edit, and manage doctor information</p>
        </div>
        <button
          onClick={() => setShowAddDoctorModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 transition flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Add New Doctor
        </button>
      </div>

       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Doctors</p>
            <p className="text-2xl font-bold">{doctors.length}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
             <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Active Doctors</p>
            <p className="text-2xl font-bold">{doctors.length}</p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Specializations</p>
            <p className="text-2xl font-bold">{uniqueSpecializations.length}</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h11a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 012-2h4a2 2 0 012 2v1m-4 0h4"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">New This Month</p>
            <p className="text-2xl font-bold">{newThisMonthCount}</p>
          </div>
          <div className="bg-orange-100 p-3 rounded-full">
             <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
          </div>
        </div>
      </div>
      
      {/* Search and Filters with functional search bar */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full sm:w-1/3">
            <input 
                type="text" 
                placeholder="Search by name, email, or specialization..." 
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

      {/* Add Doctor Modal - UPDATED BACKGROUND */}
      {showAddDoctorModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Add New Doctor</h2>
            {addDoctorError && <p className="text-red-500 mb-4">Error: {addDoctorError}</p>}
            <form onSubmit={handleAddDoctorSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="first_name" className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <input id="first_name" name="first_name" value={addDoctorFormData.first_name} onChange={handleAddDoctorChange} placeholder="First Name" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="last_name" className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <input id="last_name" name="last_name" value={addDoctorFormData.last_name} onChange={handleAddDoctorChange} placeholder="Last Name" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input id="phone_number" name="phone_number" value={addDoctorFormData.phone_number} onChange={handleAddDoctorChange} placeholder="Phone Number" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input id="email" type="email" name="email" value={addDoctorFormData.email} onChange={handleAddDoctorChange} placeholder="Email" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input id="password" type="password" name="password" value={addDoctorFormData.password} onChange={handleAddDoctorChange} placeholder="Password" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="role_id" className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <select id="role_id" name="role_id" value={addDoctorFormData.role_id} onChange={handleAddDoctorChange} required disabled className="w-full p-2 border rounded-md text-black bg-gray-100">
                    {roles.map((role) => (<option key={role.Role_id} value={role.Role_id}>{role.Role_name}</option>))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reg_number" className="block text-sm font-medium text-gray-700 mb-1">Registration Number</label>
                  <input id="reg_number" name="reg_number" value={addDoctorFormData.reg_number} onChange={handleAddDoctorChange} placeholder="Registration Number" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="specialization" className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
                  <input id="specialization" name="specialization" value={addDoctorFormData.specialization} onChange={handleAddDoctorChange} placeholder="Specialization" required className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="fee" className="block text-sm font-medium text-gray-700 mb-1">Fee</label>
                  <input id="fee" type="number" name="fee" value={addDoctorFormData.fee} onChange={handleAddDoctorChange} placeholder="Fee" required min="0" step="0.01" className="w-full p-2 border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="doj" className="block text-sm font-medium text-gray-700 mb-1">Date of Joining</label>
                  <input id="doj" type="date" name="doj" value={addDoctorFormData.doj} onChange={handleAddDoctorChange} placeholder="Date of Joining" required className="w-full p-2 border rounded-md text-black" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddDoctorModal(false)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Add Doctor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Doctor Modal - UPDATED BACKGROUND */}
      {editingDoctor && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
            <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
                <h2 className="text-2xl font-bold mb-4">Edit Doctor Information</h2>
                <form onSubmit={handleUpdateDoctor} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="edit_name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                          <input id="edit_name" name="Name" value={editingDoctor.Name} onChange={handleEditDoctorChange} placeholder="Full Name" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                          <input id="edit_email" type="email" name="Email" value={editingDoctor.Email} onChange={handleEditDoctorChange} placeholder="Email" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_phn_no" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                          <input id="edit_phn_no" name="Phn_number" value={editingDoctor.Phn_number} onChange={handleEditDoctorChange} placeholder="Phone Number" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_reg_number" className="block text-sm font-medium text-gray-700 mb-1">Registration Number</label>
                          <input id="edit_reg_number" name="Reg_number" value={editingDoctor.Reg_number} onChange={handleEditDoctorChange} placeholder="Registration Number" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_specialization" className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
                          <input id="edit_specialization" name="Specialization" value={editingDoctor.Specialization} onChange={handleEditDoctorChange} placeholder="Specialization" required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_fee" className="block text-sm font-medium text-gray-700 mb-1">Fee</label>
                          <input id="edit_fee" type="number" name="Fee" value={editingDoctor.Fee} onChange={handleEditDoctorChange} placeholder="Fee" required min="0" step="0.01" className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_doj" className="block text-sm font-medium text-gray-700 mb-1">Date of Joining</label>
                          <input id="edit_doj" type="date" name="DOJ" value={editingDoctor.DOJ.split('T')[0]} onChange={handleEditDoctorChange} required className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_role" className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                          <select id="edit_role" name="Role_id" value={editingDoctor.Role_id} onChange={handleEditDoctorChange} required className="w-full p-2 border rounded-md text-black">
                            {roles.map((role) => (<option key={role.Role_id} value={role.Role_id}>{role.Role_name}</option>))}
                          </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={() => setEditingDoctor(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
      )}
      
      {/* Doctors Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="p-4"><input type="checkbox" /></th>
              <th scope="col" className="px-6 py-3">Name</th>
              <th scope="col" className="px-6 py-3">Email</th>
              <th scope="col" className="px-6 py-3">Phone</th>
              <th scope="col" className="px-6 py-3">Specialization</th>
              <th scope="col" className="px-6 py-3">Fee</th>
              <th scope="col" className="px-6 py-3">Date of Joining</th>
              <th scope="col" className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentDoctors.length > 0 ? (
                currentDoctors.map((doctor) => (
                <tr key={doctor.Doctor_id} className="bg-white border-b hover:bg-gray-50">
                    <td className="w-4 p-4"><input type="checkbox" /></td>
                    <td className="px-6 py-4">
                        <div className="flex items-center">
                            <div>
                                <div className="font-medium text-gray-900">{doctor.Name}</div>
                                <div className="text-xs text-gray-500">ID: DOC{String(doctor.Doctor_id).padStart(3, '0')}</div>
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-4">{doctor.Email}</td>
                    <td className="px-6 py-4">{doctor.Phn_number}</td>
                    <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSpecializationColor(doctor.Specialization)}`}>{doctor.Specialization}</span>
                    </td>
                    <td className="px-6 py-4">${doctor.Fee}</td>
                    <td className="px-6 py-4">{new Date(doctor.DOJ).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                            <button className="text-gray-500 hover:text-blue-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg></button>
                            <button onClick={() => setEditingDoctor({ ...doctor })} className="text-gray-500 hover:text-yellow-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg></button>
                            <button onClick={() => handleDeleteDoctor(doctor.Doctor_id)} className="text-gray-500 hover:text-red-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                        </div>
                    </td>
                </tr>
                ))
            ) : (
                <tr>
                    <td colSpan={8} className="text-center py-10 text-gray-500">
                        No doctors found.
                    </td>
                </tr>
            )}
          </tbody>
        </table>

        {/* Pagination Controls */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">
                Showing <span className="font-semibold">{filteredDoctors.length > 0 ? indexOfFirstDoctor + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastDoctor, filteredDoctors.length)}</span> of <span className="font-semibold">{filteredDoctors.length}</span> doctors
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