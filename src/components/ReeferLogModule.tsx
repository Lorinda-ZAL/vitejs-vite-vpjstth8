import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Search, Loader2, Thermometer, ShieldAlert, CheckCircle, RefreshCw, Layers } from 'lucide-react';

export default function ReeferLogModule() {
  // Live refrigerated manifest list pulled directly from the yard stack
  const [reeferContainers, setReeferContainers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected container tracking states
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  // Climate evaluation tracking parameters input fields hooks
  const [tempSetting, setTempSetting] = useState<string>(''); // Displays read-only target setting
  const [tempActual, setTempActual] = useState<string>('');
  const [machineryNotes, setMachineryNotes] = useState<string>('');

  // Transaction state tracking
  const [submitLoading, setSubmitLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  // Download active units that are physically inside the yard AND flagged as REEFER structures
  async function loadActiveReeferStack() {
    setLoading(true);
    const { data, error } = await supabase
      .from('container_inventory')
      .select('*')
      .eq('status', 'IN_YARD')
      .eq('container_type', 'REEFER');

    if (!error && data) {
      setReeferContainers(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadActiveReeferStack();
  }, []);

  // Filter reefer units based on search queries typed by cold-chain technicians
  const matchingReefers = reeferContainers.filter(item =>
    item.container_nr && item.container_nr.toUpperCase().includes(searchQuery.toUpperCase().trim())
  );

  function handleSelectReefer(record: any) {
    setSelectedRecord(record);
    setSearchQuery(record.container_nr);
    setShowDropdown(false);
    
    // Grabs the fixed historical temperature_setting from the database record
    setTempSetting(record.temperature_setting !== null ? String(record.temperature_setting) : '0.0');
    setTempActual('');
    setMachineryNotes('');
  }
  async function handleCommitThermalLog(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRecord) return alert('OPERATIONAL BLOCKED: Choose an active reefer unit first.');
    if (!tempActual) return alert('CLIMATE ERROR: Actual temperature level reading is required.');

    setSubmitLoading(true);

    const numericSet = Number(tempSetting);
    const numericActual = Number(tempActual);
    
    // Variance calculation engine to catch active thermal drift alerts
    const tempVariance = Math.abs(numericActual - numericSet);
    const isThermalDriftAlert = tempVariance > 2.0;

    const { error } = await supabase
      .from('container_inventory')
      .update({
        // Fixed schema column mappings for the database update pipeline
        temperature_actual: numericActual,
        last_temp_checked_at: new Date().toISOString(),
        machinery_notes: isThermalDriftAlert 
          ? `⚠️ THERMAL DRIFT ALERT: MINOR DEVIATION OF ${tempVariance.toFixed(1)}°C. ${machineryNotes.toUpperCase().trim()}`
          : machineryNotes.toUpperCase().trim()
      })
      .eq('transaction_nr', selectedRecord.transaction_nr);

    setSubmitLoading(false);

    if (error) {
      alert('Thermal log commitment rejected by database: ' + error.message);
    } else {
      setSuccess(true);
      setSelectedRecord(null);
      setSearchQuery('');
      setTempSetting('');
      setTempActual('');
      setMachineryNotes('');
      loadActiveReeferStack(); // Refresh reefer stack logs instantly
      setTimeout(() => setSuccess(false), 4000);
    }
  }
  return (
    <div className="max-w-xl mx-auto w-full space-y-4 text-xs font-semibold text-[#414042]">
      
      {success && (
        <div className="bg-blue-500 text-white p-4 rounded-lg font-black text-center text-xs uppercase tracking-wider shadow flex items-center justify-center gap-2 mb-4 animate-bounce">
          <CheckCircle className="w-5 h-5" /> Cold-Chain Temperature Entry Logged Successfully!
        </div>
      )}

      <div className="bg-white rounded-lg p-5 shadow-2xl border-t-8 border-blue-500">
        <div className="flex items-center gap-2 mb-4 text-blue-600 font-bold border-b border-neutral-200 pb-3">
          <Thermometer className="w-5 h-5" />
          <h2 className="uppercase tracking-wide text-xs">Routine Reefer Temperature Cold-Chain Log</h2>
        </div>

        <form onSubmit={handleCommitThermalLog} className="space-y-4">
          
          <div className="relative text-left">
            <label className="block text-neutral-600 mb-1 uppercase tracking-wider text-[10px]">Select Grounded Reefer Container</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
              <input 
                type="text" 
                placeholder={loading ? "Scanning yard for active reefers..." : "Type or choose container ID"}
                disabled={loading}
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setShowDropdown(true); setSelectedRecord(null); }}
                onFocus={() => setShowDropdown(true)}
                className="w-full bg-neutral-100 border-2 border-neutral-300 rounded p-2.5 pl-10 text-neutral-900 uppercase font-mono font-black text-sm tracking-wide focus:outline-none focus:border-blue-500"
              />
            </div>

            {showDropdown && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-neutral-200 shadow-2xl rounded-md max-h-52 overflow-y-auto z-50 text-xs font-bold divide-y divide-neutral-100">
                {matchingReefers.map(item => (
                  <div key={item.transaction_nr} onClick={() => handleSelectReefer(item)} className="p-3 hover:bg-neutral-50 cursor-pointer flex justify-between items-center text-neutral-900 font-mono">
                    <span>{item.container_nr} [{item.shipping_line}]</span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-sans uppercase font-black">{item.iso_type}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedRecord && (
            <div className="space-y-4 text-left animation-fadeIn">
              
              <div className="bg-blue-50/40 p-4 border border-blue-200 rounded-lg space-y-3">
                <div className="text-blue-900 font-black uppercase text-[10px] font-mono flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Climate Metric Registration ({selectedRecord.container_nr})</div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-neutral-500 uppercase text-[9px] mb-1">Target Temperature Setting</label>
                    {/* READ-ONLY LOCK: Display field disabled to block direct technician overrides */}
                    <input 
                      type="text" 
                      disabled 
                      value={`${tempSetting} °C`} 
                      className="w-full bg-neutral-100 border-2 border-neutral-200 rounded p-2 font-mono font-black text-neutral-400 select-none cursor-not-allowed cursor-grey" 
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-500 uppercase text-[9px] mb-1">Actual Reading Temperature (°C)</label>
                    <input type="number" step="0.1" required placeholder="e.g. -17.8" value={tempActual} onChange={e => setTempActual(e.target.value)} className="w-full bg-white border-2 border-neutral-300 rounded p-2 font-mono font-black text-neutral-900 focus:outline-none focus:border-blue-500" />
                  </div>
                </div>

                {tempActual && Math.abs(Number(tempActual) - Number(tempSetting)) > 2.0 && (
                  <div className="bg-red-50 text-red-900 border border-red-200 p-2.5 rounded font-bold uppercase text-[9px] flex items-center gap-1.5 mt-1">
                    <ShieldAlert className="w-4 h-4 text-red-600 animate-pulse" />
                    Warning: Thermal drift variance exceeds safety levels. Alert recorded.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-neutral-500 uppercase text-[9px] mb-1">PTI / Machinery Evaluation Log Notes</label>
                <textarea rows={2} placeholder="Log cooling unit behaviors, compressor parameters, or fan wire conditions..." value={machineryNotes} onChange={e => setMachineryNotes(e.target.value)} className="w-full bg-white border p-2 rounded text-neutral-900 font-semibold focus:outline-none uppercase" />
              </div>

              <div className="pt-1">
                <button type="submit" disabled={submitLoading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-400 text-white font-black py-3 rounded uppercase tracking-wider text-xs shadow flex items-center justify-center gap-2">
                  {submitLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Committing Temperature...</> : "Commit Temperature Log Record"}
                </button>
              </div>
            </div>
          )}

        </form>
      </div>
    </div>
  );
}
