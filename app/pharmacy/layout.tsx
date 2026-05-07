// app/pharmacy/layout.tsx
import PharmacySidebar from '../components/pharmacy/sidebar'; // Adjust path if needed

export default function PharmacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar is fixed on the left */}
      <PharmacySidebar />

      {/* Main Content Area - pushed over by 64 (width of sidebar) */}
      <main className="flex-1 ml-64 p-8">
        {children}
      </main>
    </div>
  );
}