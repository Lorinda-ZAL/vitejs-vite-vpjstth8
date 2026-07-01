import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { ClipboardCheck, Truck, ShieldAlert, FileCheck, Camera, CheckCircle, Loader2, Search, Info } from 'lucide-react';

export default function GateInModule() {
  // Master lists pulled from cloud manifest
  const [expectedContainers, setExpectedContainers] = useState<any[]>([]);
  const [loadingExpected, setLoadingExpected] = useState(true);

  // Active Selected Pre-Advice Record Cache Block
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [containerSearch, setContainerSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  // Mandatory Gate Input Fields Completed by Yard Operators
  const [transporter, setTransporter] = useState('');
  const [truckReg, setTruckReg] = useState('');
  const [physicalSeal, setPhysicalSeal] = useState('');

  // Handheld Inspection Camera Attachment States (All 4 slots active)
  const [photos, setPhotos] = useState({
    driversLicense: false,
    stampedPOD: false,
    containerDoor: false,
    sealPhoto: false
  });

  // Action Execution Processing States
  const [submitLoading, setSubmitLoading] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [mismatchError, setMismatchError] = useState<string | null>(null);

  // Load active pre-advice entries awaiting physical grounding at the gate
  async function fetchExpectedManifestQueue() {
    setLoadingExpected(true);
    const { data, error } = await supabase
      .from('container_inventory')
      .select('*')
      .eq('status', 'EXPECTED');

    if (!error && data) {
      setExpectedContainers(data);
    }
    setLoadingExpected(false);
  }

  useEffect(() => {
    fetchExpectedManifestQueue();
  }, []);

  // Filter expected arrivals based on text matching search box parameters
  const matchingArrivals = expectedContainers.filter(item =>
    item.container_nr.toUpperCase().includes(containerSearch.toUpperCase().trim())
  );

  function handleSelectContainer(record: any) {
    setSelectedRecord(record);
    setContainerSearch(record.container_nr);
    setShowDropdown(false);
    setMismatchError(null);
  }

  function capturePhoto(slot: 'driversLicense' | 'stampedPOD' | 'containerDoor' | 'sealPhoto') {
    setPhotos(prev => ({ ...prev, [slot]: true }));
  }

  // Core Processing Engine: Grounding Container Entry to Active Yard Grid
  async function handleGateInProcess(e: React.FormEvent) {
    e.preventDefault();
    setFormSuccess(false);
    setMismatchError(null);

    if (!selectedRecord) return alert('OPERATIONAL BLOCKED: You must choose an active incoming container code from the manifest list.');
    
    // Enforce all 4 mandatory photo captures prior to authorizing gate entry
    if (!photos.driversLicense || !photos.stampedPOD || !photos.containerDoor || !photos.sealPhoto) {
      return alert('OPERATIONAL BLOCKED: All 4 mandatory paperless verification photos must be captured before committing vehicle entry.');
    }
    
    if (!transporter || !truckReg || !physicalSeal) {
      return alert('All field logistics data rows are required to process terminal entry.');
    }

    setSubmitLoading(true);

    // Hard Security Discrepancy Gate: Verify input seal data matches manifest pre-advice registrations
    if (selectedRecord.seal_nr_expected) {
      const expectedSeal = selectedRecord.seal_nr_expected.trim().toUpperCase();
      const verifiedSeal = physicalSeal.trim().toUpperCase();

      if (expectedSeal !== verifiedSeal) {
        setSubmitLoading(false);
        setMismatchError(
          `CRITICAL DISCREPANCY ENCOUNTERED: Physical seal input [${verifiedSeal}] fails to align with manifest registration requirement [${expectedSeal}]. Gate Entry Blocked.`
        );
        return;
      }
    }

    // Update row record: Transition status to IN_YARD and stamp time parameters
    const { error: updateError } = await supabase
      .from('container_inventory')
      .update({
        status: 'IN_YARD',
        gate_in_at: new Date().toISOString(), // Day 1 storage metrics start tracking from this stamp
        transporter: transporter.toUpperCase().trim(),
        truck_reg: truckReg.toUpperCase().trim(),
        seal_nr_verified: physicalSeal.toUpperCase().trim()
      })
      .eq('transaction_nr', selectedRecord.transaction_nr);

    if (updateError) {
      setSubmitLoading(false);
      alert('Error updating container yard status: ' + updateError.message);
    } else {
      setContainerSearch('');
      setSelectedRecord(null);
      setTransporter('');
      setTruckReg('');
      setPhysicalSeal('');
      setPhotos({ driversLicense: false, stampedPOD: false, containerDoor: false, sealPhoto: false });
      setFormSuccess(true);
      setSubmitLoading(false);
      fetchExpectedManifestQueue(); // Refresh pre-advice drop queues
      setTimeout(() => setFormSuccess(false), 5000);
    }
  }
  return (
    <div className="max-w-xl mx-auto w-full space-y-4 text-xs font-semibold text-[#414042]">
      
      {/* Real-time Processing Notifications */}
      {formSuccess && (
        <div className="bg-emerald-500 text-neutral-950 p-4 rounded-lg font-black text-center text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 mb-4 animate-bounce">
          <FileCheck className="w-5 h-5" /> Container Successfully Grounded and Logged Inside Yard Stack!
        </div>
      )}

      {/* Discrepancy Halt Warning Notification Box */}
      {mismatchError && (
        <div className="bg-red-100 text-red-900 border-2 border-[#E31E24] p-5 rounded-lg shadow-2xl animate-pulse flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[#E31E24] font-black text-sm uppercase tracking-wide">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            Depot Security Discrepancy Active
          </div>
          <p className="text-xs font-bold leading-relaxed">{mismatchError}</p>
          <div className="border-t border-red-300 pt-3 flex justify-end">
            <button type="button" onClick={() => setMismatchError(null)} className="bg-neutral-900 text-white font-black px-4 py-2 rounded text-[10px] uppercase tracking-wider hover:bg-neutral-800">
              Clear & Reverify Inputs
            </button>
          </div>
        </div>
      )}

      {/* Main Handheld Interface Card */}
      <div className="bg-white rounded-lg p-5 shadow-2xl border-t-8 border-[#E31E24]">
        <div className="flex items-center gap-2 mb-4 text-[#E31E24] font-bold border-b border-neutral-200 pb-3">
          <ClipboardCheck className="w-5 h-5" />
          <h2 className="uppercase tracking-wide text-xs">Inbound Gate Scan & Grounding</h2>
        </div>
        
        <form onSubmit={handleGateInProcess} className="space-y-4">
          
          {/* Search Selection Field Layout */}
          <div className="relative">
            <label className="block text-neutral-600 mb-1 uppercase tracking-wider text-[10px]">Select Incoming Container Number</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
              <input 
                type="text" 
                placeholder={loadingExpected ? "Loading pre-advice lists..." : "Type or choose container"}
                disabled={loadingExpected}
                value={containerSearch}
                onChange={e => { setContainerSearch(e.target.value); setShowDropdown(true); setSelectedRecord(null); }}
                onFocus={() => setShowDropdown(true)}
                className="w-full bg-neutral-100 border-2 border-neutral-300 rounded p-2.5 pl-10 text-neutral-900 uppercase font-mono font-black text-sm tracking-wide focus:outline-none focus:border-[#E31E24]"
              />
            </div>

            {/* Custom Search Filter Dropdown Menu Overlay */}
            {showDropdown && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-neutral-200 shadow-2xl rounded-md max-h-52 overflow-y-auto z-50 text-xs font-bold divide-y divide-neutral-100">
                {matchingArrivals.map(item => (
                  <div 
                    key={item.transaction_nr} 
                    onClick={() => handleSelectContainer(item)}
                    className="p-3 hover:bg-neutral-50 cursor-pointer flex justify-between items-center text-neutral-900 font-mono"
                  >
                    <span>{item.container_nr} [{item.shipping_line}]</span>
                    <span className="text-[10px] bg-neutral-100 px-2 py-0.5 rounded font-sans text-neutral-500 uppercase">{item.iso_type}</span>
                  </div>
                ))}
                {matchingArrivals.length === 0 && (
                  <p className="p-4 text-center text-neutral-400 uppercase tracking-wide text-[10px]">No containers matching criteria found in pre-advice queue.</p>
                )}
              </div>
            )}
          </div>

          {/* Carrier Parameters Block */}
          <div className="bg-neutral-50 p-3.5 rounded border border-neutral-200 space-y-3">
            <div className="text-[#E31E24] font-black uppercase text-[10px] tracking-wider flex items-center gap-1">
              <Truck className="w-3.5 h-3.5" /> 1. Vehicle and Transporter Carrier Profiles
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-500 mb-1 uppercase tracking-wider text-[10px]">Transporter</label>
                <input type="text" required placeholder="e.g. WERDA CARGO" value={transporter} onChange={e => setTransporter(e.target.value)} className="w-full bg-white border-2 border-neutral-200 rounded p-2 text-neutral-900 uppercase font-bold focus:outline-none focus:border-[#E31E24]" />
              </div>
              <div>
                <label className="block text-neutral-500 mb-1 uppercase tracking-wider text-[10px]">Truck Registration</label>
                <input type="text" required placeholder="e.g. CA123456" value={truckReg} onChange={e => setTruckReg(e.target.value)} className="w-full bg-white border-2 border-neutral-200 rounded p-2 text-neutral-900 uppercase font-mono font-bold focus:outline-none focus:border-[#E31E24]" />
              </div>
            </div>
          </div>
          {selectedRecord && (
            <div className="bg-neutral-900 text-white rounded-lg p-4 space-y-3 shadow-inner border-l-4 border-[#E31E24]">
              <div className="text-[10px] font-black tracking-widest text-[#E31E24] uppercase flex items-center gap-1 font-mono">
                <Info className="w-3.5 h-3.5" /> LOCKED MANIFEST METADATA (READ ONLY)
              </div>
              
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] font-bold">
                <div className="flex justify-between border-b border-neutral-800 pb-1">
                  <span className="text-neutral-400">Vessel Name:</span>
                  <span className="uppercase text-white tracking-wide">{selectedRecord.vessel_name || '—'}</span>
                </div>
                <div className="flex justify-between border-b border-neutral-800 pb-1">
                  <span className="text-neutral-400">Type Allocation:</span>
                  <span className="text-red-400 uppercase tracking-widest font-black">{selectedRecord.container_type || 'DRY'}</span>
                </div>
                <div className="flex justify-between border-b border-neutral-800 pb-1">
                  <span className="text-neutral-400">Shipping Line:</span>
                  <span className="uppercase text-white">{selectedRecord.shipping_line}</span>
                </div>
                <div className="flex justify-between border-b border-neutral-800 pb-1">
                  <span className="text-neutral-400">ISO Profile:</span>
                  <span className="font-mono text-white">{selectedRecord.iso_type} ({selectedRecord.size}ft)</span>
                </div>
              </div>
            </div>
          )}

          {/* Physical Seal Reference Input */}
          <div className="bg-amber-50/60 p-3.5 border-2 border-amber-300 rounded-lg">
            <label className="block text-amber-900 font-bold mb-1 uppercase tracking-wider text-[10px]">Verified Physical Seal Number</label>
            <input type="text" required placeholder="Input seal nr on door" value={physicalSeal} onChange={e => setPhysicalSeal(e.target.value)} className="w-full bg-white border-2 border-amber-400 rounded p-2.5 text-neutral-900 font-mono font-bold tracking-widest uppercase focus:outline-none focus:border-[#E31E24]" />
          </div>

          {/* Paperless 4-Slot Uniform Photo Verification Capture Array */}
          <div className="bg-neutral-50 p-3.5 rounded border border-neutral-200 space-y-2.5">
            <div className="text-[#E31E24] font-black uppercase text-[10px] tracking-wider flex items-center gap-1 mb-1">
              <Camera className="w-3.5 h-3.5" /> 2. Paperless Verification Photo Capture
            </div>
            
            {/* Photo 1: Driver ID */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 1: Driver Identification / License Card</span>
              <button type="button" onClick={() => capturePhoto('driversLicense')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider transition-all flex items-center gap-1 ${
                photos.driversLicense ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white hover:bg-neutral-700'
              }`}>
                {photos.driversLicense ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}
              </button>
            </div>

            {/* Photo 2: Stamped POD */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 2: Stamped Proof of Delivery Document (POD)</span>
              <button type="button" onClick={() => capturePhoto('stampedPOD')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider transition-all flex items-center gap-1 ${
                photos.stampedPOD ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white hover:bg-neutral-700'
              }`}>
                {photos.stampedPOD ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}
              </button>
            </div>

            {/* Photo 3: Container Door Display */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 3: Rear Container Doors (Stenciled Marks)</span>
              <button type="button" onClick={() => capturePhoto('containerDoor')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider transition-all flex items-center gap-1 ${
                photos.containerDoor ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white hover:bg-neutral-700'
              }`}>
                {photos.containerDoor ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}
              </button>
            </div>

            {/* Photo 4: Physical Bolt Seal Close-Up Uniform Display */}
            <div className="flex items-center justify-between p-2 bg-white rounded border border-neutral-200">
              <span className="font-semibold text-neutral-600 text-[11px]">Photo 4: Close-Up Physical Bolt Seal Display</span>
              <button type="button" onClick={() => capturePhoto('sealPhoto')} className={`px-2.5 py-1 rounded font-black uppercase text-[9px] tracking-wider transition-all flex items-center gap-1 ${
                photos.sealPhoto ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white hover:bg-neutral-700'
              }`}>
                {photos.sealPhoto ? <><CheckCircle className="w-3 h-3" /> Recorded</> : 'Open Camera'}
              </button>
            </div>
          </div>

          {/* Form Commit Actions Trigger */}
          <button type="submit" disabled={submitLoading} className="w-full bg-[#E31E24] hover:bg-red-700 disabled:bg-neutral-400 text-white font-black py-3.5 px-4 rounded uppercase tracking-wider text-xs transition-colors shadow-md flex items-center justify-center gap-2">
            {submitLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Committing Gate Audit...</> : "SAVE"}
          </button>
        </form>
      </div>
    </div>
  );
}
