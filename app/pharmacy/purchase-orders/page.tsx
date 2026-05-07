'use client';

import { useState, useEffect } from 'react';
import { FaBoxOpen, FaTruck, FaCheckCircle, FaSpinner, FaClipboardCheck, FaTimes } from 'react-icons/fa';

interface PurchaseOrder {
  Po_id: number;
  Order_date: string;
  Expected_delivery: string;
  Status: string; 
  Vendor_Name: string;
  Product_Name: string; // This comes from the Vendor Product Name via API
  Quantity_ordered: number;
}

interface VendorOption {
  Vendor_id: number;
  Vendor_product_id: number; // Added this critical field
  Name: string;
  Price: number;
  Manufacturer: string;
  Form: string;
  Strength: string;
}

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [productNames, setProductNames] = useState<{ Product_Name: string }[]>([]);
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  
  // Form States
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<VendorOption | null>(null);
  const [expectedDate, setExpectedDate] = useState('');
  const [quantity, setQuantity] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Modal States
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);
  const [currentLoadPo, setCurrentLoadPo] = useState<PurchaseOrder | null>(null);
  const [batchData, setBatchData] = useState({ batchNum: '', expDate: '' });

  useEffect(() => {
    fetchOrders();
    fetchProductNames();
  }, []);

  const fetchOrders = async () => {
    const res = await fetch('/api/purchase_orders');
    if (res.ok) setOrders(await res.json());
  };

  const fetchProductNames = async () => {
    const res = await fetch('/api/vendor_products/names');
    if (res.ok) setProductNames(await res.json());
  };

  const handleProductChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const prodName = e.target.value;
    setSelectedProduct(prodName);
    setSelectedVendor(null);
    setVendors([]);

    if (prodName) {
      const res = await fetch(`/api/vendors/by-product?name=${encodeURIComponent(prodName)}`);
      if (res.ok) setVendors(await res.json());
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // CRITICAL FIX: Check for Vendor_product_id
    if (!selectedVendor || !selectedVendor.Vendor_product_id || !expectedDate || quantity <= 0) {
        alert("Please select a vendor and fill all fields.");
        return;
    }
    
    setIsLoading(true);
    
    // CRITICAL FIX: Send the payload expected by the new Backend
    const payload = {
      Vendor_product_id: selectedVendor.Vendor_product_id,
      Quantity: quantity,
      Expected_delivery: expectedDate
    };

    const res = await fetch('/api/purchase_orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      fetchOrders();
      setSelectedProduct('');
      setSelectedVendor(null);
      setQuantity(0);
      setExpectedDate('');
    } else {
        const err = await res.json();
        alert("Failed: " + err.message);
    }
    setIsLoading(false);
  };

  // Actions (Deliver / Load)
  const handleDeliver = async (poId: number) => {
    const res = await fetch('/api/purchase_orders/status', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
      body: JSON.stringify({ Po_id: poId, Status: 'delivered' })
    });
    if (res.ok) fetchOrders();
    else alert("Failed to deliver order.");
  };

  const openLoadModal = (order: PurchaseOrder) => {
    setCurrentLoadPo(order);
    setBatchData({ batchNum: '', expDate: '' });
    setIsLoadModalOpen(true);
  };

  const handleConfirmLoad = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!currentLoadPo) return;
    const res = await fetch('/api/purchase_orders/load', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.NEXT_PUBLIC_API_KEY || '' },
      body: JSON.stringify({ 
        Po_id: currentLoadPo.Po_id,
        Batch_num: batchData.batchNum,
        Exp_date: batchData.expDate
      })
    });
    if (res.ok) {
      setIsLoadModalOpen(false);
      setCurrentLoadPo(null);
      fetchOrders();
    } else {
      alert("Failed to load stock.");
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen p-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
        <h2 className="text-xl font-bold text-blue-700 flex items-center mb-6">
          <FaTruck className="mr-2" /> Create New Purchase Order
        </h2>

        <form onSubmit={handleCreateOrder} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">1. Select Product</label>
              <select 
                className="w-full border p-2 rounded-md bg-gray-50"
                value={selectedProduct} onChange={handleProductChange} required
              >
                <option value="">-- Select product --</option>
                {productNames.map((p, idx) => (
                  <option key={idx} value={p.Product_Name}>{p.Product_Name}</option>
                ))}
              </select>
            </div>
            {selectedProduct && (
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">2. Select Vendor</label>
                <select 
                  className="w-full border p-2 rounded-md bg-gray-50"
                  onChange={(e) => {
                    // Find the full vendor object to get Vendor_product_id
                    const v = vendors.find(vend => vend.Vendor_id === parseInt(e.target.value));
                    setSelectedVendor(v || null);
                  }} required
                >
                  <option value="">-- Choose Vendor --</option>
                  {vendors.map((v) => (
                    <option key={v.Vendor_id} value={v.Vendor_id}>{v.Name} (₹{v.Price})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {selectedProduct && (
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">3. Quantity</label>
                  <input type="number" className="w-full border p-2 rounded-md"
                    value={quantity} onChange={(e) => setQuantity(parseInt(e.target.value))} min="1" required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">4. Expected Delivery</label>
                  <input type="date" className="w-full border p-2 rounded-md"
                    value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} required />
                </div>
             </div>
          )}

          <div className="flex justify-end pt-4">
             <button type="submit" disabled={isLoading} className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 flex items-center">
               {isLoading ? <FaSpinner className="animate-spin mr-2" /> : "Confirm Order"}
             </button>
          </div>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center"><FaBoxOpen className="mr-2" /> Order Status & Stock Entry</h3>
        <table className="min-w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-200 text-xs text-gray-500 uppercase">
              <th className="py-3 px-4">PO ID</th>
              {/* Added Separate Product Name Column */}
              <th className="py-3 px-4">Product Name</th>
              <th className="py-3 px-4">Quantity</th>
              <th className="py-3 px-4">Vendor</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 text-sm">
            {orders.map((order) => (
              <tr key={order.Po_id} className="hover:bg-gray-50">
                <td className="py-3 px-4 font-bold text-blue-600">#{order.Po_id}</td>
                {/* New Product Name Column */}
                <td className="py-3 px-4 font-medium text-gray-900">{order.Product_Name}</td>
                {/* Quantity Column */}
                <td className="py-3 px-4">{order.Quantity_ordered}</td>
                <td className="py-3 px-4">{order.Vendor_Name}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold 
                    ${order.Status === 'received' || order.Status === 'true' ? 'bg-green-100 text-green-800' : 
                      order.Status === 'delivered' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {order.Status === 'true' ? 'Received' : order.Status.charAt(0).toUpperCase() + order.Status.slice(1)}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  {(order.Status === 'ordered' || order.Status === 'false') && (
                    <button onClick={() => handleDeliver(order.Po_id)} 
                      className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600 text-xs flex items-center justify-center mx-auto shadow-sm">
                      <FaTruck className="mr-1" /> Mark Delivered
                    </button>
                  )}
                  {order.Status === 'delivered' && (
                    <button onClick={() => openLoadModal(order)} 
                      className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 text-xs flex items-center justify-center mx-auto shadow-sm">
                      <FaClipboardCheck className="mr-1" /> Load Stock
                    </button>
                  )}
                  {(order.Status === 'received' || order.Status === 'true') && (
                    <span className="text-green-600 flex items-center justify-center font-bold text-xs">
                      <FaCheckCircle className="mr-1" /> Stocked
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isLoadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 overflow-hidden animate-fade-in-up">
            <div className="bg-gray-100 px-6 py-4 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Load Stock for PO #{currentLoadPo?.Po_id}</h3>
              <button onClick={() => setIsLoadModalOpen(false)} className="text-gray-500 hover:text-red-500"><FaTimes /></button>
            </div>
            
            <form onSubmit={handleConfirmLoad} className="p-6 space-y-4">
              <div className="bg-blue-50 p-3 rounded text-sm text-blue-800 mb-4">
                 Loading <strong>{currentLoadPo?.Quantity_ordered}</strong> units of <strong>{currentLoadPo?.Product_Name}</strong>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Batch Number</label>
                <input type="text" className="w-full border border-gray-300 p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. BATCH-2025-X" value={batchData.batchNum} onChange={(e) => setBatchData({...batchData, batchNum: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Expiry Date</label>
                <input type="date" className="w-full border border-gray-300 p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                  value={batchData.expDate} onChange={(e) => setBatchData({...batchData, expDate: e.target.value})} required />
              </div>
              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => setIsLoadModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded mr-2">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center shadow-md">
                  <FaBoxOpen className="mr-2" /> Add to Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}