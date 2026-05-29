import React from 'react';

interface FooterProps {
  currentView: string;
  onSetView: (view: string) => void;
  onTriggerActionModal: () => void;
}

export default function Footer({ currentView, onSetView, onTriggerActionModal }: FooterProps) {
  return (
    <nav className="absolute bottom-0 left-0 right-0 h-20 bg-[#4E0B0B] border-t-2 border-[#D4AF37] flex justify-around items-center px-2 pb-5 pt-1 z-50">
      
      {/* Home tab button */}
      <button 
        onClick={() => onSetView('home')}
        className={`flex flex-col items-center justify-center w-12 h-12 rounded-full cursor-pointer transition-transform duration-100 ease-in-out active:scale-90 ${
          currentView === 'home' 
            ? 'bg-[#002366]/40 text-[#D4AF37] ring-2 ring-[#D4AF37]' 
            : 'text-slate-300 opacity-75'
        }`}
        aria-label="Citadel Dashboard"
      >
        <span 
          className="material-symbols-outlined text-[24px]"
          style={currentView === 'home' ? { fontVariationSettings: "'FILL' 1" } : {}}
        >
          fort
        </span>
        <span className="text-[9px] font-sans font-bold uppercase tracking-tighter mt-0.5">
          Home
        </span>
      </button>

      {/* Battlefield action simulation tab button */}
      <button 
        onClick={() => onSetView('battle')}
        className={`flex flex-col items-center justify-center w-12 h-12 rounded-full cursor-pointer transition-transform duration-100 ease-in-out active:scale-90 ${
          currentView === 'battle' 
            ? 'bg-[#002366]/40 text-[#D4AF37] ring-2 ring-[#D4AF37]' 
            : 'text-slate-300 opacity-75'
        }`}
        aria-label="Citadel Battlefield Screen"
      >
        <span 
          className="material-symbols-outlined text-[24px]"
          style={currentView === 'battle' ? { fontVariationSettings: "'FILL' 1" } : {}}
        >
          swords
        </span>
        <span className="text-[9px] font-sans font-bold uppercase tracking-tighter mt-0.5">
          Battle
        </span>
      </button>

      {/* OVERSIZED Royal Seal adding action */}
      <div className="relative -top-4 w-14 h-14">
        <button 
          onClick={onTriggerActionModal}
          className="w-14 h-14 bg-[#ba1a1a] rounded-full flex items-center justify-center border-4 border-[#D4AF37] shadow-[0_4px_0_0_#4E0B0B,0_6px_10px_rgba(0,0,0,0.5)] active:translate-y-1 active:shadow-[0_1px_0_0_#4E0B0B] transition-all duration-100 ease-in-out cursor-pointer"
          aria-label="Quick Log Action"
        >
          <span 
            className="material-symbols-outlined text-white text-[32px] select-none"
            style={{ fontVariationSettings: "'wght' 700" }}
          >
            add
          </span>
        </button>
      </div>

      {/* Store wallet shop tab button */}
      <button 
        onClick={() => onSetView('store')}
        className={`flex flex-col items-center justify-center w-12 h-12 rounded-full cursor-pointer transition-transform duration-100 ease-in-out active:scale-90 ${
          currentView === 'store' 
            ? 'bg-[#002366]/40 text-[#D4AF37] ring-2 ring-[#D4AF37]' 
            : 'text-slate-300 opacity-75'
        }`}
        aria-label="Royal Blacksmith Store"
      >
        <span 
          className="material-symbols-outlined text-[24px]"
          style={currentView === 'store' ? { fontVariationSettings: "'FILL' 1" } : {}}
        >
          account_balance_wallet
        </span>
        <span className="text-[9px] font-sans font-bold uppercase tracking-tighter mt-0.5">
          Store
        </span>
      </button>

      {/* Profile/Authentication tab button */}
      <button 
        onClick={() => onSetView('profile')}
        className={`flex flex-col items-center justify-center w-12 h-12 rounded-full cursor-pointer transition-transform duration-100 ease-in-out active:scale-90 ${
          currentView === 'profile' 
            ? 'bg-[#002366]/40 text-[#D4AF37] ring-2 ring-[#D4AF37]' 
            : 'text-slate-300 opacity-75'
        }`}
        aria-label="Commander Credentials"
      >
        <span 
          className="material-symbols-outlined text-[24px]"
          style={currentView === 'profile' ? { fontVariationSettings: "'FILL' 1" } : {}}
        >
          account_circle
        </span>
        <span className="text-[9px] font-sans font-bold uppercase tracking-tighter mt-0.5">
          Profile
        </span>
      </button>

    </nav>
  );
}
