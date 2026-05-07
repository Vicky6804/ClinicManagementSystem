'use client';

import { useState, useEffect, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';

// Helper function to assign colors to appointment statuses
const getStatusColor = (status: string = '') => {
  switch (status.toLowerCase()) {
    case 'scheduled':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

interface Appointment {
  Appointment_id: number;
  Patient_id: number;
  Doctor_id: number;
  Appointment_datetime: string;
  Status: string;
  Reason: string;
  Patient_name?: string;
  Doctor_name?: string;
}

interface Doctor {
  Doctor_id: number;
  Name: string;
  Specialization: string;
}

interface Patient {
    Patient_id: number;
    Name: string;
    Phn_no: string;
    Address: string;
    DOB: string;
    Gender: string;
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal & Form States
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [showBookAppointmentModal, setShowBookAppointmentModal] = useState(false);
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);

  const [addAppointmentFormData, setAddAppointmentFormData] = useState({ doctor_id: '', appointment_datetime: '', status: 'Scheduled', reason: '' });
  const [newPatientFormData, setNewPatientFormData] = useState({ Name: '', Phn_no: '', Address: '', DOB: '', Gender: '' });

  // Patient Search State for Booking
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Main List Search & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [appointmentsPerPage] = useState(10); 

  useEffect(() => {
    fetchData();
  }, []);

  // Effect for main appointment list search
  useEffect(() => {
    const lowercasedQuery = searchQuery.toLowerCase();
    const result = appointments.filter(app =>
        app.Patient_name?.toLowerCase().includes(lowercasedQuery) ||
        app.Doctor_name?.toLowerCase().includes(lowercasedQuery) ||
        app.Status.toLowerCase().includes(lowercasedQuery)
    );
    setFilteredAppointments(result);
    setCurrentPage(1);
  }, [searchQuery, appointments]);

  // Effect for patient search within the booking modal
  useEffect(() => {
    if (selectedPatientId || !searchTerm) {
      setFilteredPatients([]);
      return;
    }
    const results = patients.filter(p =>
        p.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.Phn_no.includes(searchTerm) ||
        p.Patient_id.toString().includes(searchTerm)
    );
    setFilteredPatients(results);
  }, [searchTerm, patients, selectedPatientId]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [appointmentsRes, patientsRes, doctorsRes, staffRes] = await Promise.all([
        fetch('/api/appointment'),
        fetch('/api/patients'),
        fetch('/api/doctors'),
        fetch('/api/staffs'),
      ]);

      if (!appointmentsRes.ok || !patientsRes.ok || !doctorsRes.ok || !staffRes.ok) {
        throw new Error('Failed to fetch required data');
      }

      const appointmentsData = await appointmentsRes.json();
      const patientsData = await patientsRes.json();
      const doctorsData = await doctorsRes.json();
      const staffData = await staffRes.json();

      // Combine doctor and staff data to get doctor names
      const combinedDoctors: Doctor[] = doctorsData.map((doc: any) => ({
        ...doc,
        Name: staffData.find((s: any) => s.Staff_id === doc.Doctor_id)?.Name || 'N/A',
      }));

      setDoctors(combinedDoctors);
      setPatients(patientsData);

      const enhancedAppointments: Appointment[] = appointmentsData.map((app: any) => ({
        ...app,
        Patient_name: patientsData.find((p: any) => p.Patient_id === app.Patient_id)?.Name || 'N/A',
        Doctor_name: combinedDoctors.find((d: any) => d.Doctor_id === app.Doctor_id)?.Name || 'N/A',
      }));

      setAppointments(enhancedAppointments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppointment) return;
    setError('');

    try {
      const res = await fetch('/api/appointment', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingAppointment),
      });
      if (!res.ok) throw new Error('Failed to update appointment');
      setEditingAppointment(null);
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleDeleteAppointment = async (appointmentId: number) => {
    if (!confirm('Are you sure you want to delete this appointment?')) return;
    setError('');

    try {
      const res = await fetch(`/api/appointment?id=${appointmentId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete appointment');
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleBookAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedPatientId || !addAppointmentFormData.doctor_id || !addAppointmentFormData.appointment_datetime || !addAppointmentFormData.reason) {
      return setError('Patient, doctor, date/time, and reason are required.');
    }

    try {
        const appointmentResponse = await fetch('/api/appointment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                Patient_id: parseInt(selectedPatientId),
                Doctor_id: parseInt(addAppointmentFormData.doctor_id),
                Appointment_datetime: addAppointmentFormData.appointment_datetime,
                Status: addAppointmentFormData.status,
                Reason: addAppointmentFormData.reason,
            }),
        });
        if (!appointmentResponse.ok) throw new Error('Failed to create appointment.');

        setShowBookAppointmentModal(false);
        // Reset forms
        setSelectedPatientId('');
        setSearchTerm('');
        setAddAppointmentFormData({ doctor_id: '', appointment_datetime: '', status: 'Scheduled', reason: '' });
        fetchData(); // Refresh appointment list
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleAddPatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const response = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPatientFormData),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to add new patient.');

      setShowAddPatientModal(false);
      setNewPatientFormData({ Name: '', Phn_no: '', Address: '', DOB: '', Gender: '' });
      fetchData(); // Refresh patient list for the dropdown
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  // Pagination Logic
  const indexOfLastAppointment = currentPage * appointmentsPerPage;
  const indexOfFirstAppointment = indexOfLastAppointment - appointmentsPerPage;
  const currentAppointments = filteredAppointments.slice(indexOfFirstAppointment, indexOfLastAppointment);
  const totalPages = Math.ceil(filteredAppointments.length / appointmentsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));

  // Dynamic stats
  const scheduledCount = appointments.filter(a => a.Status.toLowerCase() === 'scheduled').length;
  const completedCount = appointments.filter(a => a.Status.toLowerCase() === 'attended').length;

  if (isLoading) return <p>Loading appointments...</p>;

  return (
    <div className="text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Appointments</h1>
          <p className="text-gray-500">Book, edit, and manage all appointments</p>
        </div>
        <button
            onClick={() => setShowBookAppointmentModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 transition flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Book Appointment
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Appointments</p>
            <p className="text-2xl font-bold">{appointments.length}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
             <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Scheduled</p>
            <p className="text-2xl font-bold">{scheduledCount}</p>
          </div>
          <div className="bg-yellow-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Completed</p>
            <p className="text-2xl font-bold">{completedCount}</p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="relative w-full sm:w-1/3">
          <input
              type="text"
              placeholder="Search by patient, doctor, or status..."
              className="w-full pl-10 pr-4 py-2 border rounded-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      {/* Modals */}
      
      {/* Book Appointment Modal */}
      {showBookAppointmentModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Book New Appointment</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <form onSubmit={handleBookAppointmentSubmit} className="space-y-4">
              <div className="relative">
                <label htmlFor="patient_search" className="block text-sm font-medium text-gray-700 mb-1">Select Patient (Search by Name, ID, or Phone)</label>
                <input id="patient_search" type="text" value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setSelectedPatientId(''); }} className="w-full p-2 border rounded-md text-black" placeholder="Start typing..."/>
                {filteredPatients.length > 0 && <ul className="absolute z-10 w-full bg-white border rounded-md shadow-lg max-h-40 overflow-auto mt-1">{filteredPatients.map((p) => (<li key={p.Patient_id} className="p-2 hover:bg-blue-100 cursor-pointer text-black" onClick={() => { setSelectedPatientId(p.Patient_id.toString()); setSearchTerm(`${p.Name} (ID: ${p.Patient_id})`); setFilteredPatients([]); }}>{p.Name} (ID: {p.Patient_id})</li>))}</ul>}
                {searchTerm && !selectedPatientId && filteredPatients.length === 0 && <div className="absolute z-10 w-full bg-white border p-2 mt-1 text-gray-500">No patient found. <button type="button" onClick={() => setShowAddPatientModal(true)} className="text-blue-600 hover:underline">Add New Patient</button></div>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="doctor_id" className="block text-sm font-medium text-gray-700 mb-1">Doctor</label>
                    <select id="doctor_id" name="doctor_id" value={addAppointmentFormData.doctor_id} onChange={(e) => setAddAppointmentFormData(p => ({...p, doctor_id: e.target.value}))} className="w-full p-2 border rounded-md text-black" required><option value="">Select Doctor</option>{doctors.map(d => <option key={d.Doctor_id} value={d.Doctor_id}>{d.Name} ({d.Specialization})</option>)}</select>
                  </div>
                  <div>
                    <label htmlFor="appointment_datetime" className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                    <input id="appointment_datetime" type="datetime-local" name="appointment_datetime" value={addAppointmentFormData.appointment_datetime} onChange={(e) => setAddAppointmentFormData(p => ({...p, appointment_datetime: e.target.value}))} className="w-full p-2 border rounded-md text-black" required/>
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-1">Reason for Appointment</label>
                    <input id="reason" type="text" name="reason" placeholder="Reason for Appointment" value={addAppointmentFormData.reason} onChange={(e) => setAddAppointmentFormData(p => ({...p, reason: e.target.value}))} className="w-full p-2 border rounded-md text-black" required/>
                  </div>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowBookAppointmentModal(false)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700" disabled={!selectedPatientId}>Book Appointment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Patient Modal (Nested) */}
      <Transition appear show={showAddPatientModal} as={Fragment}>
        <Dialog as="div" className="relative z-[60]" onClose={() => setShowAddPatientModal(false)}>
            <Transition.Child as={Fragment} enter="ease-out" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in" leaveFrom="opacity-100" leaveTo="opacity-0">
                <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
            </Transition.Child>
            <div className="fixed inset-0 overflow-y-auto">
                <div className="flex min-h-full items-center justify-center p-4">
                    <Transition.Child as={Fragment} enter="ease-out" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                        <Dialog.Panel className="w-full max-w-lg transform rounded-2xl bg-white p-6 shadow-xl transition-all">
                            <Dialog.Title as="h3" className="text-lg font-medium text-gray-900">Add New Patient</Dialog.Title>
                            <form onSubmit={handleAddPatientSubmit} className="mt-4 space-y-4">
                                <div>
                                    <label htmlFor="new_name" className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                    <input id="new_name" name="Name" value={newPatientFormData.Name} onChange={(e) => setNewPatientFormData(p => ({...p, Name: e.target.value}))} placeholder="Name" className="w-full p-2 border rounded-md text-black" required/>
                                </div>
                                <div>
                                    <label htmlFor="new_phn_no" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                    <input id="new_phn_no" name="Phn_no" value={newPatientFormData.Phn_no} onChange={(e) => setNewPatientFormData(p => ({...p, Phn_no: e.target.value}))} placeholder="Phone Number" className="w-full p-2 border rounded-md text-black" required/>
                                </div>
                                <div>
                                    <label htmlFor="new_address" className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                    <input id="new_address" name="Address" value={newPatientFormData.Address} onChange={(e) => setNewPatientFormData(p => ({...p, Address: e.target.value}))} placeholder="Address" className="w-full p-2 border rounded-md text-black"/>
                                </div>
                                <div>
                                    <label htmlFor="new_dob" className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                                    <input id="new_dob" type="date" name="DOB" value={newPatientFormData.DOB} onChange={(e) => setNewPatientFormData(p => ({...p, DOB: e.target.value}))} className="w-full p-2 border rounded-md text-black"/>
                                </div>
                                <div>
                                    <label htmlFor="new_gender" className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                                    <select id="new_gender" name="Gender" value={newPatientFormData.Gender} onChange={(e) => setNewPatientFormData(p => ({...p, Gender: e.target.value}))} className="w-full p-2 border rounded-md text-black">
                                        <option value="">Select Gender</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setShowAddPatientModal(false)} className="px-4 py-2 bg-gray-100 rounded-md">Cancel</button>
                                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md">Add Patient</button>
                                </div>
                            </form>
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </div>
        </Dialog>
      </Transition>
      
      {/* Edit Appointment Modal */}
      {editingAppointment && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Edit Appointment</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <form onSubmit={handleUpdateAppointment} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit_doctor" className="block text-sm font-medium text-gray-700 mb-1">Doctor</label>
                  <select id="edit_doctor" name="Doctor_id" value={editingAppointment.Doctor_id} onChange={(e) => setEditingAppointment(p => p ? {...p, Doctor_id: parseInt(e.target.value)} : null)} className="w-full p-2 border rounded-md text-black" required><option value="">Select Doctor</option>{doctors.map(d => <option key={d.Doctor_id} value={d.Doctor_id}>{d.Name} ({d.Specialization})</option>)}</select>
                </div>
                <div>
                  <label htmlFor="edit_datetime" className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                  <input id="edit_datetime" type="datetime-local" name="Appointment_datetime" value={editingAppointment.Appointment_datetime.substring(0, 16)} onChange={(e) => setEditingAppointment(p => p ? {...p, Appointment_datetime: e.target.value} : null)} className="w-full p-2 border rounded-md text-black" required/>
                </div>
                <div>
                  <label htmlFor="edit_status" className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select id="edit_status" name="Status" value={editingAppointment.Status} onChange={(e) => setEditingAppointment(p => p ? {...p, Status: e.target.value} : null)} className="w-full p-2 border rounded-md text-black" required><option value="Scheduled">Scheduled</option><option value="Completed">Completed</option><option value="Cancelled">Cancelled</option></select>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="edit_reason" className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                  <input id="edit_reason" name="Reason" value={editingAppointment.Reason} onChange={(e) => setEditingAppointment(p => p ? {...p, Reason: e.target.value} : null)} placeholder="Reason" className="w-full p-2 border rounded-md text-black" required/>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingAppointment(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Appointments Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3">Patient</th>
              <th scope="col" className="px-6 py-3">Doctor</th>
              <th scope="col" className="px-6 py-3">Date & Time</th>
              <th scope="col" className="px-6 py-3">Reason</th>
              <th scope="col" className="px-6 py-3">Status</th>
              <th scope="col" className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentAppointments.length > 0 ? (
                currentAppointments.map((app) => (
                <tr key={app.Appointment_id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4"><div className="font-medium text-gray-900">{app.Patient_name}</div><div className="text-xs text-gray-500">ID: APP-{String(app.Appointment_id).padStart(3, '0')}</div></td>
                    <td className="px-6 py-4">{app.Doctor_name}</td>
                    <td className="px-6 py-4">{new Date(app.Appointment_datetime).toLocaleString()}</td>
                    <td className="px-6 py-4">{app.Reason}</td>
                    <td className="px-6 py-4"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(app.Status)}`}>{app.Status}</span></td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setEditingAppointment({ ...app })} className="text-gray-500 hover:text-yellow-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg></button>
                            <button onClick={() => handleDeleteAppointment(app.Appointment_id)} className="text-gray-500 hover:text-red-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                        </div>
                    </td>
                </tr>
                ))
            ) : (
                <tr><td colSpan={6} className="text-center py-10 text-gray-500">No appointments found.</td></tr>
            )}
          </tbody>
        </table>

        {/* Pagination Controls */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">Showing <span className="font-semibold">{filteredAppointments.length > 0 ? indexOfFirstAppointment + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastAppointment, filteredAppointments.length)}</span> of <span className="font-semibold">{filteredAppointments.length}</span> appointments</span>
            {totalPages > 0 && (
                <div className="flex items-center gap-2">
                    <button onClick={goToPreviousPage} disabled={currentPage === 1} className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (<button key={number} onClick={() => paginate(number)} className={`w-10 h-10 font-semibold rounded-lg border ${currentPage === number ? 'text-white bg-blue-600 border-blue-600' : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-100'}`}>{number}</button>))}
                    <button onClick={goToNextPage} disabled={currentPage === totalPages} className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg></button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}