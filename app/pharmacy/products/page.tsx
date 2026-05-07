'use client';

import { useState, useEffect } from 'react';
import { FaSearch, FaExclamationCircle } from 'react-icons/fa';

interface Product {
  Product_Name: string;
  Manufacturer: string;
  Form: string;
  Strength: string;
  Price: number;
  Stock: number;
  Batch?: string;
  Expiry?: string;
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Fetch Products from Database
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        // UPDATE: Added '?type=inventory' so the API knows to send Batch/Stock data
        const res = await fetch('/api/products?type=inventory');
        
        if (res.ok) {
          const data = await res.json();
          // Ensure data is an array before setting it to avoid crashes
          if (Array.isArray(data)) {
            setProducts(data);
          } else {
            console.error("API returned non-array data:", data);
            setProducts([]);
          }
        }
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Safe Filter Logic
  const filteredProducts = products.filter(p => {
    if (!p) return false;
    const term = (searchTerm || '').toLowerCase();
    
    // Using Product_Name because the API returns it as 'Product_Name' in inventory mode
    const name = (p.Product_Name || '').toLowerCase();
    const mfr = (p.Manufacturer || '').toLowerCase();
    const batch = (p.Batch || '').toLowerCase();

    return name.includes(term) || mfr.includes(term) || batch.includes(term);
  });

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 min-h-[600px] p-6">
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900">Pharmacy Inventory</h1>
        <p className="text-gray-500 text-sm mt-1">
          Stock loaded from completed Purchase Orders
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative w-full max-w-sm">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <FaSearch className="text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="Search by Name, Mfr, or Batch..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Table Section */}
      <div className="overflow-x-auto">
        <table className="min-w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Product Name</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Manufacturer</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Form / Strength</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Batch</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Expiry</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Stock</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200 text-sm text-gray-700">
            {isLoading ? (
              <tr><td colSpan={6} className="py-8 text-center text-gray-500">Loading Inventory...</td></tr>
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product, index) => (
                <tr key={index} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-4 font-medium text-gray-900">{product.Product_Name || 'Unknown'}</td>
                  <td className="py-4 px-4">{product.Manufacturer || '-'}</td>
                  <td className="py-4 px-4">
                    {product.Form || ''} {product.Strength && `- ${product.Strength}`}
                  </td>
                  <td className="py-4 px-4 text-blue-600 font-mono text-xs">{product.Batch || 'N/A'}</td>
                  <td className="py-4 px-4 text-gray-500 text-xs">
                    {product.Expiry ? new Date(product.Expiry).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="py-4 px-4 font-bold text-green-600">
                    {product.Stock}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-12 text-center text-gray-400">
                   <div className="flex flex-col items-center justify-center">
                     <FaExclamationCircle className="text-3xl mb-2 text-gray-300" />
                     <p>No products found in inventory.</p>
                     <p className="text-xs mt-1">Complete a Purchase Order to add stock.</p>
                   </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}