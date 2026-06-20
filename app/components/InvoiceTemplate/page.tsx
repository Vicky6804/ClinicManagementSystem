import React, { forwardRef } from "react";

interface InvoiceProps {
  data?: {
    patientName: string;
    patientAddress: string;
    patientPhone: string;
    age: string | number;
    sex: string;
    weight: string;
    bp: string;
    diagnosis: string;
    items: any[];
  };
}

const defaultInvoiceData: Required<NonNullable<InvoiceProps["data"]>> = {
  patientName: "Patient Name",
  patientAddress: "Patient Address",
  patientPhone: "0000000000",
  age: "N/A",
  sex: "N/A",
  weight: "N/A",
  bp: "N/A",
  diagnosis: "N/A",
  items: [],
};

const InvoiceTemplate = forwardRef<HTMLDivElement, InvoiceProps>(
  ({ data = defaultInvoiceData }, ref) => {
    return (
      // A4 Container
      <div
        ref={ref}
        className="w-[210mm] min-h-[297mm] bg-white text-black font-sans box-border relative leading-snug"
      >
        {/* Main Inner Border Wrapper */}
        <div className="h-full border-[3px] border-black m-2 flex flex-col justify-between min-h-[290mm] relative">
          {/* --- TOP SECTION --- */}
          <div>
            {/* HEADER */}
            <header className="text-center pt-5 pb-2">
              <h1
                className="text-5xl font-serif font-black tracking-wide text-gray-800 uppercase drop-shadow-md"
                style={{ textShadow: "3px 3px 0px #e5e5e5" }}
              >
                THANGAM CLINIC
              </h1>
              <p className="font-bold text-sm tracking-[0.2em] mt-2 border-b-2 border-black w-fit mx-auto px-4 pb-1">
                SKIN | HAIR | LASER | GENERAL HEALTH CARE
              </p>
            </header>

            {/* DOCTORS */}
            <section className="grid grid-cols-2 border-y-[3px] border-black divide-x-[3px] divide-black mt-2">
              {/* Left Doctor */}
              <div className="p-2 pl-4">
                <h2 className="font-extrabold text-xl font-serif">
                  Dr.Rajarajan Thangaraj
                </h2>
                <p className="text-xs font-bold text-right mr-2">
                  MBBS., MD (DVL), FAM
                </p>
                <div className="text-sm mt-1 leading-tight text-gray-800 font-medium">
                  <p>Consultant Dermatologist,</p>
                  <p>Dermatosurgeon & Cosmetologist</p>
                </div>
              </div>
              {/* Right Doctor */}
              <div className="p-2 pl-4">
                <h2 className="font-extrabold text-xl font-serif">
                  Dr.Nivetha Nachimuthu
                </h2>
                <p className="text-xs font-bold text-right mr-2">
                  MBBS.,D.Fam.Med (NBEMS).,CPCDM, FAM
                </p>
                <div className="text-sm mt-1 leading-tight text-gray-800 font-medium">
                  <p>Consultant Family Physician and</p>
                  <p>Diabetologist</p>
                </div>
              </div>
            </section>

            {/* PATIENT DETAILS */}
            <section className="px-4 py-3 text-sm font-semibold leading-loose border-b-[3px] border-black">
              <div className="flex justify-between items-start">
                {/* Left Side */}
                <div className="w-[65%] space-y-2">
                  <div className="flex items-baseline">
                    <span className="w-20 shrink-0 text-gray-700">Name :</span>
                    <span className="uppercase text-lg">
                      {data.patientName}
                    </span>
                  </div>
                  <div className="flex items-baseline">
                    <span className="w-20 shrink-0 text-gray-700">
                      Address :
                    </span>
                    <span>{data.patientAddress}</span>
                  </div>
                  <div className="flex items-baseline">
                    <span className="w-20 shrink-0 text-gray-700">Ph No :</span>
                    <span>{data.patientPhone}</span>
                  </div>
                </div>

                {/* Right Side */}
                <div className="w-[35%] space-y-2">
                  <div className="flex items-baseline">
                    <span className="w-20 text-gray-700">Age / Sex :</span>
                    <span>
                      {data.age}/{data.sex}
                    </span>
                    <span className="ml-4 mr-1 text-gray-700">Wt :</span>
                    <span>{data.weight}</span>
                  </div>
                  <div className="flex items-baseline">
                    <span className="w-20 text-gray-700">BP :</span>
                    <span>{data.bp}</span>
                  </div>
                </div>
              </div>

              {/* Diagnosis */}
              <div className="mt-4 flex items-baseline">
                <span className="text-gray-700 mr-2">
                  Provisional Diagnosis :
                </span>
                <span className="font-bold text-lg">{data.diagnosis}</span>
              </div>
              <p className="text-[10px] text-gray-500 ml-[150px] -mt-1">
                (Differential)
              </p>
            </section>
          </div>

          {/* --- PRESCRIPTION TABLE AREA --- */}
          <div className="flex-grow relative flex flex-col">
            {/* Rx Symbol */}
            <div className="absolute left-3 top-3 z-10">
              <div className="bg-black text-white rounded-full w-10 h-10 flex items-center justify-center text-3xl font-serif font-bold pt-1 pr-1">
                R<span className="text-sm align-super -ml-0.5">x</span>
              </div>
            </div>

            {/* The Grid Layout */}
            <div className="flex flex-grow items-stretch">
              {/* LEFT SIDE: Medicine List */}
              <div className="flex-grow pt-16 px-6 pb-4">
                <div className="space-y-6">
                  {data.items.map((item, i) => (
                    <div
                      key={i}
                      className="min-h-[30px] flex flex-col justify-center"
                    >
                      <p className="font-bold text-lg">{item.productName}</p>
                      {/* Optional: Show strength if needed, or remove to match image exactly */}
                      {/* <p className="text-xs text-gray-500">{item.form} {item.strength}</p> */}
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT SIDE: Frequency Grid */}
              <div className="w-[120px] border-l-[3px] border-black flex flex-col shrink-0">
                {/* Grid Header (Tamil Rotated) */}
                <div className="h-28 border-b border-black flex bg-gray-50 text-sm">
                  <div className="flex-1 border-r border-black relative">
                    <span className="absolute bottom-4 left-1/2 -translate-x-1/2 -rotate-90 whitespace-nowrap font-bold origin-center">
                      காலை
                    </span>
                  </div>
                  <div className="flex-1 border-r border-black relative">
                    <span className="absolute bottom-4 left-1/2 -translate-x-1/2 -rotate-90 whitespace-nowrap font-bold origin-center">
                      மதியம்
                    </span>
                  </div>
                  <div className="flex-1 border-r border-black relative">
                    <span className="absolute bottom-4 left-1/2 -translate-x-1/2 -rotate-90 whitespace-nowrap font-bold origin-center">
                      மாலை
                    </span>
                  </div>
                  <div className="flex-1 relative">
                    <span className="absolute bottom-4 left-1/2 -translate-x-1/2 -rotate-90 whitespace-nowrap font-bold origin-center">
                      இரவு
                    </span>
                  </div>
                </div>

                {/* Grid Values (Aligned with Medicines) */}
                <div className="flex-grow pt-[34px] pb-4 flex flex-col space-y-6">
                  {/* Note: The 'space-y-6' here must match the 'space-y-6' in the medicine list above */}
                  {data.items.map((item, i) => (
                    <div
                      key={i}
                      className="h-[30px] flex items-center text-lg font-bold"
                    >
                      <div className="flex-1 text-center">
                        {item.morning ? "1" : "-"}
                      </div>
                      <div className="flex-1 text-center">
                        {item.afternoon ? "1" : "-"}
                      </div>
                      <div className="flex-1 text-center">
                        {item.evening ? "1" : "-"}
                      </div>
                      <div className="flex-1 text-center">
                        {item.night ? "1" : "-"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* --- BOTTOM SECTION --- */}
          <div>
            {/* Note & Signature */}
            <div className="px-4 pb-2 flex justify-between items-end">
              <p className="text-xs font-bold mb-2">
                மறுமுறை வரும் போது இந்த சீட்டை எடுத்து வரவும்.
              </p>
              <div className="text-center mb-1">
                <div className="h-10 w-40"></div> {/* Spacer for actual sign */}
                <p className="text-xs font-bold border-t border-black pt-1 px-2">
                  Signature of the Doctor
                </p>
              </div>
            </div>

            {/* Black Footer */}
            <footer className="bg-[#231f20] text-white p-3 text-[10px] flex">
              <div className="w-1/2 border-r border-gray-500 pr-2 leading-relaxed">
                <p className="font-bold text-sm mb-1 text-white">
                  Ph No : 63744 73768
                </p>
                <p>இடம் : KRS காம்ப்ளக்ஸ், பேருந்து நிலையம் எதிரில்,</p>
                <p className="pl-8">ஒட்டன்சத்திரம்-624 619.</p>
              </div>
              <div className="w-1/2 pl-2 text-right leading-relaxed">
                <p className="font-bold text-white">
                  பார்வை நேரம் : திங்கள் முதல் சனி
                </p>
                <p>காலை 10.00 மணிமுதல் மதியம் 1.30 மணிவரை,</p>
                <p>மாலை 5.00 மணிமுதல் இரவு 8.30 மணிவரை</p>
                <p className="italic text-gray-300 mt-1">
                  வியாழன் மாலை மட்டும், ஞாயிறு விடுமுறை
                </p>
              </div>
            </footer>
          </div>
        </div>
      </div>
    );
  },
);

InvoiceTemplate.displayName = "InvoiceTemplate";
export default InvoiceTemplate;
