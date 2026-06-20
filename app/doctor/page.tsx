"use client";

import { useState, useEffect, Fragment } from "react";
import Link from "next/link";
import { jwtDecode } from "jwt-decode";
import { Dialog, Transition } from "@headlessui/react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend);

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
  morning_meal: "before" | "after" | null;
  afternoon: boolean;
  afternoon_meal: "before" | "after" | null;
  evening: boolean;
  evening_meal: "before" | "after" | null;
  night: boolean;
  night_meal: "before" | "after" | null;
}

type FrequencyMealTime =
  | "morning_meal"
  | "afternoon_meal"
  | "evening_meal"
  | "night_meal";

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

// --- HISTORY INTERFACES ---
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
const formatFrequencyForDisplay = (item: any): string => {
  if (typeof item.Frequency === "string" && item.Frequency.trim().length > 0) {
    return item.Frequency;
  }
  const freq = item.frequency_details || item.frequency;
  if (freq) {
    const parts = [];
    if (Boolean(freq.morning))
      parts.push(
        `Morning${freq.morning_meal ? ` (${freq.morning_meal})` : ""}`,
      );
    if (Boolean(freq.afternoon))
      parts.push(
        `Afternoon${freq.afternoon_meal ? ` (${freq.afternoon_meal})` : ""}`,
      );
    if (Boolean(freq.evening))
      parts.push(
        `Evening${freq.evening_meal ? ` (${freq.evening_meal})` : ""}`,
      );
    if (Boolean(freq.night))
      parts.push(`Night${freq.night_meal ? ` (${freq.night_meal})` : ""}`);
    if (parts.length > 0) return parts.join(", ");
  }
  return "N/A";
};

export default function DoctorDashboardPage() {
  // --- STATE MANAGEMENT ---
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [noteSuggestions, setNoteSuggestions] = useState<PrescriptionNote[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentDoctorId, setCurrentDoctorId] = useState<number | null>(null);
  const [doctorFee, setDoctorFee] = useState(0);

  // Stats for Dashboard
  const [stats, setStats] = useState({
    todayCount: 0,
    totalPending: 0,
    totalCompleted: 0,
    uniquePatients: 0,
  });

  // Chart Data
  const [chartData, setChartData] = useState<any>({ labels: [], datasets: [] });

  // Visit Modal State
  const [selectedVisit, setSelectedVisit] = useState<Appointment | null>(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [prescriptionItems, setPrescriptionItems] = useState<
    PrescriptionItem[]
  >([]);
  const [showAddNoteDialog, setShowAddNoteDialog] = useState(false);
  const [activeNotesSearchIndex, setActiveNotesSearchIndex] = useState<
    number | null
  >(null);

  // Vitals & History Modal State
  const [viewingVitals, setViewingVitals] = useState<InitialVitals | null>(
    null,
  );
  const [viewingPatientHistory, setViewingPatientHistory] = useState<
    number | null
  >(null);
  const [patientHistoryName, setPatientHistoryName] = useState<string>("");
  const [patientHistory, setPatientHistory] = useState<PatientHistoryVisit[]>(
    [],
  );
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  // --- DATA FETCHING ---
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      try {
        const storedIdToken = localStorage.getItem("idToken");
        if (!storedIdToken)
          throw new Error("Not authenticated. Please log in.");

        const decodedToken: any = jwtDecode(storedIdToken);
        const userEmail = decodedToken.email;

        const doctorRes = await fetch(`/api/doctors?email=${userEmail}`);
        if (!doctorRes.ok) throw new Error("Failed to fetch doctor details.");
        const doctorData = await doctorRes.json();

        if (doctorData && doctorData.length > 0) {
          const doctorId = doctorData[0].Doctor_id;
          setCurrentDoctorId(doctorId);
          setDoctorFee(doctorData[0].Fee);
          await fetchDashboardData(doctorId);
        } else {
          throw new Error("No doctor profile found for the logged-in user.");
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "An initialization error occurred.",
        );
      } finally {
        setIsLoading(false);
      }
    };
    initialize();
  }, []);

  const fetchDashboardData = async (doctorId: number) => {
    try {
      const [appointmentsRes, patientsRes, staffRes, vitalsRes, productsRes] =
        await Promise.all([
          fetch(`/api/appointment?doctorId=${doctorId}`),
          fetch("/api/patients"),
          fetch("/api/staffs"),
          fetch("/api/initial_vitals"),
          fetch("/api/products"),
        ]);

      if (
        !appointmentsRes.ok ||
        !patientsRes.ok ||
        !staffRes.ok ||
        !vitalsRes.ok ||
        !productsRes.ok
      ) {
        throw new Error("Failed to fetch dashboard data.");
      }

      const appointmentsData = await appointmentsRes.json();
      const patientsData = await patientsRes.json();
      const staffData = await staffRes.json();
      const vitalsData: InitialVitals[] = await vitalsRes.json();
      setProducts(await productsRes.json());

      // Enhance appointments
      const enhancedAppointments: Appointment[] = appointmentsData
        .filter((app: Appointment) => app.Status.toLowerCase() !== "attended") // Show pending primarily
        .map((app: Appointment) => {
          const patient = patientsData.find(
            (p: Patient) => p.Patient_id === app.Patient_id,
          );
          const staffMember = staffData.find(
            (s: any) => s.Staff_id === app.Doctor_id,
          );
          const appointmentVitals = vitalsData.find(
            (v) => v.Encounter_id === app.Encounter_id,
          );

          return {
            ...app,
            Patient_name: patient?.Name || "N/A",
            Doctor_name: staffMember?.Name || "N/A",
            patient_vitals: appointmentVitals,
          };
        });

      setAppointments(enhancedAppointments);

      // --- CALCULATE STATS ---
      const todayStr = new Date().toDateString();
      const todayAppts = appointmentsData.filter(
        (a: any) =>
          new Date(a.Appointment_datetime).toDateString() === todayStr,
      );
      const pending = appointmentsData.filter(
        (a: any) => a.Status.toLowerCase() === "scheduled",
      ).length;
      const completed = appointmentsData.filter(
        (a: any) => a.Status.toLowerCase() === "attended",
      ).length;
      const uniquePatients = new Set(
        appointmentsData.map((a: any) => a.Patient_id),
      ).size;

      setStats({
        todayCount: todayAppts.length,
        totalPending: pending,
        totalCompleted: completed,
        uniquePatients: uniquePatients,
      });

      // --- CHART DATA ---
      setChartData({
        labels: ["Pending", "Attended", "Cancelled"],
        datasets: [
          {
            label: "Appointments",
            data: [
              pending,
              completed,
              appointmentsData.filter(
                (a: any) => a.Status.toLowerCase() === "cancelled",
              ).length,
            ],
            backgroundColor: [
              "rgba(26, 14, 255, 1)", // Indigo for Scheduled
              "rgba(4, 232, 88, 1)", // Emerald for Completed
              "rgba(249, 22, 22, 1)", // Orange for Cancelled
            ],
            borderColor: [
              "rgba(26, 14, 255, 1)",
              "rgba(4, 232, 88, 1)",
              "rgba(249, 22, 22, 1)",
            ],
            borderWidth: 1,
          },
        ],
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unknown error occurred while fetching data.",
      );
    }
  };

  // --- HISTORY FETCHING ---
  const fetchPatientFullHistory = async (
    patientId: number,
    patientName: string,
  ) => {
    setIsHistoryLoading(true);
    setHistoryError("");
    setPatientHistory([]);
    setViewingPatientHistory(patientId);
    setPatientHistoryName(patientName);

    try {
      const [visitsRes, prescriptionsRes, itemsRes, notesRes, doctorsRes] =
        await Promise.all([
          fetch(`/api/patient_visit?patientId=${patientId}`),
          fetch(`/api/prescriptions?patientId=${patientId}`),
          fetch("/api/prescription_item"),
          fetch("/api/prescription_items_notes"),
          fetch("/api/doctors"),
        ]);

      if (!visitsRes.ok) throw new Error("Failed to fetch patient visits.");

      const visitsData = await visitsRes.json();
      const prescriptionsData = await prescriptionsRes.json();
      const itemsData = await itemsRes.json();
      const notesData = await notesRes.json();
      const doctorsData = await doctorsRes.json();

      const doctorMap = new Map(
        doctorsData.map((d: any) => [
          d.Doctor_id,
          d.Name || d.Doctor_name || "Unknown Doctor",
        ]),
      );
      const notesMap = new Map(
        notesData.map((n: any) => [n.notes_id, n.description]),
      );
      const productMap = new Map(
        products.map((p: Product) => [p.Product_id, p.Name]),
      );

      const specificPatientVisits = visitsData.filter(
        (v: any) => v.Patient_id === patientId,
      );
      const specificPatientPrescriptions = prescriptionsData.filter(
        (p: any) => p.Patient_id === patientId,
      );

      const enhancedItems: HistoryPrescriptionItem[] = itemsData.map(
        (item: any) => {
          let frequencyDetails: FrequencyDetails | undefined = undefined;
          if ("morning" in item) {
            frequencyDetails = {
              morning: Boolean(item.morning),
              morning_meal: item.morning_meal,
              afternoon: Boolean(item.afternoon),
              afternoon_meal: item.afternoon_meal,
              evening: Boolean(item.evening),
              evening_meal: item.evening_meal,
              night: Boolean(item.night),
              night_meal: item.night_meal,
            };
          } else if (item.frequency) {
            frequencyDetails = item.frequency;
          }

          return {
            ...item,
            Product_name: productMap.get(item.Product_id) || "Unknown Product",
            notes_description: item.notes_id ? notesMap.get(item.notes_id) : "",
            frequency_details: frequencyDetails,
          };
        },
      );

      const enhancedPrescriptions: HistoryPrescription[] =
        specificPatientPrescriptions.map((presc: any) => ({
          ...presc,
          items: enhancedItems.filter(
            (item) =>
              item.Prescription_id === presc.Prescription_id ||
              item.Prescription_id === presc.id,
          ),
        }));

      const finalHistory: PatientHistoryVisit[] = specificPatientVisits
        .map((visit: any) => {
          const visitPrescriptions = enhancedPrescriptions.filter(
            (p) => p.Encounter_id === visit.Encounter_id,
          );
          const reliableDoctorId =
            visit.Doctor_id ||
            (visitPrescriptions.length > 0
              ? visitPrescriptions[0].Doctor_id
              : null);
          return {
            ...visit,
            Doctor_name: doctorMap.get(reliableDoctorId) || "Unknown",
            prescriptions: visitPrescriptions,
          };
        })
        .sort(
          (a: PatientHistoryVisit, b: PatientHistoryVisit) =>
            new Date(b.Datetime).getTime() - new Date(a.Datetime).getTime(),
        );

      setPatientHistory(finalHistory);
    } catch (err) {
      console.error("History Fetch Error:", err);
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load history.",
      );
    } finally {
      setIsHistoryLoading(false);
    }
  };

  // --- FORM HANDLERS (Submit Visit, Add Note, etc.) ---
  const handleStartVisit = (appointment: Appointment) => {
    if (!appointment.Encounter_id) {
      setError(
        "This appointment has no associated encounter. Cannot start visit.",
      );
      return;
    }
    setSelectedVisit(appointment);
    setDiagnosis("");
    setNotes("");
    setPrescriptionItems([]);
  };

  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDoctorId || !selectedVisit)
      return setError("Critical information is missing.");
    setIsLoading(true);

    try {
      // 1. Update Visit
      await fetch("/api/patient_visit", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_API_KEY || "",
        },
        body: JSON.stringify({
          Encounter_id: selectedVisit.Encounter_id,
          Patient_id: selectedVisit.Patient_id,
          Doctor_id: currentDoctorId,
          Appointment_id: selectedVisit.Appointment_id,
          Datetime: new Date().toISOString(),
          Diagnosis: diagnosis,
          Notes: notes,
          Fee: doctorFee,
        }),
      });

      // 2. Prescriptions
      if (prescriptionItems.length > 0) {
        const presRes = await fetch("/api/prescriptions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": process.env.NEXT_PUBLIC_API_KEY || "",
          },
          body: JSON.stringify({
            Patient_id: selectedVisit.Patient_id,
            Doctor_id: currentDoctorId,
            Encounter_id: selectedVisit.Encounter_id,
            Presc_date_time: new Date().toISOString(),
          }),
        });
        const presData = await presRes.json();
        if (!presRes.ok) throw new Error("Failed to create prescription.");

        for (const item of prescriptionItems) {
          const freqRes = await fetch("/api/prescription_frequency", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": process.env.NEXT_PUBLIC_API_KEY || "",
            },
            body: JSON.stringify(item.frequency),
          });
          const freqData = await freqRes.json();

          await fetch("/api/prescription_item", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": process.env.NEXT_PUBLIC_API_KEY || "",
            },
            body: JSON.stringify({
              Prescription_id: presData.id,
              Product_id: item.Product_id,
              Dosage: item.Dosage,
              frequency_id: freqData.id,
              Duration: item.Duration,
              Quantity: item.Quantity,
              notes_id: item.notes_id || null,
            }),
          });
        }
      }

      // 3. Update Appointment Status
      await fetch("/api/appointment", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_API_KEY || "",
        },
        body: JSON.stringify({
          Appointment_id: selectedVisit.Appointment_id,
          Status: "Attended",
        }),
      });

      setSelectedVisit(null);
      await fetchDashboardData(currentDoctorId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit visit details.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // ... Prescription Item Helpers
  const handlePrescriptionItemChange = (
    index: number,
    field: keyof PrescriptionItem,
    value: any,
  ) => {
    const updatedItems = [...prescriptionItems];
    (updatedItems[index] as any)[field] = value;
    setPrescriptionItems(updatedItems);
  };

  const handleFrequencyChange = (
    index: number,
    time: "morning" | "afternoon" | "evening" | "night",
    value: boolean,
  ) => {
    const updatedItems = [...prescriptionItems];
    updatedItems[index].frequency[time] = value;
    if (!value)
      updatedItems[index].frequency[`${time}_meal` as FrequencyMealTime] = null;
    setPrescriptionItems(updatedItems);
  };

  const handleFrequencyMealChange = (
    index: number,
    mealTime: FrequencyMealTime,
    value: "before" | "after" | null,
  ) => {
    const updatedItems = [...prescriptionItems];
    updatedItems[index].frequency[mealTime] = value;
    setPrescriptionItems(updatedItems);
  };

  const handleAddPrescriptionItem = () => {
    setPrescriptionItems([
      ...prescriptionItems,
      {
        Product_id: 0,
        Dosage: "",
        frequency: {
          morning: false,
          morning_meal: null,
          afternoon: false,
          afternoon_meal: null,
          evening: false,
          evening_meal: null,
          night: false,
          night_meal: null,
        },
        Duration: "",
        Quantity: 1,
      },
    ]);
  };

  const handleRemovePrescriptionItem = (index: number) =>
    setPrescriptionItems(prescriptionItems.filter((_, i) => i !== index));

  const fetchNotesSuggestions = async (searchTerm: string) => {
    if (searchTerm.length < 2) {
      setNoteSuggestions([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/prescription_items_notes?search=${searchTerm}`,
      );
      if (res.ok) setNoteSuggestions(await res.json());
    } catch (err) {
      console.error(err);
    }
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
    if (
      activeNotesSearchIndex === null ||
      !prescriptionItems[activeNotesSearchIndex]?.notes_description?.trim()
    )
      return;
    const newDescription =
      prescriptionItems[activeNotesSearchIndex].notes_description!;
    try {
      const res = await fetch("/api/prescription_items_notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_API_KEY || "",
        },
        body: JSON.stringify({ description: newDescription }),
      });
      const newNote = await res.json();
      handleSelectNote(activeNotesSearchIndex, {
        notes_id: newNote.id,
        description: newDescription,
      });
      setShowAddNoteDialog(false);
    } catch (err) {
      setError("Failed to save note.");
    }
  };

  // --- CHART OPTIONS ---
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: { padding: 20, usePointStyle: true },
      },
    },
    layout: { padding: { bottom: 10 } },
  };

  if (isLoading) return <p className="p-8">Loading dashboard...</p>;
  if (error) return <p className="p-8 text-red-500">Error: {error}</p>;

  return (
    <main className="">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Doctor Dashboard</h1>
        <p className="text-gray-500">
          Overview of your schedule and patient actions.
        </p>
      </div>

      {/* Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Today's Visits</p>
            <p className="text-2xl font-bold">{stats.todayCount}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              ></path>
            </svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Pending</p>
            <p className="text-2xl font-bold">{stats.totalPending}</p>
          </div>
          <div className="bg-indigo-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-indigo-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Completed</p>
            <p className="text-2xl font-bold">{stats.totalCompleted}</p>
          </div>
          <div className="bg-emerald-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-emerald-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Patients</p>
            <p className="text-2xl font-bold">{stats.uniquePatients}</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-purple-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              ></path>
            </svg>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        {/* Quick Actions Section */}
        <div className="bg-white p-6 rounded-lg shadow h-full flex flex-col">
          <h2 className="text-xl font-bold text-gray-800 mb-6">
            Quick Actions
          </h2>

          <div className="flex flex-col gap-4 flex-1">
            {/* Patients Link */}
            <Link
              href="/doctor/patients"
              className="group border border-gray-200 p-4 rounded-lg hover:bg-purple-50 hover:border-purple-200 transition-all flex items-start gap-4"
            >
              <div className="bg-purple-100 p-3 rounded-full group-hover:bg-purple-200 transition-colors">
                <svg
                  className="w-6 h-6 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  ></path>
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 group-hover:text-purple-700">
                  My Patients
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  Search patient records and history.
                </p>
              </div>
            </Link>

            {/* Attended Patients Link */}
            <Link
              href="/doctor/attended-patients"
              className="group border border-gray-200 p-4 rounded-lg hover:bg-teal-50 hover:border-teal-200 transition-all flex items-start gap-4"
            >
              <div className="bg-teal-100 p-3 rounded-full group-hover:bg-teal-200 transition-colors">
                <svg
                  className="w-6 h-6 text-teal-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                  ></path>
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 group-hover:text-teal-700">
                  Consultation History
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  Review your attended patients and notes.
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Chart Section */}
        <div className="bg-white p-6 rounded-lg shadow h-full flex flex-col">
          <h2 className="text-xl font-bold text-gray-800 mb-4 text-center">
            Status Overview
          </h2>
          <div className="flex-1 relative min-h-[300px]">
            {chartData.datasets.length > 0 &&
            chartData.datasets[0].data.some((d: any) => d > 0) ? (
              <Doughnut data={chartData} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No data to display.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- MODALS (Logic kept same, containers styled) --- */}

      {/* 1. Start Visit Modal */}
      <Transition appear show={!!selectedVisit} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50"
          onClose={() => setSelectedVisit(null)}
        >
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-4xl transform rounded-2xl bg-white p-6 shadow-xl transition-all">
                  <Dialog.Title
                    as="h3"
                    className="text-xl font-bold leading-6 text-gray-900 flex justify-between"
                  >
                    <span>Consultation: {selectedVisit?.Patient_name}</span>
                    <span className="text-sm font-normal text-gray-500 mt-1">
                      ID: {selectedVisit?.Encounter_id}
                    </span>
                  </Dialog.Title>
                  <form onSubmit={handleVisitSubmit} className="mt-6 space-y-6">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Diagnosis
                        </label>
                        <textarea
                          value={diagnosis}
                          onChange={(e) => setDiagnosis(e.target.value)}
                          rows={2}
                          className="w-full p-2 border rounded-md focus:ring-blue-500 focus:border-blue-500"
                          required
                          placeholder="Enter primary diagnosis..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Clinical Notes
                        </label>
                        <textarea
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          rows={3}
                          className="w-full p-2 border rounded-md focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Observations, advice, etc..."
                        />
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="text-lg font-semibold text-gray-800 mb-3">
                        Prescription
                      </h4>
                      <div className="space-y-3">
                        {prescriptionItems.map((item, index) => (
                          <div
                            key={index}
                            className="p-4 border rounded-lg bg-gray-50 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start"
                          >
                            <div className="sm:col-span-3">
                              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                                Product
                              </label>
                              <select
                                value={item.Product_id}
                                onChange={(e) =>
                                  handlePrescriptionItemChange(
                                    index,
                                    "Product_id",
                                    parseInt(e.target.value),
                                  )
                                }
                                className="w-full p-2 border rounded text-sm"
                              >
                                <option value={0}>Select...</option>
                                {products.map((p) => (
                                  <option
                                    key={p.Product_id}
                                    value={p.Product_id}
                                  >
                                    {p.Name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                                Dosage
                              </label>
                              <input
                                type="text"
                                value={item.Dosage}
                                onChange={(e) =>
                                  handlePrescriptionItemChange(
                                    index,
                                    "Dosage",
                                    e.target.value,
                                  )
                                }
                                className="w-full p-2 border rounded text-sm"
                                placeholder="e.g. 500mg"
                              />
                            </div>
                            <div className="sm:col-span-5">
                              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                                Frequency
                              </label>
                              <div className="grid grid-cols-4 gap-1">
                                {[
                                  "morning",
                                  "afternoon",
                                  "evening",
                                  "night",
                                ].map((time) => (
                                  <div
                                    key={time}
                                    className="flex flex-col items-center bg-white p-1 border rounded"
                                  >
                                    <label className="flex items-center gap-1 text-xs capitalize">
                                      <input
                                        type="checkbox"
                                        checked={(item.frequency as any)[time]}
                                        onChange={(e) =>
                                          handleFrequencyChange(
                                            index,
                                            time as any,
                                            e.target.checked,
                                          )
                                        }
                                        className="rounded text-blue-600"
                                      />
                                      {time.slice(0, 3)}
                                    </label>
                                    {(item.frequency as any)[time] && (
                                      <div className="flex gap-1 mt-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleFrequencyMealChange(
                                              index,
                                              `${time}_meal` as any,
                                              "before",
                                            )
                                          }
                                          className={`text-[10px] px-1 rounded ${item.frequency[`${time}_meal` as keyof FrequencyDetails] === "before" ? "bg-blue-100 text-blue-700" : "bg-gray-100"}`}
                                        >
                                          B
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleFrequencyMealChange(
                                              index,
                                              `${time}_meal` as any,
                                              "after",
                                            )
                                          }
                                          className={`text-[10px] px-1 rounded ${item.frequency[`${time}_meal` as keyof FrequencyDetails] === "after" ? "bg-blue-100 text-blue-700" : "bg-gray-100"}`}
                                        >
                                          A
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="sm:col-span-2 text-right">
                              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                                &nbsp;
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemovePrescriptionItem(index)
                                }
                                className="text-red-600 hover:bg-red-50 px-2 py-2 rounded text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            {/* Note Search Row */}
                            <div className="sm:col-span-12 relative">
                              <input
                                type="text"
                                value={item.notes_description || ""}
                                onFocus={() => setActiveNotesSearchIndex(index)}
                                onChange={(e) => {
                                  handlePrescriptionItemChange(
                                    index,
                                    "notes_description",
                                    e.target.value,
                                  );
                                  fetchNotesSuggestions(e.target.value);
                                }}
                                placeholder="Add note for this medicine (e.g. 'Take with water')"
                                className="w-full p-2 border-b bg-transparent text-sm focus:outline-none focus:border-blue-500"
                              />
                              {activeNotesSearchIndex === index &&
                                noteSuggestions.length > 0 && (
                                  <ul className="absolute z-10 w-full bg-white border rounded shadow-lg mt-1 max-h-32 overflow-y-auto">
                                    {noteSuggestions.map((note) => (
                                      <li
                                        key={note.notes_id}
                                        className="p-2 hover:bg-gray-100 cursor-pointer text-sm"
                                        onClick={() =>
                                          handleSelectNote(index, note)
                                        }
                                      >
                                        {note.description}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              {activeNotesSearchIndex === index &&
                                item.notes_description &&
                                noteSuggestions.every(
                                  (s) =>
                                    s.description !== item.notes_description,
                                ) && (
                                  <button
                                    type="button"
                                    onClick={() => setShowAddNoteDialog(true)}
                                    className="absolute right-0 top-2 text-xs text-blue-600 font-semibold"
                                  >
                                    Save New Note
                                  </button>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleAddPrescriptionItem}
                        className="mt-3 flex items-center gap-2 text-green-700 font-medium hover:bg-green-50 px-3 py-2 rounded transition-colors text-sm"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M12 4v16m8-8H4"
                          ></path>
                        </svg>{" "}
                        Add Medication
                      </button>
                    </div>

                    <div className="flex justify-end gap-3 border-t pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedVisit(null)}
                        className="px-4 py-2 border rounded-md hover:bg-gray-50 text-gray-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 shadow-sm"
                      >
                        Complete Visit
                      </button>
                    </div>
                  </form>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* 2. History Modal (Same Logic, Clean Style) */}
      <Transition appear show={!!viewingPatientHistory} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50"
          onClose={() => setViewingPatientHistory(null)}
        >
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-5xl transform rounded-2xl bg-white p-6 shadow-xl transition-all">
                  <Dialog.Title
                    as="h3"
                    className="text-xl font-bold text-gray-900 mb-4"
                  >
                    Medical History: {patientHistoryName}
                  </Dialog.Title>
                  <div className="mt-4 space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                    {isHistoryLoading ? (
                      <div className="text-center py-10">Loading...</div>
                    ) : historyError ? (
                      <p className="text-red-500">{historyError}</p>
                    ) : patientHistory.length > 0 ? (
                      patientHistory.map((visit, index) => (
                        <div
                          key={visit.Encounter_id || index}
                          className="border rounded-lg overflow-hidden"
                        >
                          <div className="bg-gray-50 px-4 py-3 border-b flex justify-between items-center">
                            <span className="font-semibold text-gray-800">
                              {new Date(visit.Datetime).toLocaleDateString()} -{" "}
                              {visit.Doctor_name}
                            </span>
                            <span className="text-xs text-gray-500">
                              ID: {visit.Encounter_id}
                            </span>
                          </div>
                          <div className="p-4 space-y-3">
                            <div>
                              <span className="font-medium text-gray-700">
                                Diagnosis:
                              </span>{" "}
                              <span className="text-gray-600">
                                {visit.Diagnosis || "None"}
                              </span>
                            </div>
                            <div>
                              <span className="font-medium text-gray-700">
                                Notes:
                              </span>{" "}
                              <span className="text-gray-600">
                                {visit.Notes || "-"}
                              </span>
                            </div>
                            {visit.prescriptions?.some(
                              (p) => p.items?.length,
                            ) && (
                              <div className="mt-2">
                                <div className="text-xs font-semibold text-gray-500 uppercase mb-1">
                                  Prescriptions
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="min-w-full text-xs text-left">
                                    <thead className="bg-blue-50">
                                      <tr>
                                        <th className="p-2">Product</th>
                                        <th className="p-2">Dosage</th>
                                        <th className="p-2">Freq</th>
                                        <th className="p-2">Dur</th>
                                        <th className="p-2">Note</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {visit.prescriptions
                                        .flatMap((p) => p.items || [])
                                        .map((item, i) => (
                                          <tr
                                            key={i}
                                            className="border-b last:border-0"
                                          >
                                            <td className="p-2 font-medium">
                                              {item.Product_name}
                                            </td>
                                            <td className="p-2">
                                              {item.Dosage}
                                            </td>
                                            <td className="p-2">
                                              {formatFrequencyForDisplay(item)}
                                            </td>
                                            <td className="p-2">
                                              {item.Duration}
                                            </td>
                                            <td className="p-2 text-gray-500">
                                              {item.notes_description}
                                            </td>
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
                      <p className="text-center text-gray-500">
                        No history found.
                      </p>
                    )}
                  </div>
                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => setViewingPatientHistory(null)}
                      className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200"
                    >
                      Close
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* 3. Vitals Modal */}
      <Transition appear show={!!viewingVitals} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50"
          onClose={() => setViewingVitals(null)}
        >
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-md transform rounded-2xl bg-white p-6 shadow-xl">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">
                    Recorded Vitals
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-blue-600 font-bold">BP</p>
                      <p className="text-xl font-semibold">
                        {viewingVitals?.BP || "--"}{" "}
                        <span className="text-xs font-normal">mmHg</span>
                      </p>
                    </div>
                    <div className="bg-red-50 p-3 rounded-lg">
                      <p className="text-xs text-red-600 font-bold">
                        Heart Rate
                      </p>
                      <p className="text-xl font-semibold">
                        {viewingVitals?.Heart_rate || "--"}{" "}
                        <span className="text-xs font-normal">bpm</span>
                      </p>
                    </div>
                    <div className="bg-orange-50 p-3 rounded-lg">
                      <p className="text-xs text-orange-600 font-bold">Temp</p>
                      <p className="text-xl font-semibold">
                        {viewingVitals?.Temp || "--"}{" "}
                        <span className="text-xs font-normal">°F</span>
                      </p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <p className="text-xs text-green-600 font-bold">Weight</p>
                      <p className="text-xl font-semibold">
                        {viewingVitals?.Weight || "--"}{" "}
                        <span className="text-xs font-normal">kg</span>
                      </p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-lg col-span-2 flex justify-between items-center">
                      <div>
                        <p className="text-xs text-purple-600 font-bold">
                          Height
                        </p>
                        <p className="text-xl font-semibold">
                          {viewingVitals?.Height || "--"}{" "}
                          <span className="text-xs font-normal">cm</span>
                        </p>
                      </div>
                      {viewingVitals?.Weight && viewingVitals?.Height && (
                        <div>
                          <p className="text-xs text-gray-500 font-bold">BMI</p>
                          <p className="text-xl font-bold">
                            {(
                              Number(viewingVitals.Weight) /
                              (Number(viewingVitals.Height) / 100) ** 2
                            ).toFixed(1)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-6 text-right">
                    <button
                      onClick={() => setViewingVitals(null)}
                      className="text-sm text-gray-600 hover:text-gray-900 underline"
                    >
                      Close
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* 4. Add Note Dialog */}
      <Transition appear show={showAddNoteDialog} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-[60]"
          onClose={() => setShowAddNoteDialog(false)}
        >
          <Transition.Child
            as={Fragment}
            enter="ease-out"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/30" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Dialog.Panel className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
                <h3 className="text-lg font-medium text-gray-900">
                  Save Note?
                </h3>
                <p className="text-sm text-gray-500 mt-2">
                  Save "
                  {
                    prescriptionItems[activeNotesSearchIndex!]
                      ?.notes_description
                  }
                  " for future use?
                </p>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    onClick={() => setShowAddNoteDialog(false)}
                    className="px-3 py-1.5 bg-gray-100 rounded text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddNewNote}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm"
                  >
                    Save
                  </button>
                </div>
              </Dialog.Panel>
            </div>
          </div>
        </Dialog>
      </Transition>
    </main>
  );
}
