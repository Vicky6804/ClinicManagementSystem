'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebaseClient';

// Interface merging your structure with the needs of the edit form
interface Patient {
  Patient_id: number;
  Name: string;
  DOB: string;
  Gender: string;
  Phn_no: string;
  Email: string;
  Address: string;
  Profile_image_URL?: string | null;
}

export default function PatientsPage() {
  // --- STATES (YOURS) ---
  const [patients, setPatients] = useState<Patient[]>([]);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modals
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);
  
  // Add Form
  const [addPatientFormData, setAddPatientFormData] = useState({ name: '', dob: '', gender: '', phn_no: '', email: '', address: '' });
  const [addPatientError, setAddPatientError] = useState('');
  const [addPatientSuccessMessage, setAddPatientSuccessMessage] = useState('');
  
  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [patientsPerPage] = useState(10);
  
  // Image & Camera
  const [imageFileToUpload, setImageFileToUpload] = useState<File | Blob | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    const result = patients.filter(p =>
      p.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.Email && p.Email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      p.Phn_no.includes(searchQuery)
    );
    setFilteredPatients(result);
    setCurrentPage(1);
  }, [searchQuery, patients]);

  const fetchPatients = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/patients');
      if (!res.ok) throw new Error('Failed to fetch patients');
      const data = await res.json();
      setPatients(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  // --- STATS CALCULATION (ADDED FROM FRIEND) ---
  const malePatients = patients.filter(p => p.Gender.toLowerCase() === 'male').length;
  const femalePatients = patients.filter(p => p.Gender.toLowerCase() === 'female').length;

  // --- PAGINATION LOGIC (ADDED FROM FRIEND) ---
  const indexOfLastPatient = currentPage * patientsPerPage;
  const indexOfFirstPatient = indexOfLastPatient - patientsPerPage;
  const currentPatients = filteredPatients.slice(indexOfFirstPatient, indexOfLastPatient);
  const totalPages = Math.ceil(filteredPatients.length / patientsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));

  // --- IMAGE & CAMERA HANDLERS (YOURS) ---
  const resetAddPatientForm = () => {
    setAddPatientFormData({ name: '', dob: '', gender: '', phn_no: '', email: '', address: '' });
    setImageFileToUpload(null);
    setImagePreviewUrl(null);
    setAddPatientError('');
    setAddPatientSuccessMessage('');
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setImageFileToUpload(file);
      setImagePreviewUrl(URL.createObjectURL(file));
    }
  };

  const openCamera = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setIsCameraOpen(true);
        setTimeout(() => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        }, 100);
      } catch (err) {
        setAddPatientError("Could not access webcam. Please check permissions.");
      }
    }
  };

  const closeCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const { videoWidth, videoHeight } = videoRef.current;
      canvasRef.current.width = videoWidth;
      canvasRef.current.height = videoHeight;
      canvasRef.current.getContext('2d')?.drawImage(videoRef.current, 0, 0, videoWidth, videoHeight);
      canvasRef.current.toBlob(blob => {
        if (blob) {
          setImageFileToUpload(blob);
          setImagePreviewUrl(canvasRef.current!.toDataURL('image/jpeg'));
        }
      }, 'image/jpeg');
      closeCamera();
    }
  };

  // --- ADD PATIENT HANDLERS (YOURS) ---
  const handleAddPatientChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setAddPatientFormData((prevData) => ({ ...prevData, [name]: value }));
  };
  
  const handleAddPatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddPatientError('');
    setAddPatientSuccessMessage('');
    if (!addPatientFormData.name) {
      setAddPatientError('Patient name is required.');
      return;
    }
    setIsUploading(true);
    let uploadedImageUrl: string | null = null;
    try {
      if (imageFileToUpload) {
        const filePath = `patient-profiles/${Date.now()}-${(imageFileToUpload as File).name || 'capture.jpg'}`;
        const storageRef = ref(storage, filePath);
        const uploadResult = await uploadBytes(storageRef, imageFileToUpload);
        uploadedImageUrl = await getDownloadURL(uploadResult.ref);
      }
      const response = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...addPatientFormData,
          Profile_image_URL: uploadedImageUrl,
        }),
      });
      if (!response.ok) {
        throw new Error((await response.json()).message || 'Failed to create patient.');
      }
      setAddPatientSuccessMessage(`Patient "${addPatientFormData.name}" created successfully!`);
      resetAddPatientForm();
      fetchPatients();
      setTimeout(() => setShowAddPatientModal(false), 2000);
    } catch (err) {
      setAddPatientError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsUploading(false);
    }
  };

  // --- EDIT & DELETE HANDLERS (ADDED FROM FRIEND) ---
  const handleEditPatientChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (!editingPatient) return;
    const { name, value } = e.target;
    setEditingPatient({ ...editingPatient, [name]: value });
  };

  const handleUpdatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatient) return;

    if (!editingPatient.Name.trim() || !editingPatient.DOB.trim() || !editingPatient.Gender.trim() || !editingPatient.Phn_no.trim() || !editingPatient.Email.trim() || !editingPatient.Address.trim()) {
      setError("All fields are required for updating.");
      return;
    }
    setError('');

    try {
      // Note: We are sending the existing Profile_image_URL back to the API so it doesn't get wiped out
      const res = await fetch('/api/patients', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingPatient),
      });
      if (!res.ok) throw new Error('Failed to update patient');
      setEditingPatient(null);
      fetchPatients(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while updating');
    }
  };

  const handleDeletePatient = async (patientId: number) => {
    if (!confirm('Are you sure you want to delete this patient? This will also delete related appointments, visits, bills, and prescriptions.')) return;
    setError('');

    try {
      const res = await fetch(`/api/patients?id=${patientId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to delete patient');
      fetchPatients(); // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  // --- RENDER LOGIC ---
  if (isLoading) return <p>Loading patients...</p>;

  return (
    <div className="text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage Patients</h1>
            <p className="text-gray-500">Add, edit, and manage patient records</p>
          </div>
          <button onClick={() => setShowAddPatientModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
            Add New Patient
          </button>
      </div>

      {/* Stats Cards (ADDED) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Patients</p>
            <p className="text-2xl font-bold">{patients.length}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
             <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Male Patients</p>
            <p className="text-2xl font-bold">{malePatients}</p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Female Patients</p>
            <p className="text-2xl font-bold">{femalePatients}</p>
          </div>
          <div className="bg-pink-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 016-6h6a6 6 0 016 6v1h-3"></path></svg>
          </div>
        </div>
      </div>

      {/* Search Bar (ADDED UI) */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="relative w-full sm:w-1/3">
          <input
              type="text"
              placeholder="Search by name, email, or phone..."
              className="w-full pl-10 pr-4 py-2 border rounded-lg text-gray-700"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>
      
      {/* ADD PATIENT MODAL (YOURS) */}
      {showAddPatientModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Add New Patient</h2>
            {addPatientSuccessMessage && <p className="text-green-500 mb-4">{addPatientSuccessMessage}</p>}
            {addPatientError && <p className="text-red-500 mb-4">{addPatientError}</p>}
            <form onSubmit={handleAddPatientSubmit} className="space-y-4">
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="w-28 h-28 rounded-full bg-gray-100 border-2 border-dashed flex items-center justify-center overflow-hidden p-4">
                  {imagePreviewUrl ? (
                    <Image src={imagePreviewUrl} alt="Patient Preview" width={112} height={112} className="object-cover w-full h-full" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-full h-full text-gray-400">
                        <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                    </svg>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <label htmlFor="file-upload" className="cursor-pointer bg-gray-100 text-gray-700 px-3 py-1.5 rounded-md text-sm font-medium hover:bg-gray-200">Upload File</label>
                  <input id="file-upload" type="file" className="hidden" accept="image/*" onChange={handleFileSelect} />
                  <button type="button" onClick={openCamera} className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded-md text-sm font-medium hover:bg-gray-200">Use Webcam</button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input id="name" name="name" value={addPatientFormData.name} onChange={handleAddPatientChange} placeholder="Full Name" required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="dob" className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                  <input id="dob" type="date" name="dob" value={addPatientFormData.dob} onChange={handleAddPatientChange} required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="phn_no" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input id="phn_no" name="phn_no" value={addPatientFormData.phn_no} onChange={handleAddPatientChange} placeholder="Phone Number" required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input id="email" type="email" name="email" value={addPatientFormData.email} onChange={handleAddPatientChange} placeholder="Email" required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                  <select id="gender" name="gender" value={addPatientFormData.gender} onChange={handleAddPatientChange} required className="w-full p-2 border rounded-md text-black">
                    <option value="">Select Gender</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input id="address" name="address" value={addPatientFormData.address} onChange={handleAddPatientChange} placeholder="Address" required className="w-full p-2 border rounded-md text-black"/>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddPatientModal(false)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-400" disabled={isUploading}>
                  {isUploading ? 'Saving...' : 'Add Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PATIENT MODAL (ADDED) */}
      {editingPatient && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Edit Patient Details</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <form onSubmit={handleUpdatePatient} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit_name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input id="edit_name" name="Name" value={editingPatient.Name} onChange={handleEditPatientChange} placeholder="Full Name" required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="edit_dob" className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                  <input id="edit_dob" type="date" name="DOB" value={editingPatient.DOB.split('T')[0]} onChange={handleEditPatientChange} required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="edit_phn_no" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input id="edit_phn_no" name="Phn_no" value={editingPatient.Phn_no} onChange={handleEditPatientChange} placeholder="Phone Number" required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="edit_email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input id="edit_email" type="email" name="Email" value={editingPatient.Email} onChange={handleEditPatientChange} placeholder="Email" required className="w-full p-2 border rounded-md text-black"/>
                </div>
                <div>
                  <label htmlFor="edit_gender" className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                  <select id="edit_gender" name="Gender" value={editingPatient.Gender} onChange={handleEditPatientChange} required className="w-full p-2 border rounded-md text-black">
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="edit_address" className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input id="edit_address" name="Address" value={editingPatient.Address} onChange={handleEditPatientChange} placeholder="Address" required className="w-full p-2 border rounded-md text-black"/>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingPatient(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CAMERA MODAL (YOURS) */}
      {isCameraOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-[60]">
          <div className="bg-white p-4 rounded-lg shadow-xl">
            <video ref={videoRef} autoPlay playsInline className="rounded-md w-full max-w-lg"></video>
            <canvas ref={canvasRef} className="hidden"></canvas>
            <div className="flex justify-center gap-4 mt-4">
              <button onClick={handleCapture} className="bg-green-600 text-white px-6 py-2 rounded-md font-semibold">Capture</button>
              <button onClick={closeCamera} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* PATIENTS TABLE (MERGED) */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3">Photo</th>
              <th scope="col" className="px-6 py-3">Name</th>
              <th scope="col" className="px-6 py-3">Gender</th>
              <th scope="col" className="px-6 py-3">Contact</th>
              <th scope="col" className="px-6 py-3">Address</th>
              <th scope="col" className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentPatients.length > 0 ? (
              currentPatients.map((patient) => (
              <tr key={patient.Patient_id} className="bg-white border-b hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
                    <Image
                      src={patient.Profile_image_URL || '/profile.jpg'}
                      alt={patient.Name}
                      width={40}
                      height={40}
                      className="object-cover w-full h-full"
                    />
                  </div>
                </td>
                <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{patient.Name}</div>
                    <div className="text-xs text-gray-500">ID: PAT-{String(patient.Patient_id).padStart(3, '0')}</div>
                </td>
                <td className="px-6 py-4">{patient.Gender}</td>
                <td className="px-6 py-4">
                    <div>{patient.Phn_no}</div>
                    <div className="text-xs">{patient.Email}</div>
                </td>
                <td className="px-6 py-4">{patient.Address}</td>
                <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setEditingPatient({ ...patient })} className="text-gray-500 hover:text-yellow-600">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </button>
                        <button onClick={() => handleDeletePatient(patient.Patient_id)} className="text-gray-500 hover:text-red-600">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </div>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="text-center py-10 text-gray-500">
                  No patients found.
              </td>
            </tr>
          )}
          </tbody>
        </table>

        {/* PAGINATION CONTROLS (ADDED) */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">
                Showing <span className="font-semibold">{filteredPatients.length > 0 ? indexOfFirstPatient + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastPatient, filteredPatients.length)}</span> of <span className="font-semibold">{filteredPatients.length}</span> patients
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