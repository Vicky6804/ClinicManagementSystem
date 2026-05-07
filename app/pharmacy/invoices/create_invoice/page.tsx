'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useReactToPrint } from 'react-to-print'; 
import { FaSearch, FaTimes, FaPlus, FaSave, FaFileInvoice, FaPrint, FaEdit, FaArrowLeft } from 'react-icons/fa';

// ============================================================================
// 1. THE PRINT TEMPLATE COMPONENT
// ============================================================================
const PrescriptionPrintTemplate = React.forwardRef<HTMLDivElement, { data: any }>(({ data }, ref) => {
  if (!data) return null;

  const { patient, items } = data;
  const f = (val: number) => (val === 1 ? '1' : '-');

  return (
    <div ref={ref} className="print-container">
      {/* CSS Styles: Applied to both Screen (Preview) and Print */}
      <style>{`
        /* Shared Styles */
        .print-container {
          width: 210mm; 
          min-height: 297mm; 
          background: white; 
          font-family: Arial, sans-serif; 
          color: #000; 
          padding: 0; 
          display: flex; 
          flex-direction: column;
          /* On screen, center it and add shadow */
          margin: 0 auto; 
          box-shadow: 0 0 10px rgba(0,0,0,0.1); 
        }

        /* Header */
        .header { border-bottom: 2px solid #333; padding: 15px 20px 5px 20px; display: flex; justify-content: space-between; align-items: center; }
        .logo-placeholder { width: 70px; height: 70px; object-fit: contain; }
        .title-sec { text-align: center; flex: 1; }
        .main-title { font-family: 'Times New Roman', serif; font-size: 32px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 1px; text-shadow: 1px 1px 0 #ccc; }
        .sub-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-top: 5px; }
        
        /* Doctors */
        .doc-row { display: flex; border-bottom: 1px solid #888; padding: 8px 20px; }
        .doc-col { width: 50%; }
        .doc-col:first-child { border-right: 1px solid #888; padding-right: 10px; }
        .doc-col:last-child { padding-left: 10px; }
        .doc-name { font-family: 'Times New Roman', serif; font-size: 14px; font-weight: 700; }
        .doc-det { font-size: 9px; line-height: 1.3; color: #333; margin-top: 2px; }

        /* Patient Info */
        .pat-grid { display: grid; grid-template-columns: 60% 40%; padding: 10px 30px; font-size: 11px; row-gap: 6px; }
        .row { display: flex; }
        .lbl { width: 70px; color: #555; font-weight: 600; }
        .val { flex: 1; font-weight: 700; border-bottom: 1px dotted #aaa; padding-left: 5px; }

        /* Diagnosis */
        .diag-sec { padding: 5px 30px 10px 30px; font-size: 11px; }
        .diag-val { font-weight: 700; border-bottom: 1px solid #999; margin-left: 5px; padding: 0 5px; display: inline-block; min-width: 150px; }

        /* Table */
        .rx-sec { flex: 1; border-top: 1px solid #000; position: relative; display: flex; margin-top: 5px; }
        .rx-badge { position: absolute; top: 10px; left: 15px; background: black; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-family: serif; font-weight: bold; font-size: 18px; z-index: 10; }
        
        .med-tbl { width: 100%; border-collapse: collapse; }
        
        /* --- FIX 1: Removed large padding-top, changed to standard padding --- */
        .col-med { width: 68%; border-right: 1px solid #000; padding: 8px 5px 8px 60px; vertical-align: top; }
        
        .col-freq { width: 8%; border-right: 1px solid #000; padding: 0; vertical-align: top; }
        .col-freq:last-child { border-right: none; }
        
        .tamil-head { height: 100px; display: flex; align-items: center; justify-content: center; border-bottom: 1px solid #000; background: #fff; }
        .v-txt { writing-mode: vertical-lr; transform: rotate(180deg); font-weight: bold; font-size: 10px; padding: 5px 0; }
        
        .item-row { height: 35px; border-bottom: 1px dashed #ddd; }
        
        /* --- FIX 2: Adjusted padding to remove left indent if using the column padding --- */
        .item-name { font-size: 12px; font-weight: 600; line-height: 1.5; } 
        
        .item-form { font-size: 10px; font-weight: normal; color: #666; margin-left: 5px; }
        .freq-val { text-align: center; font-size: 13px; font-weight: bold; padding-top: 8px; }

        /* Footer */
        .footer { margin-top: auto; }
        .sig-box { text-align: right; padding: 20px 40px 10px 0; font-size: 10px; }
        .bot-bar { background: #1a1a1a; color: white; padding: 10px 20px; display: flex; justify-content: space-between; font-size: 9px; line-height: 1.4; }

        /* PRINT SPECIFIC OVERRIDES */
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


// ============================================================================
// 2. MAIN PAGE COMPONENT
// ============================================================================
export default function CreateInvoicePage() {
  const router = useRouter();
  
  // --- STATE ---
  const [createBy, setCreateBy] = useState('Doctor prescription');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [paymentType, setPaymentType] = useState('gpay');
  const [isPreview, setIsPreview] = useState(false);

  // Print Logic
  const printRef = useRef<HTMLDivElement>(null);
  const [printData, setPrintData] = useState<any>(null);
  
  const handlePrint = useReactToPrint({
    contentRef: printRef,
  });

  // Doctor Data
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [showPatientList, setShowPatientList] = useState(false);
  const [prescriptionItems, setPrescriptionItems] = useState<any[]>([]); 

  // Other Patient Data
  const [otherPatient, setOtherPatient] = useState({
    name: '', phone: '', email: '', gender: 'Male', address: ''
  });
  
  // Product Data
  const [productList, setProductList] = useState<any[]>([]);
  
  // Manual Items
  const [manualItems, setManualItems] = useState<any[]>([
    { productId: '', productName: '', form: '', unitPrice: 0, quantity: 1, showDropdown: false }
  ]);

  // --- STYLES ---
  const styles = {
    container: { padding: "20px 40px", width: "100%", backgroundColor: "#f8fafc", minHeight: "100vh", fontFamily: "'Inter', sans-serif" },
    card: { backgroundColor: "white", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "24px", boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)" },
    headerTitle: { fontSize: "24px", fontWeight: "700", color: "#1e293b", marginBottom: "4px" },
    headerDesc: { color: "#64748b", fontSize: "14px", marginBottom: "24px" },
    label: { display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "6px" },
    input: { width: "100%", padding: "9px 12px", fontSize: "14px", border: "1px solid #cbd5e1", borderRadius: "6px", outline: "none", transition: "border-color 0.2s", backgroundColor: "#fff" },
    tableHeader: { backgroundColor: "#f8fafc", color: "#475569", fontSize: "12px", fontWeight: "700", textTransform: "uppercase" as const, padding: "12px 16px", borderBottom: "1px solid #e2e8f0", textAlign: "left" as const },
    tableCell: { padding: "12px 16px", borderBottom: "1px solid #f1f5f9", fontSize: "14px", color: "#334155" },
    primaryBtn: { backgroundColor: "#2563eb", color: "white", padding: "10px 20px", borderRadius: "6px", fontSize: "14px", fontWeight: "600", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" },
    secondaryBtn: { backgroundColor: "white", color: "#2563eb", border: "1px solid #2563eb", padding: "10px 20px", borderRadius: "6px", fontSize: "14px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" },
    dropdownList: { position: "absolute" as const, zIndex: 50, width: "100%", backgroundColor: "white", border: "1px solid #cbd5e1", borderRadius: "6px", marginTop: "4px", maxHeight: "200px", overflowY: "auto" as const, boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)" },
    dropdownItem: { padding: "10px 12px", fontSize: "14px", color: "#334155", cursor: "pointer", borderBottom: "1px solid #f1f5f9" },
    // --- FIX 2: MOVED BUTTONS DOWN ---
    actionPanel: { position: "fixed" as const, right: "20px", top: "100px", display: "flex", flexDirection: "column" as const, gap: "10px", zIndex: 9999 }
  };

  // --- INITIAL LOAD ---
  useEffect(() => {
    async function loadData() {
      try {
        const [patientsRes, productsRes] = await Promise.all([
          fetch('/api/pharmacy/invoices/pending-patients'),
          fetch('/api/pharmacy/products/list')
        ]);
        if (patientsRes.ok) setPatients(await patientsRes.json());
        if (productsRes.ok) setProductList(await productsRes.json());
      } catch (e) { console.error(e); }
    }
    loadData();
  }, []);

  // --- LOGIC: FETCH PRESCRIPTION ITEMS ---
  useEffect(() => {
    if (createBy === 'Doctor prescription' && selectedPatientId) {
      fetchPrescriptionItems(selectedPatientId);
    } else {
      setPrescriptionItems([]);
    }
  }, [selectedPatientId, createBy]);

  const fetchPrescriptionItems = async (id: string) => {
    try {
      setLoading(true);
      const res = await fetch('/api/pharmacy/prescriptions/get-items', {
        method: 'POST',
        body: JSON.stringify({ patientId: id })
      });
      if (res.ok) {
        const items = await res.json();
        const formattedItems = items.map((item: any) => ({ ...item, isManual: false, showDropdown: false }));
        setPrescriptionItems(formattedItems);
      }
    } catch (e) { console.error(e); } 
    finally { setLoading(false); }
  };

  // --- HANDLERS (UPDATED) ---
  const addPrescriptionManualRow = () => {
    setPrescriptionItems([...prescriptionItems, { productId: '', productName: '', form: '', unitPrice: 0, quantity: 1, isManual: true, showDropdown: false }]);
  };
  const removePrescriptionRow = (index: number) => setPrescriptionItems(prescriptionItems.filter((_, i) => i !== index));
  
  const handlePrescriptionItemChange = (index: number, field: string, value: any) => {
    const updated = [...prescriptionItems];
    updated[index][field] = value;
    if (updated[index].isManual && field === 'productName') {
      updated[index].showDropdown = true;
      updated[index].unitPrice = 0; 
    }
    setPrescriptionItems(updated);
  };

  const selectPrescriptionProduct = (index: number, product: any) => {
    const updated = [...prescriptionItems];
    updated[index].productId = product.Product_id;
    updated[index].productName = product.Name;
    updated[index].form = product.Form;
    updated[index].unitPrice = product.Unit_price;
    updated[index].showDropdown = false;
    updated[index].isManual = true; 
    setPrescriptionItems(updated);
  };
  const togglePrescriptionDropdown = (index: number, state: boolean) => {
    const updated = [...prescriptionItems];
    if(updated[index].isManual) { updated[index].showDropdown = state; setPrescriptionItems(updated); }
  };

  const handlePatientChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setOtherPatient({ ...otherPatient, [e.target.name]: e.target.value });
  const handleManualItemChange = (index: number, field: string, value: any) => {
    const updated = [...manualItems];
    updated[index][field] = value;
    if (field === 'productId') updated[index].unitPrice = 0; 
    setManualItems(updated);
  };
  const selectProduct = (index: number, product: any) => {
    const updated = [...manualItems];
    updated[index].productId = product.Product_id;
    updated[index].productName = product.Name;
    updated[index].form = product.Form;
    updated[index].unitPrice = product.Unit_price;
    updated[index].showDropdown = false;
    setManualItems(updated);
  };
  const toggleDropdown = (index: number, state: boolean) => {
    const updated = [...manualItems];
    updated.forEach((item, i) => item.showDropdown = i === index ? state : false);
    setManualItems(updated);
  };
  const addManualRow = () => setManualItems([...manualItems, { productId: '', productName: '', form: '', unitPrice: 0, quantity: 1, showDropdown: false }]);
  const removeManualRow = (i: number) => setManualItems(manualItems.filter((_, idx) => idx !== i));

  // --- SUBMIT & PRINT ACTION ---
  const handleInvoiceAction = async (actionType: 'generate' | 'save_and_generate') => {
    setLoading(true);
    setStatusMsg({ type: '', text: '' });

    const payload: any = {
      invoiceType: createBy,
      paymentType: paymentType,
      billedItems: []
    };

    if (createBy === 'Doctor prescription') {
      if (!selectedPatientId) { alert("Select a patient"); setLoading(false); return; }
      payload.patientId = selectedPatientId;
      payload.billedItems = prescriptionItems;
    } else {
      if (!otherPatient.name || !otherPatient.phone) { alert("Fill patient details"); setLoading(false); return; }
      payload.otherPatientDetails = otherPatient;
      payload.billedItems = manualItems;
    }

    try {
      // 1. Save Invoice
      const res = await fetch('/api/pharmacy/invoices/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        const newBillId = data.billId;

        // SCENARIO 1: Generate only -> Redirect
        if (actionType === 'generate') {
           router.push('/pharmacy/invoices');
           return; 
        }

        // SCENARIO 2: Save & Generate -> Show Preview "Tab"
        if (actionType === 'save_and_generate') {
            const printRes = await fetch('/api/pharmacy/invoices/print-details', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ billId: newBillId })
            });

            if (printRes.ok) {
                const printDetails = await printRes.json();
                setPrintData(printDetails);
                setIsPreview(true); // <--- SWITCH TO PREVIEW MODE
                setStatusMsg({ type: 'success', text: `Invoice #${newBillId} Saved.` });
            } else {
                alert('Invoice saved, but failed to load preview.');
                router.push('/pharmacy/invoices');
            }
        }
      } else {
        setStatusMsg({ type: 'error', text: data.error || 'Failed' });
      }
    } catch (err) { setStatusMsg({ type: 'error', text: 'Error creating invoice' }); } 
    finally { setLoading(false); }
  };

  // --- PREVIEW HANDLERS ---
  const handleEditFromPreview = () => setIsPreview(false); 
  const handleClosePreview = () => router.push('/pharmacy/invoices');

  // Calculations
  const currentItems = createBy === 'Doctor prescription' ? prescriptionItems : manualItems;
  const grandTotal = currentItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  const tax = grandTotal * 0.15;
  const finalTotal = grandTotal + tax;

  const filteredPatients = patients.filter(p => 
    p.Name.toLowerCase().includes(patientSearchTerm.toLowerCase()) || 
    p.Patient_id.toString().includes(patientSearchTerm)
  );

  // ==========================================================================
  // VIEW 1: PREVIEW MODE (When "Save & Generate" is clicked)
  // ==========================================================================
  if (isPreview && printData) {
    return (
      <div style={{ backgroundColor: "#525659", minHeight: "100vh", padding: "40px", display: "flex", justifyContent: "center" }}>
        
        {/* The Invoice Paper (Visible) */}
        <div style={{ boxShadow: "0 0 20px rgba(0,0,0,0.5)" }}>
           <PrescriptionPrintTemplate ref={printRef} data={printData} />
        </div>

        {/* Floating Action Buttons */}
        <div style={styles.actionPanel}>
           <button 
             onClick={handlePrint} 
             style={{...styles.primaryBtn, width: "160px", justifyContent: "center", boxShadow: "0 4px 6px rgba(0,0,0,0.3)"}}
           >
             <FaPrint /> Print PDF
           </button>
           
           <button 
             onClick={handleEditFromPreview} 
             style={{...styles.secondaryBtn, width: "160px", justifyContent: "center", backgroundColor: "white", color: "#333", border: "none", boxShadow: "0 4px 6px rgba(0,0,0,0.3)"}}
           >
             <FaEdit /> Edit Invoice
           </button>
           
           <button 
             onClick={handleClosePreview} 
             style={{...styles.secondaryBtn, width: "160px", justifyContent: "center", backgroundColor: "#ef4444", color: "white", border: "none", boxShadow: "0 4px 6px rgba(0,0,0,0.3)"}}
           >
             <FaTimes /> Close 
           </button>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 2: FORM MODE (Default)
  // ==========================================================================
  return (
    <div style={styles.container}>
      
      {/* HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
        <div>
          <h1 style={styles.headerTitle}>Create New Invoice</h1>
          <p style={styles.headerDesc}>Fill in the details to generate a new invoice.</p>
        </div>
      </div>

      <div style={styles.card}>
        
        {/* TABS */}
        <div style={{ display: "flex", gap: "20px", marginBottom: "30px", borderBottom: "1px solid #e2e8f0" }}>
          <button onClick={() => setCreateBy('Doctor prescription')} style={{ padding: "10px 20px", borderBottom: createBy === 'Doctor prescription' ? "2px solid #2563eb" : "2px solid transparent", color: createBy === 'Doctor prescription' ? "#2563eb" : "#64748b", fontWeight: "600", background: "none", borderLeft: "none", borderRight: "none", borderTop: "none", cursor: "pointer" }}>Doctor Prescription</button>
          <button onClick={() => setCreateBy('Other patient')} style={{ padding: "10px 20px", borderBottom: createBy === 'Other patient' ? "2px solid #2563eb" : "2px solid transparent", color: createBy === 'Other patient' ? "#2563eb" : "#64748b", fontWeight: "600", background: "none", borderLeft: "none", borderRight: "none", borderTop: "none", cursor: "pointer" }}>Walk-in Patient</button>
        </div>

        {/* ======================= SCENARIO 1: DOCTOR PRESCRIPTION ======================= */}
        {createBy === 'Doctor prescription' && (
          <div>
            <div style={{ marginBottom: "25px", position: "relative", maxWidth: "600px" }}>
              <label style={styles.label}>Select Patient</label>
              <div style={{ position: "relative" }}>
                <input type="text" placeholder="Search by Name or ID..." style={styles.input} value={patientSearchTerm} onFocus={() => setShowPatientList(true)} onChange={(e) => { setPatientSearchTerm(e.target.value); setShowPatientList(true); if(e.target.value === '') setSelectedPatientId(''); }} />
                <FaSearch style={{ position: "absolute", right: "12px", top: "10px", color: "#94a3b8" }} />
              </div>
              {showPatientList && (
                <>
                  <div style={styles.dropdownList}>
                    {filteredPatients.length > 0 ? (
                      filteredPatients.map((p) => (
                        <div key={p.Patient_id} style={styles.dropdownItem} onClick={() => { setSelectedPatientId(p.Patient_id); setPatientSearchTerm(`${p.Name} (ID: ${p.Patient_id})`); setShowPatientList(false); }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#f8fafc"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "white"}>
                          <span style={{fontWeight: 600}}>{p.Name}</span> <span style={{color: "#64748b", fontSize: "12px", marginLeft: "8px"}}>ID: {p.Patient_id}</span>
                        </div>
                      ))
                    ) : ( <div style={{ padding: "12px", color: "#94a3b8", fontSize: "14px" }}>No patients found</div> )}
                  </div>
                  <div style={{position:"fixed", top:0, left:0, width:"100%", height:"100%", zIndex: 40}} onClick={() => setShowPatientList(false)}></div>
                </>
              )}
            </div>

            {(prescriptionItems.length > 0 || selectedPatientId) && (
              <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", overflow: "visible" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th style={styles.tableHeader}>Medicine</th>
                      <th style={styles.tableHeader}>Form</th>
                      <th style={{...styles.tableHeader, textAlign: "right"}}>Unit Price</th>
                      <th style={{...styles.tableHeader, textAlign: "center"}}>Quantity</th>
                      <th style={{...styles.tableHeader, textAlign: "right"}}>Total</th>
                      <th style={{...styles.tableHeader, width: "50px"}}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prescriptionItems.map((item, idx) => (
                      <tr key={idx} style={{ backgroundColor: "white" }}>
                        <td style={{...styles.tableCell, position: "relative", overflow: "visible"}}>
                          {!item.isManual ? (
                            <> <span style={{ fontWeight: "600" }}>{item.productName}</span><br/><span style={{ fontSize: "12px", color: "#94a3b8" }}>{item.strength}</span> </>
                          ) : (
                            <>
                              <input type="text" value={item.productName} placeholder="Search..." onFocus={() => togglePrescriptionDropdown(idx, true)} onChange={(e) => handlePrescriptionItemChange(idx, 'productName', e.target.value)} style={{...styles.input, borderColor: item.productId ? "#10b981" : "#cbd5e1"}} />
                              {item.showDropdown && (
                                <>
                                  <div style={{...styles.dropdownList, top: "45px"}}>
                                    {productList.filter(p => p.Name.toLowerCase().includes(item.productName.toLowerCase())).slice(0, 10).map(p => (
                                      <div key={p.Product_id} style={styles.dropdownItem} onClick={() => selectPrescriptionProduct(idx, p)} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#f8fafc"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "white"}> {p.Name} ({p.Strength}) - ₹{p.Unit_price} </div>
                                    ))}
                                  </div>
                                  <div style={{position:"fixed", top:0, left:0, width:"100%", height:"100%", zIndex: 40}} onClick={() => togglePrescriptionDropdown(idx, false)}></div>
                                </>
                              )}
                            </>
                          )}
                        </td>
                        <td style={styles.tableCell}>{item.form || '-'}</td>
                        <td style={{...styles.tableCell, textAlign: "right"}}>₹{item.unitPrice.toFixed(2)}</td>
                        <td style={{...styles.tableCell, textAlign: "center"}}> <input type="number" value={item.quantity} onChange={(e) => handlePrescriptionItemChange(idx, 'quantity', parseInt(e.target.value) || 0)} style={{ width: "70px", padding: "6px", textAlign: "center", border: "1px solid #cbd5e1", borderRadius: "4px" }} /> </td>
                        <td style={{...styles.tableCell, textAlign: "right", fontWeight: "600"}}> ₹{(item.quantity * item.unitPrice).toFixed(2)} </td>
                        <td style={styles.tableCell}> {item.isManual && ( <button onClick={() => removePrescriptionRow(idx)} style={{color: "#ef4444", background: "none", border: "none", cursor: "pointer"}}> <FaTimes /> </button> )} </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ padding: "10px", backgroundColor: "#f8fafc", borderTop: "1px solid #e2e8f0" }}>
                  <button onClick={addPrescriptionManualRow} style={{ color: "#2563eb", background: "none", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "14px", display: "flex", alignItems: "center", gap: "5px" }}> <FaPlus size={12} /> Add Another Line </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================= SCENARIO 2: WALK-IN PATIENT ======================= */}
        {createBy === 'Other patient' && (
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "15px", color: "#334155" }}>Patient Details</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px", marginBottom: "30px" }}>
              <div> <label style={styles.label}>Full Name</label> <input name="name" value={otherPatient.name} onChange={handlePatientChange} style={styles.input} /> </div>
              <div> <label style={styles.label}>Phone Number</label> <input name="phone" value={otherPatient.phone} onChange={handlePatientChange} style={styles.input} /> </div>
              <div> <label style={styles.label}>Email</label> <input name="email" value={otherPatient.email} onChange={handlePatientChange} style={styles.input} /> </div>
              <div> <label style={styles.label}>Gender</label> <select name="gender" value={otherPatient.gender} onChange={handlePatientChange} style={styles.input}> <option value="Male">Male</option> <option value="Female">Female</option> </select> </div>
              <div style={{ gridColumn: "span 4" }}> <label style={styles.label}>Address</label> <input name="address" value={otherPatient.address} onChange={handlePatientChange} style={styles.input} /> </div>
            </div>

            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "15px", color: "#334155" }}>Order Items</h3>
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", overflow: "visible" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{...styles.tableHeader, width: "40%"}}>Product Name</th>
                    <th style={styles.tableHeader}>Form</th>
                    <th style={styles.tableHeader}>Unit Price</th>
                    <th style={styles.tableHeader}>Quantity</th>
                    <th style={styles.tableHeader}>Total</th>
                    <th style={styles.tableHeader}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {manualItems.map((item, index) => (
                    <tr key={index}>
                      <td style={{...styles.tableCell, position: "relative", overflow: "visible"}}>
                        <input type="text" value={item.productName} placeholder="Type to search..." onFocus={() => toggleDropdown(index, true)} onChange={(e) => { handleManualItemChange(index, 'productName', e.target.value); toggleDropdown(index, true); }} style={{...styles.input, borderColor: item.productId ? "#10b981" : "#cbd5e1"}} />
                        {item.showDropdown && (
                          <>
                            <div style={{...styles.dropdownList, top: "45px"}}>
                              {productList.filter(p => p.Name.toLowerCase().includes(item.productName.toLowerCase())).slice(0, 10).map(p => (
                                <div key={p.Product_id} style={styles.dropdownItem} onClick={() => selectProduct(index, p)} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#f8fafc"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "white"}> {p.Name} ({p.Strength}) - ₹{p.Unit_price} </div>
                              ))}
                            </div>
                            <div style={{position:"fixed", top:0, left:0, width:"100%", height:"100%", zIndex: 40}} onClick={() => toggleDropdown(index, false)}></div>
                          </>
                        )}
                      </td>
                      <td style={styles.tableCell}>{item.form || '-'}</td>
                      <td style={styles.tableCell}>₹{item.unitPrice}</td>
                      <td style={styles.tableCell}> <input type="number" min="1" value={item.quantity} onChange={(e) => handleManualItemChange(index, 'quantity', parseInt(e.target.value))} style={{width: "60px", padding: "6px", border: "1px solid #cbd5e1", borderRadius: "4px"}} /> </td>
                      <td style={{...styles.tableCell, fontWeight: "600"}}>₹{(item.quantity * item.unitPrice).toFixed(2)}</td>
                      <td style={styles.tableCell}> <button onClick={() => removeManualRow(index)} style={{color: "#ef4444", background: "none", border: "none", cursor: "pointer"}}> <FaTimes /> </button> </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ padding: "10px", backgroundColor: "#f8fafc", borderTop: "1px solid #e2e8f0" }}>
                <button onClick={addManualRow} style={{ color: "#2563eb", background: "none", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "14px", display: "flex", alignItems: "center", gap: "5px" }}> <FaPlus size={12} /> Add Another Line </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================= FOOTER ======================= */}
        <div style={{ marginTop: "30px", borderTop: "1px solid #e2e8f0", paddingTop: "20px", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ width: "200px" }}>
            <label style={styles.label}>Payment Method</label>
            <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)} style={styles.input}> <option value="gpay">GPay</option> <option value="cash">Cash</option> <option value="gpay+cash">GPay + Cash</option> </select>
          </div>
          <div style={{ textAlign: "right", minWidth: "250px" }}>
             <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", color: "#64748b", fontSize: "14px" }}> <span>Subtotal:</span> <span>₹{grandTotal.toFixed(2)}</span> </div>
             <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", color: "#64748b", fontSize: "14px" }}> <span>Tax (15%):</span> <span>₹{tax.toFixed(2)}</span> </div>
             <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "12px", borderTop: "1px dashed #cbd5e1", fontWeight: "700", fontSize: "18px", color: "#1e293b" }}> <span>Grand Total:</span> <span>₹{finalTotal.toFixed(2)}</span> </div>
          </div>
        </div>

        <div style={{ marginTop: "30px", display: "flex", justifyContent: "flex-end", gap: "12px" }}>
           <button onClick={() => handleInvoiceAction('generate')} disabled={loading} style={styles.secondaryBtn}> <FaFileInvoice /> Generate Invoice </button>
           <button onClick={() => handleInvoiceAction('save_and_generate')} disabled={loading} style={styles.primaryBtn}> <FaSave /> Save & Generate Invoice </button>
        </div>
        
        {statusMsg.text && (
           <div style={{ marginTop: "15px", padding: "10px", borderRadius: "6px", fontSize: "14px", backgroundColor: statusMsg.type === 'error' ? '#fef2f2' : '#f0fdf4', color: statusMsg.type === 'error' ? '#ef4444' : '#16a34a', border: `1px solid ${statusMsg.type === 'error' ? '#fecaca' : '#bbf7d0'}` }}>
              {statusMsg.text}
           </div>
        )}

      </div>
    </div>
  );
}