'use client';

import { useState, useEffect, Fragment, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';
import { Dialog, Transition } from '@headlessui/react';
import Image from 'next/image';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebaseClient';
import { FaEdit, FaTrash, FaTimes, FaCamera, FaFileUpload } from 'react-icons/fa'; 
// 1. IMPORT COMPRESSION LIBRARY
import imageCompression from 'browser-image-compression'; 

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
  Product_id: number;
  Dosage: string;
  frequency: FrequencyDetails;
  Duration: string;
  Quantity: number;
  notes_id?: number | null;
  notes_description?: string;
}

interface PrescriptionNote {
  notes_id: number;
  description: string;
}

interface Product {
  Product_id: number;
  Name: string;
  Unit_price: number;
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

interface AppointmentDetails {
  Appointment_id: number;
  Patient_id: number;
  Encounter_id: number;
  Patient_name: string;
  Doctor_name: string;
  patient_vitals?: InitialVitals | null; 
}

// --- HELPER FUNCTION ---
const formatFrequencyForDisplay = (freq: FrequencyDetails): string => {
    if (!freq) return 'N/A';
    const parts = [];
    if (freq.morning) parts.push(`Morning${freq.morning_meal ? ` (${freq.morning_meal})` : ''}`);
    if (freq.afternoon) parts.push(`Afternoon${freq.afternoon_meal ? ` (${freq.afternoon_meal})` : ''}`);
    if (freq.evening) parts.push(`Evening${freq.evening_meal ? ` (${freq.evening_meal})` : ''}`);
    if (freq.night) parts.push(`Night${freq.night_meal ? ` (${freq.night_meal})` : ''}`);
    return parts.join(', ') || 'N/A';
};

export default function PatientVisitPage() {
  const router = useRouter();
  const params = useParams();
  const appointmentId = params.id;

  // --- STATE ---
  const [currentDoctorId, setCurrentDoctorId] = useState<number | null>(null);
  const [doctorFee, setDoctorFee] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [visitDetails, setVisitDetails] = useState<AppointmentDetails | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [nextVisit, setNextVisit] = useState('');
  
  // State for Multiple Images
  const [prescriptionFiles, setPrescriptionFiles] = useState<File[]>([]);
  const [prescriptionPreviews, setPrescriptionPreviews] = useState<string[]>([]);

  const [prescriptionItems, setPrescriptionItems] = useState<PrescriptionItem[]>([
    {
        Product_id: 0, Dosage: '',
        frequency: { morning: false, morning_meal: null, afternoon: false, afternoon_meal: null, evening: false, evening_meal: null, night: false, night_meal: null },
        Duration: '', Quantity: 1,
    }
  ]);
  const [confirmedPrescriptionItems, setConfirmedPrescriptionItems] = useState<PrescriptionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [noteSuggestions, setNoteSuggestions] = useState<PrescriptionNote[]>([]);
  const [activeNotesSearchIndex, setActiveNotesSearchIndex] = useState<number | null>(null);
  const [showAddNoteDialog, setShowAddNoteDialog] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --- LOGIC ---
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      try {
        const storedIdToken = localStorage.getItem('idToken');
        if (!storedIdToken) throw new Error('Not authenticated.');
        const decodedToken: any = jwtDecode(storedIdToken);
        
        const doctorRes = await fetch(`/api/doctors?email=${decodedToken.email}`);
        const doctorData = await doctorRes.json();
        if (!doctorData?.length) throw new Error('Doctor profile not found.');
        
        setCurrentDoctorId(doctorData[0].Doctor_id);
        setDoctorFee(doctorData[0].Fee);

        const prodRes = await fetch('/api/products');
        setProducts(await prodRes.json());

        const appRes = await fetch(`/api/appointment?doctorId=${doctorData[0].Doctor_id}`); 
        const appData = await appRes.json();
        
        const targetApp = appData.find((a: any) => a.Appointment_id == appointmentId);
        
        if (!targetApp) throw new Error('Appointment not found or access denied.');

        const patRes = await fetch(`/api/patients`);
        const patData = await patRes.json();
        const patient = patData.find((p: any) => p.Patient_id === targetApp.Patient_id);
        
        let vitals: InitialVitals | null = null;
        if (targetApp.Encounter_id) {
            const vitalsRes = await fetch(`/api/initial_vitals?encounterId=${targetApp.Encounter_id}`);
            if (vitalsRes.ok) {
                const vitalsData = await vitalsRes.json();
                if (vitalsData && vitalsData.length > 0) {
                    vitals = vitalsData[0];
                }
            }
        }

        setVisitDetails({
          Appointment_id: targetApp.Appointment_id,
          Patient_id: targetApp.Patient_id,
          Encounter_id: targetApp.Encounter_id,
          Patient_name: patient?.Name || 'Unknown Patient',
          Doctor_name: doctorData[0].Name,
          patient_vitals: vitals, 
        });

      } catch (err) {
        setError(err instanceof Error ? err.message : 'Initialization error');
      } finally {
        setIsLoading(false);
      }
    };

    if (appointmentId) initialize();
  }, [appointmentId]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA') {
        return; 
      }
      e.preventDefault();
    }
  };

  const handlePrescriptionItemChange = (index: number, field: keyof PrescriptionItem, value: any) => {
    const updatedItems = [...prescriptionItems];
    (updatedItems[index] as any)[field] = value;
    setPrescriptionItems(updatedItems);
  };

  const handleFrequencyChange = (index: number, time: 'morning' | 'afternoon' | 'evening' | 'night', value: boolean) => {
    const updatedItems = [...prescriptionItems];
    const item = updatedItems[index];
    if (!item.frequency) {
        item.frequency = { morning: false, morning_meal: null, afternoon: false, afternoon_meal: null, evening: false, evening_meal: null, night: false, night_meal: null };
    }
    item.frequency[time] = value;
    if (!value) {
        item.frequency[`${time}_meal`] = null;
    }
    setPrescriptionItems(updatedItems);
  };

  const handleFrequencyMealChange = (index: number, mealTime: 'morning_meal' | 'afternoon_meal' | 'evening_meal' | 'night_meal', value: 'before' | 'after') => {
      const updatedItems = [...prescriptionItems];
      if (!updatedItems[index].frequency) {
          updatedItems[index].frequency = { morning: false, morning_meal: null, afternoon: false, afternoon_meal: null, evening: false, evening_meal: null, night: false, night_meal: null };
      }
      updatedItems[index].frequency[mealTime] = value;
      setPrescriptionItems(updatedItems);
  };

  const handleRemovePrescriptionItem = (index: number) => setPrescriptionItems(prescriptionItems.filter((_, i) => i !== index));

  const handleConfirmPrescriptionItems = () => {
    const validItems = prescriptionItems.filter(item => item.Product_id > 0);
    if (validItems.length === 0) {
        setError('Please select a product for the medication before adding.');
        return;
    }
    setConfirmedPrescriptionItems(prev => [...prev, ...validItems]);
    setPrescriptionItems([
        {
            Product_id: 0, Dosage: '',
            frequency: { morning: false, morning_meal: null, afternoon: false, afternoon_meal: null, evening: false, evening_meal: null, night: false, night_meal: null },
            Duration: '', Quantity: 1,
        }
    ]);
    setError('');
  };

  const handleEditConfirmedItem = (indexToEdit: number) => {
    const itemToEdit = confirmedPrescriptionItems[indexToEdit];
    setConfirmedPrescriptionItems(currentItems =>
      currentItems.filter((_, index) => index !== indexToEdit)
    );
    setPrescriptionItems([itemToEdit]);
  };

  const handleDeleteConfirmedItem = (indexToDelete: number) => {
    setConfirmedPrescriptionItems(currentItems =>
      currentItems.filter((_, index) => index !== indexToDelete)
    );
  };

  const fetchNotesSuggestions = async (searchTerm: string) => {
    if (searchTerm.length < 2) {
      setNoteSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`/api/prescription_items_notes?search=${searchTerm}`);
      if (res.ok) setNoteSuggestions(await res.json());
    } catch (err) { console.error('Error fetching notes:', err); }
  };
  
  const handleSelectNote = (index: number, note: PrescriptionNote) => {
    const updatedItems = [...prescriptionItems];
    updatedItems[index].notes_id = note.notes_id;
    updatedItems[index].notes_description = note.description;
    setPrescriptionItems(updatedItems);
    setNoteSuggestions([]);
    setActiveNotesSearchIndex(null);
  };

  const handleAddNewNote = async () => {
    if (activeNotesSearchIndex === null) return;
    const currentDescription = prescriptionItems[activeNotesSearchIndex]?.notes_description;
    if (!currentDescription || currentDescription.trim() === "") return;
    setError('');

    try {
        const res = await fetch('/api/prescription_items_notes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
            body: JSON.stringify({ description: currentDescription }),
        });
        
        if (!res.ok) throw new Error('Failed to add new note.');
        const newNote = await res.json();
        handleSelectNote(activeNotesSearchIndex, { notes_id: newNote.id || newNote.notes_id, description: currentDescription });
        setShowAddNoteDialog(false);
    } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save note.');
        setShowAddNoteDialog(false); 
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
        const newFiles = Array.from(event.target.files);
        const newPreviews = newFiles.map(file => URL.createObjectURL(file));
        setPrescriptionFiles(prev => [...prev, ...newFiles]);
        setPrescriptionPreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setPrescriptionFiles(prev => prev.filter((_, i) => i !== index));
    setPrescriptionPreviews(prev => {
        URL.revokeObjectURL(prev[index]);
        return prev.filter((_, i) => i !== index);
    });
  };

  const openCamera = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            setIsCameraOpen(true);
            setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 100);
        } catch (err) { setError("Could not access webcam. Please check permissions."); }
    }
  };

  const closeCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  };

  // --- UPDATED: Capture with lower quality (0.6) for speed ---
  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
        const { videoWidth, videoHeight } = videoRef.current;
        canvasRef.current.width = videoWidth;
        canvasRef.current.height = videoHeight;
        canvasRef.current.getContext('2d')?.drawImage(videoRef.current, 0, 0, videoWidth, videoHeight);
        
        canvasRef.current.toBlob(blob => {
            if (blob) {
                const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
                const previewUrl = URL.createObjectURL(file);
                
                setPrescriptionFiles(prev => [...prev, file]);
                setPrescriptionPreviews(prev => [...prev, previewUrl]);
            }
        }, 'image/jpeg', 0.6); // Reduced quality to 60%
        closeCamera();
    }
  };

  const handleViewHistory = () => {
    if (visitDetails?.Patient_id) {
      window.open(`/doctor/patient-history/${visitDetails.Patient_id}`, '_blank');
    } else {
      setError("Patient ID not available to view history.");
    }
  };

  // --- UPDATED: Submit with Compression ---
  const handleVisitSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!currentDoctorId || !visitDetails) return;
    setIsSubmitting(true);
    setError('');

    const finalPrescriptionList = [
        ...confirmedPrescriptionItems,
        ...prescriptionItems.filter(item => item.Product_id > 0)
    ];

    try {
      await fetch('/api/patient_visit', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
        body: JSON.stringify({
          Encounter_id: visitDetails.Encounter_id, Patient_id: visitDetails.Patient_id, Doctor_id: currentDoctorId,
          Appointment_id: visitDetails.Appointment_id, Datetime: new Date().toISOString(), Diagnosis: diagnosis,
          Notes: notes, Fee: doctorFee, Next_visit: nextVisit || null 
        }),
      });

      if (finalPrescriptionList.length > 0 || prescriptionFiles.length > 0) {
        
        const uploadedImageUrls: string[] = [];
        if (prescriptionFiles.length > 0) {
            // Compression Options
            const options = {
                maxSizeMB: 0.5,          // Max size 500KB
                maxWidthOrHeight: 1280,   // Max width/height
                useWebWorker: true,
            };

            const uploadPromises = prescriptionFiles.map(async (file, index) => {
                let fileToUpload = file;
                try {
                    // COMPRESS THE FILE
                    fileToUpload = await imageCompression(file, options);
                } catch (error) {
                    console.log("Compression skipped for a file due to error, using original.");
                }

                const filePath = `prescription-images/${visitDetails.Encounter_id}-RX-${Date.now()}-${index}`;
                const storageRef = ref(storage, filePath);
                // Upload the compressed file
                const uploadResult = await uploadBytes(storageRef, fileToUpload);
                return await getDownloadURL(uploadResult.ref);
            });
            const urls = await Promise.all(uploadPromises);
            uploadedImageUrls.push(...urls);
        }

        const presRes = await fetch('/api/prescriptions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
          body: JSON.stringify({
            Patient_id: visitDetails.Patient_id, Doctor_id: currentDoctorId, Encounter_id: visitDetails.Encounter_id,
            Presc_date_time: new Date().toISOString(), 
            Image_URLs: uploadedImageUrls 
          }),
        });
        const presData = await presRes.json();
        if (!presRes.ok) throw new Error('Failed to create prescription.');

        if (finalPrescriptionList.length > 0) {
            for (const item of finalPrescriptionList) {
                const freqRes = await fetch('/api/prescription_frequency', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
                    body: JSON.stringify(item.frequency),
                });
                if (!freqRes.ok) throw new Error('Failed to create frequency entry.');
                const freqData = await freqRes.json();

                await fetch('/api/prescription_item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
                    body: JSON.stringify({
                        Prescription_id: presData.id, Product_id: item.Product_id, Dosage: item.Dosage,
                        frequency_id: freqData.id, Duration: item.Duration, Quantity: item.Quantity, notes_id: item.notes_id || null,
                    }),
                });
            }
        }
      }

      await fetch('/api/appointment', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
        body: JSON.stringify({ Appointment_id: visitDetails.Appointment_id, Status: 'Attended' }),
      });

      router.push('/doctor/attended-patients'); 
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit visit.');
      setIsSubmitting(false);
    }
  };

  const allPrescriptionItemsForDisplay = [
      ...confirmedPrescriptionItems,
      ...prescriptionItems.filter(p => p.Product_id > 0)
  ];

  if (isLoading) return <div className="p-10 text-center">Loading visit details...</div>;

  return (
    <div className="flex flex-col h-screen bg-white text-gray-800">
      <div className="w-full px-6 pt-8 flex-1 flex flex-col overflow-hidden">
        
        <div className="mb-6 flex justify-between items-start flex-shrink-0">
            <div><h1 className="text-3xl font-bold text-gray-900">Patient Visit</h1></div>
            <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-800 underline">Cancel</button>
        </div>
        
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-sm mb-8 flex-shrink-0">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                <div className="flex-shrink-0 pt-2">
                    <p className="text-lg">Patient: <span className="font-semibold text-gray-900">{visitDetails?.Patient_name}</span></p>
                    <div className="text-sm text-gray-500 mt-1">Encounter ID: {visitDetails?.Encounter_id}</div>
                </div>

                <div className="flex items-start gap-6 flex-wrap">
                   
                   <div className="flex flex-col items-center space-y-2 max-w-sm">
                        <label className="block text-sm font-semibold text-gray-700">Images for reference</label>
                        
                        <div className="flex flex-wrap gap-2">
                            {prescriptionPreviews.map((url, idx) => (
                                <div key={idx} className="relative w-20 h-20 border rounded-lg overflow-hidden group">
                                    <Image src={url} alt={`Preview ${idx}`} width={80} height={80} className="object-cover w-full h-full" />
                                    <button 
                                        type="button" 
                                        onClick={() => handleRemoveImage(idx)}
                                        className="absolute top-0 right-0 bg-red-600 text-white p-1 rounded-bl shadow-md opacity-80 hover:opacity-100"
                                    >
                                        <FaTimes size={10} />
                                    </button>
                                </div>
                            ))}
                            {prescriptionPreviews.length === 0 && (
                                <div className="w-20 h-20 rounded-lg bg-white border-2 border-dashed flex items-center justify-center">
                                    <span className="text-gray-400 text-xs">No Img</span>
                                </div>
                            )}
                        </div>

                        <div className="flex gap-2">
                            <label htmlFor="presc-file-upload" className="cursor-pointer bg-white border border-gray-300 text-gray-700 px-3 py-1 rounded-md text-xs font-medium hover:bg-gray-100 flex items-center gap-2">
                                <FaFileUpload /> Add Files
                            </label>
                            <input 
                                id="presc-file-upload" 
                                type="file" 
                                className="hidden" 
                                accept="image/*" 
                                multiple 
                                onChange={handleFileSelect} 
                            />
                            <button type="button" onClick={openCamera} className="bg-white border border-gray-300 text-gray-700 px-3 py-1 rounded-md text-xs font-medium hover:bg-gray-100 flex items-center gap-2">
                                <FaCamera /> Cam
                            </button>
                        </div>
                   </div>

                   <div className="pt-2">
                      <label htmlFor="next-visit-input" className="block text-sm font-semibold text-gray-700 mb-2">Next Visit Date</label>
                      <input
                          id="next-visit-input"
                          type="date"
                          value={nextVisit}
                          onChange={(e) => setNextVisit(e.target.value)}
                          className="p-2 border rounded-md text-black text-sm bg-white w-full md:w-64"
                      />
                      <p className="text-xs text-gray-500 mt-1">Set a date if a follow-up is required.</p>
                   </div>
                   
                   {visitDetails?.patient_vitals && (
                       <div className="pt-2">
                           <label className="block text-sm font-semibold text-gray-700 mb-2">Vitals</label>
                           <div className="flex flex-wrap gap-3">
                               <div className="px-4 py-2 bg-blue-50 rounded-xl border border-blue-100 shadow-sm flex flex-col justify-center min-w-[120px]">
                                   <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">Blood Pressure</p>
                                   <div className="flex items-baseline gap-1 mt-1">
                                       <span className="text-2xl font-bold text-gray-900">{visitDetails.patient_vitals.BP || '--'}</span>
                                       <span className="text-xs text-gray-500 font-medium">mmHg</span>
                                   </div>
                               </div>
                               <div className="px-4 py-2 bg-red-50 rounded-xl border border-red-100 shadow-sm flex flex-col justify-center min-w-[110px]">
                                   <p className="text-[10px] font-bold text-red-600 uppercase tracking-wide">Heart Rate</p>
                                   <div className="flex items-baseline gap-1 mt-1">
                                       <span className="text-2xl font-bold text-gray-900">{visitDetails.patient_vitals.Heart_rate || '--'}</span>
                                       <span className="text-xs text-gray-500 font-medium">bpm</span>
                                   </div>
                               </div>
                               <div className="px-4 py-2 bg-orange-50 rounded-xl border border-orange-100 shadow-sm flex flex-col justify-center min-w-[110px]">
                                   <p className="text-[10px] font-bold text-orange-600 uppercase tracking-wide">Temperature</p>
                                   <div className="flex items-baseline gap-1 mt-1">
                                       <span className="text-2xl font-bold text-gray-900">{visitDetails.patient_vitals.Temp || '--'}</span>
                                       <span className="text-xs text-gray-500 font-medium">°F</span>
                                   </div>
                               </div>
                               <div className="px-4 py-2 bg-green-50 rounded-xl border border-green-100 shadow-sm flex flex-col justify-center min-w-[100px]">
                                   <p className="text-[10px] font-bold text-green-600 uppercase tracking-wide">Weight</p>
                                   <div className="flex items-baseline gap-1 mt-1">
                                       <span className="text-2xl font-bold text-gray-900">{visitDetails.patient_vitals.Weight || '--'}</span>
                                       <span className="text-xs text-gray-500 font-medium">kg</span>
                                   </div>
                               </div>
                               <div className="px-4 py-2 bg-purple-50 rounded-xl border border-purple-100 shadow-sm flex flex-col justify-center min-w-[140px]">
                                    <div className="flex justify-between items-end gap-4">
                                        <div>
                                            <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wide">Height</p>
                                            <div className="flex items-baseline gap-1 mt-1">
                                                <span className="text-2xl font-bold text-gray-900">{visitDetails.patient_vitals.Height || '--'}</span>
                                                <span className="text-xs text-gray-500 font-medium">cm</span>
                                            </div>
                                        </div>
                                        {visitDetails.patient_vitals.Weight && visitDetails.patient_vitals.Height && !isNaN(Number(visitDetails.patient_vitals.Weight)) && !isNaN(Number(visitDetails.patient_vitals.Height)) && (
                                            <div className="text-right">
                                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">BMI</p>
                                                <p className="text-lg font-bold text-gray-800 leading-none mt-1">
                                                    {(Number(visitDetails.patient_vitals.Weight) / ((Number(visitDetails.patient_vitals.Height)/100) ** 2)).toFixed(1)}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                               </div>
                           </div>
                       </div>
                   )}
                </div>

                <div className="flex items-center self-start pt-2 gap-2">
                    <button onClick={handleViewHistory} className="px-4 py-2 rounded-lg font-medium text-sm bg-purple-100 text-purple-800 hover:bg-purple-200" title="View Patient History">History</button>
                </div>
            </div>
            {error && <div className="w-full mt-4 bg-red-50 text-red-600 p-3 rounded border border-red-200">{error}</div>}
        </div>

        <div className="flex-1 overflow-y-auto pb-8">
            <form onKeyDown={handleKeyDown} className="space-y-8">
                
                <div className="border-t pt-8">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold text-gray-900">Prescription</h2>
                        <button type="button" onClick={handleConfirmPrescriptionItems} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors">Add Medication</button>
                    </div>
                    <div className="space-y-4">
                        {prescriptionItems.map((item, index) => (
                            <div key={index} className="grid grid-cols-12 gap-x-4 gap-y-4 items-start p-4 border border-gray-200 rounded-xl bg-gray-50">
                                <div className="col-span-12 grid grid-cols-12 gap-x-4 gap-y-4">
                                    <div className="col-span-12 sm:col-span-4"><label className="block text-xs font-semibold text-gray-600 mb-1">Product</label><select value={item.Product_id} onChange={(e) => handlePrescriptionItemChange(index, 'Product_id', parseInt(e.target.value))} className="w-full p-2 border rounded-md text-black text-sm bg-white"><option value={0}>Select Product</option>{products.map(p => <option key={p.Product_id} value={p.Product_id}>{p.Name}</option>)}</select></div>
                                    <div className="col-span-6 sm:col-span-3"><label className="block text-xs font-semibold text-gray-600 mb-1">Dosage</label><input type="text" value={item.Dosage} onChange={(e) => handlePrescriptionItemChange(index, 'Dosage', e.target.value)} placeholder="e.g., 1 tablet" className="w-full p-2 border rounded-md text-black text-sm bg-white"/></div>
                                    <div className="col-span-6 sm:col-span-3"><label className="block text-xs font-semibold text-gray-600 mb-1">Duration</label><input type="text" value={item.Duration} onChange={(e) => handlePrescriptionItemChange(index, 'Duration', e.target.value)} placeholder="e.g., 7 days" className="w-full p-2 border rounded-md text-black text-sm bg-white"/></div>
                                    {prescriptionItems.length > 1 && (
                                    <div className="col-span-12 sm:col-span-2 flex items-end justify-end">
                                        <button type="button" onClick={() => handleRemovePrescriptionItem(index)} className="text-red-600 hover:text-red-800 text-sm underline mb-2">Remove</button>
                                    </div>
                                    )}
                                    <div className="col-span-12"><label className="block text-xs font-semibold text-gray-600 mb-1">Frequency</label><div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-2 border rounded-md bg-white"><div><label className="flex items-center space-x-2 text-sm cursor-pointer"><input type="checkbox" checked={item.frequency?.morning || false} onChange={e => handleFrequencyChange(index, 'morning', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500"/><span className="text-gray-800 font-medium">Morning</span></label>{item.frequency?.morning && (<div className="flex space-x-2 text-xs pl-5 mt-1 text-gray-600"><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_morning_${index}`} value="before" checked={item.frequency.morning_meal === 'before'} onChange={e => handleFrequencyMealChange(index, 'morning_meal', e.target.value as any)} className="mr-1"/> Before</label><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_morning_${index}`} value="after" checked={item.frequency.morning_meal === 'after'} onChange={e => handleFrequencyMealChange(index, 'morning_meal', e.target.value as any)} className="mr-1"/> After</label></div>)}</div><div><label className="flex items-center space-x-2 text-sm cursor-pointer"><input type="checkbox" checked={item.frequency?.afternoon || false} onChange={e => handleFrequencyChange(index, 'afternoon', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500"/><span className="text-gray-800 font-medium">Afternoon</span></label>{item.frequency?.afternoon && (<div className="flex space-x-2 text-xs pl-5 mt-1 text-gray-600"><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_afternoon_${index}`} value="before" checked={item.frequency.afternoon_meal === 'before'} onChange={e => handleFrequencyMealChange(index, 'afternoon_meal', e.target.value as any)} className="mr-1"/> Before</label><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_afternoon_${index}`} value="after" checked={item.frequency.afternoon_meal === 'after'} onChange={e => handleFrequencyMealChange(index, 'afternoon_meal', e.target.value as any)} className="mr-1"/> After</label></div>)}</div><div><label className="flex items-center space-x-2 text-sm cursor-pointer"><input type="checkbox" checked={item.frequency?.evening || false} onChange={e => handleFrequencyChange(index, 'evening', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500"/><span className="text-gray-800 font-medium">Evening</span></label>{item.frequency?.evening && (<div className="flex space-x-2 text-xs pl-5 mt-1 text-gray-600"><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_evening_${index}`} value="before" checked={item.frequency.evening_meal === 'before'} onChange={e => handleFrequencyMealChange(index, 'evening_meal', e.target.value as any)} className="mr-1"/> Before</label><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_evening_${index}`} value="after" checked={item.frequency.evening_meal === 'after'} onChange={e => handleFrequencyMealChange(index, 'evening_meal', e.target.value as any)} className="mr-1"/> After</label></div>)}</div><div><label className="flex items-center space-x-2 text-sm cursor-pointer"><input type="checkbox" checked={item.frequency?.night || false} onChange={e => handleFrequencyChange(index, 'night', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500"/><span className="text-gray-800 font-medium">Night</span></label>{item.frequency?.night && (<div className="flex space-x-2 text-xs pl-5 mt-1 text-gray-600"><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_night_${index}`} value="before" checked={item.frequency.night_meal === 'before'} onChange={e => handleFrequencyMealChange(index, 'night_meal', e.target.value as any)} className="mr-1"/> Before</label><label className="flex items-center cursor-pointer"><input type="radio" name={`meal_night_${index}`} value="after" checked={item.frequency.night_meal === 'after'} onChange={e => handleFrequencyMealChange(index, 'night_meal', e.target.value as any)} className="mr-1"/> After</label></div>)}</div></div></div>
                                    <div className="col-span-12 relative"><label className="block text-xs font-semibold text-gray-600 mb-1">Notes (Optional)</label><input type="text" value={item.notes_description || ''} onFocus={() => setActiveNotesSearchIndex(index)} onChange={e => { handlePrescriptionItemChange(index, 'notes_description', e.target.value); fetchNotesSuggestions(e.target.value); }} placeholder="Search existing notes or type a new one..." className="w-full p-2 border rounded-md text-black text-sm bg-white"/>{activeNotesSearchIndex === index && noteSuggestions.length > 0 && (<ul className="absolute z-20 w-full bg-white border rounded-md shadow-lg mt-1 max-h-40 overflow-y-auto">{noteSuggestions.map(note => <li key={note.notes_id} className="p-2 hover:bg-gray-100 cursor-pointer text-black" onClick={() => handleSelectNote(index, note)}>{note.description}</li>)}</ul>)}{activeNotesSearchIndex === index && item.notes_description && noteSuggestions.every(s => s.description !== item.notes_description) && (<button type="button" onClick={() => setShowAddNoteDialog(true)} className="mt-1 text-xs text-blue-600 hover:underline">Save '{item.notes_description}' as new note</button>)}</div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-8">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">Final Prescription List</h3>
                        <div className="overflow-x-auto border border-gray-200 rounded-lg">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-100 text-left">
                                    <tr>
                                        <th className="px-4 py-2 font-medium text-gray-600">Product</th>
                                        <th className="px-4 py-2 font-medium text-gray-600">Dosage</th>
                                        <th className="px-4 py-2 font-medium text-gray-600">Duration</th>
                                        <th className="px-4 py-2 font-medium text-gray-600">Frequency</th>
                                        <th className="px-4 py-2 font-medium text-gray-600">Notes</th>
                                        <th className="px-4 py-2 font-medium text-gray-600 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white">
                                    {allPrescriptionItemsForDisplay.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="text-center py-4 text-gray-500">
                                                No medications added yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        allPrescriptionItemsForDisplay.map((item, index) => {
                                            const product = products.find(p => p.Product_id === item.Product_id);
                                            const isConfirmed = index < confirmedPrescriptionItems.length;

                                            return (
                                                <tr key={index} className="border-t">
                                                    <td className="px-4 py-3 text-gray-700">{product?.Name || 'N/A'}</td>
                                                    <td className="px-4 py-3 text-gray-700">{item.Dosage}</td>
                                                    <td className="px-4 py-3 text-gray-700">{item.Duration}</td>
                                                    <td className="px-4 py-3 text-gray-700">{formatFrequencyForDisplay(item.frequency)}</td>
                                                    <td className="px-4 py-3 text-gray-700">{item.notes_description || '-'}</td>
                                                    <td className="px-4 py-3 text-center">
                                                        {isConfirmed ? (
                                                            <div className="flex justify-center items-center gap-4">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleEditConfirmedItem(index)}
                                                                    className="text-blue-600 hover:text-blue-800"
                                                                    title="Edit Item"
                                                                >
                                                                    <FaEdit />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteConfirmedItem(index)}
                                                                    className="text-red-600 hover:text-red-800"
                                                                    title="Delete Item"
                                                                >
                                                                    <FaTrash />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-gray-400 italic">Editing...</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
                
                <div className="space-y-6 pt-8 border-t">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis</label>
                        <textarea value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Enter patient diagnosis here..." rows={3} className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-black" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Clinical Notes</label>
                        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional notes, observations, or instructions..." rows={4} className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-black" />
                    </div>
                </div>

                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={() => router.back()} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-semibold transition-colors">Cancel</button>
                    <button type="button" onClick={handleVisitSubmit} disabled={isSubmitting} className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold shadow-md transition-all disabled:opacity-70">
                        {isSubmitting ? 'Processing...' : 'Complete Visit'}
                    </button>
                </div>
            </form>
        </div>
      </div>

        {/* --- Modals --- */}
        <Transition appear show={showAddNoteDialog} as={Fragment}><Dialog as="div" className="relative z-[60]" onClose={() => setShowAddNoteDialog(false)}><Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"><div className="fixed inset-0 bg-black/30 backdrop-blur-sm" /></Transition.Child><div className="fixed inset-0 overflow-y-auto"><div className="flex min-h-full items-center justify-center p-4"><Dialog.Panel className="w-full max-w-sm transform rounded-2xl bg-white p-6 shadow-xl"><Dialog.Title as="h3" className="text-lg font-medium text-gray-900">Add New Prescription Note</Dialog.Title><div className="mt-2"><p className="text-sm text-gray-500">This will save '<strong>{prescriptionItems[activeNotesSearchIndex!]?.notes_description}</strong>' as a reusable note.</p></div><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setShowAddNoteDialog(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm">Cancel</button><button type="button" onClick={handleAddNewNote} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm shadow-sm">Save Note</button></div></Dialog.Panel></div></div></Dialog></Transition>
        {isCameraOpen && (<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-[70]"><div className="bg-white p-4 rounded-lg shadow-xl"><video ref={videoRef} autoPlay playsInline className="rounded-md w-full max-w-lg"></video><canvas ref={canvasRef} className="hidden"></canvas><div className="flex justify-center gap-4 mt-4"><button onClick={handleCapture} className="bg-green-600 text-white px-6 py-2 rounded-md font-semibold">Capture</button><button onClick={closeCamera} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md">Cancel</button></div></div></div>)}
    </div>
  );
}