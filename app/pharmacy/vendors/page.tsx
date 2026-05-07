'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaSearch, FaPlus, FaTimes, FaSpinner, FaEye, FaEdit, FaTrash } from 'react-icons/fa';

interface Vendor {
  Vendor_id: number;
  Name: string;
  Contact_person: string;
  Phone: string;
  Email: string;
}

export default function VendorsPage() {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [formData, setFormData] = useState({ name: '', contactPerson: '', mobileNumber: '', emailId: '' });

  const fetchVendors = async () => {
    try {
      const res = await fetch('/api/vendors', { headers: { 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' } });
      if (res.ok) {
        const data = await res.json();
        setVendors(Array.isArray(data) ? data : data.data || []);
      }
    } catch (error) { console.error(error); }
  };

  useEffect(() => { fetchVendors(); }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // ... (Your existing Add Vendor Logic here) ...
    // For brevity, assuming your previous add logic works
     const payload = { Name: formData.name, Contact_person: formData.contactPerson, Phone: formData.mobileNumber, Email: formData.emailId };
     await fetch('/api/vendors', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
        body: JSON.stringify(payload)
     });
    await fetchVendors();
    setIsModalOpen(false);
    setIsLoading(false);
    setFormData({ name: '', contactPerson: '', mobileNumber: '', emailId: '' });
  };

  const handleDeleteVendor = async (id: number) => {
    if(!confirm("Are you sure? This will delete the vendor and all their products.")) return;
    await fetch(`/api/vendors?id=${id}`, { method: 'DELETE', headers: { 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' } });
    fetchVendors();
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 min-h-[600px] p-6 relative">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-xl font-bold text-gray-900">Manage Vendors</h1>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
          <FaPlus className="mr-2" /> Add New Vendor
        </button>
      </div>

      <table className="min-w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Vendor Name</th>
            <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Contact Person</th>
            <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Phone</th>
            <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Products</th>
            <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 text-sm text-gray-700">
          {vendors.map((vendor) => (
            <tr key={vendor.Vendor_id} className="hover:bg-gray-50">
              <td className="py-4 px-4 font-medium">{vendor.Name}</td>
              <td className="py-4 px-4">{vendor.Contact_person}</td>
              <td className="py-4 px-4">{vendor.Phone}</td>
              <td className="py-4 px-4">
                <button 
                  onClick={() => router.push(`/pharmacy/vendors/${vendor.Vendor_id}`)}
                  className="flex items-center text-blue-600 bg-blue-50 px-3 py-1 rounded hover:bg-blue-100 transition"
                >
                  <FaEye className="mr-2" /> View Products
                </button>
              </td>
              <td className="py-4 px-4 text-right">
                <button className="text-gray-500 hover:text-blue-600 mx-2"><FaEdit /></button>
                <button onClick={() => handleDeleteVendor(vendor.Vendor_id)} className="text-gray-500 hover:text-red-600 ml-2"><FaTrash /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
       {/* Modal Code (Same as previous step) */}
       {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
           {/* ... Your Existing Modal Form ... */}
           {/* Just keeping layout structure to save space, paste your existing modal here */}
           <div className="bg-white p-6 rounded shadow-lg w-96">
              <h2 className="text-lg font-bold mb-4">Add Vendor</h2>
              <form onSubmit={handleAddVendor} className="space-y-3">
                 <input name="name" placeholder="Name" onChange={handleInputChange} className="w-full border p-2" required />
                 <input name="contactPerson" placeholder="Contact" onChange={handleInputChange} className="w-full border p-2" required />
                 <input name="mobileNumber" placeholder="Phone" onChange={handleInputChange} className="w-full border p-2" required />
                 <input name="emailId" placeholder="Email" onChange={handleInputChange} className="w-full border p-2" required />
                 <div className="flex justify-end mt-4">
                    <button type="button" onClick={()=>setIsModalOpen(false)} className="mr-2 px-4 py-2 text-gray-600">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Save</button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}