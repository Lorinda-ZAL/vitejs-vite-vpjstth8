import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Truck, FileCheck, Camera, CheckCircle, Loader2, Search, Info, AlertOctagon } from 'lucide-react';

export default function GateOutModule() {
  // Master lists pulled from active cloud manifest (Units grounded inside yard)
  const [yardContainers, setYardContainers] = useState<any[]>([]);
  const [loadingYard, setLoadingYard] = useState(true);

  // Active Selected Release Record Cache Block
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [containerSearch, setContainerSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  // Mandatory Gate Output Fields Completed by Yard Operators
  const [transporter, setTransporter] = useState('');
  const [truckReg, setTruckReg] = useState('');
  const [physicalSeal, setPhysicalSeal] = useState('');

  // Handheld Release Camera Attachment States (All 4 slots active)
  const [photos, setPhotos] = useState({
    driversLicense: false,
    stampedPOD: false,
    containerDoor: false,
    sealPhoto: false
  });

  // Action Execution Processing States
  const [submitLoading, setSubmitLoading] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  // Load active units that are physically grounded AND have been pre-advised for release by client
  async function fetchYardManifestQueue() {
    try {
      setLoadingYard(true);
      const { data, error } = await supabase
        .from('container_inventory')
        .select('*')
        .eq('status', 'IN_YARD')
        .eq('is_advised_release', true); // Gated filter constraint

      if (!error && data) {
        setYardContainers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingYard(false);
    }
  }

  useEffect(() => {
    fetchYardManifestQueue();
  }, []);

  // Filter client-advised inventory based on search parameters
  const matchingDepartures = yardContainers.filter(item =>
    item.container_nr && item.container_nr.toUpperCase().includes(containerSearch.toUpperCase().trim())
  );

  function handleSelectContainer(record: any) {
    setSelectedRecord(record);
    setContainerSearch(record.container_nr);
    setShowDropdown(false);
    setNotFoundError(null);
    
    // Auto-fill advised logistics from the client email pre-record to verify against
    if (record.advised_transporter) setTransporter(record.advised_transporter);
    if (record.advised_truck_reg) setTruckReg(record.advised_truck_reg);
  }

  function capturePhoto(slot: 'driversLicense' | 'stampedPOD' | 'containerDoor' | 'sealPhoto') {
    setPhotos(prev => ({ ...prev, [slot]: true }));
  }
  // Core Processing Engine: Safe-Gated Gate-Out Checkout Upgrades
  async function handleGateOutProcess(e: React.FormEvent) {
    e.preventDefault();
    setFormSuccess(false);
    setNotFoundError(null);

    if (!selectedRecord) {
      return alert('OPERATIONAL BLOCKED: You must choose an authorized departure container from the list.');
    }
    
    // Enforce all 4 mandatory photo captures prior to authorizing gate release
    if (!photos.driversLicense || !photos.stampedPOD || !photos.containerDoor || !photos.sealPhoto) {
      return alert('OPERATIONAL BLOCKED: All 4 mandatory paperless verification photos must be captured before committing vehicle checkout.');
    }

    if (!truckReg || !transporter) {
      return alert('All field logistics data rows are required to process terminal release.');
    }

    // STRICT DISCREPANCY GATE: Check driver/haulier profile details match client's release email instructions
    if (selectedRecord.advised_truck_reg && selectedRecord.advised_truck_reg.trim().toUpperCase() !== truckReg.trim().toUpperCase()) {
      return alert(`SECURITY WARNING: Input Truck Registration [${truckReg.toUpperCase()}] does not match the client's pre-advised manifest allocation [${selectedRecord.advised_truck_reg}]. Gate Release Blocked.`);
    }

    setSubmitLoading(true);

    // Step 2: Inject Gate-Out timestamp, log departure vehicle profile, and switch status flag to GATED_OUT
    const { error: updateError } = await supabase
      .from('container_inventory')
      .update({
        status: 'GATED_OUT',
        gate_out_at: new Date().toISOString(), 
        transporter: transporter.toUpperCase().trim(),
        truck_reg: truckReg.toUpperCase().trim(),
        seal_nr_verified: physicalSeal ? physicalSeal.toUpperCase().trim() : selectedRecord.seal_nr_verified
      })
      .eq('transaction_nr', selectedRecord.transaction_nr);

    if (updateError) {
      setSubmitLoading(false);
      alert('Error updating checkout parameters: ' + updateError.message);
    } else {
      setContainerSearch('');
      setSelectedRecord(null);
      setPhysicalSeal('');
      setTransporter('');
      setTruckReg('');
      setPhotos({ driversLicense: false, stampedPOD: false, containerDoor: false, sealPhoto: false });
      setFormSuccess(true);
      setSubmitLoading(false);
      fetchYardManifestQueue(); 
      setTimeout(() => setFormSuccess(false), 5000);
    }
  }
  return (
    <div className="max-w-xl mx-auto w-full space-y-4 text-xs font-semibold text-[#414042]">
      
      {/* Real-time Processing Notifications */}
      {formSuccess && (
        <div className="bg-amber-500 text-neutral-950 p-4 rounded-lg font-black text-center text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 mb-4 animate-bounce">
          <FileCheck className="w-5 h-5" /> Outbound Asset Cleared! Day Billing Log Suspended.
        </div>
      )}

      {/* Missing Container Warning Container Box */}
      {notFoundError && (
        <div className="bg-red-100 text-red-900 border-2 border-[#E31E24] p-5 rounded-lg shadow-2xl flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[#E31E24] font-black text-sm uppercase tracking-wide">
            <AlertOctagon className="w-6 h-6 shrink-0" /> Depot Tracking Exception
          </div>
          <p className="text-xs font-bold leading-relaxed">{notFoundError}</p>
          <div className="border-t border-red-300 pt-3 flex justify-end">
            <button type="button" onClick={() => setNotFoundError(null)} className="bg-neutral-900 text-white font-black px-4 py-2 rounded text-[10px] uppercase tracking-wider hover:bg-neutral-800">Acknowledge & Clear Exception</button>
          </div>
        </div>
      )}

      {/* Main Handheld Interface Card */}
      <div className="bg-white rounded-lg p-5 shadow-2xl border-t-8 border-[#E31E24]">
        <div className="flex items-center gap-2 mb-4 text-[#E31E24] font-bold border-b border-neutral-200 pb-3">
          <Truck className="w-5 h-5" />
          <h2 className="uppercase tracking-wide text-xs">Outbound Gate Cargo Release Checkout</h2>
        </div>
        
        <form onSubmit={handleGateOutProcess} className="space-y-4">
          
          {/* Search Selection Field Layout */}
          <div className="relative">
            <label className="block text-neutral-600 mb-1 uppercase tracking-wider text-[10px]">Select Outgoing Container (Pre-Advised Only)</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
              <input 
                type="text" 
                placeholder={loadingYard ? "Loading advised release list..." : "Type or choose container"}
                disabled={loadingYard}
                value={containerSearch}
                onChange={e => { setContainerSearch(e.target.value); setShowDropdown(true); setSelectedRecord(null); }}
                onFocus={() => setShowDropdown(true)}
                className="w-full bg-neutral-100 border-2 border-neutral-300 rounded p-2.5 pl-10 text-neutral-900 uppercase font-mono font-black text-sm tracking-wide focus:outline-none focus:border-[#E31E24]"
              />
            </div>

            {/* Custom Search Filter Dropdown Menu Overlay */}
            {showDropdown && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-neutral-200 shadow-2xl rounded-md max-h-52 overflow-y-auto z-50 text-xs font-bold divide-y divide-neutral-100">
                {matchingDepartures.map(item => (
                  <div key={item.transaction_nr} onClick={() => handleSelectContainer(item)} className="p-3 hover:bg-neutral-50 cursor-pointer flex justify-between items-center text-neutral-900 font-mono">
                    <span>{item.container_nr} [{item.shipping_line}]</span>
                    <span className="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-sans uppercase font-black">Pre-Advised Release</span>
                  </div>
                ))}
                {matchingDepartures.length === 0 && (
                  <p className="p-4 text-center text-neutral-400 uppercase tracking-wide text-[10px]">No container found matching client release clearance records.</p>
                )}
              </div>
            )}
          </div>

          {/* Carrier Parameters Block */}
          <div className="bg-neutral-50 p-3.5 rounded border border-neutral-200 space-y-3">
            <div className="text-[#E31E24] font-black uppercase text-[10px] tracking-wider flex items-center gap-1"><Truck className="w-3.5 h-3.5" /> 1. Vehicle and Transporter Carrier Profiles</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-500 mb-1 uppercase tracking-wider text-[10px]">Transporter</label>
                <input type="text" required placeholder="e.g. CONTAINER ROAD CARGO" value={transporter} onChange={e => setTransporter(e.target.value)} className="w-full bg-white border-2 border-neutral-200 rounded p-2 text-neutral-900 uppercase font-bold focus:outline-none focus:border-[#E31E24]" />
              </div>
              <div>
                <label className="block text-neutral-500 mb-1 uppercase tracking-wider text-[10px]">Truck Registration</label>
                <input type="text" required placeholder="e.g. CA 998-101" value={truckReg} onChange={e => setTruckReg(e.target.value)} className="w-full bg-white border-2 border-neutral-200 rounded p-2 text-neutral-900 uppercase font-mono font-bold focus:outline-none focus:border-[#E31E24]" />
              </div>
            </div>
          </div>
          {/* Dynamic Core Diagnostics: Yard Slot Location & Dynamic Destination Port Routing Indicator */}
          {selectedRecord && (
            <div className="grid grid-cols-2 gap-3">
              {/* Yard Stack Slot Matrix Module Placeholder Row */}
              <div className="bg-neutral-900 text-white rounded p-3 border-l-4 border-neutral-500 flex flex-col justify-center">
                <div className="text-[9px] font-black tracking-wider text-neutral-400 uppercase font-mono">Current Yard Storage Slot</div>
                <div className="text-xs font-black uppercase tracking-wide text-neutral-200 mt-0.5">
                  {selectedRecord.yard_slot ? selectedRecord.yard_slot : "ROW-B / BAY-04 (Ground Allocation pending)"}
                </div>
              </div>

              {/* Automatic Port vs Belcon Destination Router Block */}
              <div className={`rounded p-3 border-l-4 flex flex-col justify-center ${
                selectedRecord.sap_released || selectedRecord.sap_nr ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-red-50 border-[#E31E24] text-red-950'
              }`}>
                <div className="text-[9px] font-black tracking-wider uppercase font-mono opacity-70">Automated Dispatch Route</div>
                <div className="text-xs font-black uppercase tracking-wide mt-0.5">
                  {selectedRecord.sap_released || selectedRecord.sap_nr ? "🚚 Route to Belcon Terminal (SAP Flag Verified)" : "🚢 Route to Port Terminal (No SAP Flag)"}
                </div>
              </div>
            </div>
          )}

          {/* Physical Seal Reference Input */}
          <div className="bg-amber-50/60 p-3.5 border-2 border-amber-300 rounded-lg">
            <label className="block text-amber-900 font-bold mb-1 uppercase tracking-wider text-[10px]">Verified Physical Seal Number</label>
            <input type="text" placeholder="Leave empty to retain Gate-In Seal" value={physicalSeal} onChange={e => setPhysicalSeal(e.target.value)} className="w-full bg-white border-2 border-amber-400 rounded p-2.5 text-neutral-900 font-mono font-bold tracking-widest uppercase focus:outline-none focus:border-[#E31E24]" />
          </div>

          {/* Paperless 4-Slot Uniform Photo Verification Capture Array */}
          <div className="bg-neutral-50 p-3.5 rounded border border-neutral-200 space-y-2.5">
            <div className="text-[#E31E24] font-black uppercase text-[10px] tracking-wider flex items-center gap-1 mb-1"><Camera className="w-3.5 h-3.5" /> 2. Paperless Verification Photo Capture</div>
            
            {/* Photo 1: Driver ID */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 1: Driver Identification / License Card</span>
              <button type="button" onClick={() => capturePhoto('driversLicense')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider flex items-center gap-1 ${photos.driversLicense ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white'}`}>{photos.driversLicense ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}</button>
            </div>

            {/* Photo 2: Stamped POD */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 2: Stamped Proof of Delivery Document (POD)</span>
              <button type="button" onClick={() => capturePhoto('stampedPOD')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider flex items-center gap-1 ${photos.stampedPOD ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white'}`}>{photos.stampedPOD ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}</button>
            </div>

            {/* Photo 3: Container Door Display */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 3: Rear Container Doors (Stenciled Marks)</span>
              <button type="button" onClick={() => capturePhoto('containerDoor')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider flex items-center gap-1 ${photos.containerDoor ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white'}`}>{photos.containerDoor ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}</button>
            </div>

            {/* Photo 4: Physical Bolt Seal Close-Up Uniform Display */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 4: Close-Up Physical Bolt Seal Display</span>
              <button type="button" onClick={() => capturePhoto('sealPhoto')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider flex items-center gap-1 ${photos.sealPhoto ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white'}`}>{photos.sealPhoto ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}</button>
            </div>
          </div>

          {/* Form Commit Actions Trigger */}
          <div className="pt-2">
            <button type="submit" disabled={submitLoading} className="w-full bg-[#E31E24] hover:bg-red-700 disabled:bg-neutral-400 text-white font-black py-3.5 px-4 rounded uppercase tracking-wider text-xs transition-colors shadow-md flex items-center justify-center gap-2">
              {submitLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Authorizing Exit...</> : "Authorize Vehicle Depot Release"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
