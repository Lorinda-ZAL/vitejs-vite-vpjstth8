import React, { useState } from 'react';
import { Camera, FileText, User, CheckCircle2 } from 'lucide-react';

export default function PhotoCaptureModule() {
  const [photos, setPhotos] = useState({
    driversLicense: false,
    stampedPOD: false,
    containerDoor: false
  });

  function simulateCapture(slot: 'driversLicense' | 'stampedPOD' | 'containerDoor') {
    setPhotos(prev => ({ ...prev, [slot]: true }));
  }

  return (
    <div className="bg-white text-[#414042] rounded-lg p-5 shadow-2xl border-t-8 border-[#E31E24] max-w-xl mx-auto mt-6">
      <div className="flex items-center gap-2 mb-4 text-[#E31E24] font-bold border-b border-neutral-200 pb-3">
        <Camera className="w-5 h-5" />
        <h2 className="uppercase tracking-wide text-xs">Paperless Inspection Image Capture</h2>
      </div>

      <p className="text-[11px] text-neutral-500 font-medium mb-4 leading-relaxed">
        OPERATIONAL REQUIREMENT: Yard staff must use device cameras to record high-clarity images before committing gate-in clearance.
      </p>

      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between p-3 rounded-lg border-2 border-dashed bg-neutral-50 border-neutral-300">
          <div className="flex items-center gap-2 font-semibold">
            <User className="w-4 h-4 text-neutral-400" />
            <span>Photo 1: Driver's License / ID</span>
          </div>
          <button 
            type="button"
            onClick={() => simulateCapture('driversLicense')}
            className={`px-3 py-1.5 rounded uppercase font-black tracking-wider text-[10px] transition-all flex items-center gap-1 ${
              photos.driversLicense ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white hover:bg-neutral-700 shadow-sm'
            }`}
          >
            {photos.driversLicense ? 'Captured' : 'Trigger Camera'}
          </button>
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg border-2 border-dashed bg-neutral-50 border-neutral-300">
          <div className="flex items-center gap-2 font-semibold">
            <FileText className="w-4 h-4 text-neutral-400" />
            <span>Photo 2: Stamped Proof of Delivery (POD)</span>
          </div>
          <button 
            type="button"
            onClick={() => simulateCapture('stampedPOD')}
            className={`px-3 py-1.5 rounded uppercase font-black tracking-wider text-[10px] transition-all flex items-center gap-1 ${
              photos.stampedPOD ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white hover:bg-neutral-700 shadow-sm'
            }`}
          >
            {photos.stampedPOD ? 'Captured' : 'Trigger Camera'}
          </button>
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg border-2 border-dashed bg-neutral-50 border-neutral-300">
          <div className="flex items-center gap-2 font-semibold">
            <Camera className="w-4 h-4 text-neutral-400" />
            <span>Photo 3: Container Door Display (BIC Marks)</span>
          </div>
          <button 
            type="button"
            onClick={() => simulateCapture('containerDoor')}
            className={`px-3 py-1.5 rounded uppercase font-black tracking-wider text-[10px] transition-all flex items-center gap-1 ${
              photos.containerDoor ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-neutral-800 text-white hover:bg-neutral-700 shadow-sm'
            }`}
          >
            {photos.containerDoor ? 'Captured' : 'Trigger Camera'}
          </button>
        </div>
      </div>
    </div>
  );
}
