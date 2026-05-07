'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useReactToPrint } from 'react-to-print'; 
import { FaPlus, FaTrash, FaEdit, FaFileExcel, FaTimes, FaSave, FaPrint } from 'react-icons/fa';

// --- 1. THE PRINT TEMPLATE COMPONENT (Unchanged) ---
const PrescriptionPrintTemplate = React.forwardRef<HTMLDivElement, { data: any }>(({ data }, ref) => {
  if (!data) return null;
  const { patient, items } = data;
  const f = (val: number) => (val === 1 ? '1' : '-');

  return (
    <div ref={ref} className="print-container">
      <style>{`
        .print-container { width: 210mm; min-height: 297mm; background: white; font-family: Arial, sans-serif; color: #000; padding: 0; display: flex; flex-direction: column; margin: 0 auto; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
        .header { border-bottom: 2px solid #333; padding: 15px 20px 5px 20px; display: flex; justify-content: space-between; align-items: center; }
        .logo-placeholder { width: 70px; height: 70px; object-fit: contain; }
        .title-sec { text-align: center; flex: 1; }
        .main-title { font-family: 'Times New Roman', serif; font-size: 32px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 1px; text-shadow: 1px 1px 0 #ccc; }
        .sub-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-top: 5px; }
        .doc-row { display: flex; border-bottom: 1px solid #888; padding: 8px 20px; }
        .doc-col { width: 50%; }
        .doc-col:first-child { border-right: 1px solid #888; padding-right: 10px; }
        .doc-col:last-child { padding-left: 10px; }
        .doc-name { font-family: 'Times New Roman', serif; font-size: 14px; font-weight: 700; }
        .doc-det { font-size: 9px; line-height: 1.3; color: #333; margin-top: 2px; }
        .pat-grid { display: grid; grid-template-columns: 60% 40%; padding: 10px 30px; font-size: 11px; row-gap: 6px; }
        .row { display: flex; }
        .lbl { width: 70px; color: #555; font-weight: 600; }
        .val { flex: 1; font-weight: 700; border-bottom: 1px dotted #aaa; padding-left: 5px; }
        .diag-sec { padding: 5px 30px 10px 30px; font-size: 11px; }
        .diag-val { font-weight: 700; border-bottom: 1px solid #999; margin-left: 5px; padding: 0 5px; display: inline-block; min-width: 150px; }
        .rx-sec { flex: 1; border-top: 1px solid #000; position: relative; display: flex; margin-top: 5px; }
        .rx-badge { position: absolute; top: 10px; left: 15px; background: black; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-family: serif; font-weight: bold; font-size: 18px; z-index: 10; }
        .med-tbl { width: 100%; border-collapse: collapse; }
        .col-med { width: 68%; border-right: 1px solid #000; padding: 8px 5px 8px 60px; vertical-align: top; }
        .col-freq { width: 8%; border-right: 1px solid #000; padding: 0; vertical-align: top; }
        .col-freq:last-child { border-right: none; }
        .tamil-head { height: 100px; display: flex; align-items: center; justify-content: center; border-bottom: 1px solid #000; background: #fff; }
        .v-txt { writing-mode: vertical-lr; transform: rotate(180deg); font-weight: bold; font-size: 10px; padding: 5px 0; }
        .item-row { height: 35px; border-bottom: 1px dashed #ddd; }
        .item-name { font-size: 12px; font-weight: 600; line-height: 1.5; } 
        .item-form { font-size: 10px; font-weight: normal; color: #666; margin-left: 5px; }
        .freq-val { text-align: center; font-size: 13px; font-weight: bold; padding-top: 8px; }
        .footer { margin-top: auto; }
        .sig-box { text-align: right; padding: 20px 40px 10px 0; font-size: 10px; }
        .bot-bar { background: #1a1a1a; color: white; padding: 10px 20px; display: flex; justify-content: space-between; font-size: 9px; line-height: 1.4; }
        @media print {
          @page { size: A4; margin: 0; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: none; }
          .print-container { margin: 0; box-shadow: none; width: 100%; height: 100%; }
        }
      `}</style>

      {/* HEADER */}
      <div className="header">
        <img src="/logo.jpg" className="logo-placeholder" alt="Logo" />
        <div className="title-sec">
          <h1 className="main-title">THANGAM CLINIC</h1>
          <div className="sub-title">SKIN | HAIR | LASER | GENERAL HEALTH CARE</div>
        </div>
        <img src="/tch.jpg" className="logo-placeholder" alt="Logo" />
      </div>

      <div className="doc-row">
        <div className="doc-col">
          <div className="doc-name">Dr.Rajarajan Thangaraj</div>
          <div className="doc-det">MBBS., MD (DVL), FAM<br/>Consultant Dermatologist,<br/>Dermatosurgeon & Cosmetologist</div>
        </div>
        <div className="doc-col">
          <div className="doc-name">Dr.Nivetha Nachimuthu</div>
          <div className="doc-det">MBBS.,D.Fam.Med (NBEMS).,CPCDM, FAM<br/>Consultant Family Physician and<br/>Diabetologist</div>
        </div>
      </div>

      <div className="pat-grid">
        <div className="left">
          <div className="row"><span className="lbl">Name :</span><span className="val">{patient.Name}</span></div>
          <div className="row"><span className="lbl">Address :</span><span className="val">{patient.Address}</span></div>
          <div className="row"><span className="lbl">Ph No :</span><span className="val">{patient.Phn_no}</span></div>
        </div>
        <div className="right">
          <div className="row"><span className="lbl">Age/Sex :</span><span className="val">{patient.Age} / {patient.Gender}</span></div>
          <div className="row"><span className="lbl">Wt :</span><span className="val">{patient.Weight ? patient.Weight + ' KG' : '-'}</span></div>
          <div className="row"><span className="lbl">BP :</span><span className="val">{patient.BP || '-'}</span></div>
        </div>
      </div>

      <div className="diag-sec">
        <span style={{color:'#555', fontWeight: 600}}>Provisional Diagnosis :</span>
        <span className="diag-val">{patient.Diagnosis || '-'}</span>
        <div style={{fontSize:9, color:'#777', marginTop: 2}}>(Differential)</div>
      </div>

      <div className="rx-sec">
        <div className="rx-badge">R<sub>x</sub></div>
        <table className="med-tbl">
          <thead>
            <tr>
              <th className="col-med"></th>
              <th className="col-freq"><div className="tamil-head"><span className="v-txt">காலை</span></div></th>
              <th className="col-freq"><div className="tamil-head"><span className="v-txt">மதியம்</span></div></th>
              <th className="col-freq"><div className="tamil-head"><span className="v-txt">மாலை</span></div></th>
              <th className="col-freq"><div className="tamil-head"><span className="v-txt">இரவு</span></div></th>
            </tr>
          </thead>
          <tbody>
            {items && items.length > 0 ? items.map((item: any, i: number) => (
              <tr key={i} className="item-row">
                <td className="col-med item-name">
                  {item.ProductName} <span className="item-form">({item.Form} - {item.Strength})</span>
                </td>
                <td className="col-freq freq-val">{f(item.morning ?? 0)}</td>
                <td className="col-freq freq-val">{f(item.afternoon ?? 0)}</td>
                <td className="col-freq freq-val">{f(item.evening ?? 0)}</td>
                <td className="col-freq freq-val">{f(item.night ?? 0)}</td>
              </tr>
            )) : (
              <tr><td colSpan={5} style={{textAlign:'center', padding:20, color:'#999'}}>No medicines prescribed</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="footer">
        <div style={{fontSize:10, fontWeight:'bold', paddingLeft:20}}>மறுமுறை வரும் போது இந்த சீட்டை எடுத்து வரவும்.</div>
        <div className="sig-box">Signature of the Doctor</div>
        <div className="bot-bar">
          <div>
            <div style={{fontSize:11, fontWeight:'bold', marginBottom: 2}}>Ph No : 63744 73768</div>
            <div>இடம் : KRS காம்ப்ளக்ஸ், பேருந்து நிலையம் எதிரில்,<br/> ஒட்டன்சத்திரம்-624 619.</div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{marginBottom: 2}}>பார்வை நேரம் : திங்கள் முதல் சனி</div>
            <div>காலை 10.00 - 1.30 | மாலை 5.00 - 8.30</div>
            <div style={{opacity:0.8, fontSize: 8, marginTop: 2}}>வியாழன் மாலை மட்டும், ஞாயிறு விடுமுறை</div>
          </div>
        </div>
      </div>
    </div>
  );
});
PrescriptionPrintTemplate.displayName = 'PrescriptionPrintTemplate';


// --- Types ---
interface Invoice {
  Bill_id: number;
  Patient_id: number;
  Type: string;         
  PatientName: string;  
  Status: string;       
  Bill_date: string;    
  BillValue: number;    
  Amount: number;       
}

const formatInvoiceId = (id: number) => `#INV-${id.toString().padStart(4, '0')}`;

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // --- Filter State ---
  const [filters, setFilters] = useState({
    id: '', customer: '', status: '', type: '', minPrice: '', maxPrice: '',
    dateStart: '', dateEnd: ''
  });

  // --- Edit Modal State ---
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<any>(null);
  const [editingItems, setEditingItems] = useState<any[]>([]);
  
  // --- Product List for Dropdown (NEW) ---
  const [productList, setProductList] = useState<any[]>([]);

  // --- Preview & Print State ---
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  
  const printRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: printRef });

  // --- Load Data ---
  useEffect(() => { 
    fetchInvoices(); 
    fetchProducts(); // Fetch products for the dropdown
  }, []);

  const fetchInvoices = async () => {
    try {
      const res = await fetch('/api/pharmacy/invoices/list');
      if (res.ok) {
        const data = await res.json();
        setInvoices(data);
        setFilteredInvoices(data);
      }
    } catch (error) { console.error("Failed to fetch", error); } 
    finally { setIsLoading(false); }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/pharmacy/products/list');
      if (res.ok) setProductList(await res.json());
    } catch (e) { console.error(e); }
  };

  // --- Filter Logic ---
  useEffect(() => {
    let result = invoices;
    if (filters.id) result = result.filter(inv => formatInvoiceId(inv.Bill_id).toLowerCase().includes(filters.id.toLowerCase()));
    if (filters.customer) result = result.filter(inv => inv.PatientName?.toLowerCase().includes(filters.customer.toLowerCase()));
    if (filters.status) result = result.filter(inv => inv.Status === filters.status);
    if (filters.type) result = result.filter(inv => inv.Type === filters.type);
    if (filters.minPrice) result = result.filter(inv => inv.Amount >= parseFloat(filters.minPrice));
    if (filters.maxPrice) result = result.filter(inv => inv.Amount <= parseFloat(filters.maxPrice));
    if (filters.dateStart) result = result.filter(inv => new Date(inv.Bill_date) >= new Date(filters.dateStart));
    if (filters.dateEnd) result = result.filter(inv => new Date(inv.Bill_date) <= new Date(filters.dateEnd));
    setFilteredInvoices(result);
  }, [filters, invoices]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const clearFilters = () => setFilters({ id: '', customer: '', status: '', type: '', minPrice: '', maxPrice: '', dateStart: '', dateEnd: '' });

  // --- Delete ---
  const handleDelete = async (id: number) => {
    if (!confirm("Delete this invoice?")) return;
    try {
      const res = await fetch(`/api/pharmacy/invoices/list?id=${id}`, { method: 'DELETE' });
      if (res.ok) fetchInvoices();
    } catch (e) { alert("Error deleting"); }
  };

  // --- EDIT MODAL LOGIC (UPDATED WITH DROPDOWN) ---
  const openEditModal = async (invoice: Invoice) => {
    setEditingInvoice({ ...invoice });
    setEditingItems([]); 

    try {
      const res = await fetch('/api/pharmacy/invoices/print-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billId: invoice.Bill_id })
      });
      if(res.ok) {
        const data = await res.json();
        // Add showDropdown state to items
        const editableItems = data.items.map((i: any) => ({
          ...i,
          unitPrice: i.Unit_price || 0,
          quantity: i.Quantity || 1,
          showDropdown: false
        }));
        setEditingItems(editableItems);
      }
    } catch(e) { console.error("Error fetching items", e); }

    setIsEditModalOpen(true);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditingInvoice((prev: any) => ({ ...prev, [name]: value }));
  };

  // -- Item Logic --
  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...editingItems];
    updated[index][field] = value;
    
    // Show dropdown when typing in ProductName
    if(field === 'ProductName') {
        updated[index].showDropdown = true;
    }
    
    setEditingItems(updated);
  };

  // New: Select product from dropdown
  const selectProductForItem = (index: number, product: any) => {
    const updated = [...editingItems];
    updated[index].ProductName = product.Name;
    updated[index].Form = product.Form;
    updated[index].Strength = product.Strength;
    updated[index].unitPrice = product.Unit_price; // Auto-fill price
    updated[index].showDropdown = false;
    setEditingItems(updated);
  };

  // New: Hide dropdown
  const toggleDropdown = (index: number, state: boolean) => {
    const updated = [...editingItems];
    updated[index].showDropdown = state;
    setEditingItems(updated);
  };

  const addItemRow = () => {
    // New rows start with empty values and showDropdown: false
    setEditingItems([...editingItems, { ProductName: '', Form: '', Strength: '', unitPrice: 0, quantity: 1, showDropdown: false }]);
  };

  const removeItemRow = (index: number) => {
    setEditingItems(editingItems.filter((_, i) => i !== index));
  };

  // Calculate Total dynamically
  const calculateTotal = () => {
    const baseTotal = editingItems.reduce((acc, item) => acc + (Number(item.quantity) * Number(item.unitPrice || 0)), 0);
    const tax = baseTotal * 0.15; 
    return (baseTotal + tax).toFixed(2);
  };

  const saveEdit = async () => {
    // 1. Prepare the payload
    // We send 'billedItems' (the current state of the table)
    // We send 'Type' (Payment Method)
    const payload = {
        Bill_id: editingInvoice.Bill_id,
        PatientName: editingInvoice.PatientName,
        Status: editingInvoice.Status,
        Type: editingInvoice.Type, // Payment Type (GPay/Cash)
        billedItems: editingItems.map(item => ({
            ...item,
            // Ensure we send numbers
            unitPrice: Number(item.unitPrice),
            quantity: Number(item.quantity),
            // Ensure we pass Product ID if it exists (from the dropdown selection)
            productId: item.Product_id || item.productId || null 
        }))
    };

    try {
      const res = await fetch('/api/pharmacy/invoices/list', { 
          method: 'PUT', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify(payload) 
      });

      if (res.ok) { 
          setIsEditModalOpen(false); 
          fetchInvoices(); // Refresh the main table
          alert("Invoice Updated Successfully"); 
      } else { 
          const err = await res.json();
          alert("Failed to update: " + (err.error || "Unknown error")); 
      }
    } catch (error) { 
      console.error(error);
      alert("Error saving invoice"); 
    }
  };

  // --- PREVIEW HANDLER ---
  const handlePreview = async (billId: number) => {
    try {
      const res = await fetch('/api/pharmacy/invoices/print-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billId })
      });
      if (res.ok) {
        const data = await res.json();
        setPreviewData(data);
        setIsPreviewOpen(true);
      } else { alert("Failed to load invoice details"); }
    } catch (e) { console.error(e); alert("Error fetching invoice"); }
  };

  // =========================================================================
  // RENDER
  // =========================================================================

  // 1. PREVIEW VIEW
  if (isPreviewOpen && previewData) {
    return (
      <div style={{ backgroundColor: "#525659", minHeight: "100vh", padding: "40px", display: "flex", justifyContent: "center", position: "fixed", top: 0, left: 0, width: "100%", zIndex: 9999, overflowY: "auto" }}>
        <div style={{ boxShadow: "0 0 20px rgba(0,0,0,0.5)", height: "fit-content" }}>
           <PrescriptionPrintTemplate ref={printRef} data={previewData} />
        </div>
        <div style={{ position: "fixed", right: "30px", top: "30px", display: "flex", flexDirection: "column", gap: "15px" }}>
           <button onClick={handlePrint} className="bg-blue-600 text-white w-40 py-3 rounded-lg shadow-lg font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition"><FaPrint /> Print PDF</button>
           <button onClick={() => { setIsPreviewOpen(false); openEditModal(invoices.find(i => i.Bill_id === previewData.items[0]?.Bill_id) || invoices[0]); }} className="bg-white text-gray-800 w-40 py-3 rounded-lg shadow-lg font-bold flex items-center justify-center gap-2 hover:bg-gray-100 transition"><FaEdit /> Edit Info</button>
           <button onClick={() => setIsPreviewOpen(false)} className="bg-red-500 text-white w-40 py-3 rounded-lg shadow-lg font-bold flex items-center justify-center gap-2 hover:bg-red-600 transition"><FaTimes /> Close</button>
        </div>
      </div>
    );
  }

  // 2. MAIN TABLE VIEW
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 min-h-[600px] p-6 font-sans">
      
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b pb-4">
        <div><h1 className="text-2xl font-bold text-gray-900">Invoices</h1><p className="text-gray-500 text-sm">Manage invoices here.</p></div>
        <div className="flex gap-2">
           <Link href="/pharmacy/invoices/create_invoice" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition"><FaPlus /> Create Invoice</Link>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
        <input name="id" placeholder="Invoice ID" value={filters.id} onChange={handleFilterChange} className="border p-2 rounded text-sm outline-none" />
        <input name="customer" placeholder="Customer" value={filters.customer} onChange={handleFilterChange} className="border p-2 rounded text-sm outline-none" />
        <select name="status" value={filters.status} onChange={handleFilterChange} className="border p-2 rounded text-sm outline-none"><option value="">Status (All)</option><option value="Paid">Paid</option><option value="Pending">Pending</option></select>
        <select name="type" value={filters.type} onChange={handleFilterChange} className="border p-2 rounded text-sm outline-none"><option value="">Type (All)</option><option value="cash">Cash</option><option value="gpay">GPay</option></select>
        <div className="flex"><button onClick={clearFilters} className="bg-cyan-600 text-white px-6 py-2 rounded text-sm hover:bg-cyan-700 transition w-full">Clear</button></div>
      </div>

      {/* --- TABLE --- */}
      <div className="overflow-x-auto border rounded-lg">
        <table className="min-w-full text-left border-collapse">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Invoice ID</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Customer</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Status</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase">Date</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase text-right">Total</th>
              <th className="py-3 px-4 text-xs font-bold text-gray-500 uppercase text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y text-sm text-gray-700">
            {isLoading ? <tr><td colSpan={6} className="py-8 text-center">Loading...</td></tr> : filteredInvoices.map((inv) => (
               <tr 
                 key={inv.Bill_id} 
                 className="hover:bg-blue-50 cursor-pointer transition-colors"
                 onClick={() => handlePreview(inv.Bill_id)}
               >
                  <td className="py-3 px-4 font-medium text-blue-600">{formatInvoiceId(inv.Bill_id)}</td>
                  <td className="py-3 px-4 font-medium">{inv.PatientName}</td>
                  <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${inv.Status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{inv.Status}</span></td>
                  <td className="py-3 px-4 text-gray-500">{new Date(inv.Bill_date).toLocaleDateString()}</td>
                  <td className="py-3 px-4 text-right font-bold text-gray-800">{Number(inv.Amount).toFixed(2)}</td>
                  <td className="py-3 px-4 text-center flex justify-center gap-2">
                    <button onClick={(e) => { e.stopPropagation(); openEditModal(inv); }} className="text-blue-600 hover:bg-white hover:shadow-sm p-2 rounded border border-transparent hover:border-gray-200"><FaEdit /></button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(inv.Bill_id); }} className="text-red-500 hover:bg-white hover:shadow-sm p-2 rounded border border-transparent hover:border-gray-200"><FaTrash /></button>
                  </td>
               </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- EDIT MODAL (UPDATED WITH DROPDOWN & AUTO CALC) --- */}
      {isEditModalOpen && editingInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-[10000] p-4">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-bold text-gray-800">Edit Invoice {formatInvoiceId(editingInvoice.Bill_id)}</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600 text-xl"><FaTimes /></button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Patient Name</label><input name="PatientName" value={editingInvoice.PatientName} onChange={handleEditChange} className="w-full border border-gray-300 p-2 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none" /></div>
                <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Status</label><select name="Status" value={editingInvoice.Status} onChange={handleEditChange} className="w-full border border-gray-300 p-2 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"><option value="Paid">Paid</option><option value="Pending">Pending</option></select></div>
                <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Payment Type</label><select name="Type" value={editingInvoice.Type} onChange={handleEditChange} className="w-full border border-gray-300 p-2 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"><option value="cash">Cash</option><option value="gpay">GPay</option><option value="gpay+cash">GPay + Cash</option></select></div>
              </div>

              <div className="mb-4">
                <h3 className="text-sm font-bold text-gray-700 mb-2">Order Items</h3>
                <div className="border rounded-lg overflow-visible">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-3 py-2">Product</th>
                        <th className="px-3 py-2 w-24">Price</th>
                        <th className="px-3 py-2 w-20">Qty</th>
                        <th className="px-3 py-2 w-24 text-right">Total</th>
                        <th className="px-3 py-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {editingItems.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-2 relative">
                            {/* Product Search Input */}
                            <input 
                              value={item.ProductName} 
                              onChange={(e) => handleItemChange(idx, 'ProductName', e.target.value)}
                              onFocus={() => toggleDropdown(idx, true)}
                              className="w-full border p-1 rounded font-medium" 
                              placeholder="Search Product..."
                            />
                            {/* Product DROPDOWN */}
                            {item.showDropdown && (
                              <>
                                <div className="absolute top-full left-0 w-full bg-white border border-gray-300 shadow-lg rounded mt-1 z-50 max-h-40 overflow-y-auto">
                                    {productList
                                      .filter(p => p.Name.toLowerCase().includes(item.ProductName.toLowerCase()))
                                      .slice(0, 10)
                                      .map(p => (
                                        <div 
                                          key={p.Product_id} 
                                          className="p-2 hover:bg-blue-50 cursor-pointer border-b last:border-0"
                                          onClick={() => selectProductForItem(idx, p)}
                                        >
                                           <div className="font-bold">{p.Name}</div>
                                           <div className="text-xs text-gray-500">{p.Form} | ₹{p.Unit_price}</div>
                                        </div>
                                    ))}
                                    {productList.filter(p => p.Name.toLowerCase().includes(item.ProductName.toLowerCase())).length === 0 && (
                                       <div className="p-2 text-gray-400 text-xs text-center">No products found</div>
                                    )}
                                </div>
                                {/* Overlay to close dropdown */}
                                <div className="fixed inset-0 z-40" onClick={() => toggleDropdown(idx, false)}></div>
                              </>
                            )}

                            <div className="flex gap-2 mt-1">
                               <input value={item.Form || ''} readOnly className="w-1/2 border p-1 rounded text-xs text-gray-500 bg-gray-50"/>
                               <input value={item.Strength || ''} readOnly className="w-1/2 border p-1 rounded text-xs text-gray-500 bg-gray-50"/>
                            </div>
                          </td>
                          <td className="p-2">
                            {/* Unit Price (Read Only) */}
                            <input 
                              type="number" 
                              value={item.unitPrice || 0} 
                              readOnly
                              className="w-full border p-1 rounded bg-gray-100 text-gray-600" 
                            />
                          </td>
                          <td className="p-2">
                            <input 
                              type="number" 
                              value={item.quantity || 1} 
                              onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)} 
                              className="w-full border p-1 rounded text-center" 
                            />
                          </td>
                          <td className="p-2 text-right font-medium">
                            {(item.quantity * item.unitPrice).toFixed(2)}
                          </td>
                          <td className="p-2 text-center">
                            <button onClick={() => removeItemRow(idx)} className="text-red-500 hover:bg-red-50 p-1 rounded"><FaTrash size={12}/></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button onClick={addItemRow} className="mt-2 text-blue-600 text-sm font-semibold hover:underline flex items-center gap-1"><FaPlus size={10}/> Add Item</button>
              </div>
            </div>

            <div className="bg-gray-50 p-6 border-t">
               <div className="flex justify-end mb-4 text-sm">
                 <div className="w-48">
                    <div className="flex justify-between mb-1"><span>Subtotal:</span><span>{(Number(calculateTotal()) / 1.15).toFixed(2)}</span></div>
                    <div className="flex justify-between mb-1 text-gray-500"><span>Tax (15%):</span><span>{(Number(calculateTotal()) - (Number(calculateTotal()) / 1.15)).toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-lg border-t pt-2 text-gray-900"><span>Grand Total:</span><span>{calculateTotal()}</span></div>
                 </div>
               </div>
               <div className="flex gap-3">
                 <button onClick={saveEdit} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold shadow-sm transition"><FaSave className="inline mr-2"/> Save Changes</button>
                 <button onClick={() => setIsEditModalOpen(false)} className="flex-1 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 py-3 rounded-lg font-bold transition">Cancel</button>
               </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}