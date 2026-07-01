import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Search, Loader2, Wrench, ShieldAlert, Sparkles, Layers, ShieldCheck, CheckSquare, Square } from 'lucide-react';

export default function InspectionModule() {
  // Master manifest lists pulled directly from cloud yard inventory
  const [pendingContainers, setPendingContainers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Selected Inspection Record Cache Blocks
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  // Condition Path Selection: 'SOUND' (Clean & Grade) or 'DAMAGED' (Repair Hold)
  const [conditionPath, setConditionPath] = useState<'SOUND' | 'DAMAGED' | null>(null);

  // Turnaround Grading Parameters Input Field Hooks
  const [containerGrade, setContainerGrade] = useState('GRADE_A');
  const [gradeSlot, setGradeSlot] = useState('');
  const [damageNotes, setDamageNotes] = useState('');

  // MACS Target Work Item Checkbox States
  const [workItems, setWorkItems] = useState({
    drySweep: false,
    standardWash: false,
    chemicalWash: false,
    hazLabelRemoval: false,
    photosOnRequest: false,
    layOutInspection: false,
    preAllocationFee: false
  });

  // Processing Action Execution Tracking States
  const [submitLoading, setSubmitLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  // Download active units that are physically in the yard but have not been inspected yet
  async function loadPendingInspections() {
    setLoading(true);
    const { data, error } = await supabase
      .from('container_inventory')
      .select('*')
      .eq('status', 'IN_YARD')
      .eq('inspection_status', 'PENDING');

    if (!error && data) {
      setPendingContainers(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadPendingInspections();
  }, []);

  // Filter pending units based on search queries typed by yard surveyors
  const matchingContainers = pendingContainers.filter(item =>
    item.container_nr && item.container_nr.toUpperCase().includes(searchQuery.toUpperCase().trim())
  );

  function handleSelectContainer(record: any) {
    setSelectedRecord(record);
    setSearchQuery(record.container_nr);
    setShowDropdown(false);
    setConditionPath(null);
    // Reset work items checkboxes for the next entry selection
    setWorkItems({
      drySweep: false,
      standardWash: false,
      chemicalWash: false,
      hazLabelRemoval: false,
      photosOnRequest: false,
      layOutInspection: false,
      preAllocationFee: false
    });
  }

  // Toggle helper for individual work item selection
  function toggleWorkItem(key: keyof typeof workItems) {
    setWorkItems(prev => ({ ...prev, [key]: !prev[key] }));
  }
  async function handleProcessInspection(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRecord) return alert('OPERATIONAL BLOCKED: You must select a valid active container record first.');
    if (!conditionPath) return alert('OPERATIONAL BLOCKED: You must make a structural condition choice.');
    if (conditionPath === 'SOUND' && !gradeSlot) return alert('LOGISTICS ERROR: Grade stack slot coordinates are required.');
    if (conditionPath === 'DAMAGED' && !damageNotes) return alert('LOGISTICS ERROR: Damage details must be itemized.');

    setSubmitLoading(true);

    const isSound = conditionPath === 'SOUND';
    const updatedStatus = isSound ? 'AVAILABLE' : 'REPAIR_HOLD';
    
    // Automatically flags wash bay queueing requirements if any cleaning checkboxes are checked
    const needsWashBay = workItems.standardWash || workItems.chemicalWash || workItems.drySweep;
    const updatedInspectionStatus = isSound ? (needsWashBay ? 'WASH_BAY' : 'CLEANED') : 'REPAIR_HOLD';

    // Formulate a compact billing array summary text based on size metrics
    const sizeSuffix = selectedRecord.size === 40 ? "40'" : "20'";
    const servicesLogged: string[] = [];
    if (workItems.layOutInspection) servicesLogged.push("Lay Out Inspection");
    if (workItems.preAllocationFee) servicesLogged.push("Pre-Allocation Fee");
    if (workItems.drySweep) servicesLogged.push(`Dry Sweep - ${sizeSuffix}`);
    if (workItems.standardWash) servicesLogged.push(`Standard Wash - ${sizeSuffix}`);
    if (workItems.chemicalWash) servicesLogged.push(`Chemical Wash - ${sizeSuffix} Dry`);
    if (workItems.hazLabelRemoval) servicesLogged.push("Haz Label Removal");
    if (workItems.photosOnRequest) servicesLogged.push("Photos on Request");

    const { error } = await supabase
      .from('container_inventory')
      .update({
        status: updatedStatus,
        inspection_status: updatedInspectionStatus,
        container_grade: isSound ? containerGrade : '—',
        yard_stack_grade_slot: isSound ? gradeSlot.toUpperCase().trim() : '—',
        damage_notes: !isSound ? damageNotes.toUpperCase().trim() : null,
        cleaning_services_performed: servicesLogged.join(', '),
        repair_quote_sent: false,
        repair_quote_approved: false,
        last_inspected_at: new Date().toISOString()
      })
      .eq('transaction_nr', selectedRecord.transaction_nr);

    setSubmitLoading(false);

    if (error) {
      alert('Inspection commitment rejected by server: ' + error.message);
    } else {
      setSuccess(true);
      setSelectedRecord(null);
      setSearchQuery('');
      setConditionPath(null);
      setGradeSlot('');
      setDamageNotes('');
      loadPendingInspections();
      setTimeout(() => setSuccess(false), 4000);
    }
  }
  return (
    <div className="max-w-xl mx-auto w-full space-y-4 text-xs font-semibold text-[#414042]">
      
      {success && (
        <div className="bg-emerald-500 text-neutral-950 p-4 rounded-lg font-black text-center text-xs uppercase tracking-wider shadow flex items-center justify-center gap-2 mb-4 animate-bounce">
          <ShieldCheck className="w-5 h-5" /> Technical Inspection Log Stamped Successfully!
        </div>
      )}

      <div className="bg-white rounded-lg p-5 shadow-2xl border-t-8 border-neutral-900">
        <div className="flex items-center gap-2 mb-4 text-neutral-800 font-bold border-b border-neutral-200 pb-3">
          <Wrench className="w-5 h-5 text-[#E31E24]" />
          <h2 className="uppercase tracking-wide text-xs">Technical Yard Structural Inspection</h2>
        </div>

        <form onSubmit={handleProcessInspection} className="space-y-4">
          
          <div className="relative text-left">
            <label className="block text-neutral-600 mb-1 uppercase tracking-wider text-[10px]">Select Grounded Container for Survey</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
              <input 
                type="text" 
                placeholder={loading ? "Loading uninspected stack logs..." : "Type or choose container ID"}
                disabled={loading}
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setShowDropdown(true); setSelectedRecord(null); }}
                onFocus={() => setShowDropdown(true)}
                className="w-full bg-neutral-100 border-2 border-neutral-300 rounded p-2.5 pl-10 text-neutral-900 uppercase font-mono font-black text-sm tracking-wide focus:outline-none focus:border-neutral-900"
              />
            </div>

            {showDropdown && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-neutral-200 shadow-2xl rounded-md max-h-52 overflow-y-auto z-50 text-xs font-bold divide-y divide-neutral-100">
                {matchingContainers.map(item => (
                  <div key={item.transaction_nr} onClick={() => handleSelectContainer(item)} className="p-3 hover:bg-neutral-50 cursor-pointer flex justify-between items-center text-neutral-900 font-mono">
                    <span>{item.container_nr} [{item.shipping_line}]</span>
                    <span className="text-[10px] bg-neutral-100 px-2 py-0.5 rounded font-sans text-neutral-500 uppercase">{item.iso_type} ({item.size}ft)</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedRecord && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button 
                  type="button" 
                  onClick={() => setConditionPath('SOUND')}
                  className={`p-4 rounded-lg border-2 flex flex-col items-center justify-center gap-2 transition-all ${
                    conditionPath === 'SOUND' ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-neutral-50 border-neutral-200 text-neutral-500 hover:border-neutral-300'
                  }`}
                >
                  <Sparkles className={`w-6 h-6 ${conditionPath === 'SOUND' ? 'text-emerald-600':'text-neutral-400'}`} />
                  <div className="font-black uppercase tracking-wide text-xs">Sound Turnaround</div>
                  <p className="text-[9px] text-center font-normal opacity-70 leading-none mt-0.5">Structure intact. Ready for washing, sorting and grading.</p>
                </button>

                <button 
                  type="button" 
                  onClick={() => setConditionPath('DAMAGED')}
                  className={`p-4 rounded-lg border-2 flex flex-col items-center justify-center gap-2 transition-all ${
                    conditionPath === 'DAMAGED' ? 'bg-red-50 border-[#E31E24] text-red-950' : 'bg-neutral-50 border-neutral-200 text-neutral-500 hover:border-neutral-300'
                  }`}
                >
                  <ShieldAlert className={`w-6 h-6 ${conditionPath === 'DAMAGED' ? 'text-[#E31E24]':'text-neutral-400'}`} />
                  <div className="font-black uppercase tracking-wide text-xs">Damaged Structure</div>
                  <p className="text-[9px] text-center font-normal opacity-70 leading-none mt-0.5">Defects found. Hold asset for estimator review.</p>
                </button>
              </div>
              {conditionPath === 'SOUND' && (
                <div className="bg-emerald-50/50 p-4 border border-emerald-200 rounded-lg space-y-4 text-left">
                  <div className="text-emerald-800 font-black uppercase text-[10px] font-mono flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Turnaround Grading & Sorting Parameters</div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-500 uppercase text-[9px] mb-1">Assigned Cargo Grade</label>
                      <select 
                        value={containerGrade} 
                        onChange={e => setContainerGrade(e.target.value)} 
                        className="w-full bg-white border rounded p-2 text-neutral-900 font-bold uppercase text-xs focus:outline-none cursor-pointer"
                      >
                        <option value="GRADE_A">Grade A (Food Grade Certified) 🍏</option>
                        <option value="GRADE_B">Grade B (Standard Reuse)</option>
                        <option value="GRADE_C">Grade C (Damaged / Scrap Staging)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-neutral-500 uppercase text-[9px] mb-1">Yard Stack Allocation Slot</label>
                      <input type="text" required placeholder="e.g. ROW-A1/BAY-04" value={gradeSlot} onChange={e => setGradeSlot(e.target.value)} className="w-full bg-white border rounded p-2 text-neutral-900 font-bold font-mono focus:outline-none uppercase" />
                    </div>
                  </div>

                  {/* MACS Billable Cleaning Action Work Checklist Options */}
                  <div className="border-t border-emerald-200 pt-3 space-y-2">
                    <label className="block text-neutral-600 uppercase text-[9px] font-mono font-black tracking-wider mb-1">📋 Log Executed Services performed ({selectedRecord.size}ft Unit)</label>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div onClick={() => toggleWorkItem('layOutInspection')} className="flex items-center gap-2 p-2 bg-white rounded border border-neutral-200 cursor-pointer select-none hover:bg-neutral-50">
                        {workItems.layOutInspection ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-neutral-300" />}
                        <span className="text-[10px]">Lay Out Inspection</span>
                      </div>
                      <div onClick={() => toggleWorkItem('preAllocationFee')} className="flex items-center gap-2 p-2 bg-white rounded border border-neutral-200 cursor-pointer select-none hover:bg-neutral-50">
                        {workItems.preAllocationFee ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-neutral-300" />}
                        <span className="text-[10px]">Pre-Allocation Fee</span>
                      </div>
                      <div onClick={() => toggleWorkItem('drySweep')} className="flex items-center gap-2 p-2 bg-white rounded border border-neutral-200 cursor-pointer select-none hover:bg-neutral-50">
                        {workItems.drySweep ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-neutral-300" />}
                        <span className="text-[10px]">Dry Sweep - {selectedRecord.size}ft</span>
                      </div>
                      <div onClick={() => toggleWorkItem('standardWash')} className="flex items-center gap-2 p-2 bg-white rounded border border-neutral-200 cursor-pointer select-none hover:bg-neutral-50">
                        {workItems.standardWash ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-neutral-300" />}
                        <span className="text-[10px]">Standard Wash - {selectedRecord.size}ft</span>
                      </div>
                      <div onClick={() => toggleWorkItem('chemicalWash')} className="flex items-center gap-2 p-2 bg-white rounded border border-neutral-200 cursor-pointer select-none hover:bg-neutral-50">
                        {workItems.chemicalWash ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-neutral-300" />}
                        <span className="text-[10px]">Chemical Wash - {selectedRecord.size}ft Dry</span>
                      </div>
                      <div onClick={() => toggleWorkItem('hazLabelRemoval')} className="flex items-center gap-2 p-2 bg-white rounded border border-neutral-200 cursor-pointer select-none hover:bg-neutral-50">
                        {workItems.hazLabelRemoval ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-neutral-300" />}
                        <span className="text-[10px]">Haz Label Removal /per label</span>
                      </div>
                      <div onClick={() => toggleWorkItem('photosOnRequest')} className="flex items-center gap-2 p-2 bg-white rounded border border-neutral-200 cursor-pointer select-none hover:bg-neutral-50 col-span-1 sm:col-span-2">
                        {workItems.photosOnRequest ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-neutral-300" />}
                        <span className="text-[10px]">Photos on Request /per photo</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {conditionPath === 'DAMAGED' && (
                <div className="bg-red-50/50 p-4 border border-red-200 rounded-lg space-y-2 text-left">
                  <div className="text-red-900 font-black uppercase text-[10px] font-mono flex items-center gap-1">⚠️ Itemize Structural Damages</div>
                  <label className="block text-neutral-500 uppercase text-[9px]">Survey Damage Notes</label>
                  <textarea required rows={3} placeholder="Describe defects (e.g., Roof puncture, crossmember buckling, left door hinge warp)" value={damageNotes} onChange={e => setDamageNotes(e.target.value)} className="w-full bg-white border p-2 rounded uppercase text-neutral-900 font-semibold text-xs focus:outline-none" />
                </div>
              )}

              <div className="pt-2">
                <button type="submit" disabled={submitLoading} className="w-full bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-400 text-white font-black py-3 px-4 rounded uppercase tracking-wider text-xs transition-colors shadow-md flex items-center justify-center gap-2">
                  {submitLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Stamping Log...</> : "Authorize Technical Condition Record"}
                </button>
              </div>
            </div>
          )}

        </form>
      </div>
    </div>
  );
}
