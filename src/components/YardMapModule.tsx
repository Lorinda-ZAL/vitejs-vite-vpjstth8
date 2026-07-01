import React, { useState } from 'react';

interface ColumnConfig {
  id: string;
  name: string;
  type: 'REEFER' | 'GENSET' | 'GP' | 'EMPTY';
  tiers: number;
  railRows: number;
  roadRows: number;
}

const YARD_COLUMNS: ColumnConfig[] = [
  // 1. REEFER PLUGS FIRST - Sorted Chronologically (1 up to 4)
  { id: 'ST1', name: 'STACK 1', type: 'REEFER', tiers: 3, railRows: 7, roadRows: 5 },
  { id: 'ST2', name: 'STACK 2', type: 'REEFER', tiers: 3, railRows: 7, roadRows: 5 },
  { id: 'ST3', name: 'STACK 3', type: 'REEFER', tiers: 2, railRows: 7, roadRows: 5 },
  { id: 'ST4', name: 'STACK 4', type: 'REEFER', tiers: 2, railRows: 7, roadRows: 5 },
  // 2. GENSETS SECOND - Sorted Chronologically (1 up to 3)
  { id: 'GS1', name: 'GENSET 1', type: 'GENSET', tiers: 2, railRows: 7, roadRows: 7 },
  { id: 'GS2', name: 'GENSET 2', type: 'GENSET', tiers: 2, railRows: 7, roadRows: 7 },
  { id: 'GS3', name: 'GENSET 3', type: 'GENSET', tiers: 2, railRows: 7, roadRows: 7 },
  // 3. GENERAL PURPOSE THIRD - Sorted Chronologically (1 up to 2)
  { id: 'GP1', name: 'GP 1', type: 'GP',     tiers: 3, railRows: 7, roadRows: 7 },
  { id: 'GP2', name: 'GP 2', type: 'GP',     tiers: 3, railRows: 7, roadRows: 7 },
  // 4. MACS EMPTIES LAST - Sorted Chronologically (1 up to 4)
  { id: 'ME1', name: 'MACS EMPTY 1', type: 'EMPTY',  tiers: 4, railRows: 7, roadRows: 7 },
  { id: 'ME2', name: 'MACS EMPTY 2', type: 'EMPTY',  tiers: 4, railRows: 7, roadRows: 7 },
  { id: 'ME3', name: 'MACS EMPTY 3', type: 'EMPTY',  tiers: 4, railRows: 7, roadRows: 7 },
  { id: 'ME4', name: 'MACS EMPTY 4', type: 'EMPTY',  tiers: 4, railRows: 7, roadRows: 7 },
];

interface SlotAllocation {
  mode: 'SINGLE_20' | 'DOUBLE_20' | 'FULL_40';
  ctrA?: string;
  ctrB?: string;
}

export const YardMapModule: React.FC = () => {
  const [inventory] = useState<Record<string, SlotAllocation>>({
    'RL-ME1-R3-T1': { mode: 'FULL_40', ctrA: 'MSCU6012457' },
    'RD-GP2-R1-T1': { mode: 'DOUBLE_20', ctrA: 'TOLU2049182', ctrB: 'SUDU2089411' },
    'RL-ST1-R2-T2': { mode: 'SINGLE_20', ctrA: 'MAEU2051194' },
    'RD-ST1-R1-T1': { mode: 'FULL_40', ctrA: 'HLCU4019283' },
  });
  const typeStats = React.useMemo(() => {
    const stats: Record<string, { total: number; occupied: number }> = {
      REEFER: { total: 0, occupied: 0 },
      GENSET: { total: 0, occupied: 0 },
      GP: { total: 0, occupied: 0 },
      EMPTY: { total: 0, occupied: 0 },
    };

    for (const col of YARD_COLUMNS) {
      stats[col.type].total += (col.railRows + col.roadRows) * col.tiers;
      for (let r = 1; r <= col.railRows; r++) {
        for (let t = 1; t <= col.tiers; t++) {
          if (inventory[`RL-${col.id}-R${r}-T${t}`]) stats[col.type].occupied++;
        }
      }
      for (let r = 1; r <= col.roadRows; r++) {
        for (let t = 1; t <= col.tiers; t++) {
          if (inventory[`RD-${col.id}-R${r}-T${t}`]) stats[col.type].occupied++;
        }
      }
    }
    return stats;
  }, [inventory]);

  const splitYardMetrics = React.useMemo(() => {
    const splitRows: Array<{
      id: string;
      displayName: string;
      type: 'REEFER' | 'GENSET' | 'GP' | 'EMPTY';
      zone: 'RAIL SIDE' | 'ROAD SIDE';
      tiers: number;
      total: number;
      occupied: number;
      open: number;
    }> = [];

    for (const col of YARD_COLUMNS) {
      // 1. Calculate Rail Side Segment row metrics
      let railTotal = col.railRows * col.tiers;
      let railOccupied = 0;
      for (let r = 1; r <= col.railRows; r++) {
        for (let t = 1; t <= col.tiers; t++) {
          if (inventory[`RL-${col.id}-R${r}-T${t}`]) railOccupied++;
        }
      }
      splitRows.push({
        id: `${col.id}-RAIL`,
        displayName: col.type === 'REEFER' ? `REEFER ${col.name}` : col.name,
        type: col.type,
        zone: 'RAIL SIDE',
        tiers: col.tiers,
        total: railTotal,
        occupied: railOccupied,
        open: railTotal - railOccupied,
      });

      // 2. Calculate Road Side Segment row metrics
      let roadTotal = col.roadRows * col.tiers;
      let roadOccupied = 0;
      for (let r = 1; r <= col.roadRows; r++) {
        for (let t = 1; t <= col.tiers; t++) {
          if (inventory[`RD-${col.id}-R${r}-T${t}`]) roadOccupied++;
        }
      }
      splitRows.push({
        id: `${col.id}-ROAD`,
        displayName: col.type === 'REEFER' ? `REEFER ${col.name}` : col.name,
        type: col.type,
        zone: 'ROAD SIDE',
        tiers: col.tiers,
        total: roadTotal,
        occupied: roadOccupied,
        open: roadTotal - roadOccupied,
      });
    }
    return splitRows;
  }, [inventory]);
  return (
    <div className="w-full max-w-5xl bg-slate-950 text-slate-100 rounded-2xl border border-slate-900 p-6 font-sans shadow-2xl">
      
      <div className="mb-6 pb-4 border-b border-slate-900">
        <h2 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
          <span>📊</span> DEPOT CAPACITY SUMMARY CONSOLE
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Open slot tracking filtered in priority block groups, organized chronologically (1-4).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {(['REEFER', 'GENSET', 'GP', 'EMPTY'] as const).map((type) => {
          const total = typeStats[type].total;
          const occupied = typeStats[type].occupied;
          const open = total - occupied;
          const usagePct = Math.round((occupied / total) * 100) || 0;

          return (
            <div key={type} className="bg-slate-900/40 border border-slate-900 p-5 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black tracking-wider text-slate-400 uppercase">{type} ALLOCATIONS</span>
                <span className="text-xs font-black text-emerald-400 bg-emerald-950/40 px-2.5 py-0.5 rounded border border-emerald-900/20">
                  {open} OPEN
                </span>
              </div>
              
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{occupied}</span>
                <span className="text-xs text-slate-500 font-bold uppercase">/ {total} LOADED SLOTS</span>
              </div>

              <div className="space-y-1.5">
                <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-900 relative">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      type === 'REEFER' ? 'bg-yellow-400 shadow-[0_0_12px_rgba(234,179,8,0.4)]' :
                      type === 'GENSET' ? 'bg-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.4)]' :
                      type === 'GP' ? 'bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]' :
                      'bg-amber-600 shadow-[0_0_12px_rgba(217,119,6,0.4)]'
                    }`}
                    style={{ width: `${usagePct}%` }} 
                  />
                </div>
                <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                  <span>CAPACITY STATUS REPORT</span>
                  <span>{usagePct}% LOADED</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* Chronological Priority Split Breakdown Table */}
      <div className="bg-slate-900/20 border border-slate-900 rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-slate-900/40 border-b border-slate-900 flex justify-between items-center">
          <span className="text-xs font-black tracking-wider text-slate-400 uppercase">Prioritized Line Item Inventory (Chronological)</span>
          <span className="text-[10px] text-slate-500 font-bold">26 OPERATIONAL SEGMENTS FOUND</span>
        </div>
        
        <div className="divide-y divide-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950 text-slate-400 font-black tracking-wider text-[10px] uppercase border-b border-slate-900">
                <th className="px-5 py-3 font-black">LANE DESCRIPTION</th>
                <th className="px-5 py-3 font-black">SIDE BOUNDARY ZONE</th>
                <th className="px-5 py-3 font-black">CLASSIFICATION</th>
                <th className="px-5 py-3 font-black text-center">MAX TIERS</th>
                <th className="px-5 py-3 font-black text-right">TOTAL VOL</th>
                <th className="px-5 py-3 font-black text-right">OCCUPIED</th>
                <th className="px-5 py-3 font-black text-right text-emerald-400">OPEN SLOTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60 font-medium">
              {splitYardMetrics.map((row) => (
                <tr key={row.id} className="hover:bg-slate-900/20 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-white flex items-center gap-2">
                    {row.type === 'REEFER' && <span className="text-yellow-400 text-[10px]">🔌</span>}
                    {row.displayName}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-black border ${
                      row.zone === 'RAIL SIDE' 
                        ? 'bg-amber-950/40 border-amber-500/30 text-amber-500' 
                        : 'bg-orange-950/40 border-orange-500/30 text-orange-500'
                    }`}>
                      {row.zone}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${
                      row.type === 'REEFER' ? 'bg-yellow-950/20 border-yellow-900/20 text-yellow-400' :
                      row.type === 'GENSET' ? 'bg-purple-950/20 border-purple-900/20 text-purple-400' :
                      row.type === 'GP' ? 'bg-indigo-950/20 border-indigo-900/20 text-indigo-400' :
                      'bg-amber-950/20 border-amber-900/20 text-amber-500'
                    }`}>
                      {row.type}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center font-mono font-bold text-slate-300">{row.tiers} High (T{row.tiers})</td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-400">{row.total}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-400">{row.occupied}</td>
                  <td className="px-5 py-3.5 text-right font-mono font-black text-emerald-400 bg-emerald-500/[0.01]">{row.open} open</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
