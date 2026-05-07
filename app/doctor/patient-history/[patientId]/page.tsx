'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';

// --- INTERFACES (Unchanged) ---
interface Product {
  Product_id: number;
  Name: string;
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
  Image_URL?: string; 
  parsedImages?: string[]; 
  items?: HistoryPrescriptionItem[];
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
  vitals?: InitialVitals | null;
}

// --- HELPER FUNCTION (Unchanged) ---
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


// --- The Page Component ---
export default function PatientHistoryPage() {
  const params = useParams();
  const patientId = params.patientId as string;

  // --- STATE ---
  const [patientName, setPatientName] = useState<string>('');
  const [patientHistory, setPatientHistory] = useState<PatientHistoryVisit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // --- LIGHTBOX STATE ---
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImages, setCurrentImages] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // --- LIGHTBOX HANDLERS ---
  const openLightbox = (images: string[], index: number) => {
    setCurrentImages(images);
    setCurrentIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
    setCurrentImages([]);
  };

  const nextImage = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % currentImages.length);
  }, [currentImages]);

  const prevImage = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + currentImages.length) % currentImages.length);
  }, [currentImages]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightboxOpen) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'ArrowLeft') prevImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, nextImage, prevImage]);

  // --- DATA FETCHING (Unchanged) ---
  useEffect(() => {
    if (!patientId) return;

    const fetchPatientFullHistory = async () => {
      setIsLoading(true);
      setError('');
      
      try {
        const patientDetailsRes = await fetch(`/api/patients?patientId=${patientId}`);
        if (patientDetailsRes.ok) {
            const patientData = await patientDetailsRes.json();
            if (patientData && patientData.length > 0) {
              setPatientName(patientData[0].Name);
            }
        }

        const [visitsRes, prescriptionsRes, itemsRes, notesRes, doctorsRes, productsRes, vitalsRes] = await Promise.all([
            fetch(`/api/patient_visit?patientId=${patientId}`),
            fetch(`/api/prescriptions?patientId=${patientId}`),
            fetch('/api/prescription_item'), 
            fetch('/api/prescription_items_notes'),
            fetch('/api/doctors'),
            fetch('/api/products'),
            fetch(`/api/initial_vitals?patientId=${patientId}`)
        ]);

        if (!visitsRes.ok) throw new Error('Failed to fetch patient visits.');

        const visitsData = await visitsRes.json();
        const prescriptionsData = await prescriptionsRes.json();
        const itemsData = await itemsRes.json();
        const notesData = await notesRes.json();
        const doctorsData = await doctorsRes.json();
        const productsData = await productsRes.json();
        
        let vitalsData: InitialVitals[] = [];
        if (vitalsRes.ok) {
            vitalsData = await vitalsRes.json();
        }

        const doctorMap = new Map(doctorsData.map((d: any) => [d.Doctor_id, d.Name || d.Doctor_name || 'Unknown Doctor']));
        const notesMap = new Map(notesData.map((n: any) => [n.notes_id, n.description]));
        const productMap = new Map(productsData.map((p: Product) => [p.Product_id, p.Name])); 
        const vitalsMap = new Map(vitalsData.map((v: InitialVitals) => [v.Encounter_id, v]));

        const specificPatientVisits = visitsData.filter((v: any) => v.Patient_id == patientId);
        const specificPatientPrescriptions = prescriptionsData.filter((p: any) => p.Patient_id == patientId);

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

        const enhancedPrescriptions: HistoryPrescription[] = specificPatientPrescriptions.map((presc: any) => {
            const rawImages = presc.Image_URL || '';
            const imageArray = rawImages.split(',').map((url: string) => url.trim()).filter((url: string) => url.length > 0);

            return {
                ...presc,
                Image_URL: presc.Image_URL, 
                parsedImages: imageArray, 
                items: enhancedItems.filter((item) => item.Prescription_id === presc.Prescription_id || item.Prescription_id === presc.id),
            };
        });

        const finalHistory: PatientHistoryVisit[] = specificPatientVisits.map((visit: any) => {
            const visitPrescriptions = enhancedPrescriptions.filter((p) => p.Encounter_id === visit.Encounter_id);
            const reliableDoctorId = visit.Doctor_id || (visitPrescriptions.length > 0 ? visitPrescriptions[0].Doctor_id : null);

            return {
                ...visit,
                Doctor_name: doctorMap.get(reliableDoctorId) || 'Unknown',
                prescriptions: visitPrescriptions,
                vitals: vitalsMap.get(visit.Encounter_id) || null,
            };
        }).sort((a: PatientHistoryVisit, b: PatientHistoryVisit) => 
            new Date(b.Datetime).getTime() - new Date(a.Datetime).getTime()
        );

        setPatientHistory(finalHistory);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load history.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPatientFullHistory();
  }, [patientId]);


  // --- RENDER LOGIC ---
  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8 w-full">
      
      {/* --- LIGHTBOX MODAL --- */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-[9999] bg-black bg-opacity-90 flex items-center justify-center" onClick={closeLightbox}>
            {/* Close Button */}
            <button className="absolute top-5 right-5 text-white bg-gray-700 hover:bg-gray-600 rounded-full p-2 transition" onClick={closeLightbox}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            {/* Left Arrow */}
            {currentImages.length > 1 && (
                <button 
                    className="absolute left-5 text-white bg-gray-700 hover:bg-gray-600 rounded-full p-3 transition"
                    onClick={prevImage}
                >
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
            )}

            {/* The Image */}
            <div className="relative max-w-[90vw] max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                <img 
                    src={currentImages[currentIndex]} 
                    alt="Prescription Full View" 
                    className="max-w-full max-h-[85vh] object-contain rounded-md"
                />
                {/* Counter */}
                <div className="absolute bottom-[-40px] left-1/2 transform -translate-x-1/2 text-white">
                    {currentIndex + 1} / {currentImages.length}
                </div>
            </div>

            {/* Right Arrow */}
            {currentImages.length > 1 && (
                <button 
                    className="absolute right-5 text-white bg-gray-700 hover:bg-gray-600 rounded-full p-3 transition"
                    onClick={nextImage}
                >
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
            )}
        </div>
      )}
      {/* -------------------------------- */}

      <div className="w-full bg-white p-6 rounded-2xl shadow-xl">
        <h1 className="text-2xl font-bold leading-6 text-gray-900 mb-6">
          Medical History: {patientName || `Patient #${patientId}`}
        </h1>
        
        <div className="space-y-6">
            {isLoading ? (
                <div className="flex justify-center py-12"><p className="text-gray-500">Loading patient history...</p></div>
            ) : error ? (
                <p className="text-red-500 bg-red-50 p-4 rounded-lg">Error: {error}</p>
            ) : patientHistory.length > 0 ? (
                patientHistory.map((visit, index) => {
                    
                    // Helper: Collect all images for THIS visit
                    const allVisitImages = visit.prescriptions 
                        ? visit.prescriptions.flatMap(p => p.parsedImages || [])
                        : [];

                    return (
                        <div key={visit.Encounter_id || index} className="p-4 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4">
                                <h2 className="font-semibold text-lg text-blue-700">
                                    Visit on {new Date(visit.Datetime).toLocaleString()}
                                    <span className="text-gray-500 text-sm font-normal ml-2">
                                    (Encounter ID: {visit.Encounter_id})
                                    </span>
                                </h2>
                                {visit.Doctor_name && (
                                    <span className="text-gray-600 text-sm bg-white px-3 py-1 rounded border border-gray-200 mt-2 sm:mt-0 inline-block">
                                        Dr. {visit.Doctor_name}
                                    </span>
                                )}
                            </div>

                            <div className="space-y-4 text-sm text-gray-700">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white p-3 rounded border border-gray-100">
                                        <strong className="block text-gray-900 mb-1">Diagnosis:</strong> 
                                        {visit.Diagnosis || 'N/A'}
                                    </div>
                                    <div className="bg-white p-3 rounded border border-gray-100">
                                        <strong className="block text-gray-900 mb-1">Notes:</strong> 
                                        {visit.Notes || 'No notes recorded.'}
                                    </div>
                                </div>

                                {/* Prescription & Vitals Section */}
                                {( (visit.prescriptions && visit.prescriptions.length > 0) || visit.vitals) && (
                                    <div className="mt-4 border-t border-gray-200 pt-4">
                                        
                                        <div className="flex flex-wrap items-center gap-8 mb-6">
                                            
                                            {/* UPDATED: Replaced Images with Gallery Icon */}
                                            {allVisitImages.length > 0 && (
                                                <div className="flex-shrink-0">
                                                     <h3 className="font-semibold text-gray-800 mb-2">Prescription Scans:</h3>
                                                     <button
                                                        onClick={() => openLightbox(allVisitImages, 0)}
                                                        className="flex flex-col items-center justify-center gap-2 bg-gray-50 text-gray-600 px-6 py-4 rounded-xl border-2 border-dashed border-gray-300 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 transition-all group"
                                                        title="Click to view images"
                                                     >
                                                        {/* Gallery Icon SVG */}
                                                        <svg className="w-8 h-8 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                        </svg>
                                                        <span className="font-semibold text-sm">View {allVisitImages.length} Scan{allVisitImages.length > 1 ? 's' : ''}</span>
                                                     </button>
                                                </div>
                                            )}

                                            {/* Vitals Display (Next to Icon) - UNCHANGED */}
                                            {visit.vitals && (
                                                <div className="flex-1 min-w-[300px]">
                                                    <h3 className="font-semibold text-gray-800 mb-2">Vitals Recorded:</h3>
                                                    <div className="flex flex-wrap gap-3">
                                                    <div className="px-4 py-2 bg-blue-50 rounded-xl border border-blue-100 shadow-sm flex flex-col justify-center min-w-[120px]">
                                                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">Blood Pressure</p>
                                                        <div className="flex items-baseline gap-1 mt-1">
                                                            <span className="text-xl font-bold text-gray-900">{visit.vitals.BP || '--'}</span>
                                                            <span className="text-xs text-gray-500 font-medium">mmHg</span>
                                                        </div>
                                                    </div>

                                                    <div className="px-4 py-2 bg-red-50 rounded-xl border border-red-100 shadow-sm flex flex-col justify-center min-w-[110px]">
                                                        <p className="text-[10px] font-bold text-red-600 uppercase tracking-wide">Heart Rate</p>
                                                        <div className="flex items-baseline gap-1 mt-1">
                                                            <span className="text-xl font-bold text-gray-900">{visit.vitals.Heart_rate || '--'}</span>
                                                            <span className="text-xs text-gray-500 font-medium">bpm</span>
                                                        </div>
                                                    </div>

                                                    <div className="px-4 py-2 bg-orange-50 rounded-xl border border-orange-100 shadow-sm flex flex-col justify-center min-w-[110px]">
                                                        <p className="text-[10px] font-bold text-orange-600 uppercase tracking-wide">Temperature</p>
                                                        <div className="flex items-baseline gap-1 mt-1">
                                                            <span className="text-xl font-bold text-gray-900">{visit.vitals.Temp || '--'}</span>
                                                            <span className="text-xs text-gray-500 font-medium">°F</span>
                                                        </div>
                                                    </div>

                                                    <div className="px-4 py-2 bg-green-50 rounded-xl border border-green-100 shadow-sm flex flex-col justify-center min-w-[100px]">
                                                        <p className="text-[10px] font-bold text-green-600 uppercase tracking-wide">Weight</p>
                                                        <div className="flex items-baseline gap-1 mt-1">
                                                            <span className="text-xl font-bold text-gray-900">{visit.vitals.Weight || '--'}</span>
                                                            <span className="text-xs text-gray-500 font-medium">kg</span>
                                                        </div>
                                                    </div>

                                                    <div className="px-4 py-2 bg-purple-50 rounded-xl border border-purple-100 shadow-sm flex flex-col justify-center min-w-[140px]">
                                                            <div className="flex justify-between items-end gap-4">
                                                                <div>
                                                                    <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wide">Height</p>
                                                                    <div className="flex items-baseline gap-1 mt-1">
                                                                        <span className="text-xl font-bold text-gray-900">{visit.vitals.Height || '--'}</span>
                                                                        <span className="text-xs text-gray-500 font-medium">cm</span>
                                                                    </div>
                                                                </div>
                                                                {visit.vitals.Weight && visit.vitals.Height && !isNaN(Number(visit.vitals.Weight)) && !isNaN(Number(visit.vitals.Height)) && (
                                                                    <div className="text-right">
                                                                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">BMI</p>
                                                                        <p className="text-lg font-bold text-gray-800 leading-none mt-1">
                                                                            {(Number(visit.vitals.Weight) / ((Number(visit.vitals.Height)/100) ** 2)).toFixed(1)}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                    </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Medicine Table - UNCHANGED */}
                                        {visit.prescriptions && visit.prescriptions.some(p => p.items && p.items.length > 0) && (
                                            <div>
                                                <h3 className="font-semibold text-gray-800 mb-2">Prescribed Medication List:</h3>
                                                <div className="overflow-x-auto border border-gray-200 rounded-lg">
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
                                                                <tr key={i} className="border-b border-gray-100 hover:bg-gray-50 bg-white">
                                                                    <td className="px-3 py-2 border font-medium text-gray-900">{item.Product_name}</td>
                                                                    <td className="px-3 py-2 border">{item.Dosage}</td>
                                                                    <td className="px-3 py-2 border">{formatFrequencyForDisplay(item)}</td>
                                                                    <td className="px-3 py-2 border">{item.Duration}</td>
                                                                    <td className="px-3 py-2 border text-gray-500">{item.notes_description || '-'}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })
            ) : (
                <p className="text-center text-gray-500 py-10">No past visits found for this patient.</p>
            )}
        </div>
      </div>
    </div>
  );
}