import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import * as XLSX from 'xlsx';
import { Search, Download, RefreshCw, Ship, Eye, Clock, CheckCircle, ShieldAlert, Thermometer, Layers } from 'lucide-react';

export default function MacsPortalModule() {
  // Master Inventory arrays loaded directly from cloud database hard-locked to MACS shipping line
  const [manifestList, setManifestList] = useState<any[]>([]);
  const [filteredData, setFilteredData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Tab Filtering Configuration States
  const [currentTab, setCurrentTab] = useState<'ALL' | 'EXPECTED' | 'IN_YARD' | 'GATED_OUT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [vesselFilter, setVesselFilter] = useState('ALL');
  const [uniqueVessels, setUniqueVessels] = useState<string[]>([]);

  // Sorting configurations
  const [sortColumn, setSortColumn] = useState<string>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  async function loadMacsIsolatedInventory() {
    setLoading(true);
    const { data, error } = await supabase
      .from('container_inventory')
      .select('*')
      .eq('shipping_line', 'MACS') // Multi-tenant hard lock
      .order('created_at', { ascending: false });

    if (!error && data) {
      setManifestList(data);
      
      const shipList = data
        .map(item => item.vessel_name ? item.vessel_name.trim().toUpperCase() : 'UNASSIGNED')
        .filter((v, i, self) => self.indexOf(v) === i);
      setUniqueVessels(shipList);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadMacsIsolatedInventory();
  }, []);
  function formatTransactionNr(sequenceId: number | null) {
    if (!sequenceId) return 'ZALCPT000000';
    return `ZALCPT${String(sequenceId).padStart(6, '0')}`;
  }

  function formatWeightToKg(vgmVal: number | null) {
    if (!vgmVal) return '0 kg';
    return `${Math.round(vgmVal).toLocaleString()} kg`;
  }

  function calculateDepotStorageDays(inDateStr: string | null, outDateStr: string | null) {
    if (!inDateStr) return '—';
    const start = new Date(inDateStr);
    const end = outDateStr ? new Date(outDateStr) : new Date();
    const diffTime = Math.abs(end.setHours(0,0,0,0) - start.setHours(0,0,0,0));
    return `${Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1} Days`;
  }

  function triggerHeaderSort(columnKey: string) {
    if (sortColumn === columnKey) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  }

  function handleExportMacsReport() {
    if (filteredData.length === 0) return alert('No active parameters found to extract.');
    const dataForExcel = filteredData.map(item => ({
      Transaction_ID: formatTransactionNr(item.sequence_id),
      Container_ID: item.container_nr,
      Status: item.status,
      Grade: item.container_grade || '—',
      Stack_Slot: item.yard_stack_grade_slot || '—',
      Inspection_State: item.inspection_status || 'PENDING',
      Services_Performed: item.cleaning_services_performed || '—',
      Storage_Duration: calculateDepotStorageDays(item.gate_in_at, item.gate_out_at),
      Vessel: item.vessel_name || '—',
      Voyage: item.voyage_number || '—',
      Booking_Ref: item.booking_ref || '—',
      VGM: formatWeightToKg(item.vgm),
      ISO_Type: item.iso_type || '—'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataForExcel);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "MACS Fleet Status");
    XLSX.writeFile(workbook, `MACS_Line_Depot_Extract.xlsx`);
  }

  useEffect(() => {
    let result = manifestList;

    if (searchQuery) {
      const query = searchQuery.toUpperCase().trim();
      result = result.filter(item => 
        (item.container_nr && item.container_nr.toUpperCase().includes(query)) ||
        (item.booking_ref && item.booking_ref.toUpperCase().includes(query))
      );
    }
    if (currentTab !== 'ALL') result = result.filter(item => item.status === currentTab);
    if (vesselFilter !== 'ALL') result = result.filter(item => (item.vessel_name || 'UNASSIGNED').trim().toUpperCase() === vesselFilter);

    result = [...result].sort((a, b) => {
      let valA = a[sortColumn]; let valB = b[sortColumn];
      if (typeof valA === 'string') return sortDirection === 'asc' ? valA.localeCompare(String(valB)) : String(valB).localeCompare(valA);
      return sortDirection === 'asc' ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
    });
    setFilteredData(result);
  }, [searchQuery, currentTab, vesselFilter, sortColumn, sortDirection, manifestList]);
  // Count totals dynamically for metrics cards displays
  const countExpected = manifestList.filter(i => i.status === 'EXPECTED').length;
  const countInYard = manifestList.filter(i => i.status === 'IN_YARD').length;
  const countGatedOut = manifestList.filter(i => i.status === 'GATED_OUT').length;
  const countGradeA = manifestList.filter(i => i.status === 'IN_YARD' && i.container_grade === 'GRADE_A').length;

  return (
    <div className="w-full space-y-4 text-[#414042] text-xs font-semibold">
      
      {/* 📊 PREMIUM BRANDED METRICS GRID BAR PANEL */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 select-none">
        <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-amber-500 text-left">
          <div className="text-neutral-400 font-mono text-[9px] uppercase tracking-wider flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Staged Pre-Advice</div>
          <div className="text-2xl font-black text-neutral-900 mt-1 font-mono">{countExpected} <span className="text-[10px] text-neutral-400 font-normal">Units</span></div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-500 text-left">
          <div className="text-neutral-400 font-mono text-[9px] uppercase tracking-wider flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> Grounded In Depot</div>
          <div className="text-2xl font-black text-neutral-900 mt-1 font-mono">{countInYard} <span className="text-[10px] text-neutral-400 font-normal">Units</span></div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-emerald-500 text-left">
          <div className="text-neutral-400 font-mono text-[9px] uppercase tracking-wider flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Grade A (Food Grade) AV</div>
          <div className="text-2xl font-black text-emerald-600 mt-1 font-mono">{countGradeA} <span className="text-[10px] text-neutral-400 font-normal">Ready</span></div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-neutral-900 text-left">
          <div className="text-neutral-400 font-mono text-[9px] uppercase tracking-wider flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Gated Out Release</div>
          <div className="text-2xl font-black text-neutral-900 mt-1 font-mono">{countGatedOut} <span className="text-[10px] text-neutral-400 font-normal">Cleared</span></div>
        </div>
      </div>

      {/* Navigation Sub-Tabs switcher matrix layout */}
      <div className="flex bg-neutral-200 p-1 rounded-md border select-none divide-x divide-neutral-300">
        <button type="button" onClick={() => setCurrentTab('ALL')} className={`w-full py-2.5 rounded font-black uppercase text-center ${currentTab === 'ALL' ? 'bg-neutral-900 text-white shadow' : 'text-neutral-600 hover:bg-neutral-100'}`}>Show Full Fleet Ledger ({manifestList.length})</button>
        <button type="button" onClick={() => setCurrentTab('EXPECTED')} className={`w-full py-2.5 rounded font-black uppercase text-center ${currentTab === 'EXPECTED' ? 'bg-neutral-900 text-white shadow' : 'text-neutral-600 hover:bg-neutral-100'}`}>Expected Pre-Advices ({countExpected})</button>
        <button type="button" onClick={() => setCurrentTab('IN_YARD')} className={`w-full py-2.5 rounded font-black uppercase text-center ${currentTab === 'IN_YARD' ? 'bg-neutral-900 text-white shadow' : 'text-neutral-600 hover:bg-neutral-100'}`}>Grounded Yard Stacks ({countInYard})</button>
        <button type="button" onClick={() => setCurrentTab('GATED_OUT')} className={`w-full py-2.5 rounded font-black uppercase text-center ${currentTab === 'GATED_OUT' ? 'bg-neutral-900 text-white shadow' : 'text-neutral-600 hover:bg-neutral-100'}`}>Completed Gated Out ({countGatedOut})</button>
      </div>

      {/* Toolbar filters wrapper */}
      <div className="bg-white p-4 rounded-lg shadow border-t-4 border-neutral-900 text-left flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input type="text" placeholder="Search MACS inventory by Container ID or Booking Number..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full bg-neutral-50 border rounded p-2 pl-9 text-neutral-900 font-bold uppercase text-xs focus:outline-none" />
        </div>
        <div className="w-full md:w-64">
          <select value={vesselFilter} onChange={e => setVesselFilter(e.target.value)} className="w-full bg-white border p-2 rounded uppercase font-bold text-neutral-900 text-xs focus:outline-none cursor-pointer">
            <option value="ALL">All Associated Vessels Voyage Groups</option>
            {uniqueVessels.map(ship => <option key={ship} value={ship}>🚢 Voyage: {ship}</option>)}
          </select>
        </div>
        <button type="button" onClick={handleExportMacsReport} className="w-full md:w-auto bg-neutral-900 hover:bg-neutral-800 text-white font-black py-2.5 px-4 rounded uppercase tracking-wider text-[10px] flex items-center justify-center gap-1.5 shadow transition-colors shrink-0">
          <Download className="w-4 h-4" /> Download Fleet Extract ({filteredData.length})
        </button>
      </div>
      {/* Dynamic spreadsheet layout grid */}
      <div className="bg-white rounded-lg p-5 shadow border-b-4 border-neutral-300">
        <div className="flex items-center justify-between mb-3 select-none">
          <p className="text-[10px] text-neutral-400 font-mono uppercase tracking-wide">MACS Line Operator Fleet Deployment View Ledger</p>
          <button type="button" onClick={loadMacsIsolatedInventory} className="text-neutral-400 hover:text-neutral-800 transition-colors"><RefreshCw className="w-3.5 h-3.5" /></button>
        </div>

        <div className="overflow-x-auto text-[11px] rounded border border-neutral-200">
          <table className="w-full text-left border-collapse min-w-[1700px]">
            <thead>
              <tr className="bg-neutral-50 text-neutral-500 font-bold border-b uppercase tracking-wider text-[8px] select-none">
                <th className="p-3">Transaction ID</th>
                <th className="p-3">Yard Status</th>
                <th className="p-3 text-center">Depot Age</th>
                <th className="p-3">Container ID</th>
                <th className="p-3">ISO Profile</th>
                <th className="p-3 text-center">Structural Grade</th>
                <th className="p-3">Yard Storage Slot</th>
                <th className="p-3">Technical Condition Log Status</th>
                <th className="p-3">Billable Turnaround Services performed</th>
                <th className="p-3">Carrier Vessel Ship / Voyage</th>
                <th className="p-3">Booking Ref</th>
                <th className="p-3 text-emerald-700">Gross VGM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-neutral-700 font-semibold whitespace-nowrap text-left">
              {loading ? (
                <tr><td colSpan={12} className="text-center p-8 text-neutral-400 uppercase tracking-wider font-mono animate-pulse">Syncing active line logs...</td></tr>
              ) : filteredData.length === 0 ? (
                <tr><td colSpan={12} className="text-center p-8 text-neutral-400 uppercase tracking-wide">No cargo parameters matches filters.</td></tr>
              ) : (
                filteredData.map((item) => (
                  <tr key={item.transaction_nr} className="hover:bg-neutral-50/40 transition-colors">
                    <td className="p-3 font-mono font-bold text-neutral-900">{formatTransactionNr(item.sequence_id)}</td>
                    <td className="p-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        item.status === 'IN_YARD' ? 'bg-blue-50 text-blue-700 border border-blue-200' : item.status === 'GATED_OUT' ? 'bg-zinc-100 text-zinc-700' : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>{item.status === 'IN_YARD' ? 'GROUNDED': item.status}</span>
                    </td>
                    <td className="p-3 font-mono font-black text-center text-red-700">{calculateDepotStorageDays(item.gate_in_at, item.gate_out_at)}</td>
                    <td className="p-3 font-mono font-bold text-neutral-900 uppercase">{item.container_nr}</td>
                    <td className="p-3 font-mono text-neutral-500 uppercase">{item.iso_type} ({item.size}ft)</td>
                    
                    {/* Structure Grade Column mapping */}
                    <td className="p-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded font-mono font-black text-[10px] ${
                        item.container_grade === 'GRADE_A' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : item.container_grade === 'GRADE_B' ? 'bg-blue-50 text-blue-700' : 'text-neutral-400'
                      }`}>{item.container_grade === 'GRADE_A' ? 'A (FOOD)' : item.container_grade === '—' ? '—' : item.container_grade.replace('GRADE_', '')}</span>
                    </td>

                    <td className="p-3 font-mono font-bold text-neutral-900 uppercase">{item.yard_stack_grade_slot || '—'}</td>
                    
                    {/* Technical Inspection Survey Column mapping */}
                    <td className="p-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        item.inspection_status === 'CLEANED' ? 'bg-emerald-50 text-emerald-700' : item.inspection_status === 'WASH_BAY' ? 'bg-blue-50 text-blue-700 animate-pulse' : item.inspection_status === 'REPAIR_HOLD' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-neutral-100 text-neutral-400'
                      }`}>{item.inspection_status || 'PENDING'}</span>
                    </td>

                    <td className="p-3 text-neutral-600 font-medium max-w-xs truncate uppercase">{item.cleaning_services_performed || '—'}</td>
                    <td className="p-3 text-neutral-800 uppercase">{item.vessel_name || '—'} <span className="text-neutral-400 font-mono text-[10px] ml-1">{item.voyage_number}</span></td>
                    <td className="p-3 font-mono text-neutral-600 uppercase">{item.booking_ref || '—'}</td>
                    <td className="p-3 font-mono text-neutral-900 font-bold">{formatWeightToKg(item.vgm)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
