'use client';

import { useState, useEffect, Fragment } from 'react';
import { jwtDecode } from 'jwt-decode';
import { Dialog, Transition } from '@headlessui/react';

// --- INTERFACES ---

interface FrequencyDetails {
  frequency_id?: number;
  morning: boolean;
  morning_meal: 'before' | 'after' | null;
  afternoon: boolean;
  afternoon_meal: 'before' | 'after' | null;
  evening: boolean;
  evening_meal: 'before' | 'after' | null;
  night: boolean;
  night_meal: 'before' | 'after' | null;
}

interface PrescriptionItem {
  Prescription_item_id: number;
  Product_name?: string;
  Dosage: string;
  Frequency?: string; // Legacy string
  frequency_details?: FrequencyDetails; // New Object
  Duration?: string;
  Quantity: number;
  notes_description?: string;
}

interface Prescription {
  Prescription_id: number;
  items?: PrescriptionItem[];
}

interface PatientVisit {
  Encounter_id: number;
  Patient_id: number;
  Doctor_id: number;
  Appointment_id: number;
  Datetime: string;
  Fee: number;
  Diagnosis: string;
  Notes: string;
  Patient_name?: string;
  Doctor_name?: string;
  prescriptions?: Prescription[];
}

// --- HELPER FUNCTIONS ---
const formatFrequencyForDisplay = (item: any): string => {
  // 1. Legacy: If it's a simple string in the 'Frequency' column
  if (typeof item.Frequency === 'string' && item.Frequency.trim().length > 0) {
      return item.Frequency;
  }
  
  // 2. New: Check for the structured object (frequency_details)
  const freq = item.frequency_details || item.frequency;
  
  if (freq) {
    const parts = [];
    // Use Boolean() to ensure 1/0 or "1"/"0" are treated correctly
    if (Boolean(freq.morning)) parts.push(`Morning${freq.morning_meal ? ` (${freq.morning_meal})` : ''}`);
    if (Boolean(freq.afternoon)) parts.push(`Afternoon${freq.afternoon_meal ? ` (${freq.afternoon_meal})` : ''}`);
    if (Boolean(freq.evening)) parts.push(`Evening${freq.evening_meal ? ` (${freq.evening_meal})` : ''}`);
    if (Boolean(freq.night)) parts.push(`Night${freq.night_meal ? ` (${freq.night_meal})` : ''}`);
    
    if (parts.length > 0) return parts.join(', ');
  }

  return 'N/A';
};

// --- COMPONENT ---
export default function AttendedPatientsPage() {
  const [attendedVisits, setAttendedVisits] = useState<PatientVisit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentDoctorId, setCurrentDoctorId] = useState<number | null>(null);

  // UI State for single visit details modal
  const [viewingVisit, setViewingVisit] = useState<PatientVisit | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredVisits, setFilteredVisits] = useState<PatientVisit[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [visitsPerPage] = useState(10);

  // State for the Patient History Modal
  const [viewingPatientHistory, setViewingPatientHistory] = useState<number | null>(null); // Stores Patient_id
  const [patientHistory, setPatientHistory] = useState<PatientVisit[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    const fetchDoctorIdAndData = async () => {
      try {
        const storedIdToken = localStorage.getItem('idToken');
        if (!storedIdToken) throw new Error('Not authenticated. Please log in.');

        const decodedToken: any = jwtDecode(storedIdToken);
        const userEmail = decodedToken.email;

        const doctorRes = await fetch(`/api/doctors?email=${userEmail}`);
        if (!doctorRes.ok) throw new Error('Failed to fetch doctor ID');
        const doctorData = await doctorRes.json();

        if (doctorData && doctorData.length > 0) {
          const doctorId = doctorData[0].Doctor_id;
          setCurrentDoctorId(doctorId);
          await fetchAttendedPatients(doctorId);
        } else {
          throw new Error('No doctor found for the logged-in email.');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchDoctorIdAndData();
  }, []);

  useEffect(() => {
    const result = attendedVisits.filter(visit =>
        visit.Patient_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        visit.Diagnosis?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        visit.Encounter_id.toString().includes(searchQuery)
    );
    setFilteredVisits(result);
    setCurrentPage(1);
  }, [searchQuery, attendedVisits]);

  const fetchAttendedPatients = async (doctorId: number) => {
    setIsLoading(true);
    try {
      const [visitsRes, prescriptionsRes, itemsRes, productsRes, notesRes, doctorsRes] = await Promise.all([
        fetch(`/api/patient_visit?doctorId=${doctorId}&status=attended`),
        fetch(`/api/prescriptions?doctorId=${doctorId}`),
        fetch('/api/prescription_item'), // Backend must return JOINED columns
        fetch('/api/products'),
        fetch('/api/prescription_items_notes'),
        fetch('/api/doctors')
      ]);

      if (!visitsRes.ok || !prescriptionsRes.ok || !itemsRes.ok || !productsRes.ok || !notesRes.ok || !doctorsRes.ok) {
        throw new Error('Failed to fetch all required data.');
      }

      const visitsData = await visitsRes.json();
      const prescriptionsData = await prescriptionsRes.json();
      const prescriptionItemsData = await itemsRes.json();
      const productsData = await productsRes.json();
      const notesData = await notesRes.json();
      const allDoctorsData = await doctorsRes.json();

      const doctorMap = new Map(allDoctorsData.map((doc: any) => [doc.Doctor_id, doc.Doctor_name]));

      const enhancedItems = prescriptionItemsData.map((item: any) => {
        // Construct frequency object from flat API response
        let frequencyDetails: FrequencyDetails | undefined = undefined;
        
        if ('morning' in item) {
            frequencyDetails = {
                morning: Boolean(item.morning),
                morning_meal: item.morning_meal,
                afternoon: Boolean(item.afternoon),
                afternoon_meal: item.afternoon_meal,
                evening: Boolean(item.evening),
                evening_meal: item.evening_meal,
                night: Boolean(item.night),
                night_meal: item.night_meal
            };
        }

        return {
            ...item,
            Product_name: productsData.find((p: any) => p.Product_id === item.Product_id)?.Name || 'N/A',
            notes_description: notesData.find((n: any) => n.notes_id === item.notes_id)?.description || null,
            frequency_details: frequencyDetails
        };
      });

      const enhancedPrescriptions = prescriptionsData.map((presc: any) => ({
        ...presc,
        items: enhancedItems.filter((item: any) => item.Prescription_id === presc.Prescription_id),
      }));

      const enhancedVisits = visitsData.map((visit: any) => ({
        ...visit,
        prescriptions: enhancedPrescriptions.filter((p: any) => p.Encounter_id === visit.Encounter_id),
        Doctor_name: doctorMap.get(visit.Doctor_id) || 'Unknown Doctor',
      }));

      setAttendedVisits(enhancedVisits);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- UPDATED HISTORY FETCHING FUNCTION ---
  const fetchPatientFullHistory = async (patientId: number, patientName: string) => {
    setIsHistoryLoading(true);
    setHistoryError('');
    setPatientHistory([]);
    setViewingPatientHistory(patientId); 

    try {
      const [visitsRes, prescriptionsRes, itemsRes, productsRes, notesRes, doctorsRes] = await Promise.all([
        fetch(`/api/patient_visit?patientId=${patientId}`),
        fetch(`/api/prescriptions?patientId=${patientId}`),
        fetch('/api/prescription_item'),
        fetch('/api/products'),
        fetch('/api/prescription_items_notes'),
        fetch('/api/doctors')
      ]);

      if (!visitsRes.ok || !prescriptionsRes.ok || !itemsRes.ok || !productsRes.ok || !notesRes.ok || !doctorsRes.ok) {
        throw new Error('Failed to fetch patient history data.');
      }

      const visitsData = await visitsRes.json();
      const prescriptionsData = await prescriptionsRes.json();
      const prescriptionItemsData = await itemsRes.json();
      const productsData = await productsRes.json();
      const notesData = await notesRes.json();
      const allDoctorsData = await doctorsRes.json();

      const doctorMap = new Map(allDoctorsData.map((doc: any) => [doc.Doctor_id, doc.Doctor_name]));

      // --- STRICT FILTERING ---
      // Ensure we only process data for the requested patientId
      const specificPatientVisits = visitsData.filter((v: any) => v.Patient_id === patientId);
      const specificPatientPrescriptions = prescriptionsData.filter((p: any) => p.Patient_id === patientId);

      const enhancedItems = prescriptionItemsData.map((item: any) => {
        let frequencyDetails: FrequencyDetails | undefined = undefined;
        
        // Check keys exist
        if ('morning' in item) {
            frequencyDetails = {
                morning: Boolean(item.morning),
                morning_meal: item.morning_meal,
                afternoon: Boolean(item.afternoon),
                afternoon_meal: item.afternoon_meal,
                evening: Boolean(item.evening),
                evening_meal: item.evening_meal,
                night: Boolean(item.night),
                night_meal: item.night_meal
            };
        }

        return {
            ...item,
            Product_name: productsData.find((p: any) => p.Product_id === item.Product_id)?.Name || 'N/A',
            notes_description: notesData.find((n: any) => n.notes_id === item.notes_id)?.description || null,
            frequency_details: frequencyDetails
        };
      });

      // Map using the filtered prescriptions
      const enhancedPrescriptions = specificPatientPrescriptions.map((presc: any) => ({
        ...presc,
        items: enhancedItems.filter((item: any) => item.Prescription_id === presc.Prescription_id),
      }));

      // Map using the filtered visits
      const finalHistory = specificPatientVisits
        .map((visit: any) => ({
          ...visit,
          Patient_name: patientName,
          Doctor_name: doctorMap.get(visit.Doctor_id) || 'Unknown Doctor',
          prescriptions: enhancedPrescriptions.filter((p: any) => p.Encounter_id === visit.Encounter_id),
        }))
        .sort((a: PatientVisit, b: PatientVisit) => new Date(b.Datetime).getTime() - new Date(a.Datetime).getTime());

      setPatientHistory(finalHistory);

    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsHistoryLoading(false);
    }
  };

  // Pagination Logic
  const indexOfLastVisit = currentPage * visitsPerPage;
  const indexOfFirstVisit = indexOfLastVisit - visitsPerPage;
  const currentVisits = filteredVisits.slice(indexOfFirstVisit, indexOfLastVisit);
  const totalPages = Math.ceil(filteredVisits.length / visitsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));

  if (isLoading) return <p className="p-8">Loading attended patients...</p>;
  if (error) return <p className="text-red-500 p-8">Error: {error}</p>;

  return (
    <div className="text-gray-800">
      {/* Header, Stats, Search Bar (unchanged) */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attended Patients History</h1>
          <p className="text-gray-500">A log of all completed patient consultations.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
            <div>
                <p className="text-gray-500 text-sm">Total Visits Attended</p>
                <p className="text-2xl font-bold">{attendedVisits.length}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
        </div>
      </div>
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="relative w-full sm:w-1/3">
            <input
                type="text"
                placeholder="Search by patient, diagnosis, or ID..."
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      {/* Attended Visits Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3">Patient Name</th>
              <th scope="col" className="px-6 py-3">Visit Date</th>
              <th scope="col" className="px-6 py-3">Diagnosis</th>
              <th scope="col" className="px-6 py-3">Fee</th>
              <th scope="col" className="px-6 py-3 text-center">Actions</th> 
              <th scope="col" className="px-6 py-3 text-center">History</th>
            </tr>
          </thead>
          <tbody>
            {currentVisits.length > 0 ? (
                currentVisits.map((visit) => (
                    <tr key={visit.Encounter_id} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">{visit.Patient_name}</div>
                            <div className="text-xs text-gray-500">Encounter ID: {visit.Encounter_id}</div>
                        </td>
                        <td className="px-6 py-4">{new Date(visit.Datetime).toLocaleString()}</td>
                        <td className="px-6 py-4">{visit.Diagnosis}</td>
                        <td className="px-6 py-4">₹{visit.Fee?.toFixed(2) || '0.00'}</td>
                        <td className="px-6 py-4 text-center"> 
                            <button onClick={() => setViewingVisit(visit)} className="text-gray-500 hover:text-blue-600" title="View This Visit's Details">
                                <svg className="w-6 h-6 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                            </button>
                        </td>
                        <td className="px-6 py-4 text-center"> 
                            {visit.Patient_id && visit.Patient_name && (
                                <button
                                    onClick={() => fetchPatientFullHistory(visit.Patient_id, visit.Patient_name || 'N/A')}
                                    className="text-gray-500 hover:text-purple-600"
                                    title="View Patient's Full History"
                                >
                                    <svg className="w-6 h-6 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                </button>
                            )}
                        </td>
                    </tr>
                ))
            ) : (
                <tr><td colSpan={6} className="text-center py-10 text-gray-500">No attended visits found.</td></tr>
            )}
          </tbody>
        </table>
        {/* Pagination Controls */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">Showing <span className="font-semibold">{filteredVisits.length > 0 ? indexOfFirstVisit + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastVisit, filteredVisits.length)}</span> of <span className="font-semibold">{filteredVisits.length}</span> visits</span>
            {totalPages > 0 && (<div className="flex items-center gap-2"><button onClick={goToPreviousPage} disabled={currentPage === 1} className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>{Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (<button key={number} onClick={() => paginate(number)} className={`w-10 h-10 font-semibold rounded-lg border ${currentPage === number ? 'text-white bg-blue-600 border-blue-600' : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-100'}`}>{number}</button>))}<button onClick={goToNextPage} disabled={currentPage === totalPages} className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg></button></div>)}
        </div>
      </div>

      {/* Visit Details Modal */}
      <Transition appear show={!!viewingVisit} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setViewingVisit(null)}>
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"><div className="fixed inset-0 bg-black bg-opacity-30" /></Transition.Child>
            <div className="fixed inset-0 overflow-y-auto"><div className="flex min-h-full items-center justify-center p-4"><Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                <Dialog.Panel className="w-full max-w-3xl transform rounded-2xl bg-white p-6 shadow-xl transition-all">
                    <Dialog.Title as="h3" className="text-xl font-bold leading-6 text-gray-900">Visit Details</Dialog.Title>
                    <div className="mt-4 space-y-4">
                        <div className="p-4 border rounded-lg bg-gray-50">
                            <h4 className="font-semibold text-gray-800">Patient: {viewingVisit?.Patient_name}</h4>
                            <p className="text-sm text-gray-600">Encounter ID: {viewingVisit?.Encounter_id}</p>
                            <p className="text-sm text-gray-600">Date: {viewingVisit ? new Date(viewingVisit.Datetime).toLocaleString() : ''}</p>
                        </div>
                        <div className="p-4 border rounded-lg">
                            <h4 className="font-semibold text-gray-800">Diagnosis</h4>
                            <p className="text-sm text-gray-700 mt-1">{viewingVisit?.Diagnosis}</p>
                        </div>
                        <div className="p-4 border rounded-lg">
                            <h4 className="font-semibold text-gray-800">Notes</h4>
                            <p className="text-sm text-gray-700 mt-1">{viewingVisit?.Notes}</p>
                        </div>
                        {viewingVisit?.prescriptions && viewingVisit.prescriptions.length > 0 && viewingVisit.prescriptions[0].items && (
                            <div className="p-4 border rounded-lg">
                                <h4 className="font-semibold text-gray-800">Prescription</h4>
                                <div className="overflow-x-auto mt-2">
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-gray-100"><tr><th className="px-2 py-1 text-left">Product</th><th className="px-2 py-1 text-left">Dosage</th><th className="px-2 py-1 text-left">Frequency</th><th className="px-2 py-1 text-left">Duration</th><th className="px-2 py-1 text-left">Notes</th></tr></thead>
                                        <tbody>
                                            {viewingVisit.prescriptions[0].items.map(item => (
                                                <tr key={item.Prescription_item_id} className="border-b">
                                                    <td className="px-2 py-1">{item.Product_name}</td>
                                                    <td className="px-2 py-1">{item.Dosage}</td>
                                                    <td className="px-2 py-1">{formatFrequencyForDisplay(item)}</td>
                                                    <td className="px-2 py-1">{item.Duration}</td>
                                                    <td className="px-2 py-1">{item.notes_description || '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="mt-6 flex justify-end"><button type="button" onClick={() => setViewingVisit(null)} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-semibold">Close</button></div>
                </Dialog.Panel>
            </Transition.Child></div></div>
        </Dialog>
      </Transition>

      {/* Patient History Modal */}
      <Transition appear show={!!viewingPatientHistory} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setViewingPatientHistory(null)}>
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"><div className="fixed inset-0 bg-black bg-opacity-30" /></Transition.Child>
            <div className="fixed inset-0 overflow-y-auto"><div className="flex min-h-full items-center justify-center p-4"><Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                <Dialog.Panel className="w-full max-w-4xl transform rounded-2xl bg-white p-6 shadow-xl transition-all">
                    <Dialog.Title as="h3" className="text-xl font-bold leading-6 text-gray-900">
                        Patient History for {patientHistory.length > 0 ? patientHistory[0].Patient_name : 'Loading...'}
                    </Dialog.Title>
                    <div className="mt-4 space-y-6 max-h-[70vh] overflow-y-auto pr-2">
                        {isHistoryLoading ? (
                            <p>Loading patient history...</p>
                        ) : historyError ? (
                            <p className="text-red-500">Error: {historyError}</p>
                        ) : patientHistory.length > 0 ? (
                            patientHistory.map((visit, index) => (
                                <div key={visit.Encounter_id || index} className="p-4 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
                                    <h4 className="font-semibold text-lg text-blue-700 mb-2">
                                        Visit on {new Date(visit.Datetime).toLocaleString()}
                                        {visit.Doctor_name && <span className="text-gray-600 text-sm ml-2">(Attended by {visit.Doctor_name})</span>}
                                    </h4>
                                    <div className="space-y-2 text-sm text-gray-700">
                                        <div><strong>Diagnosis:</strong> {visit.Diagnosis || 'N/A'}</div>
                                        <div><strong>Notes:</strong> {visit.Notes || 'No notes recorded.'}</div>
                                        {visit.prescriptions && visit.prescriptions.length > 0 && visit.prescriptions[0].items && (
                                            <div className="mt-3">
                                                <h5 className="font-semibold text-gray-800">Prescription:</h5>
                                                <div className="overflow-x-auto mt-1">
                                                    <table className="min-w-full text-xs">
                                                        <thead className="bg-blue-50"><tr><th className="px-2 py-1 text-left">Product</th><th className="px-2 py-1 text-left">Dosage</th><th className="px-2 py-1 text-left">Frequency</th><th className="px-2 py-1 text-left">Duration</th><th className="px-2 py-1 text-left">Notes</th></tr></thead>
                                                        <tbody>
                                                            {visit.prescriptions[0].items.map(item => (
                                                                <tr key={item.Prescription_item_id} className="border-b border-gray-100 last:border-b-0">
                                                                    <td className="px-2 py-1">{item.Product_name}</td>
                                                                    <td className="px-2 py-1">{item.Dosage}</td>
                                                                    <td className="px-2 py-1">{formatFrequencyForDisplay(item)}</td>
                                                                    <td className="px-2 py-1">{item.Duration}</td>
                                                                    <td className="px-2 py-1">{item.notes_description || '-'}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p>No history found for this patient.</p>
                        )}
                    </div>
                    <div className="mt-6 flex justify-end">
                        <button type="button" onClick={() => setViewingPatientHistory(null)} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-semibold">
                            Close
                        </button>
                    </div>
                </Dialog.Panel>
            </Transition.Child></div></div>
        </Dialog>
      </Transition>
    </div>
  );
}