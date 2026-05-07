'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FaArrowLeft, FaPlus, FaTimes, FaTrash } from 'react-icons/fa';

interface VendorProduct {
  Vendor_product_id: number;
  Vendor_id: number;
  Product_Name: string;
  Form: string;
  Strength: string;
  Price: number;
  Manufacturer: string;
  Stock: number;
  // Batch_Number removed
  Description: string;
}

export default function VendorProductsPage() {
  const params = useParams();
  const router = useRouter();
  const vendorId = params.id; // Get ID from URL

  const [products, setProducts] = useState<VendorProduct[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Removed Batch_Number from initial state
  const [formData, setFormData] = useState({
    Product_Name: '', Form: '', Strength: '', Price: '', Manufacturer: '', Stock: '', Description: ''
  });

  // Fetch Products for this Vendor
  const fetchProducts = async () => {
    const res = await fetch(`/api/vendor_products?vendor_id=${vendorId}`, {
      headers: { 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' }
    });
    if (res.ok) {
      const data = await res.json();
      setProducts(data);
    }
  };

  useEffect(() => {
    if (vendorId) fetchProducts();
  }, [vendorId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, Vendor_id: vendorId }; // Attach Vendor ID

    const res = await fetch('/api/vendor_products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      fetchProducts();
      setIsModalOpen(false);
      // Reset form without Batch_Number
      setFormData({ Product_Name: '', Form: '', Strength: '', Price: '', Manufacturer: '', Stock: '', Description: '' });
    } else {
      alert("Failed to add product");
    }
  };

  const handleDelete = async (id: number) => {
    if(!confirm("Delete this product?")) return;
    await fetch(`/api/vendor_products?id=${id}`, {
      method: 'DELETE',
      headers: { 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' }
    });
    fetchProducts();
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <button onClick={() => router.back()} className="mr-4 text-gray-500 hover:text-gray-800">
            <FaArrowLeft />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Vendor Products</h1>
            <p className="text-gray-500 text-sm">Managing products for Vendor #{vendorId}</p>
          </div>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          <FaPlus className="mr-2" /> Add Product
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-xs text-gray-500 uppercase">
              <th className="py-3 px-4">Product Name</th>
              <th className="py-3 px-4">Form</th>
              <th className="py-3 px-4">Strength</th>
              <th className="py-3 px-4">Manufacturer</th>
              {/* Batch Column Removed */}
              <th className="py-3 px-4">Stock</th>
              <th className="py-3 px-4">Price</th>
              <th className="py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 text-sm">
            {products.length > 0 ? products.map((p) => (
              <tr key={p.Vendor_product_id} className="hover:bg-gray-50">
                <td className="py-3 px-4 font-medium">{p.Product_Name}</td>
                <td className="py-3 px-4">{p.Form}</td>
                <td className="py-3 px-4">{p.Strength}</td>
                <td className="py-3 px-4">{p.Manufacturer}</td>
                {/* Batch Data Cell Removed */}
                <td className="py-3 px-4 font-bold">{p.Stock}</td>
                <td className="py-3 px-4">₹{p.Price}</td>
                <td className="py-3 px-4">
                  <button onClick={() => handleDelete(p.Vendor_product_id)} className="text-red-500 hover:text-red-700"><FaTrash /></button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No products found for this vendor.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b flex justify-between">
              <h3 className="font-bold">Add Vendor Product</h3>
              <button onClick={() => setIsModalOpen(false)}><FaTimes /></button>
            </div>
            <form onSubmit={handleAddProduct} className="p-6 grid grid-cols-2 gap-4">
              <input name="Product_Name" placeholder="Product Name" onChange={handleInputChange} className="border p-2 rounded col-span-2" required />
              <input name="Form" placeholder="Form (e.g. Tablet)" onChange={handleInputChange} className="border p-2 rounded" />
              <input name="Strength" placeholder="Strength (e.g. 500mg)" onChange={handleInputChange} className="border p-2 rounded" />
              <input name="Manufacturer" placeholder="Manufacturer" onChange={handleInputChange} className="border p-2 rounded" />
              {/* Batch Number Input Removed */}
              <input name="Stock" type="number" placeholder="Stock Qty" onChange={handleInputChange} className="border p-2 rounded" required />
              <input name="Price" type="number" placeholder="Price" onChange={handleInputChange} className="border p-2 rounded" required />
              <textarea name="Description" placeholder="Description" onChange={handleInputChange} className="border p-2 rounded col-span-2 h-20" />
              
              <div className="col-span-2 flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}