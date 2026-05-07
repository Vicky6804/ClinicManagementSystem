'use client';

import { useState, useEffect, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';
import { Dialog, Transition } from '@headlessui/react';

// --- INTERFACES ---
interface Appointment {
  Appointment_id: number;
  Patient_id: number;
  Doctor_id: number;
  Appointment_datetime: string;
  Status: string;
  Reason: string;
  Encounter_id?: number;
  Patient_name?: string;
  Doctor_name?: string;
  patient_vitals?: InitialVitals;
}

interface InitialVitals {
  Vitals_id: number;
  Patient_id: number;
  BP: string;
  Heart_rate: string;
  Temp: string;
  Weight: string;
  Height: string;
  Encounter_id: number;
}

interface Patient {
  Patient_id: number;
  Name: string;
}

interface Product {
  Product_id: number;
  Name: string;
  Unit_price: number;
}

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

interface HistoryPrescriptionItem {
  Prescription_item_id: number;
  Prescription_id: number;
  Product_id: number;
  Product_name?: string;
  Dosage: string;
  Frequency?: string;
  frequency_details?: FrequencyDetails;
  Duration?: string;
  Quantity: number;
  notes_id?: number | null;
  notes_description?: string;
}

interface HistoryPrescription {
  Prescription_id: number;
  Encounter_id: number;
  Doctor_id?: number;
  items?: HistoryPrescriptionItem[];
}

interface PatientHistoryVisit {
  Encounter_id: number;
  Patient_id: number;
  Doctor_id: number;
  Appointment_id: number | null;
  Datetime: string;
  Diagnosis: string;
  Notes: string;
  Doctor_name?: string;
  prescriptions?: HistoryPrescription[];
}

// --- HELPER FUNCTIONS ---
const getStatusColor = (status: string = '') => {
  switch (status.toLowerCase()) {
    case 'scheduled': return 'bg-blue-100 text-blue-800';
    case 'completed': return 'bg-green-100 text-green-800';
    case 'cancelled': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

const formatFrequencyForDisplay = (item: any): string => {
  if (typeof item.Frequency === 'string' && item.Frequency.trim().length > 0) {
      return item.Frequency;
  }
  const freq = item.frequency_details || item.frequency;
  if (freq) {
    const parts = [];
    if (Boolean(freq.morning)) parts.push(`Morning${freq.morning_meal ? ` (${freq.morning_meal})` : ''}`);
    if (Boolean(freq.afternoon)) parts.push(`Afternoon${freq.afternoon_meal ? ` (${freq.afternoon_meal})` : ''}`);
    if (Boolean(freq.evening)) parts.push(`Evening${freq.evening_meal ? ` (${freq.evening_meal})` : ''}`);
    if (Boolean(freq.night)) parts.push(`Night${freq.night_meal ? ` (${freq.night_meal})` : ''}`);
    if (parts.length > 0) return parts.join(', ');
  }
  return 'N/A';
};

export default function DoctorDashboardPage() {
  const router = useRouter();

  // --- STATE & DATA FETCHING ---
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentDoctorId, setCurrentDoctorId] = useState<number | null>(null);
  
  // Modal States
  const [viewingVitals, setViewingVitals] = useState<InitialVitals | null>(null);
  const [viewingPatientHistory, setViewingPatientHistory] = useState<number | null>(null);
  const [patientHistoryName, setPatientHistoryName] = useState<string>('');
  const [patientHistory, setPatientHistory] = useState<PatientHistoryVisit[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  
  // Search & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [appointmentsPerPage] = useState(10);

  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      try {
        const storedIdToken = localStorage.getItem('idToken');
        if (!storedIdToken) throw new Error('Not authenticated. Please log in.');

        const decodedToken: any = jwtDecode(storedIdToken);
        const userEmail = decodedToken.email;

        const doctorRes = await fetch(`/api/doctors?email=${userEmail}`);
        if (!doctorRes.ok) throw new Error('Failed to fetch doctor details.');
        const doctorData = await doctorRes.json();

        if (doctorData && doctorData.length > 0) {
          const doctorId = doctorData[0].Doctor_id;
          setCurrentDoctorId(doctorId);
          await fetchDashboardData(doctorId);
        } else {
          throw new Error('No doctor profile found for the logged-in user.');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An initialization error occurred.');
      } finally {
        setIsLoading(false);
      }
    };
    initialize();
  }, []);

  useEffect(() => {
    const lowercasedQuery = searchQuery.toLowerCase();
    const result = appointments.filter(app =>
        app.Patient_name?.toLowerCase().includes(lowercasedQuery) ||
        app.Status.toLowerCase().includes(lowercasedQuery) ||
        app.Reason.toLowerCase().includes(lowercasedQuery)
    );
    setFilteredAppointments(result);
    setCurrentPage(1);
  }, [searchQuery, appointments]);


  const fetchDashboardData = async (doctorId: number) => {
    try {
      const [appointmentsRes, patientsRes, staffRes, vitalsRes, productsRes] = await Promise.all([
        fetch(`/api/appointment?doctorId=${doctorId}`),
        fetch('/api/patients'),
        fetch('/api/staffs'),
        fetch('/api/initial_vitals'),
        fetch('/api/products'),
      ]);

      if (!appointmentsRes.ok || !patientsRes.ok || !staffRes.ok || !vitalsRes.ok || !productsRes.ok) {
        throw new Error('Failed to fetch dashboard data.');
      }

      const appointmentsData = await appointmentsRes.json();
      const patientsData = await patientsRes.json();
      const staffData = await staffRes.json();
      const vitalsData: InitialVitals[] = await vitalsRes.json();

      setProducts(await productsRes.json());

      const enhancedAppointments: Appointment[] = appointmentsData
        .filter((app: Appointment) => app.Status.toLowerCase() !== 'attended')
        .map((app: Appointment) => {
          const patient = patientsData.find((p: Patient) => p.Patient_id === app.Patient_id);
          const staffMember = staffData.find((s: any) => s.Staff_id === app.Doctor_id);
          const appointmentVitals = vitalsData.find(v => v.Encounter_id === app.Encounter_id);

          return {
            ...app,
            Patient_name: patient?.Name || 'N/A',
            Doctor_name: staffMember?.Name || 'N/A',
            patient_vitals: appointmentVitals,
          };
        });

      setAppointments(enhancedAppointments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while fetching data.');
    }
  };

  const fetchPatientFullHistory = async (patientId: number, patientName: string) => {
    setIsHistoryLoading(true);
    setHistoryError('');
    setPatientHistory([]);
    setViewingPatientHistory(patientId);
    setPatientHistoryName(patientName);

    try {
        const [visitsRes, prescriptionsRes, itemsRes, notesRes, doctorsRes] = await Promise.all([
            fetch(`/api/patient_visit?patientId=${patientId}`),
            fetch(`/api/prescriptions?patientId=${patientId}`),
            fetch('/api/prescription_item'),
            fetch('/api/prescription_items_notes'),
            fetch('/api/doctors')
        ]);

        if (!visitsRes.ok) throw new Error('Failed to fetch patient visits.');

        const visitsData = await visitsRes.json();
        const prescriptionsData = await prescriptionsRes.json();
        const itemsData = await itemsRes.json();
        const notesData = await notesRes.json();
        const doctorsData = await doctorsRes.json();

        const doctorMap = new Map(doctorsData.map((d: any) => [d.Doctor_id, d.Name || d.Doctor_name || 'Unknown Doctor']));
        const notesMap = new Map(notesData.map((n: any) => [n.notes_id, n.description]));
        const productMap = new Map(products.map((p: Product) => [p.Product_id, p.Name]));

        const specificPatientVisits = visitsData.filter((v: any) => v.Patient_id === patientId);
        const specificPatientPrescriptions = prescriptionsData.filter((p: any) => p.Patient_id === patientId);

        const enhancedItems: HistoryPrescriptionItem[] = itemsData.map((item: any) => {
            let frequencyDetails: FrequencyDetails | undefined = undefined;
            if ('morning' in item) {
                frequencyDetails = {
                    morning: Boolean(item.morning), morning_meal: item.morning_meal,
                    afternoon: Boolean(item.afternoon), afternoon_meal: item.afternoon_meal,
                    evening: Boolean(item.evening), evening_meal: item.evening_meal,
                    night: Boolean(item.night), night_meal: item.night_meal
                };
            } else if (item.frequency) { frequencyDetails = item.frequency; }

            return {
                ...item,
                Product_name: productMap.get(item.Product_id) || 'Unknown Product',
                notes_description: item.notes_id ? notesMap.get(item.notes_id) : '',
                frequency_details: frequencyDetails
            };
        });

        const enhancedPrescriptions: HistoryPrescription[] = specificPatientPrescriptions.map((presc: any) => ({
            ...presc,
            items: enhancedItems.filter((item) => item.Prescription_id === presc.Prescription_id || item.Prescription_id === presc.id),
        }));

        const finalHistory: PatientHistoryVisit[] = specificPatientVisits.map((visit: any) => {
            const visitPrescriptions = enhancedPrescriptions.filter((p) => p.Encounter_id === visit.Encounter_id);
            const reliableDoctorId = visit.Doctor_id || (visitPrescriptions.length > 0 ? visitPrescriptions[0].Doctor_id : null);

            return {
                ...visit,
                Doctor_name: doctorMap.get(reliableDoctorId) || 'Unknown',
                prescriptions: visitPrescriptions,
            };
        }).sort((a: PatientHistoryVisit, b: PatientHistoryVisit) =>
            new Date(b.Datetime).getTime() - new Date(a.Datetime).getTime()
        );

        setPatientHistory(finalHistory);
    } catch (err) {
        setHistoryError(err instanceof Error ? err.message : 'Failed to load history.');
    } finally {
        setIsHistoryLoading(false);
    }
  };

  const handleStartVisit = (appointment: Appointment) => {
    if (!appointment.Encounter_id) {
        setError("This appointment has no associated encounter. Cannot start visit.");
        return;
    }
    router.push(`/doctor/visit/${appointment.Appointment_id}`);
  };

  // --- PAGINATION LOGIC ---
  const indexOfLastAppointment = currentPage * appointmentsPerPage;
  const indexOfFirstAppointment = indexOfLastAppointment - appointmentsPerPage;
  const currentAppointments = filteredAppointments.slice(indexOfFirstAppointment, indexOfLastAppointment);
  const totalPages = Math.ceil(filteredAppointments.length / appointmentsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));

  // --- RENDER ---
  if (isLoading) return <p className="p-8">Loading dashboard...</p>;
  if (error) return <p className="text-red-500 p-8">Error: {error}</p>;

  return (
    <div className="text-gray-800">
      {/* Header & Stats */}
      <div className="flex justify-between items-center mb-6">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">Doctor's Dashboard</h1>
            <p className="text-gray-500">Your upcoming appointments for today and beyond.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
            <div>
                <p className="text-gray-500 text-sm">Today's Appointments</p>
                <p className="text-2xl font-bold">{appointments.filter(a => new Date(a.Appointment_datetime).toDateString() === new Date().toDateString()).length}</p>
            </div>
            <div className="bg-yellow-100 p-3 rounded-full">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
            <div>
                <p className="text-gray-500 text-sm">Total Scheduled</p>
                <p className="text-2xl font-bold">{appointments.length}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="relative w-full sm:w-1/3">
            <input
                type="text"
                placeholder="Search by patient, reason, or status..."
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3">Patient</th>
              <th scope="col" className="px-6 py-3">Date & Time</th>
              <th scope="col" className="px-6 py-3">Reason</th>
              <th scope="col" className="px-6 py-3 text-center">Vitals</th>
              <th scope="col" className="px-6 py-3 text-center">History</th>
              <th scope="col" className="px-6 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {currentAppointments.length > 0 ? (
                currentAppointments.map((app) => (
                <tr
                  key={app.Appointment_id}
                  className="bg-white border-b hover:bg-gray-100 cursor-pointer transition-colors duration-200"
                  onClick={() => handleStartVisit(app)}
                >
                    <td className="px-6 py-4">
                        <div className="font-medium text-blue-600">{app.Patient_name}</div>
                        <div className="text-xs text-gray-500">Encounter ID: {app.Encounter_id || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4">{new Date(app.Appointment_datetime).toLocaleString()}</td>
                    <td className="px-6 py-4">{app.Reason}</td>
                    <td className="px-6 py-4 text-center">
                        {app.patient_vitals ? (
                            <button
                              onClick={(e) => { e.stopPropagation(); setViewingVitals(app.patient_vitals!); }}
                              className="text-gray-500 hover:text-blue-600 p-2 rounded-full hover:bg-blue-100"
                              title="View Vitals"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                            </button>
                        ) : <span className="text-gray-400 text-xs">N/A</span>}
                    </td>
                    <td className="px-6 py-4 text-center">
                        {app.Patient_id ? (
                            <button
                                onClick={(e) => { e.stopPropagation(); fetchPatientFullHistory(app.Patient_id, app.Patient_name || 'Patient'); }}
                                className="text-gray-500 hover:text-purple-600 p-2 rounded-full hover:bg-purple-100"
                                title="View History"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            </button>
                        ) : <span className="text-gray-400">-</span>}
                    </td>
                    <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(app.Status)}`}>{app.Status}</span>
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
            {totalPages > 0 && (<div className="flex items-center gap-2"><button onClick={goToPreviousPage} disabled={currentPage === 1} className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>{Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (<button key={number} onClick={() => paginate(number)} className={`w-10 h-10 font-semibold rounded-lg border ${currentPage === number ? 'text-white bg-blue-600 border-blue-600' : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-100'}`}>{number}</button>))}<button onClick={goToNextPage} disabled={currentPage === totalPages} className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg></button></div>)}
        </div>
      </div>

      {/* Patient History Modal */}
      <Transition appear show={!!viewingPatientHistory} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setViewingPatientHistory(null)}>
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"><div className="fixed inset-0 bg-black bg-opacity-30" /></Transition.Child>
            <div className="fixed inset-0 overflow-y-auto"><div className="flex min-h-full items-center justify-center p-4"><Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                <Dialog.Panel className="w-full max-w-4xl transform rounded-2xl bg-white p-6 shadow-xl transition-all">
                    <Dialog.Title as="h3" className="text-xl font-bold leading-6 text-gray-900">
                        Medical History: {patientHistoryName}
                    </Dialog.Title>
                    <div className="mt-4 space-y-6 max-h-[70vh] overflow-y-auto pr-2">
                        {isHistoryLoading ? (
                            <div className="flex justify-center py-8"><p className="text-gray-500">Loading patient history...</p></div>
                        ) : historyError ? (
                            <p className="text-red-500">Error: {historyError}</p>
                        ) : patientHistory.length > 0 ? (
                            patientHistory.map((visit, index) => (
                                <div key={visit.Encounter_id || index} className="p-4 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
                                    <h4 className="font-semibold text-lg text-blue-700 mb-2">
                                        Visit on {new Date(visit.Datetime).toLocaleString()}
                                        {visit.Doctor_name && <span className="text-gray-600 text-sm font-normal ml-2">(Dr. {visit.Doctor_name})</span>}
                                    </h4>
                                    <div className="space-y-2 text-sm text-gray-700">
                                        <div><strong>Diagnosis:</strong> {visit.Diagnosis || 'N/A'}</div>
                                        <div><strong>Notes:</strong> {visit.Notes || 'No notes recorded.'}</div>
                                        {visit.prescriptions && visit.prescriptions.length > 0 && visit.prescriptions.some(p => p.items && p.items.length > 0) && (
                                            <div className="mt-3">
                                                <h5 className="font-semibold text-gray-800 mb-1">Prescribed Medication:</h5>
                                                <div className="overflow-x-auto">
                                                    <table className="min-w-full text-xs border-collapse">
                                                        <thead className="bg-blue-50 text-gray-700">
                                                            <tr>
                                                                <th className="px-3 py-2 text-left border">Product</th>
                                                                <th className="px-3 py-2 text-left border">Dosage</th>
                                                                <th className="px-3 py-2 text-left border">Frequency</th>
                                                                <th className="px-3 py-2 text-left border">Duration</th>
                                                                <th className="px-3 py-2 text-left border">Notes</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {visit.prescriptions.flatMap(p => p.items || []).map((item, i) => (
                                                                <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                                                                    <td className="px-3 py-2 border">{item.Product_name}</td>
                                                                    <td className="px-3 py-2 border">{item.Dosage}</td>
                                                                    <td className="px-3 py-2 border">{formatFrequencyForDisplay(item)}</td>
                                                                    <td className="px-3 py-2 border">{item.Duration}</td>
                                                                    <td className="px-3 py-2 border">{item.notes_description || '-'}</td>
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
                            <p className="text-center text-gray-500 py-4">No past visits found for this patient.</p>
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

      {/* Vitals Viewing Modal */}
      <Transition appear show={!!viewingVitals} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setViewingVitals(null)}>
          <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"><div className="fixed inset-0 bg-black/30 backdrop-blur-sm" /></Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4 text-center">
              <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                <Dialog.Panel className="w-full max-w-md transform rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                  <Dialog.Title as="h3" className="text-xl font-bold leading-6 text-gray-900 flex justify-between items-center">
                    <span>Patient Vitals</span>
                    <button onClick={() => setViewingVitals(null)} className="text-gray-400 hover:text-gray-600">
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </Dialog.Title>
                  
                  <div className="mt-6 grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100"><p className="text-xs font-bold text-blue-600 uppercase">Blood Pressure</p><div className="mt-1 flex items-baseline"><span className="text-2xl font-bold text-gray-900">{viewingVitals?.BP || '--'}</span><span className="ml-1 text-sm text-gray-500">mmHg</span></div></div>
                    <div className="bg-red-50 p-4 rounded-xl border border-red-100"><p className="text-xs font-bold text-red-600 uppercase">Heart Rate</p><div className="mt-1 flex items-baseline"><span className="text-2xl font-bold text-gray-900">{viewingVitals?.Heart_rate || '--'}</span><span className="ml-1 text-sm text-gray-500">bpm</span></div></div>
                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-100"><p className="text-xs font-bold text-orange-600 uppercase">Temperature</p><div className="mt-1 flex items-baseline"><span className="text-2xl font-bold text-gray-900">{viewingVitals?.Temp || '--'}</span><span className="ml-1 text-sm text-gray-500">°F</span></div></div>
                    <div className="bg-green-50 p-4 rounded-xl border border-green-100"><p className="text-xs font-bold text-green-600 uppercase">Weight</p><div className="mt-1 flex items-baseline"><span className="text-2xl font-bold text-gray-900">{viewingVitals?.Weight || '--'}</span><span className="ml-1 text-sm text-gray-500">kg</span></div></div>
                    <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 col-span-2"><div className="flex justify-between items-center"><div><p className="text-xs font-bold text-purple-600 uppercase">Height</p><div className="mt-1 flex items-baseline"><span className="text-2xl font-bold text-gray-900">{viewingVitals?.Height || '--'}</span><span className="ml-1 text-sm text-gray-500">cm</span></div></div>{viewingVitals?.Weight && viewingVitals?.Height && !isNaN(Number(viewingVitals.Weight)) && !isNaN(Number(viewingVitals.Height)) && (<div className="text-right"><p className="text-xs font-bold text-gray-500 uppercase">BMI</p><p className="text-xl font-bold text-gray-800">{(Number(viewingVitals.Weight) / ((Number(viewingVitals.Height)/100) ** 2)).toFixed(1)}</p></div>)}</div></div>
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button type="button" className="inline-flex justify-center rounded-md border border-transparent bg-blue-100 px-4 py-2 text-sm font-medium text-blue-900 hover:bg-blue-200 focus:outline-none" onClick={() => setViewingVitals(null)}>Close</button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
}