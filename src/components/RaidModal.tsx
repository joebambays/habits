import React from 'react';

interface RaidModalProps {
  onClose: () => void;
  health: number;
  onModifyCommander: (healthDiff: number, goldDiff: number, xpDiff: number, note: string) => void;
}

export default function RaidModal({ onClose, health, onModifyCommander }: RaidModalProps) {
  return (
    <div className="absolute inset-0 bg-black/80 z-55 flex items-center justify-center p-4 pointer-events-auto">
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} />
      
      {/* Ancient scroll wrapper style */}
      <div 
        className="relative bg-[#00113a] border-4 border-[#D4AF37] w-full max-w-sm rounded-xl p-5 flex flex-col gap-4 shadow-2xl relative"
        style={{ backgroundImage: "linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.7)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuCH1KO6GOJVlQHODWAcOn73YFTZrsh9GBVy4faqBzHBNY-tCYDCx3OWrbWSMDluXWpJ69Do8IP6UheEGem_r2YRoziDirL98xX-uU6IrrMdr_QihAJHsGnkCOJ5OtyOfCj1I6BvQv_eKUSjF3d-Uq776M4N8jYKG-DgeKa0zur754dRynH6q5WaOAly_1vAc9qH9_UoKIA2_PoKdE4WiA7MmXm7Rv2T1Yp6u6aPaaXFkgPT5Su05xK1-XfPdKWSPBzolZ0GW0Swkfc)" }}
      >
        {/* Filigree frame lines */}
        <div className="absolute top-2 left-2 right-2 bottom-2 border border-[#D4AF37]/20 pointer-events-none rounded" />
        
        {/* Header warning */}
        <div className="text-center">
          <span className="material-symbols-outlined text-[#ba1a1a] text-5xl animate-bounce select-none">
            warning
          </span>
          <h2 className="font-serif text-2xl font-bold text-rose-400 tracking-tight mt-1 uppercase">
            Raid Approaching!
          </h2>
          <p className="font-mono text-[10px] text-orange-300 tracking-widest mt-0.5">
            SENECHAL GARRISON SENTRY ALERT
          </p>
        </div>

        {/* Map visualization element */}
        <div className="border border-[#D4AF37]/30 rounded-lg overflow-hidden h-32 relative shadow-md">
          <img 
            alt="Tactical parchment defense map with fortress coordinates" 
            className="w-full h-full object-cover brightness-75"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCnVxkZBoTUA1iCe1gMPdm8epKgFrjS4SieCtH4Ati4PSAyxIadDviDQUgBjw0M57fuuKJ9BO4xKpS02RHg8PQOJbhzv2XUSv_5W5kUzHanlM0fNjTLo03n-OX9Sy8owNJNO5uIdbr05Rqt8I7JWShGTHWDm_uJrGJi7aAJ8PF7l7W2rqoXkFLoiJokVpWLYpgaFrlHyaisWMuP9soKnvm5fG31sgmF2O5gOwoRy0eT3YNBL6Nt_Xkn4V33nFrb1N_SIttQgMcLjaI" 
          />
          <div className="absolute inset-0 bg-red-950/20 mix-blend-color" />
          <div className="absolute inset-x-2 bottom-1.5 flex justify-between font-mono text-[9px] text-[#D4AF37]">
            <span>COORD X: 142 Y: 89</span>
            <span className="animate-pulse">SECTOR SE-4 BREACH STATUS: 15%</span>
          </div>
        </div>

        {/* Tactical status update log list */}
        <div className="flex flex-col gap-2.5 font-sans text-xs text-slate-100">
          <div className="bg-[#4E0B0B]/40 border border-[#ba1a1a]/30 p-2 rounded">
            <p className="font-bold text-red-300">Midnight Nightcrawler Threat:</p>
            <p className="text-[11px] text-slate-300 leading-normal mt-0.5">
              Nocturnal demons target the city walls every 24 hours. Ensure "Restoration" sleep levels are high to absorb the impact!
            </p>
          </div>

          <div className="bg-slate-900/40 p-2 rounded border border-[#D4AF37]/20 text-[11px] leading-relaxed">
            <span className="font-bold text-[#D4AF37] block">Garrison Defense Level:</span>
            <p className="text-slate-300 mt-0.5">
              Active sentry training (Sentry Drill logged {">= "} 30 mins) keeps defense accuracy at 100%. Failed drills inflict heavy castle wall debuffs.
            </p>
          </div>
        </div>

        {/* Buttons to test actions */}
        <div className="flex flex-col gap-2 mt-2">
          {/* Simulate damage triggers */}
          <button
            onClick={() => {
              onModifyCommander(-1, 0, 0, "Nocturnal Nightcrawler bypassed battlements! Garrison takes damage.");
              onClose();
            }}
            className="w-full text-center h-10 border border-[#ba1a1a]/80 bg-[#4E0B0B]/60 text-red-100 rounded text-xs font-bold active:scale-95 transition-transform cursor-pointer hover:bg-[#4E0B0B]"
          >
            Simulate Enemy Raid Wave (-1 HP)
          </button>
          
          <button
            onClick={onClose}
            className="w-full text-center h-11 bg-[#D4AF37] text-[#002366] font-serif font-extrabold text-xs uppercase tracking-wider py-2.5 rounded active:scale-95 transition-transform cursor-pointer border-b-2 border-[#81650c]"
          >
            Dismiss Alert
          </button>
        </div>

      </div>
    </div>
  );
}
