import React, { useState } from 'react';
import { YardMapModule } from './components/YardMapModule';
import { VesselStackModule } from './components/VesselStackModule'; // Connected 📅
import AdminPortalModule from './components/AdminPortalModule';
import GateInModule from './components/GateInModule';
import GateOutModule from './components/GateOutModule';
import InspectionModule from './components/InspectionModule';
import MacsPortalModule from './components/MacsPortalModule';
import ReeferLogModule from './components/ReeferLogModule';

type ActiveTab = 'ADMIN' | 'GATE_IN' | 'YARD_MAP' | 'VESSEL_STACK' | 'YARD_INSPECT' | 'REEFER_LOG' | 'GATE_OUT' | 'MACS';

export default function App() {
  const [currentTab, setCurrentTab] = useState<ActiveTab>('ADMIN');

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col font-sans antialiased text-neutral-800">
      
      {/* ZAL UNITED Custom Header Branding Banner */}
      <header className="bg-black text-white px-6 py-4 flex items-center justify-between border-b border-neutral-800">
        <div className="flex items-center gap-8">
          <div>
            <h1 className="text-sm font-black tracking-widest text-white leading-none">ZAL</h1>
            <h1 className="text-xs font-black tracking-widest text-white leading-none mt-0.5">UNITED</h1>
          </div>
          <div className="hidden md:block h-6 w-px bg-neutral-800" />
          <div className="hidden md:block">
            <span className="text-[10px] font-black uppercase text-neutral-400 tracking-widest">DEPOT OPERATING</span>
            <span className="text-[10px] font-black uppercase text-neutral-400 tracking-widest block leading-none">SYSTEM</span>
          </div>
        </div>
        
        {/* Navigation row with the new Vessel Stacks selection button registered in timeline sequence */}
        <nav className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase">
          <button onClick={() => setCurrentTab('ADMIN')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'ADMIN' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>Admin Dashboard</button>
          <button onClick={() => setCurrentTab('GATE_IN')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'GATE_IN' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>Gate-In Form</button>
          <button onClick={() => setCurrentTab('YARD_MAP')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'YARD_MAP' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>Yard Map Summary</button>
          <button onClick={() => setCurrentTab('VESSEL_STACK')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'VESSEL_STACK' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>Vessel Stacks 📅</button>
          <button onClick={() => setCurrentTab('YARD_INSPECT')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'YARD_INSPECT' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>Yard Inspection</button>
          <button onClick={() => setCurrentTab('REEFER_LOG')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'REEFER_LOG' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>Reefer Log Walk 🛟</button>
          <button onClick={() => setCurrentTab('GATE_OUT')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'GATE_OUT' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>Gate-Out Form</button>
          <button onClick={() => setCurrentTab('MACS')} className={`px-3 py-1 rounded transition-colors ${currentTab === 'MACS' ? 'bg-[#E31E24] text-white font-black' : 'text-neutral-300 hover:text-white'}`}>MACS</button>
          
          <div className="h-4 w-px bg-neutral-800 mx-2" />
          <span className="text-[10px] font-mono text-neutral-400 lowercase normal-case">operator@zalunited.co.za</span>
        </nav>
      </header>

      {/* Main component workspace router layout viewport display */}
      <main className="flex-1 p-6 overflow-y-auto max-w-(screen-2xl) mx-auto w-full">
        {currentTab === 'ADMIN' && <AdminPortalModule />}
        {currentTab === 'GATE_IN' && <GateInModule />}
        {currentTab === 'YARD_MAP' && <YardMapModule />}
        {currentTab === 'VESSEL_STACK' && <VesselStackModule />}
        {currentTab === 'YARD_INSPECT' && <InspectionModule />}
        {currentTab === 'REEFER_LOG' && <ReeferLogModule />}
        {currentTab === 'GATE_OUT' && <GateOutModule />}
        {currentTab === 'MACS' && <MacsPortalModule />}
      </main>

    </div>
  );
}
