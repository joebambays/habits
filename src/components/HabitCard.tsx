import React from 'react';
import { HabitProgress } from '../types';

interface HabitCardProps {
  habit: HabitProgress;
  onSelect: () => void;
  onToggleCheck?: () => void;
  key?: string | number;
  isCompleting?: boolean;
}

export default function HabitCard({ habit, onSelect, onToggleCheck, isCompleting = false }: HabitCardProps) {
  const pct = Math.min(100, Math.round((habit.loggedAmount / habit.targetAmount) * 100));
  const isFailed = habit.status === 'failed';
  const isWarning = habit.status === 'warning';
  const isCompleted = habit.status === 'completed';

  // --- 1. SENTRY TRAINING CARD ---
  if (habit.id === 'sentry') {
    return (
      <article 
        onClick={onSelect}
        className={`relative bg-[#F5F5DC] p-5 border-2 border-[#D4AF37] rounded-xl overflow-hidden active:scale-[0.98] hover:border-[#D4AF37]/85 cursor-pointer transition-all duration-150 ease-in-out shadow-lg flex flex-col gap-3 ${
          isFailed ? 'grayscale opacity-75' : ''
        }`}
        style={{ 
          backgroundImage: "linear-gradient(rgba(247, 246, 230, 0.94), rgba(247, 246, 230, 0.97)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
          backgroundSize: "cover",
          backgroundPosition: "center"
        }}
      >
        {isCompleting && (
          <div className="absolute inset-0 z-30 bg-emerald-950/20 backdrop-blur-[0.5px] flex items-center justify-center animate-fade-in duration-300">
            <div className="bg-[#123524] border-2 border-[#10b981] p-4 rounded-full flex flex-col items-center justify-center w-24 h-24 shadow-[0_0_15px_rgba(16,185,129,0.5)] transform scale-100 rotate-[-12deg] animate-bounce duration-500 text-center border-dashed font-serif">
              <span className="material-symbols-outlined text-[#10b981] text-3xl select-none animate-pulse">
                verified
              </span>
              <span className="text-[#10b981] text-[10px] font-extrabold uppercase tracking-widest leading-none mt-1">
                REPELLED
              </span>
              <span className="text-emerald-300 text-[7px] font-mono uppercase mt-0.5 leading-none">
                SECURED
              </span>
            </div>
          </div>
        )}

        {isWarning && (
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#4E0B0B]/5 to-transparent animate-pulse" />
        )}

        {isCompleted && (
          <div className="absolute top-4 right-4 z-20 font-serif font-extrabold text-[#ba1a1a] text-xs uppercase tracking-widest border-2 border-[#ba1a1a] bg-[#ba1a1a]/15 px-2 py-0.5 rotate-[-12deg] shadow-lg pointer-events-none select-none rounded">
            REPELLED
          </div>
        )}

        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="flex gap-3">
            <div className="w-12 h-12 bg-[#002366] rounded-lg flex items-center justify-center border border-[#D4AF37]/50 shadow-md text-white shrink-0">
              <span className="material-symbols-outlined text-[#D4AF37] text-2xl select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
                shield
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-[17px] font-bold text-[#002366] leading-snug truncate">
                {habit.title}
              </h3>
              <p className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-wider font-extrabold mt-0.5">
                Goal: {habit.targetAmount} min
              </p>
            </div>
          </div>

          {!isCompleted && (
            <div className={`w-9 h-9 flex items-center justify-center rounded-full bg-red-100 border border-red-200 text-[#ba1a1a] shrink-0`}>
              <span className="material-symbols-outlined text-lg select-none">
                warning
              </span>
            </div>
          )}
        </div>

        <div className="relative z-10 flex flex-col gap-2 mt-1">
          <p className="text-slate-600 font-sans text-xs leading-relaxed italic line-clamp-2">
            {habit.description}
          </p>
          
          <div className="flex justify-between font-sans font-bold text-[#002366] text-[11px] mt-1">
            <span>Drills Progress</span>
            <span>{habit.loggedAmount} / {habit.targetAmount} min ({pct}%)</span>
          </div>
          <div className="h-2 w-full bg-[#002366]/15 rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#ba1a1a] transition-all duration-300" 
              style={{ width: `${pct}%` }}
            />
          </div>

          {isCompleted && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleCheck) onToggleCheck();
              }}
              className="w-full mt-2 py-2.5 bg-gradient-to-r from-red-700 to-red-800 hover:opacity-95 text-white rounded-lg font-serif font-extrabold text-[11px] uppercase tracking-widest border border-b-4 border-red-950 active:border-b active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <span className="material-symbols-outlined text-xs">shield_with_heart</span>
              Claim & Rotate Patrol Duty
            </button>
          )}
        </div>
      </article>
    );
  }

  // --- 2. STRATEGIC CLARITY CARD ---
  if (habit.id === 'strategic') {
    return (
      <article 
        onClick={onSelect}
        className="bg-[#F5F5DC] p-5 border-2 border-[#D4AF37] rounded-xl relative overflow-hidden active:scale-[0.98] hover:border-[#D4AF37]/85 cursor-pointer transition-all duration-150 ease-in-out shadow-lg flex flex-col gap-3"
        style={{ 
          backgroundImage: "linear-gradient(rgba(247, 246, 230, 0.94), rgba(247, 246, 230, 0.97)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
          backgroundSize: "cover",
          backgroundPosition: "center"
        }}
      >
        {isCompleting && (
          <div className="absolute inset-0 z-30 bg-emerald-950/20 backdrop-blur-[0.5px] flex items-center justify-center animate-fade-in duration-300">
            <div className="bg-[#123524] border-2 border-[#10b981] p-4 rounded-full flex flex-col items-center justify-center w-24 h-24 shadow-[0_0_15px_rgba(16,185,129,0.5)] transform scale-100 rotate-[-12deg] animate-bounce duration-500 text-center border-dashed font-serif">
              <span className="material-symbols-outlined text-[#10b981] text-3xl select-none animate-pulse">
                verified
              </span>
              <span className="text-[#10b981] text-[10px] font-extrabold uppercase tracking-widest leading-none mt-1">
                REPELLED
              </span>
              <span className="text-emerald-300 text-[7px] font-mono uppercase mt-0.5 leading-none">
                SECURED
              </span>
            </div>
          </div>
        )}

        {isCompleted && (
          <div className="absolute top-4 right-4 z-20 font-serif font-extrabold text-[#ba1a1a] text-xs uppercase tracking-widest border-2 border-[#ba1a1a] bg-[#ba1a1a]/15 px-2 py-0.5 rotate-[-12deg] shadow-lg pointer-events-none select-none rounded">
            REPELLED
          </div>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="flex gap-3">
            <div className="w-12 h-12 bg-[#002366] rounded-lg flex items-center justify-center border border-[#D4AF37]/50 shadow-md text-white shrink-0">
              <span className="material-symbols-outlined text-[#D4AF37] text-2xl select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
                psychology
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-[17px] font-bold text-[#002366] leading-snug truncate">
                {habit.title}
              </h3>
              <p className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-wider font-extrabold mt-0.5">
                Goal: Scribe Reflections
              </p>
            </div>
          </div>

          <button 
            onClick={(e) => {
              e.stopPropagation();
              if (isCompleted) {
                if (onToggleCheck) onToggleCheck();
              } else {
                onSelect();
              }
            }}
            className="text-[#002366]/80 w-10 h-10 flex items-center justify-center hover:bg-slate-800/5 rounded-full active:scale-90 transition-all cursor-pointer shrink-0"
            aria-label={isCompleted ? "Uncheck Habit" : "Check Habit"}
          >
            <span className="material-symbols-outlined text-[28px] select-none" style={isCompleted ? { fontVariationSettings: "'FILL' 1" } : {}}>
              {isCompleted ? 'radio_button_checked' : 'lock'}
            </span>
          </button>
        </div>

        <div className="space-y-2 mt-1">
          <p className="text-slate-600 font-sans text-xs leading-relaxed italic line-clamp-2">
            {habit.description}
          </p>
          
          <div className="bg-[#fed65b]/20 p-2.5 rounded border border-[#fed65b]/40 text-[10px] text-[#745c00] font-sans font-bold flex items-center gap-1.5">
            <span className="material-symbols-outlined text-xs select-none" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span> 
            <span>Reward: +150 Gold & Citadel Focus</span>
          </div>

          {isCompleted && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleCheck) onToggleCheck();
              }}
              className="w-full mt-2 py-2.5 bg-gradient-to-r from-red-700 to-red-800 hover:opacity-95 text-white rounded-lg font-serif font-extrabold text-[11px] uppercase tracking-widest border border-b-4 border-red-950 active:border-b active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <span className="material-symbols-outlined text-xs">restore_from_trash</span>
              Claim & Rotate Strategy
            </button>
          )}
        </div>
      </article>
    );
  }

  // --- 3. TACTICAL RESEARCH CARD ---
  if (habit.id === 'tactical') {
    return (
      <article 
        onClick={onSelect}
        className="bg-[#F5F5DC] p-5 border-2 border-[#D4AF37] rounded-xl relative overflow-hidden active:scale-[0.98] hover:border-[#D4AF37]/85 cursor-pointer transition-all duration-150 ease-in-out shadow-lg flex flex-col gap-3"
        style={{ 
          backgroundImage: "linear-gradient(rgba(247, 246, 230, 0.94), rgba(247, 246, 230, 0.97)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
          backgroundSize: "cover",
          backgroundPosition: "center"
        }}
      >
        {isCompleting && (
          <div className="absolute inset-0 z-30 bg-emerald-950/20 backdrop-blur-[0.5px] flex items-center justify-center animate-fade-in duration-300">
            <div className="bg-[#123524] border-2 border-[#10b981] p-4 rounded-full flex flex-col items-center justify-center w-24 h-24 shadow-[0_0_15px_rgba(16,185,129,0.5)] transform scale-100 rotate-[-12deg] animate-bounce duration-500 text-center border-dashed font-serif">
              <span className="material-symbols-outlined text-[#10b981] text-3xl select-none animate-pulse">
                verified
              </span>
              <span className="text-[#10b981] text-[10px] font-extrabold uppercase tracking-widest leading-none mt-1">
                REPELLED
              </span>
              <span className="text-emerald-300 text-[7px] font-mono uppercase mt-0.5 leading-none">
                SECURED
              </span>
            </div>
          </div>
        )}

        {isCompleted && (
          <div className="absolute top-4 right-4 z-20 font-serif font-extrabold text-[#ba1a1a] text-xs uppercase tracking-widest border-2 border-[#ba1a1a] bg-[#ba1a1a]/15 px-2 py-0.5 rotate-[-12deg] shadow-lg pointer-events-none select-none rounded">
            REPELLED
          </div>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="flex gap-3">
            <div className="w-12 h-12 bg-[#002366] rounded-lg flex items-center justify-center border border-[#D4AF37]/50 shadow-md text-white shrink-0">
              <span className="material-symbols-outlined text-[#D4AF37] text-2xl select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
                menu_book
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-[17px] font-bold text-[#002366] leading-snug truncate">
                {habit.title}
              </h3>
              <p className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-wider font-extrabold mt-0.5">
                Goal: {habit.targetAmount} Hrs Deep Work
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2 mt-1">
          <p className="text-slate-600 font-sans text-xs leading-relaxed italic line-clamp-2">
            {habit.description}
          </p>

          <div className="flex justify-between font-sans font-bold text-[#002366] text-[11px] mt-1">
            <span>Research Progress</span>
            <span>{habit.loggedAmount.toFixed(1)} / {habit.targetAmount} hrs ({pct}%)</span>
          </div>
          <div className="h-2 w-full bg-[#002366]/15 rounded-full overflow-hidden">
            <div 
              className={`h-full ${isCompleted ? 'bg-green-600' : 'bg-[#D4AF37]'} transition-all duration-300`} 
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="bg-green-100/70 p-2 rounded border border-green-600/20 text-[10px] text-green-800 font-sans font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-sm select-none" style={{ fontVariationSettings: "'FILL' 1" }}>lock_open</span> 
            <span>UNLOCKED: Catapults & Boiling Oil</span>
          </div>

          {isCompleted && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleCheck) onToggleCheck();
              }}
              className="w-full mt-2 py-2.5 bg-gradient-to-r from-red-700 to-red-800 hover:opacity-95 text-white rounded-lg font-serif font-extrabold text-[11px] uppercase tracking-widest border border-b-4 border-red-950 active:border-b active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <span className="material-symbols-outlined text-xs">school</span>
              Claim & Rotate Research
            </button>
          )}
        </div>
      </article>
    );
  }

  // --- 4. RESTORATION CARD ---
  if (habit.id === 'restoration') {
    return (
      <article 
        onClick={onSelect}
        className="bg-[#F5F5DC] p-5 border-2 border-[#D4AF37] rounded-xl relative overflow-hidden active:scale-[0.98] hover:border-[#D4AF37]/85 cursor-pointer transition-all duration-150 ease-in-out shadow-lg flex flex-col gap-3"
        style={{ 
          backgroundImage: "linear-gradient(rgba(247, 246, 230, 0.94), rgba(247, 246, 230, 0.97)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
          backgroundSize: "cover",
          backgroundPosition: "center"
        }}
      >
        {isCompleting && (
          <div className="absolute inset-0 z-30 bg-emerald-950/20 backdrop-blur-[0.5px] flex items-center justify-center animate-fade-in duration-300">
            <div className="bg-[#123524] border-2 border-[#10b981] p-4 rounded-full flex flex-col items-center justify-center w-24 h-24 shadow-[0_0_15px_rgba(16,185,129,0.5)] transform scale-100 rotate-[-12deg] animate-bounce duration-500 text-center border-dashed font-serif">
              <span className="material-symbols-outlined text-[#10b981] text-3xl select-none animate-pulse">
                verified
              </span>
              <span className="text-[#10b981] text-[10px] font-extrabold uppercase tracking-widest leading-none mt-1">
                REPELLED
              </span>
              <span className="text-emerald-300 text-[7px] font-mono uppercase mt-0.5 leading-none">
                SECURED
              </span>
            </div>
          </div>
        )}

        {isCompleted && (
          <div className="absolute top-4 right-4 z-20 font-serif font-extrabold text-[#ba1a1a] text-xs uppercase tracking-widest border-2 border-[#ba1a1a] bg-[#ba1a1a]/15 px-2 py-0.5 rotate-[-12deg] shadow-lg pointer-events-none select-none rounded">
            REPELLED
          </div>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="flex gap-3">
            <div className="w-12 h-12 bg-[#002366] rounded-lg flex items-center justify-center border border-[#D4AF37]/50 shadow-md text-white shrink-0">
              <span className="material-symbols-outlined text-[#D4AF37] text-2xl select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
                dark_mode
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-[17px] font-bold text-[#002366] leading-snug truncate">
                {habit.title}
              </h3>
              <p className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-wider font-extrabold mt-0.5">
                Goal: {habit.targetAmount} Hrs Sleep
              </p>
            </div>
          </div>

          <button 
            onClick={(e) => {
              e.stopPropagation();
              if (isCompleted) {
                if (onToggleCheck) onToggleCheck();
              } else {
                onSelect();
              }
            }}
            className="text-[#002366]/80 w-10 h-10 flex items-center justify-center hover:bg-slate-800/5 rounded-full active:scale-90 transition-all cursor-pointer shrink-0"
            aria-label={isCompleted ? "Uncheck sleep tracker" : "Check sleep tracker"}
          >
            <span className="material-symbols-outlined text-[28px] select-none" style={isCompleted ? { fontVariationSettings: "'FILL' 1" } : {}}>
              {isCompleted ? 'radio_button_checked' : 'lock'}
            </span>
          </button>
        </div>

        <div className="space-y-2 mt-1">
          <p className="text-slate-600 font-sans text-xs leading-relaxed italic line-clamp-2">
            {habit.description}
          </p>

          <div className="flex justify-between font-sans font-bold text-[#002366] text-[11px] mt-1">
            <span>Sleep Duration</span>
            <span>{habit.loggedAmount.toFixed(1)} / {habit.targetAmount} hrs ({pct}%)</span>
          </div>
          <div className="h-2 w-full bg-[#002366]/15 rounded-full overflow-hidden">
            <div 
              className={`h-full ${isCompleted ? 'bg-green-600' : 'bg-rose-500'} transition-all duration-300`} 
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="p-2 bg-[#ba1a1a]/5 border border-[#ba1a1a]/20 rounded text-[10px] text-[#ba1a1a] font-sans font-extrabold uppercase tracking-wide flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px] select-none" style={{ fontVariationSettings: "'FILL' 1" }}>skull</span>
            <span>Decay Warning: Midnight Nightcrawler attack -10 HP</span>
          </div>

          {isCompleted && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleCheck) onToggleCheck();
              }}
              className="w-full mt-2 py-2.5 bg-gradient-to-r from-red-700 to-red-800 hover:opacity-95 text-white rounded-lg font-serif font-extrabold text-[11px] uppercase tracking-widest border border-b-4 border-red-950 active:border-b active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <span className="material-symbols-outlined text-xs">hotel</span>
              Claim & Rotate Rest
            </button>
          )}
        </div>
      </article>
    );
  }

  // --- 5. COGNITIVE / CUSTOM CASTLE DIRECTIVE CARD ---
  let iconName = 'assignment';
  let badgeLabel = 'Custom Directive';
  let unit = 'hrs';
  let targetDisplay = `${habit.targetAmount} ${unit}`;

  if (habit.category === 'Exercise') {
    iconName = 'shield';
    badgeLabel = 'Exercise';
    unit = 'min';
    targetDisplay = `${habit.targetAmount} min`;
  } else if (habit.category === 'Mind') {
    iconName = 'psychology';
    badgeLabel = 'Mind';
    unit = 'check';
    targetDisplay = 'Scribe Reflection';
  } else if (habit.category === 'School') {
    iconName = 'menu_book';
    badgeLabel = 'School';
    unit = 'hrs';
    targetDisplay = `${habit.targetAmount} hrs`;
  } else if (habit.category === 'Sleep') {
    iconName = 'dark_mode';
    badgeLabel = 'Sleep';
    unit = 'hrs';
    targetDisplay = `${habit.targetAmount} hrs`;
  }

  return (
    <article 
      onClick={onSelect}
      className="bg-[#F5F5DC] p-5 border-2 border-[#D4AF37] rounded-xl relative overflow-hidden active:scale-[0.98] hover:border-[#D4AF37]/85 cursor-pointer transition-all duration-150 ease-in-out shadow-lg flex flex-col gap-3"
      style={{ 
        backgroundImage: "linear-gradient(rgba(247, 246, 230, 0.94), rgba(247, 246, 230, 0.97)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBsJwrxYUP4bklpEF65qiln7-A_Rzt8HEc4xw2JYoJo8YP5jkQmQStkGc0dkd5C0BoTe45m9uJa0mnF6KuoB_tsw0oagO9EB501XH-8kWUShi5aZ422_4v5eSXPtOjUqFZbZzyQ0VFlbxytiuXHdINs-NAth3pzETSdDD31t6xSGmZZO04lJDHyYPqDYUAyvZr6xLc--JNCG72P02zZ0y5qH08_UpIw5SfwgPt9I9qNC7FLmSrjhhIXWWTy5zw5Tq5fmMKvF1Hir7Q)",
        backgroundSize: "cover",
        backgroundPosition: "center"
      }}
    >
      {isCompleting && (
        <div className="absolute inset-0 z-30 bg-emerald-950/20 backdrop-blur-[0.5px] flex items-center justify-center animate-fade-in duration-300">
          <div className="bg-[#123524] border-2 border-[#10b981] p-4 rounded-full flex flex-col items-center justify-center w-24 h-24 shadow-[0_0_15px_rgba(16,185,129,0.5)] transform scale-100 rotate-[-12deg] animate-bounce duration-500 text-center border-dashed font-serif">
            <span className="material-symbols-outlined text-[#10b981] text-3xl select-none animate-pulse">
              verified
            </span>
            <span className="text-[#10b981] text-[10px] font-extrabold uppercase tracking-widest leading-none mt-1">
              REPELLED
            </span>
            <span className="text-emerald-300 text-[7px] font-mono uppercase mt-0.5 leading-none">
              SECURED
            </span>
          </div>
        </div>
      )}

      {isCompleted && (
        <div className="absolute top-4 right-4 z-20 font-serif font-extrabold text-[#ba1a1a] text-xs uppercase tracking-widest border-2 border-[#ba1a1a] bg-[#ba1a1a]/15 px-2 py-0.5 rotate-[-12deg] shadow-lg pointer-events-none select-none rounded">
          REPELLED
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex gap-3 min-w-0">
          <div className="w-12 h-12 bg-[#002366] rounded-lg flex items-center justify-center border border-[#D4AF37]/50 shadow-md text-white shrink-0">
            <span className="material-symbols-outlined text-[#D4AF37] text-2xl select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
              {iconName}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="font-serif text-[17px] font-bold text-[#002366] leading-snug truncate">
              {habit.title}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="bg-slate-800/10 border border-slate-800/20 px-1.5 py-0.5 text-[8px] font-mono font-bold rounded uppercase tracking-wider text-[#002366]/80">
                {badgeLabel}
              </span>
              <span className="font-sans text-[10px] text-[#002366]/70 uppercase tracking-wider font-extrabold">
                Goal: {targetDisplay}
              </span>
            </div>
          </div>
        </div>

        <button 
          onClick={(e) => {
            e.stopPropagation();
            if (isCompleted) {
              if (onToggleCheck) onToggleCheck();
            } else {
              onSelect();
            }
          }}
          className="text-[#002366]/80 w-10 h-10 flex items-center justify-center hover:bg-slate-800/5 rounded-full active:scale-90 transition-all cursor-pointer shrink-0"
          aria-label={isCompleted ? "Uncheck Custom Task" : "Check Custom Task"}
        >
          <span className="material-symbols-outlined text-[28px] select-none" style={isCompleted ? { fontVariationSettings: "'FILL' 1" } : {}}>
            {isCompleted ? 'check_box' : 'lock'}
          </span>
        </button>
      </div>

      <div className="space-y-2 mt-1">
        <p className="text-slate-600 font-sans text-xs leading-relaxed italic line-clamp-2">
          {habit.description}
        </p>

        <div className="flex justify-between font-sans font-bold text-[#002366] text-[11px] mt-1">
          <span>Quest Progress</span>
          <span>
            {habit.category === 'Mind' 
              ? `${isCompleted ? '1 / 1' : '0 / 1'} check`
              : `${habit.loggedAmount.toFixed(habit.category === 'Exercise' ? 0 : 1)} / ${habit.targetAmount} ${unit}`} ({pct}%)
          </span>
        </div>
        <div className="h-2 w-full bg-[#002366]/15 rounded-full overflow-hidden">
          <div 
            className="h-full bg-[#D4AF37] transition-all duration-300" 
            style={{ width: `${pct}%` }}
          />
        </div>

        {isCompleted && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onToggleCheck) onToggleCheck();
            }}
            className="w-full mt-2 py-2.5 bg-gradient-to-r from-red-700 to-red-800 hover:opacity-95 text-white rounded-lg font-serif font-extrabold text-[11px] uppercase tracking-widest border border-b-4 border-red-950 active:border-b active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
          >
            <span className="material-symbols-outlined text-xs">gavel</span>
            Claim Victory & Rotate Proclamation
          </button>
        )}
      </div>
    </article>
  );
}
