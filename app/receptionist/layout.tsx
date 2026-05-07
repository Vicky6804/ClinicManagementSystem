import ReceptionistSidebar from '../components/receptionist/sidebar';

export default function ReceptionistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="w-full ">
      <ReceptionistSidebar />
      <main className="flex-1 p-8 overflow-y-auto ml-64"> {/* Adjusted pt-12 to reduce space below header */}
        {children}
      </main>
    </div>
  );
}
