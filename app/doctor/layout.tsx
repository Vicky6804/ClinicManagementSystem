import DoctorSidebar from '../components/doctor/sidebar';

export default function DoctorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="w-full">
      <DoctorSidebar />

      <div className="flex-1 flex flex-col overflow-hidden ml-64">
        {/* Added ml-64 to push content */}
        
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-6">
          {/* Adjusted pt-12 to reduce space below header */}
          
          {children}
        </main>
      </div>
    </div>
  );
}
