import React from 'react';
import { CommanderState, HabitProgress, getAvatarAndRank } from '../types';

interface HeaderProps {
  stats: CommanderState;
  onViewRaidDetail: () => void;
  habits: HabitProgress[];
  onTriggerInstantRaid: () => void;
}

export default function Header({ stats, onViewRaidDetail, habits, onTriggerInstantRaid }: HeaderProps) {
  // Compute active vs missing hearts
  const filledHearts = Math.min(10, Math.max(0, stats.health));
  const emptyHearts = 10 - filledHearts;

  // Compute Completed Habits and Raid Intensity Threshold
  const completedCount = habits.filter(h => h.status === 'completed').length;
  const totalCount = habits.length;
  const habitCompletionRatio = totalCount > 0 ? completedCount / totalCount : 1.0;
  const threshold = stats.level < 5 ? 0.25 : stats.level < 10 ? 0.50 : stats.level < 15 ? 0.70 : 0.85;
  const isCompletionHigh = habitCompletionRatio >= threshold;
  
  // Percentages for the descriptive status tracker
  const percentComplete = Math.round(habitCompletionRatio * 100);
  const intensityPercent = Math.round(threshold * 100);

  const avatarData = getAvatarAndRank(stats.level, stats.health);

  return (
    <>
      {/* Top Main Navigation Header Bar */}
      <header className="absolute top-0 left-0 right-0 h-16 bg-[#00113a] border-b-2 border-[#D4AF37] flex justify-between items-center px-4 z-50">
        <div className="flex items-center gap-2.5">
          {/* Circular profile frame */}
          <div className={`w-10 h-10 rounded-full border-2 overflow-hidden bg-slate-900 flex items-center justify-center shrink-0 shadow-lg ${
            stats.level >= 20 ? 'border-yellow-400 ring-2 ring-yellow-400/45' : stats.level >= 15 ? 'border-amber-400 ring-2 ring-amber-500/35' : 'border-[#D4AF37]'
          }`}>
            <img 
              src={avatarData.rankUrl} 
              alt={avatarData.rankName} 
              className="w-full h-full object-cover select-none" 
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col">
            <h1 className="font-serif text-[15px] font-extrabold tracking-tight text-[#D4AF37] leading-tight">
              Citadel Commander
            </h1>
            <span className="font-mono text-[8px] text-[#D4AF37]/80 font-bold uppercase tracking-wider leading-none">
              {avatarData.rankName}
            </span>
          </div>
        </div>
        <button 
          onClick={onViewRaidDetail}
          className="w-11 h-11 flex items-center justify-center text-[#D4AF37] active:scale-90 hover:opacity-80 transition-transform duration-100 ease-in-out cursor-pointer"
          aria-label="Tactical Notification Details"
        >
          <span className="material-symbols-outlined text-2xl select-none">
            notification_important
          </span>
        </button>
      </header>

      {/* Kingdom Stats Sub-Overlay (Underneath Header) */}
      <div className="absolute top-16 left-0 right-0 bg-[#00113a] px-4 py-2 flex flex-col gap-2 z-4 z-40 border-b border-[#D4AF37]/30 shadow-md">
        
        {/* Kingdom Health line & Raid Countdown banner */}
        <div className="flex flex-col bg-[#4E0B0B]/40 p-2.5 rounded border border-[#D4AF37]/20 gap-2 font-sans text-slate-100">
          <div className="flex justify-between items-center gap-3 w-full">
            <div className="flex items-center gap-2">
              <span 
                className="material-symbols-outlined text-[#ba1a1a] text-[20px] animate-pulse shrink-0 select-none"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                favorite
              </span>
              <div className="flex flex-col">
                <span className="text-[8px] uppercase tracking-wider text-[#D4AF37]/75 font-mono font-bold leading-none">
                  Garrison Fort HP
                </span>
                <span className="font-mono text-xs font-bold text-slate-100 mt-0.5 leading-none">
                  {filledHearts} / 10 Hearts
                </span>
              </div>
            </div>

            {/* Quick countdown warning timer */}
            <button 
              onClick={onViewRaidDetail}
              className="flex items-center gap-1.5 bg-[#ba1a1a]/20 hover:bg-[#ba1a1a]/30 active:scale-95 px-2.5 py-1.5 rounded border border-[#ba1a1a] text-[#ffdad6] transition-transform cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-xs select-none">timer</span>
              <span className="font-sans font-extrabold text-[10px] tracking-wider uppercase animate-pulse">
                RAID {stats.raidTimer}
              </span>
            </button>
          </div>

          {/* INSTANT RAID SIMULATOR CONTROLLER BLOCK */}
          <div className="grid grid-cols-1 gap-1 pt-1.5 border-t border-[#D4AF37]/15">
            <button
              onClick={(e) => {
                e.preventDefault();
                onTriggerInstantRaid();
              }}
              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.8)" }}
              className={`w-full py-1.5 px-3 rounded text-[10px] font-serif font-extrabold tracking-widest uppercase cursor-pointer active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow border-b-2 ${
                isCompletionHigh
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-emerald-50 border-emerald-800 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                  : 'bg-gradient-to-r from-rose-700 to-rose-800 hover:from-rose-600 hover:to-rose-700 text-rose-50 border-rose-950 shadow-[0_0_10px_rgba(244,63,94,0.15)]'
              }`}
            >
              <span className="material-symbols-outlined text-xs select-none animate-pulseStyle">
                {isCompletionHigh ? 'shield_with_heart' : 'heart_broken'}
              </span>
              <span>
                {isCompletionHigh ? 'Simulate Raid (+1 Heart)' : 'Simulate Raid (-1 Heart)'}
              </span>
            </button>
            <div className="flex justify-between items-center text-[8px] font-mono text-slate-400 px-1 leading-none mt-0.5">
              <span>Defense Power: <strong className={isCompletionHigh ? "text-emerald-400" : "text-rose-400"}>{percentComplete}%</strong></span>
              <span>Raid Intensity: <strong>{intensityPercent}%</strong></span>
            </div>
          </div>
        </div>

        {/* Level, gold and XP details bar */}
        <div className="grid grid-cols-2 gap-2">
          {/* Gold wallet indicator */}
          <div className="flex items-center gap-2 bg-[#F5F5DC]/10 rounded px-3 py-1 border border-[#D4AF37]/20">
            <span 
              className="material-symbols-outlined text-[#D4AF37] text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              payments
            </span>
            <span className="font-sans text-sm font-bold text-[#D4AF37] tracking-wide">
              {stats.gold.toLocaleString()} Gold
            </span>
          </div>

          {/* XP Progress Bar */}
          <div className="flex flex-col justify-center bg-[#F5F5DC]/10 rounded px-3 py-1 border border-[#D4AF37]/20">
            <div className="flex justify-between items-center mb-0.5 text-[9px]">
              <span className="font-sans font-bold text-slate-300">
                LVL {stats.level}
              </span>
              <span className="font-sans text-[#D4AF37]/90 font-semibold">
                {stats.xp} / {stats.xpNeeded} XP
              </span>
            </div>
            
            <div className="w-full bg-[#00113a] h-1.5 rounded-full overflow-hidden border border-[#D4AF37]/20">
              <div 
                className="bg-[#D4AF37] h-full shadow-[0_0_8px_rgba(212,175,55,0.6)] transition-all duration-300 ease-out" 
                style={{ width: `${Math.min(100, (stats.xp / stats.xpNeeded) * 100)}%` }}
              ></div>
            </div>

            <div className="text-[8px] font-mono font-bold text-[#D4AF37] text-right tracking-wider uppercase mt-1 leading-none select-none">
              Rank: <span className="text-white">{avatarData.rankName}</span>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
