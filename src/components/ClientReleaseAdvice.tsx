import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import * as XLSX from 'xlsx';
import { Search, Download, RefreshCw, Ship, Users, Eye, Clock, CheckCircle, Loader2 } from 'lucide-react';


export default function ClientReleaseAdvice() {
  // Simulator Account Selection State (Isolates views down per customer tenant profile)
  const [activeClient, setActiveClient] = useState<string>('MACS');
  
  // Dashboard Status Navigation View Filters
  const [currentStatusView, setCurrentStatusView] = useState<'ALL' | 'EXPECTED' | 'IN_YARD' | 'GATED_OUT'>('ALL');

  // Master Ledger Data Framework Blocks
  const [inventory, setInventory] = useState<any[]>([]);
  const [filteredData, setFilteredData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Voyage Sorter Selection States
  const [searchQuery, setSearchQuery] = useState('');
  const [vesselFilter, setVesselFilter] = useState('ALL');
  const [uniqueVessels, setUniqueVessels] = useState<string[]>([]);

  // Interactive Sorting Configuration states
  const [sortColumn, setSortColumn] = useState<string>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Load container records tied solely to current active client account workspace
  async function loadClientPortalInventory() {
    setLoading(true);
    const { data, error } = await supabase
      .from('container_inventory')
      .select('*')
      .eq('shipping_line', activeClient.toUpperCase().trim())
      .order('created_at', { ascending: false });

    if (!error && data) {
      setInventory(data);
      
      const shipList = data
        .map(item => item.vessel_name ? item.vessel_name.trim().toUpperCase() : 'UNASSIGNED')
        .filter((v, i, self) => self.indexOf(v) === i);
      setUniqueVessels(shipList);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadClientPortalInventory();
    setVesselFilter('ALL');
    setSearchQuery('');
  }, [activeClient]);
  // Data string cell parsing helpers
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

  // EXCEL EXPORT ENGINE: Lets clients instantly download their currently filtered manifest view
  function handleDownloadClientExcel() {
    if (filteredData.length === 0) return alert('No active records found to export.');
    
    const dataForExcel = filteredData.map(item => ({
      Transaction_ID: formatTransactionNr(item.sequence_id),
      Status: item.status,
      Container_ID: item.container_nr,
      Storage_Days: calculateDepotStorageDays(item.gate_in_at, item.gate_out_at),
      Seal_ID: item.seal_nr_verified || item.seal_nr_expected || '—',
      Vessel: item.vessel_name || '—',
      Voyage: item.voyage_number || '—',
      Booking_Ref: item.booking_ref || '—',
      SAP_Nr: item.sap_nr || '—',
      VGM: formatWeightToKg(item.vgm),
      ISO_Type: item.iso_type || '—',
      Customer: item.customer || '—',
      Gate_In: item.gate_in_at ? new Date(item.gate_in_at).toLocaleString() : '—',
      Gate_Out: item.gate_out_at ? new Date(item.gate_out_at).toLocaleString() : '—'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataForExcel);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Manifest Stock Extract");
    XLSX.writeFile(workbook, `ZAL_${activeClient}_Depot_Stock_Report.xlsx`);
  }

  // Multi-Filter Slicing Array Engine
  useEffect(() => {
    let result = inventory;

    if (searchQuery) {
      const query = searchQuery.toUpperCase().trim();
      result = result.filter(item => 
        (item.container_nr && item.container_nr.toUpperCase().includes(query)) ||
        (item.booking_ref && item.booking_ref.toUpperCase().includes(query))
      );
    }

    if (currentStatusView !== 'ALL') {
      result = result.filter(item => item.status === currentStatusView);
    }
    
    if (vesselFilter !== 'ALL') {
      result = result.filter(item => (item.vessel_name || 'UNASSIGNED').trim().toUpperCase() === vesselFilter);
    }

    result = [...result].sort((a, b) => {
      let valA = a[sortColumn]; let valB = b[sortColumn];
      if (typeof valA === 'string') return sortDirection === 'asc' ? valA.localeCompare(String(valB)) : String(valB).localeCompare(valA);
      return sortDirection === 'asc' ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
    });

    setFilteredData(result);
  }, [searchQuery, currentStatusView, vesselFilter, sortColumn, sortDirection, inventory]);
  return (
    <div className="w-full space-y-4 text-[#414042] text-xs font-semibold">
      
      {/* Account Ribbon Selector Simulator */}
      <div className="bg-neutral-800 text-white p-3 rounded-lg shadow-xl border-l-4 border-amber-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left select-none">
        <div className="space-y-0.5">
          <div className="text-amber-500 font-bold text-xs flex items-center gap-1"><Users className="w-4 h-4" /> Client Portal Profile Simulator</div>
          <p className="text-[10px] text-neutral-400 font-normal">Switch client configurations instantly to review isolated manifest fields.</p>
        </div>
        <select value={activeClient} onChange={(e) => setActiveClient(e.target.value)} className="bg-neutral-900 border border-neutral-700 text-white font-black uppercase text-xs p-2 rounded focus:outline-none focus:border-amber-500 cursor-pointer min-w-[160px]">
          <option value="MACS">🚢 MACS Shipping Line</option>
          <option value="MSC">🚢 MSC Shipping Line</option>
          <option value="MAERSK">🚢 Maersk Logistics</option>
        </select>
      </div>

      {/* Interactive Status Tab Switches Navigation Bar */}
      <div className="flex bg-neutral-200 p-1 rounded-md text-xs font-black uppercase border select-none divide-x divide-neutral-300">
        <button type="button" onClick={() => setCurrentStatusView('ALL')} className={`w-full py-2 rounded text-center ${currentStatusView === 'ALL' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>Show All ({inventory.length})</button>
        <button type="button" onClick={() => setCurrentStatusView('EXPECTED')} className={`w-full py-2 rounded text-center ${currentStatusView === 'EXPECTED' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>Staged Pre-Advice ({inventory.filter(i=>i.status==='EXPECTED').length})</button>
        <button type="button" onClick={() => setCurrentStatusView('IN_YARD')} className={`w-full py-2 rounded text-center ${currentStatusView === 'IN_YARD' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>Grounded In Yard ({inventory.filter(i=>i.status==='IN_YARD').length})</button>
        <button type="button" onClick={() => setCurrentStatusView('GATED_OUT')} className={`w-full py-2 rounded text-center ${currentStatusView === 'GATED_OUT' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>Gated Out ({inventory.filter(i=>i.status==='GATED_OUT').length})</button>
      </div>

      {/* Filter and Export Action Controls Wrapper Toolbar */}
      <div className="bg-white p-4 rounded-lg shadow border-t-4 border-neutral-800 text-left flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input type="text" placeholder="Search manifest ledger by Container ID or Booking Reference..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full bg-neutral-50 border rounded p-2 pl-9 font-bold text-neutral-900 uppercase focus:outline-none text-xs" />
        </div>

        <div className="w-full md:w-64">
          <select value={vesselFilter} onChange={e => setVesselFilter(e.target.value)} className="w-full bg-white border p-2 rounded uppercase font-bold text-neutral-900 focus:outline-none cursor-pointer">
            <option value="ALL">Show All Vessels Voyage Groups</option>
            {uniqueVessels.map(ship => <option key={ship} value={ship}>🚢 Vessel Ship: {ship}</option>)}
          </select>
        </div>

        <button type="button" onClick={handleDownloadClientExcel} className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-black py-2.5 px-4 rounded uppercase tracking-wider text-[10px] flex items-center justify-center gap-1.5 shadow transition-colors shrink-0">
          <Download className="w-4 h-4" /> Download Manifest Extract ({filteredData.length})
        </button>
      </div>

      {/* Read-Only Ledger Table View Panel */}
      <div className="bg-white rounded-lg p-5 shadow border-b-4 border-neutral-300">
        <div className="flex items-center justify-between mb-3 select-none">
          <p className="text-[10px] text-neutral-400 font-mono uppercase tracking-wide">Viewing Filtered Feed Ledger Summary Rows</p>
          <button type="button" onClick={loadClientPortalInventory} className="text-neutral-400 hover:text-neutral-800 transition-colors"><RefreshCw className="w-3.5 h-3.5" /></button>
        </div>

        <div className="overflow-x-auto text-[11px] rounded border">
          <table className="w-full text-left border-collapse min-w-[1300px]">
            <thead>
              <tr className="bg-neutral-50 text-neutral-500 font-bold border-b uppercase tracking-wider text-[8px] select-none">
                <th className="p-3 cursor-pointer hover:bg-neutral-100" onClick={() => triggerHeaderSort('sequence_id')}>Transaction ID {sortColumn === 'sequence_id' && (sortDirection === 'asc' ? '▲' : '▼')}</th>
                <th className="p-3 cursor-pointer hover:bg-neutral-100" onClick={() => triggerHeaderSort('status')}>Status {sortColumn === 'status' && (sortDirection === 'asc' ? '▲' : '▼')}</th>
                <th className="p-3 text-red-700 bg-red-50/10 text-center font-black">Storage Days</th>
                <th className="p-3 cursor-pointer hover:bg-neutral-100" onClick={() => triggerHeaderSort('container_nr')}>Container ID {sortColumn === 'container_nr' && (sortDirection === 'asc' ? '▲' : '▼')}</th>
                <th className="p-3">Seal Reference ID</th>
                <th className="p-3 cursor-pointer hover:bg-neutral-100" onClick={() => triggerHeaderSort('vessel_name')}>Carrier Vessel Ship {sortColumn === 'vessel_name' && (sortDirection === 'asc' ? '▲' : '▼')}</th>
                <th className="p-3">Voyage</th>
                <th className="p-3">Booking Ref</th>
                <th className="p-3">Shipping Line</th>
                <th className="p-3 text-emerald-700">Gross VGM Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-neutral-700 font-semibold whitespace-nowrap text-left">
              {loading ? (
                <tr><td colSpan={10} className="text-center p-8 text-neutral-400 uppercase tracking-wider font-mono"><Loader2 className="w-4 h-4 animate-spin inline mr-1" /> Re-indexing customer manifest stack feed...</td></tr>
              ) : filteredData.length === 0 ? (
                <tr><td colSpan={10} className="text-center p-8 text-neutral-400 uppercase tracking-wide">No assets matching criteria found in filtered scope database row paths.</td></tr>
              ) : (
                filteredData.map((item) => (
                  <tr key={item.transaction_nr} className="hover:bg-neutral-50/40 transition-colors">
                    <td className="p-3 font-mono font-bold text-neutral-900">{formatTransactionNr(item.sequence_id)}</td>
                    <td className="p-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        item.status === 'IN_YARD' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : item.status === 'GATED_OUT' ? 'bg-zinc-100 text-zinc-700' : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>{item.status}</span>
                    </td>
                    <td className="p-3 font-mono font-black text-center text-red-700">{calculateDepotStorageDays(item.gate_in_at, item.gate_out_at)}</td>
                    <td className="p-3 font-mono font-bold text-neutral-900 uppercase">{item.container_nr}</td>
                    <td className="p-3 font-mono text-neutral-500 uppercase">{item.seal_nr_verified || item.seal_nr_expected || '—'}</td>
                    <td className="p-3 text-neutral-800 uppercase">{item.vessel_name || '—'}</td>
                    <td className="p-3 font-mono text-neutral-600 uppercase">{item.voyage_number || '—'}</td>
                    <td className="p-3 font-mono text-neutral-600 uppercase">{item.booking_ref || '—'}</td>
                    <td className="p-3 font-bold text-neutral-400 uppercase font-mono tracking-wider">{item.shipping_line}</td>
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
