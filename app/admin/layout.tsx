import Sidebar from '@/app/components/admin/sidebar';

export default function AdminLayout({
  children, // will be a page or nested layout
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="w-full">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto ml-64"> {/* Adjusted pt-12 to reduce space below header */}
        {/* The content from your page.tsx file will be rendered here */}
        {children}
      </main>
    </div>
  );
}
