import React, { useState } from 'react';

interface ActionModalProps {
  onClose: () => void;
  onModifyCommander: (healthDiff: number, goldDiff: number, xpDiff: number, note: string) => void;
  onAddNewCustomTask: (title: string, category: string) => void;
}

export default function ActionModal({ onClose, onAddNewCustomTask }: ActionModalProps) {
  const [questTitle, setQuestTitle] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<'Exercise' | 'Mind' | 'School' | 'Sleep'>('Exercise');

  const handleCreateQuest = () => {
    const titleClean = questTitle.trim();
    if (!titleClean) return;
    onAddNewCustomTask(titleClean, selectedCategory);
    onClose();
  };

  const categories = [
    {
      id: 'Exercise' as const,
      label: 'Exercise',
      icon: 'shield',
      color: 'border-emerald-500/30 text-emerald-400 bg-emerald-950/20 hover:bg-emerald-950/40',
      activeColor: 'bg-emerald-900/40 border-emerald-500 text-emerald-300 ring-2 ring-emerald-500/50'
    },
    {
      id: 'Mind' as const,
      label: 'Mind',
      icon: 'psychology',
      color: 'border-blue-500/30 text-blue-400 bg-blue-950/20 hover:bg-blue-950/40',
      activeColor: 'bg-blue-900/40 border-blue-500 text-blue-300 ring-2 ring-blue-500/50'
    },
    {
      id: 'School' as const,
      label: 'School',
      icon: 'menu_book',
      color: 'border-purple-500/30 text-purple-400 bg-purple-950/20 hover:bg-purple-950/40',
      activeColor: 'bg-purple-900/40 border-purple-500 text-purple-300 ring-2 ring-purple-500/50'
    },
    {
      id: 'Sleep' as const,
      label: 'Sleep',
      icon: 'dark_mode',
      color: 'border-slate-500/30 text-slate-400 bg-slate-950/20 hover:bg-slate-950/40',
      activeColor: 'bg-slate-900/40 border-slate-400 text-slate-200 ring-2 ring-slate-400/50'
    }
  ];

  return (
    <div className="absolute inset-0 bg-black/75 z-55 flex items-end justify-center animate-fade-in pointer-events-auto">
      
      {/* Background click to dismiss */}
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

      {/* Sliding card */}
      <div 
        className="relative bg-[#00113a] border-t-4 border-[#D4AF37] w-full max-h-[85%] rounded-t-2xl p-5 flex flex-col gap-4 shadow-[0_-10px_25px_rgba(0,0,0,0.5)] cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Handle bar decor */}
        <div className="w-12 h-1 bg-slate-500/50 rounded-full mx-auto" />

        <div className="flex justify-between items-center pb-2 border-b border-[#D4AF37]/20">
          <h3 className="font-serif text-[#D4AF37] font-bold text-lg flex items-center gap-2">
            <span className="material-symbols-outlined text-[#D4AF37]">add_task</span>
            Proclaim New Quest
          </h3>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-850 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-4 text-xs font-sans">
          <p className="text-slate-300 leading-relaxed italic text-[11px] font-serif">
            "Commander, deploy customized campaigns and routine objectives to structure your garrison's defensive capabilities."
          </p>

          {/* Quest Title Input */}
          <div className="flex flex-col gap-1.5Box">
            <label className="text-[#D4AF37] font-semibold text-xs tracking-wider uppercase block mb-1">
              Quest Title:
            </label>
            <input 
              id="quest-title-input"
              type="text"
              placeholder="e.g., Morning Broadsword Drill"
              value={questTitle}
              onChange={(e) => setQuestTitle(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded p-2.5 text-white outline-none focus:border-[#D4AF37] text-sm"
              maxLength={40}
            />
          </div>

          {/* Category Cards Selector */}
          <div className="flex flex-col gap-1">
            <label className="text-[#D4AF37] font-semibold text-xs tracking-wider uppercase block mb-1.5">
              Quest Category:
            </label>
            
            <div className="grid grid-cols-2 gap-2.5">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`p-3.5 rounded-lg border flex flex-col items-center gap-2 transition-all cursor-pointer text-center ${
                      isActive ? cat.activeColor : cat.color
                    }`}
                  >
                    <span className="material-symbols-outlined text-2xl select-none">
                      {cat.icon}
                    </span>
                    <span className="font-serif font-extrabold text-[12px] tracking-wide">
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            id="assemble-quest-btn"
            disabled={!questTitle.trim()}
            onClick={handleCreateQuest}
            className={`mt-4 w-full h-12 text-sm rounded font-serif font-extrabold tracking-wider uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
              questTitle.trim() 
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:opacity-95 text-[#00113a] border-b-4 border-amber-800 active:translate-y-0.5 active:border-b shadow-md' 
                : 'bg-slate-800 text-slate-500 border-b-2 border-slate-900 cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-base">gavel</span>
            Seal Strategic Proclamation
          </button>
        </div>

      </div>
    </div>
  );
}
