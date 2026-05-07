'use client';

import { useState, useEffect } from 'react';

// Enhanced interface to include merged data
interface VitalsRecord {
  Vitals_id: number;
  Encounter_id: number;
  Patient_id: number;
  BP: string;
  Heart_rate: number;
  Temp: number;
  Weight: number;
  Height: number;
  Patient_name?: string; // Merged from patients
  Datetime?: string;    // Merged from patient_visit
}

interface Patient {
  Patient_id: number;
  Name: string;
  Phn_no: string;
}

interface PatientVisit {
    Encounter_id: number;
    Patient_id: number;
    Datetime: string;
    Appointment_id: number; // Include Appointment_id
}

interface Appointment {
  Appointment_id: number;
  Patient_id: number;
  Doctor_id: number;
  Appointment_datetime: string;
  Status: string;
  Reason: string;
  Doctor_name?: string; // Merged from doctors/staffs
}

export default function ManageVitalsPage() {
  const [vitals, setVitals] = useState<VitalsRecord[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [editingVitals, setEditingVitals] = useState<VitalsRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal & Form States
  const [showAddVitalsModal, setShowAddVitalsModal] = useState(false);
  const [addVitalsFormData, setAddVitalsFormData] = useState({ bp: '', heart_rate: '', temp: '', weight: '', height: '' });
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [patientAppointments, setPatientAppointments] = useState<Appointment[]>([]); 
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string>(''); 
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]); 
  const [allDoctors, setAllDoctors] = useState<any[]>([]); 
  const [allStaff, setAllStaff] = useState<any[]>([]); 
  
  // Search & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredVitals, setFilteredVitals] = useState<VitalsRecord[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [vitalsPerPage] = useState(10);

  useEffect(() => {
    fetchData();
  }, []);
  
  // Effect for main vitals list search
  useEffect(() => {
    const result = vitals.filter(v => 
        v.Patient_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.Encounter_id.toString().includes(searchQuery)
    );
    setFilteredVitals(result);
    setCurrentPage(1);
  }, [searchQuery, vitals]);

  // Effect for patient search within the "Add Vitals" modal
  useEffect(() => {
    if (selectedPatientId || !patientSearchTerm) {
      setFilteredPatients([]);
      return;
    }
    const results = patients.filter(p =>
        p.Name.toLowerCase().includes(patientSearchTerm.toLowerCase()) ||
        p.Phn_no.includes(patientSearchTerm) ||
        p.Patient_id.toString().includes(patientSearchTerm)
    );
    setFilteredPatients(results);
  }, [patientSearchTerm, patients, selectedPatientId]);

  // Effect to fetch appointments when a patient is selected
  useEffect(() => {
    if (selectedPatientId) {
      const fetchPatientAppointments = async () => {
        try {
          const filtered = allAppointments.filter(app => 
            app.Patient_id === parseInt(selectedPatientId) && app.Status === 'Scheduled'
          );
          setPatientAppointments(filtered);
          setSelectedAppointmentId(''); 
        } catch (err) {
          setError(err instanceof Error ? err.message : 'An unknown error occurred while fetching appointments');
          setPatientAppointments([]);
        }
      };
      fetchPatientAppointments();
    } else {
      setPatientAppointments([]);
      setSelectedAppointmentId('');
    }
  }, [selectedPatientId, allAppointments]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [vitalsRes, patientsRes, visitsRes, appointmentsRes, doctorsRes, staffRes] = await Promise.all([
        fetch('/api/initial_vitals'),
        fetch('/api/patients'),
        fetch('/api/patient_visit'),
        fetch('/api/appointment'), 
        fetch('/api/doctors'),
        fetch('/api/staffs'),
      ]);

      if (!vitalsRes.ok || !patientsRes.ok || !visitsRes.ok || !appointmentsRes.ok || !doctorsRes.ok || !staffRes.ok) {
        throw new Error('Failed to fetch required data');
      }

      const vitalsData = await vitalsRes.json();
      const patientsData = await patientsRes.json();
      const visitsData = await visitsRes.json();
      const appointmentsData = await appointmentsRes.json();
      const doctorsData = await doctorsRes.json();
      const staffData = await staffRes.json();
      
      setPatients(patientsData);
      setAllAppointments(appointmentsData); 
      setAllDoctors(doctorsData); 
      setAllStaff(staffData); 

      const combinedDoctors = doctorsData.map((doctor: any) => {
        const staffInfo = staffData.find((staff: any) => staff.Staff_id === doctor.Doctor_id);
        return {
          ...doctor,
          Name: staffInfo?.Name || 'N/A',
        };
      });

      const enhancedAppointments: Appointment[] = appointmentsData.map((appointment: any) => {
        const doctor = combinedDoctors.find((d: any) => d.Doctor_id === appointment.Doctor_id);
        return {
          ...appointment,
          Doctor_name: doctor?.Name || 'N/A',
        };
      });
      
      const enhancedVitals: VitalsRecord[] = vitalsData.map((vital: VitalsRecord) => {
        const visit = visitsData.find((v: PatientVisit) => v.Encounter_id === vital.Encounter_id);
        const patient = patientsData.find((p: Patient) => p.Patient_id === visit?.Patient_id);
        return {
          ...vital,
          Patient_name: patient?.Name || 'N/A',
          Datetime: visit?.Datetime || 'N/A',
        };
      });

      setVitals(enhancedVitals);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddVitalsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedPatientId) return setError('Please select a patient.');

    const vitalsToSend = {
      BP: addVitalsFormData.bp.trim() || null,
      Heart_rate: addVitalsFormData.heart_rate.trim() !== '' ? parseInt(addVitalsFormData.heart_rate) : null,
      Temp: addVitalsFormData.temp.trim() !== '' ? parseFloat(addVitalsFormData.temp) : null,
      Weight: addVitalsFormData.weight.trim() !== '' ? parseFloat(addVitalsFormData.weight) : null,
      Height: addVitalsFormData.height.trim() !== '' ? parseFloat(addVitalsFormData.height) : null,
    };
    
    if (!Object.values(vitalsToSend).some(v => v !== null)) return setError('Please enter at least one vital sign.');
    if (!selectedAppointmentId) return setError('Please select an appointment for the patient.');

    try {
      let encounterIdToUse = null;
      let appointmentIdToUse = parseInt(selectedAppointmentId);

      const existingVisitRes = await fetch(`/api/patient_visit?appointmentId=${appointmentIdToUse}`);
      const existingVisitData = await existingVisitRes.json();

      if (existingVisitRes.ok && existingVisitData.length > 0) {
        encounterIdToUse = existingVisitData[0].Encounter_id;
      } else {
        const visitRes = await fetch('/api/patient_visit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            Patient_id: parseInt(selectedPatientId), 
            Appointment_id: appointmentIdToUse,
            Datetime: new Date().toISOString() 
          }),
        });
        const visitData = await visitRes.json();
        if (!visitRes.ok) throw new Error(visitData.error || 'Failed to create patient visit.');
        encounterIdToUse = visitData.Encounter_id;
      }

      const vitalsRes = await fetch('/api/initial_vitals', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '', 
          },
          body: JSON.stringify({ 
            ...vitalsToSend, 
            Encounter_id: encounterIdToUse, 
            Patient_id: parseInt(selectedPatientId) 
          }),
      });
      if (!vitalsRes.ok) throw new Error('Failed to save vitals.');
      
      setShowAddVitalsModal(false);
      setSelectedPatientId('');
      setPatientSearchTerm('');
      setFilteredPatients([]);
      setPatientAppointments([]);
      setSelectedAppointmentId('');
      setAddVitalsFormData({ bp: '', heart_rate: '', temp: '', weight: '', height: '' });
      fetchData(); 
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleUpdateVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVitals) return;
    setError('');

    try {
        const res = await fetch('/api/initial_vitals', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(editingVitals),
        });
        if (!res.ok) throw new Error('Failed to update vitals.');
        setEditingVitals(null);
        fetchData();
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred while updating.');
    }
  };

  const handleDeleteVitals = async (vitalsId: number) => {
    if (!confirm('Are you sure you want to delete this vitals record?')) return;
    setError('');
    
    try {
        const res = await fetch(`/api/initial_vitals?id=${vitalsId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete vitals record.');
        fetchData();
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    }
  };


  const indexOfLastVital = currentPage * vitalsPerPage;
  const indexOfFirstVital = indexOfLastVital - vitalsPerPage;
  const currentVitals = filteredVitals.slice(indexOfFirstVital, indexOfFirstVital + vitalsPerPage);
  const totalPages = Math.ceil(filteredVitals.length / vitalsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));
  
  if (isLoading) return <p>Loading data...</p>;

  return (
    <div className="text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Initial Vitals</h1>
          <p className="text-gray-500">Record, view, and manage patient vital signs</p>
        </div>
        <button 
            onClick={() => setShowAddVitalsModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 transition flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Add Vitals
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Records</p>
            <p className="text-2xl font-bold">{vitals.length}</p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"></path></svg>
          </div>
        </div>
      </div>
      
      {/* Search Bar */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="relative w-full sm:w-1/3">
          <input 
              type="text" 
              placeholder="Search by patient name or encounter ID..." 
              className="w-full pl-10 pr-4 py-2 border rounded-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      {/* Add Modals with Blurred Background */}
      {showAddVitalsModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Add Initial Vitals</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <form onSubmit={handleAddVitalsSubmit} className="space-y-4">
              <div className="relative">
                <label htmlFor="patient_search_vitals" className="block text-sm font-medium text-gray-700 mb-1">Select Patient</label>
                <input id="patient_search_vitals" type="text" value={patientSearchTerm} onChange={(e) => { setSelectedPatientId(''); setPatientSearchTerm(e.target.value); }} className="w-full p-2 border rounded-md text-black" placeholder="Search by Name, ID, or Phone..."/>
                {filteredPatients.length > 0 && <ul className="absolute z-10 w-full bg-white border rounded-md shadow-lg max-h-40 overflow-auto mt-1">{filteredPatients.map((p) => (<li key={p.Patient_id} className="p-2 hover:bg-blue-100 cursor-pointer text-black" onClick={() => { setSelectedPatientId(p.Patient_id.toString()); setPatientSearchTerm(`${p.Name} (ID: ${p.Patient_id})`); setFilteredPatients([]); }}>{p.Name} (ID: {p.Patient_id})</li>))}</ul>}
              </div>

              {selectedPatientId && patientAppointments.length > 0 && (
                <div>
                  <label htmlFor="appointment-select" className="block text-sm font-medium text-gray-700 mb-1">Select Appointment</label>
                  <select id="appointment-select" value={selectedAppointmentId} onChange={(e) => setSelectedAppointmentId(e.target.value)} className="w-full p-2 border rounded-md text-black" required>
                    <option value="">Select an appointment</option>
                    {patientAppointments.map((app) => ( <option key={app.Appointment_id} value={app.Appointment_id}> {new Date(app.Appointment_datetime).toLocaleString()} - Dr. {app.Doctor_name} ({app.Status}) </option> ))}
                  </select>
                </div>
              )}
              {selectedPatientId && patientAppointments.length === 0 && ( <p className="text-sm text-gray-500">No scheduled appointments found for this patient. A new patient visit will be created.</p> )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                  <div>
                    <label htmlFor="bp" className="block text-sm font-medium text-gray-700 mb-1">Blood Pressure</label>
                    <input id="bp" type="text" name="bp" value={addVitalsFormData.bp} onChange={(e) => setAddVitalsFormData(p => ({...p, bp: e.target.value}))} placeholder="e.g., 120/80" className="w-full p-2 border rounded-md text-black"/>
                  </div>
                  <div>
                    <label htmlFor="heart_rate" className="block text-sm font-medium text-gray-700 mb-1">Heart Rate (bpm)</label>
                    <input id="heart_rate" type="number" name="heart_rate" value={addVitalsFormData.heart_rate} onChange={(e) => setAddVitalsFormData(p => ({...p, heart_rate: e.target.value}))} placeholder="e.g., 72" className="w-full p-2 border rounded-md text-black"/>
                  </div>
                  <div>
                    <label htmlFor="temp" className="block text-sm font-medium text-gray-700 mb-1">Temperature</label>
                    <input id="temp" type="number" step="0.1" name="temp" value={addVitalsFormData.temp} onChange={(e) => setAddVitalsFormData(p => ({...p, temp: e.target.value}))} placeholder="e.g., 98.6" className="w-full p-2 border rounded-md text-black"/>
                  </div>
                  <div>
                    <label htmlFor="weight" className="block text-sm font-medium text-gray-700 mb-1">Weight</label>
                    <input id="weight" type="number" step="0.1" name="weight" value={addVitalsFormData.weight} onChange={(e) => setAddVitalsFormData(p => ({...p, weight: e.target.value}))} placeholder="e.g., 70" className="w-full p-2 border rounded-md text-black"/>
                  </div>
                  <div>
                    <label htmlFor="height" className="block text-sm font-medium text-gray-700 mb-1">Height</label>
                    <input id="height" type="number" step="0.1" name="height" value={addVitalsFormData.height} onChange={(e) => setAddVitalsFormData(p => ({...p, height: e.target.value}))} placeholder="e.g., 175" className="w-full p-2 border rounded-md text-black"/>
                  </div>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddVitalsModal(false)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700" disabled={!selectedPatientId && !selectedAppointmentId}>Add Vitals</button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Edit Modal with Blurred Background */}
      {editingVitals && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
            <div className="relative p-8 border w-full max-w-2xl shadow-lg rounded-md bg-white">
                <h2 className="text-2xl font-bold mb-4">Edit Vitals for {editingVitals.Patient_name}</h2>
                {error && <p className="text-red-500 mb-4">{error}</p>}
                <form onSubmit={handleUpdateVitals} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="edit_bp" className="block text-sm font-medium text-gray-700 mb-1">Blood Pressure</label>
                          <input id="edit_bp" name="BP" value={editingVitals.BP || ''} onChange={(e) => setEditingVitals(v => v ? {...v, BP: e.target.value} : null)} placeholder="Blood Pressure" className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_heart_rate" className="block text-sm font-medium text-gray-700 mb-1">Heart Rate</label>
                          <input id="edit_heart_rate" type="number" name="Heart_rate" value={editingVitals.Heart_rate || ''} onChange={(e) => setEditingVitals(v => v ? {...v, Heart_rate: parseInt(e.target.value)} : null)} placeholder="Heart Rate" className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_temp" className="block text-sm font-medium text-gray-700 mb-1">Temperature</label>
                          <input id="edit_temp" type="number" step="0.1" name="Temp" value={editingVitals.Temp || ''} onChange={(e) => setEditingVitals(v => v ? {...v, Temp: parseFloat(e.target.value)} : null)} placeholder="Temperature" className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_weight" className="block text-sm font-medium text-gray-700 mb-1">Weight</label>
                          <input id="edit_weight" type="number" step="0.1" name="Weight" value={editingVitals.Weight || ''} onChange={(e) => setEditingVitals(v => v ? {...v, Weight: parseFloat(e.target.value)} : null)} placeholder="Weight" className="w-full p-2 border rounded-md text-black"/>
                        </div>
                        <div>
                          <label htmlFor="edit_height" className="block text-sm font-medium text-gray-700 mb-1">Height</label>
                          <input id="edit_height" type="number" step="0.1" name="Height" value={editingVitals.Height || ''} onChange={(e) => setEditingVitals(v => v ? {...v, Height: parseFloat(e.target.value)} : null)} placeholder="Height" className="w-full p-2 border rounded-md text-black"/>
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={() => setEditingVitals(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Vitals Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3">Patient</th>
              <th scope="col" className="px-6 py-3">Date Recorded</th>
              <th scope="col" className="px-6 py-3">BP</th>
              <th scope="col" className="px-6 py-3">Heart Rate</th>
              <th scope="col" className="px-6 py-3">Temp</th>
              <th scope="col" className="px-6 py-3">Weight</th>
              <th scope="col" className="px-6 py-3">Height</th>
              <th scope="col" className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentVitals.length > 0 ? (
                currentVitals.map((vital) => (
                <tr key={vital.Vitals_id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4"><div className="font-medium text-gray-900">{vital.Patient_name}</div><div className="text-xs text-gray-500">Encounter ID: {vital.Encounter_id}</div></td>
                    <td className="px-6 py-4">{vital.Datetime ? new Date(vital.Datetime).toLocaleString() : 'N/A'}</td>
                    <td className="px-6 py-4">{vital.BP || '-'}</td>
                    <td className="px-6 py-4">{vital.Heart_rate || '-'}</td>
                    <td className="px-6 py-4">{vital.Temp || '-'}</td>
                    <td className="px-6 py-4">{vital.Weight || '-'}</td>
                    <td className="px-6 py-4">{vital.Height || '-'}</td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setEditingVitals({ ...vital })} className="text-gray-500 hover:text-yellow-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg></button>
                            <button onClick={() => handleDeleteVitals(vital.Vitals_id)} className="text-gray-500 hover:text-red-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                        </div>
                    </td>
                </tr>
                ))
            ) : (
                <tr><td colSpan={8} className="text-center py-10 text-gray-500">No vitals records found.</td></tr>
            )}
          </tbody>
        </table>
        
        {/* Pagination Controls */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">Showing <span className="font-semibold">{filteredVitals.length > 0 ? indexOfFirstVital + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastVital, filteredVitals.length)}</span> of <span className="font-semibold">{filteredVitals.length}</span> records</span>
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