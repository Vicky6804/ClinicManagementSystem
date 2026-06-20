"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartData,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";

// Register the necessary components for Chart.js
ChartJS.register(ArcElement, Tooltip, Legend);

export default function ReceptionistDashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [dashboardStats, setDashboardStats] = useState({
    totalPatients: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    doctorsOnDuty: 0,
  });

  // State for the donut chart data
  const [chartData, setChartData] = useState<
    ChartData<"doughnut", number[], string>
  >({
    labels: [],
    datasets: [],
  });

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setIsLoading(true);
      const [patientsRes, appointmentsRes, doctorsRes] = await Promise.all([
        fetch("/api/patients"),
        fetch("/api/appointment"),
        fetch("/api/doctors"),
      ]);

      if (!patientsRes.ok) throw new Error("Failed to fetch patients");
      if (!appointmentsRes.ok) throw new Error("Failed to fetch appointments");
      if (!doctorsRes.ok) throw new Error("Failed to fetch doctors");

      const patientsData = await patientsRes.json();
      const appointmentsData = await appointmentsRes.json();
      const doctorsData = await doctorsRes.json();

      // --- Process Stats for Cards ---
      const totalPatients = patientsData.length;
      const totalAppointments = appointmentsData.length;
      const pendingAppointments = appointmentsData.filter(
        (app: any) => app.Status.toLowerCase() === "scheduled",
      ).length;
      const doctorsOnDuty = doctorsData.length;

      setDashboardStats({
        totalPatients,
        totalAppointments,
        pendingAppointments,
        doctorsOnDuty,
      });

      // --- Process Data for Donut Chart ---
      const completedAppointments = appointmentsData.filter(
        (app: any) =>
          app.Status.toLowerCase() === "completed" ||
          app.Status.toLowerCase() === "attended",
      ).length;
      const cancelledAppointments = appointmentsData.filter(
        (app: any) => app.Status.toLowerCase() === "cancelled",
      ).length;

      setChartData({
        labels: ["Scheduled", "Completed", "Cancelled"],
        datasets: [
          {
            label: "Appointments",
            data: [
              pendingAppointments,
              completedAppointments,
              cancelledAppointments,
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
        err instanceof Error ? err.message : "An unknown error occurred",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // --- UPDATED CHART OPTIONS ---
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          // This padding (default is 10) controls the space between the
          // legend rows and effectively pushes the legend away from the chart.
          padding: 30,
          usePointStyle: true, // Optional: Makes the legend icons circles instead of boxes
        },
      },
      title: {
        display: false,
      },
    },
    // Optional: Add padding to the layout itself to ensure nothing touches the edges
    layout: {
      padding: {
        bottom: 10,
      },
    },
  };

  if (isLoading) return <p className="p-8">Loading dashboard...</p>;
  if (error) return <p className="p-8 text-red-500">Error: {error}</p>;

  return (
    <main className="">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Receptionist Dashboard
        </h1>
        <p className="text-gray-500">
          Overview of key metrics and actions for the clinic.
        </p>
      </div>

      {/* Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Patients</p>
            <p className="text-2xl font-bold">{dashboardStats.totalPatients}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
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
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Appointments</p>
            <p className="text-2xl font-bold">
              {dashboardStats.totalAppointments}
            </p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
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
            <p className="text-gray-500 text-sm">Pending Appointments</p>
            <p className="text-2xl font-bold">
              {dashboardStats.pendingAppointments}
            </p>
          </div>
          <div className="bg-yellow-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-yellow-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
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
            <p className="text-gray-500 text-sm">Doctors On Duty</p>
            <p className="text-2xl font-bold">{dashboardStats.doctorsOnDuty}</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <svg
              className="w-6 h-6 text-purple-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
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
            {/* Manage Patients Link */}
            <Link
              href="/receptionist/patients"
              className="group border border-gray-200 p-4 rounded-lg hover:bg-blue-50 hover:border-blue-200 transition-all flex items-start gap-4"
            >
              <div className="bg-blue-100 p-3 rounded-full group-hover:bg-blue-200 transition-colors">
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
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  ></path>
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 group-hover:text-blue-700">
                  Manage Patients
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  View, add, or edit patient records.
                </p>
              </div>
            </Link>

            {/* Manage Appointments Link */}
            <Link
              href="/receptionist/appointments"
              className="group border border-gray-200 p-4 rounded-lg hover:bg-green-50 hover:border-green-200 transition-all flex items-start gap-4"
            >
              <div className="bg-green-100 p-3 rounded-full group-hover:bg-green-200 transition-colors">
                <svg
                  className="w-6 h-6 text-green-600"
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
              <div>
                <h3 className="font-bold text-gray-800 group-hover:text-green-700">
                  Manage Appointments
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  Book new appointments and view schedule.
                </p>
              </div>
            </Link>

            {/* Manage Vitals Link */}
            <Link
              href="/receptionist/add-vitals"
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
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  ></path>
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 group-hover:text-teal-700">
                  Manage Vitals
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  Record and view patient vital signs.
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Chart Section */}
        <div className="bg-white p-6 rounded-lg shadow h-full flex flex-col">
          <h2 className="text-xl font-bold text-gray-800 mb-4 text-center">
            Appointment Status Overview
          </h2>
          <div className="flex-1 relative min-h-[300px]">
            {chartData.datasets.length > 0 &&
            chartData.datasets[0].data.some((d) => d > 0) ? (
              <Doughnut data={chartData} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No appointment data to display.
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
