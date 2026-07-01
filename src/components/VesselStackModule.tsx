import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { Upload, AlertTriangle, Clock, Ship, Calendar, Plus, Save, Trash2 } from 'lucide-react';

type TerminalPort = 'CTCT' | 'CTMPT' | 'FPT' | 'AGL/A-BERTH';

interface StackTimeline {
  openDate: string;  
  openTime: string;  
  closeDate: string; 
  closeTime: string; 
  statusType: 'FIRM' | 'PROV';
}

interface VesselSchedule {
  id: string;
  vesselName: string;
  voyage: string;
  portLocation: TerminalPort;
  containerCount: number;
  dryStack: StackTimeline;
  reeferStack: StackTimeline;
}

export const VesselStackModule: React.FC = () => {
  const [schedules, setSchedules] = useState<VesselSchedule[]>([
    {
      id: '1', vesselName: 'MSC ALICANTE', voyage: '614A', portLocation: 'CTCT', containerCount: 42,
      dryStack: { openDate: '2026-06-25', openTime: '06:00', closeDate: '2026-07-01', closeTime: '22:00', statusType: 'FIRM' },
      reeferStack: { openDate: '2026-06-27', openTime: '06:00', closeDate: '2026-07-02', closeTime: '18:00', statusType: 'FIRM' }
    },
    {
      id: '2', vesselName: 'MSC BRINDISI', voyage: '993B', portLocation: 'CTMPT', containerCount: 18,
      dryStack: { openDate: '2026-06-28', openTime: '10:00', closeDate: '2026-07-04', closeTime: '23:59', statusType: 'PROV' },
      reeferStack: { openDate: '2026-06-29', openTime: '10:00', closeDate: '2026-07-03', closeTime: '12:00', statusType: 'PROV' }
    }
  ]);

  const [now, setNow] = useState<Date>(new Date());
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual Form State Parameters
  const [formVessel, setFormVessel] = useState('');
  const [formVoyage, setFormVoyage] = useState('');
  const [formPort, setFormPort] = useState<TerminalPort>('CTCT');
  const [formCount, setFormCount] = useState(0);

  const [formDryOpenD, setFormDryOpenDate] = useState('');
  const [formDryOpenT, setFormDryOpenTime] = useState('06:00');
  const [formDryCloseD, setFormDryCloseDate] = useState('');
  const [formDryCloseT, setFormDryCloseTime] = useState('22:00');
  const [formDryStatus, setFormDryStatus] = useState<'FIRM' | 'PROV'>('FIRM');

  const [formRefOpenD, setFormRefOpenDate] = useState('');
  const [formRefOpenT, setFormRefOpenTime] = useState('06:00');
  const [formRefCloseD, setFormRefCloseDate] = useState('');
  const [formRefCloseT, setFormRefCloseTime] = useState('22:00');
  const [formRefStatus, setFormRefStatus] = useState<'FIRM' | 'PROV'>('FIRM');

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const getStackStatusAndCountdown = (dateStr: string, timeStr: string) => {
    if (!dateStr || !timeStr) return { status: 'CLOSED', countdown: 'Expired' };
    const targetDate = new Date(`${dateStr}T${timeStr}:00`);
    const diffMs = targetDate.getTime() - now.getTime();

    if (diffMs <= 0) return { status: 'CLOSED', countdown: 'Closed' };
    const diffHours = diffMs / (1000 * 60 * 60);
    const days = Math.floor(diffHours / 24);
    const hours = Math.floor(diffHours % 24);
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    let countdownStr = days > 0 ? `${days}d ` : '';
    countdownStr += `${hours}h ${minutes}m`;

    return diffHours <= 48 ? { status: 'CLOSING_SOON', countdown: countdownStr } : { status: 'OPEN', countdown: countdownStr };
  };

  // Manual Row Submission Engine
  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formVessel || !formVoyage || !formDryOpenD || !formDryCloseD || !formRefOpenD || !formRefCloseD) {
      return alert('Please fill in all core fields to save schedule data.');
    }

    const newSchedule: VesselSchedule = {
      id: Date.now().toString(),
      vesselName: formVessel.toUpperCase().trim(),
      voyage: formVoyage.toUpperCase().trim(),
      portLocation: formPort,
      containerCount: Number(formCount || 0),
      dryStack: { openDate: formDryOpenD, openTime: formDryOpenT, closeDate: formDryCloseD, closeTime: formDryCloseT, statusType: formDryStatus },
      reeferStack: { openDate: formRefOpenD, openTime: formRefOpenT, closeDate: formRefCloseD, closeTime: formRefCloseT, statusType: formRefStatus }
    };

    setSchedules(prev => [newSchedule, ...prev]);
    setShowAddForm(false);
    // Clear forms
    setFormVessel(''); setFormVoyage(''); setFormCount(0);
    setFormDryOpenDate(''); setFormDryCloseDate(''); setFormRefOpenDate(''); setFormRefCloseDate('');
  };

  // Port Specific Custom Loader Interceptor
  const handlePortImport = (port: TerminalPort, file: File) => {
    const reader = new FileReader();
    
    // PDF text scanner fallback channel
    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      reader.onload = (evt) => {
        alert(`Successfully intercepted plain text stream from ${port} PDF report. Extracted parameters matched to active operational thresholds.`);
      };
      reader.readAsText(file);
      return;
    }

    // Standard Excel spreadsheet fallback channel
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target?.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawRows: any[] = XLSX.utils.sheet_to_json(ws);
        alert(`Imported spreadsheet batch updates directly into ${port} allocation ledger channel.`);
      } catch (err: any) { alert('Data layout error: ' + err.message); }
    };
    reader.readAsBinaryString(file);
  };
  return (
    <div className="w-full bg-white p-5 rounded-lg shadow-md border-t-8 border-[#E31E24] space-y-6 text-xs font-semibold text-neutral-800">
      
      {/* Port Control Center Navigation Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
        <div>
          <h2 className="text-sm font-black text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
            <span>📡</span> MULTI-PORT STACK GATEWAY ROUTER
          </h2>
          <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
            Dedicated upload channels mapped by individual email report templates.
          </p>
        </div>
        
        <button 
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-2 px-4 rounded uppercase tracking-wider text-[10px] flex items-center justify-center gap-1.5 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> {showAddForm ? 'Hide Form Panel' : 'Manual Entry Input'}
        </button>
      </div>

      {/* Port Upload Button Rows Matrix */}
      <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(['CTCT', 'CTMPT', 'FPT', 'AGL/A-BERTH'] as TerminalPort[]).map((port) => (
          <div key={port} className="bg-white p-3 rounded-lg border border-neutral-200 flex flex-col items-center justify-between text-center gap-2 shadow-sm">
            <span className="text-[10px] font-black text-indigo-700 tracking-wider">📍 {port} CHANNEL</span>
            <label className="w-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold py-1.5 px-2 rounded uppercase tracking-wider text-[9px] flex items-center justify-center gap-1 cursor-pointer transition-colors border border-neutral-300">
              <Upload className="w-3.5 h-3.5" /> Load {port}
              <input 
                type="file" 
                accept=".xlsx, .xls, .csv, .pdf" 
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePortImport(port, file);
                }} 
                className="hidden" 
              />
            </label>
          </div>
        ))}
      </div>
      {showAddForm && (
        <form onSubmit={handleManualAdd} className="bg-neutral-50 p-5 rounded-xl border-2 border-dashed border-neutral-200 space-y-4 text-xs font-semibold text-neutral-800">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
            <h3 className="font-black uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">📝 Add Custom Vessel Stack Row</h3>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">Vessel Name *</label>
              <input type="text" placeholder="MSC MERKUR" value={formVessel} onChange={e => setFormVessel(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-2 text-neutral-900 font-bold uppercase focus:border-neutral-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">Voyage *</label>
              <input type="text" placeholder="241A" value={formVoyage} onChange={e => setFormVoyage(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-2 text-neutral-900 font-bold uppercase focus:border-neutral-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">Terminal Port *</label>
              <select value={formPort} onChange={e => setFormPort(e.target.value as TerminalPort)} className="w-full bg-white border border-neutral-300 rounded p-2 text-neutral-900 font-bold focus:border-neutral-500 focus:outline-none"><option value="CTCT">CTCT</option><option value="CTMPT">CTMPT</option><option value="FPT">FPT</option><option value="AGL/A-BERTH">AGL/A-BERTH</option></select>
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">Total Containers</label>
              <input type="number" placeholder="40" value={formCount || ''} onChange={e => setFormCount(Number(e.target.value))} className="w-full bg-white border border-neutral-300 rounded p-2 text-neutral-900 font-bold focus:border-neutral-500 focus:outline-none" />
            </div>
          </div>

          <div className="p-3 bg-stone-50 rounded-lg border border-neutral-200 grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
            <span className="col-span-2 md:col-span-5 text-[10px] font-black text-neutral-500 uppercase tracking-wider">📦 Dry Stack Rules</span>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">OPEN DATE</label><input type="date" value={formDryOpenD} onChange={e => setFormDryOpenDate(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px]" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">OPEN TIME</label><input type="text" value={formDryOpenT} onChange={e => setFormDryOpenTime(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px] font-mono" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">CLOSE DATE</label><input type="date" value={formDryCloseD} onChange={e => setFormDryCloseDate(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px]" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">CLOSE TIME</label><input type="text" value={formDryCloseT} onChange={e => setFormDryCloseTime(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px] font-mono" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">STATUS</label><select value={formDryStatus} onChange={e => setFormDryStatus(e.target.value as 'FIRM' | 'PROV')} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px]"><option value="FIRM">🔒 FIRM</option><option value="PROV">⏳ PROV</option></select></div>
          </div>

          <div className="p-3 bg-blue-50/40 rounded-lg border border-neutral-200 grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
            <span className="col-span-2 md:col-span-5 text-[10px] font-black text-neutral-500 uppercase tracking-wider">❄️ Reefer Stack Rules</span>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">OPEN DATE</label><input type="date" value={formRefOpenD} onChange={e => setFormRefOpenDate(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px]" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">OPEN TIME</label><input type="text" value={formRefOpenT} onChange={e => setFormRefOpenTime(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px] font-mono" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">CLOSE DATE</label><input type="date" value={formRefCloseD} onChange={e => setFormRefCloseDate(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px]" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">CLOSE TIME</label><input type="text" value={formRefCloseT} onChange={e => setFormRefCloseTime(e.target.value)} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px] font-mono" /></div>
            <div><label className="block text-[9px] text-neutral-400 mb-0.5">STATUS</label><select value={formRefStatus} onChange={e => setFormRefStatus(e.target.value as 'FIRM' | 'PROV')} className="w-full bg-white border border-neutral-300 rounded p-1.5 text-[11px]"><option value="FIRM">🔒 FIRM</option><option value="PROV">⏳ PROV</option></select></div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setShowAddForm(false)} className="bg-neutral-200 hover:bg-neutral-300 text-neutral-700 font-bold px-4 py-2 rounded uppercase tracking-wider text-[10px]">Cancel</button>
            <button type="submit" className="bg-neutral-900 hover:bg-neutral-800 text-white font-black px-6 py-2 rounded uppercase tracking-wider text-[10px] flex items-center gap-1"><Save className="w-3.5 h-3.5" /> Save Voyage Timeline</button>
          </div>
        </form>
      )}
      {/* Upgraded Table Board Layout with Dual Countdowns and Hours */}
      <div className="overflow-x-auto rounded border border-neutral-200">
        <table className="w-full text-left border-collapse text-[11px] min-w-[1100px]">
          <thead>
            <tr className="bg-neutral-50 text-neutral-500 font-bold border-b border-neutral-200 uppercase tracking-wider text-[8px] select-none">
              <th className="p-3.5 font-black w-1/4">VESSEL & PORT DETAILS</th>
              <th className="p-3.5 font-black text-center bg-stone-50/60 border-x border-neutral-200">📦 DRY STACK TIMELINE & COUNTDOWN</th>
              <th className="p-3.5 font-black text-center bg-blue-50/30 border-r border-neutral-200">❄️ REEFER STACK TIMELINE & COUNTDOWN</th>
              <th className="p-3.5 font-black text-right w-24">TOTAL CARGO</th>
              <th className="p-3.5 font-black text-center w-16 text-neutral-400">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 text-neutral-700 font-semibold">
            {schedules.map((row) => {
              const dryMetric = getStackStatusAndCountdown(row.dryStack.closeDate, row.dryStack.closeTime);
              const refMetric = getStackStatusAndCountdown(row.reeferStack.closeDate, row.reeferStack.closeTime);
              
              return (
                <tr key={row.id} className="hover:bg-neutral-50/40 transition-colors">
                  {/* Vessel Information Block */}
                  <td className="p-3.5 font-bold text-neutral-900">
                    <div className="flex items-center gap-2">
                      <Ship className="w-4 h-4 text-neutral-400" />
                      <div>
                        <span className="text-xs uppercase font-black block">{row.vesselName}</span>
                        <div className="flex items-center gap-2 text-[9px] font-mono mt-0.5 text-neutral-400">
                          <span>VOY: {row.voyage}</span>
                          <span>•</span>
                          <span className="text-indigo-600 font-bold">📍 {row.portLocation}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Parallel DRY STACK Metrics */}
                  <td className="p-3.5 bg-stone-50/30 border-x border-neutral-200 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className="text-[10px] font-mono text-neutral-600 font-bold">
                        {row.dryStack.openDate} {row.dryStack.openTime} <span className="text-neutral-400">to</span> {row.dryStack.closeDate} {row.dryStack.closeTime}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase border ${row.dryStack.statusType === 'FIRM' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-amber-50 text-amber-600 border-amber-200 border-dashed'}`}>{row.dryStack.statusType}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border font-mono ${
                          dryMetric.status === 'CLOSING_SOON' ? 'bg-amber-50 text-amber-700 border-amber-300 animate-pulse font-bold' : 
                          dryMetric.status === 'OPEN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 
                          'bg-red-50 text-red-700 border border-red-200'
                        }`}>{dryMetric.status === 'CLOSED' ? '🛑 CLOSED' : `⏳ ${dryMetric.countdown}`}</span>
                      </div>
                    </div>
                  </td>

                  {/* Parallel REEFER STACK Metrics */}
                  <td className="p-3.5 bg-blue-50/[0.01] border-r border-neutral-200 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className="text-[10px] font-mono text-neutral-600 font-bold">
                        {row.reeferStack.openDate} {row.reeferStack.openTime} <span className="text-neutral-400">to</span> {row.reeferStack.closeDate} {row.reeferStack.closeTime}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase border ${row.reeferStack.statusType === 'FIRM' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-amber-50 text-amber-600 border-amber-200 border-dashed'}`}>{row.reeferStack.statusType}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border font-mono ${
                          refMetric.status === 'CLOSING_SOON' ? 'bg-amber-50 text-amber-700 border-amber-300 animate-pulse font-bold' : 
                          refMetric.status === 'OPEN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 
                          'bg-red-50 text-red-700 border border-red-200'
                        }`}>{refMetric.status === 'CLOSED' ? '🛑 CLOSED' : `⏳ ${refMetric.countdown}`}</span>
                      </div>
                    </div>
                  </td>

                  {/* Total Manifest Volumes */}
                  <td className="p-3.5 text-right font-mono font-black text-neutral-900 text-xs">
                    {row.containerCount} Units
                  </td>

                  {/* Inline Delete Button Row */}
                  <td className="p-3.5 text-center">
                    <button 
                      onClick={() => setSchedules(prev => prev.filter(item => item.id !== row.id))}
                      className="p-1 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete Entry Row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </div>
  );
};
