import React, { useState } from 'react';
import { AuthUser, isRealFirebase } from '../lib/firebase';
import { JournalEntry, CommanderState, getAvatarAndRank } from '../types';

interface ProfileProps {
  user: AuthUser | null;
  stats: CommanderState;
  onLogin: () => void;
  onLogout: () => void;
  savedJournals: JournalEntry[];
  onHardReset?: () => Promise<void>;
}

export default function Profile({ user, stats, onLogin, onLogout, savedJournals, onHardReset }: ProfileProps) {
  // Sealed journal entries
  const sealedList = savedJournals.filter(j => j.isSealed);

  // States for Developer Reset Safety catch & Loading simulation
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleExecuteReset = async () => {
    if (!onHardReset) return;
    setIsResetting(true);
    try {
      // Execute the firebase & state reset logic
      await onHardReset();
      // Add a slight artificial delay for a realistic loading feedback before returning
      await new Promise(resolve => setTimeout(resolve, 1500));
      setShowResetConfirm(false);
    } catch (err) {
      console.error("Hard reset failed: ", err);
    } finally {
      setIsResetting(false);
    }
  };

  // Dynamic standing calculation based on Level bounds
  const level = stats.level;
  const avatarData = getAvatarAndRank(level, stats.health);
  
  let standingTitle = "Entry Officer Role";
  if (level >= 5 && level < 20) {
    standingTitle = "Tactical Commander Role";
  } else if (level >= 20) {
    standingTitle = "The Legend Role";
  }

  // Pre-determined list of custom achievement badges
  const BADGES = [
    {
      id: 'hat_trick',
      name: "The Hat Trick",
      req: "Log 3 days of nutrition perfectly",
      reward: "+50 Gold",
      unlocked: stats.gold > 200,
      icon: "military_tech"
    },
    {
      id: 'black_eagle',
      name: "Order of Black Eagle",
      req: "Repel a Nightcrawler wave cleanly",
      reward: "Prestigious Crest badge",
      unlocked: stats.level >= 5,
      icon: "stars"
    },
    {
      id: 'iron_bastion',
      name: "Iron Bastion",
      req: "Purchase stone fortification walls",
      reward: "+50 Defense Rating",
      unlocked: stats.inventory?.includes('stone_palisade') || (stats.defenseRating && stats.defenseRating >= 50),
      icon: "domain"
    },
    {
      id: 'iron_sentry',
      name: "The Iron Sentry",
      req: "14 days without Nutrition failure",
      reward: "Royal Medallion",
      unlocked: stats.level >= 10,
      icon: "award_star"
    },
    {
      id: 'first_team_all_app',
      name: "First-Team All-App",
      req: "100% completion in all categories",
      reward: "Gold Citadel Trophy unlocked",
      unlocked: stats.level >= 14,
      icon: "trophy"
    },
    {
      id: 'elite_commander',
      name: "Elite Legend Badge",
      req: "Reach Level 20 Global Hegemon",
      reward: "Hall of Honor entrance",
      unlocked: stats.level >= 20,
      icon: "gavel"
    }
  ];

  const unlockedCount = BADGES.filter(b => b.unlocked).length;

  return (
    <div className="flex flex-col gap-4 animate-fade-in text-slate-100 mb-8">
      
      {/* 16-BIT ISOMETRIC AVATAR PROGRESSION PREVIEW with Taller Framed Portrait */}
      <div 
        className="relative bg-gradient-to-t from-black/95 to-transparent p-5 rounded-xl border border-[#D4AF37]/50 overflow-hidden shadow-2xl flex flex-col items-center text-center"
        style={{ 
          backgroundImage: "linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.95)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuCH1KO6GOJVlQHODWAcOn73YFTZrsh9GBVy4faqBzHBNY-tCYDCx3OWrbWSMDluXWpJ69Do8IP6UheEGem_r2YRoziDirL98xX-uU6IrrMdr_QihAJHsGnkCOJ5OtyOfCj1I6BvQv_eKUSjF3d-Uq776M4N8jYKG-DgeKa0zur754dRynH6q5WaOAly_1vAc9qH9_UoKIA2_PoKdE4WiA7MmXm7Rv2T1Yp6u6aPaaXFkgPT5Su05xK1-XfPdKWSPBzolZ0GW0Swkfc)",
          backgroundSize: "cover",
          backgroundPosition: "center"
        }}
      >
        <div className="absolute top-3 left-3 bg-[#002366] border border-[#D4AF37] text-[10px] text-[#D4AF37] font-serif font-extrabold px-2 py-0.5 rounded shadow">
          {standingTitle}
        </div>

        {/* Full-body View: Larger framed Portrait container with dynamic premium borders */}
        <div 
          className={`w-36 h-36 rounded-2xl bg-gradient-to-b from-[#00113a]/90 to-[#002366]/40 flex items-center justify-center shadow-inner mt-6 relative hover:scale-105 transition-transform duration-300 overflow-hidden border-2 p-1.5 ${
            level >= 20 ? 'border-yellow-400 shadow-[0_0_20px_rgba(234,179,8,0.5)] ring-2 ring-yellow-400/40' : level >= 15 ? 'border-amber-400 ring-2 ring-amber-500/30' : 'border-[#D4AF37]'
          }`}
        >
          <img 
            src={avatarData.rankUrl} 
            alt={avatarData.rankName} 
            className="w-28 h-28 object-contain drop-shadow-[0_4px_10px_rgba(212,175,55,0.45)] hover:scale-110 transition-transform duration-200"
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-1 -right-1 bg-amber-950 text-[#D4AF37] border border-[#D4AF37] font-semibold font-mono text-[10px] w-6 h-6 flex items-center justify-center rounded-full leading-none z-10">
            {stats.level}
          </div>
        </div>

        <h3 className="font-serif text-xl font-bold text-[#D4AF37] mt-3.5 tracking-wide flex items-center gap-1.5 justify-center">
          {avatarData.rankName}
          {level >= 15 && (
            <span className="material-symbols-outlined text-amber-400 text-sm animate-pulse">workspace_premium</span>
          )}
        </h3>
        
        <p className="font-sans text-[11px] text-zinc-300 px-3 mt-1.5 leading-relaxed max-w-sm italic">
          "{avatarData.uniformDescription}"
        </p>

        {/* Level stats quick glance */}
        <div className="grid grid-cols-2 gap-4 w-full border-t border-white/10 mt-4 pt-3.5 text-left text-xs font-mono">
          <div>
            <span className="text-[#D4AF37] font-bold">Accuracy:</span> <span className="text-emerald-400">+{stats.accuracy || 100}%</span>
          </div>
          <div className="text-right">
            <span className="text-[#D4AF37] font-bold">Fort Defense:</span> <span className="text-sky-400">{(stats.defenseRating || 0)} Pwr</span>
          </div>
        </div>
      </div>

      {/* SERVICE RECORD SECTION: LISTS CRYSTALS HARVESTED */}
      <section className="bg-slate-900 border border-[#D4AF37]/35 rounded-xl p-4 shadow-lg">
        <h4 className="font-serif font-bold text-[#D4AF37] text-xs mb-2 pb-2 border-b border-[#D4AF37]/20 flex items-center gap-1.5 uppercase tracking-wider">
          <span className="material-symbols-outlined text-sm">history_edu</span>
          Service Record: Focus Crystals Harvested
        </h4>
        <p className="font-sans text-[10px] text-zinc-400 mb-3.5 leading-relaxed">
          Record of crystalline energy harvested upon completing secure guard shifts:
        </p>

        <div className="grid grid-cols-1 gap-2.5">
          {/* Iron Crystals */}
          <div className="flex items-center justify-between bg-[#00113a]/95 border border-[#D4AF37]/20 rounded-lg p-2.5 shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded bg-[#4E0B0B]/30 border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                <img 
                  src="https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779941081/Screenshot_2026-05-28_110315-removebg-preview_ko4tgj.png" 
                  alt="Iron Crystal" 
                  className="w-7 h-7 object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <h5 className="font-serif text-[11px] font-bold text-slate-200">Iron Crystals</h5>
                <p className="font-sans text-[8px] text-zinc-400">Awarded for single quest completion</p>
              </div>
            </div>
            <div className="font-mono text-right">
              <span className="text-sm font-black text-slate-300">{stats.crystalsCommon || 0}</span>
              <span className="block text-[7px] text-zinc-500 uppercase leading-none mt-0.5">secured</span>
            </div>
          </div>

          {/* Gold Crystals */}
          <div className="flex items-center justify-between bg-[#00113a]/95 border border-amber-900/30 rounded-lg p-2.5 shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded bg-amber-950/20 border border-amber-800/30 flex items-center justify-center shrink-0 overflow-hidden">
                <img 
                  src="https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779941082/Screenshot_2026-05-28_110332-removebg-preview_kaiwmc.png" 
                  alt="Gold Crystal" 
                  className="w-7 h-7 object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <h5 className="font-serif text-[11px] font-bold text-amber-200">Gold Crystals</h5>
                <p className="font-sans text-[8px] text-amber-500/70">Secured via multi-streak achievements</p>
              </div>
            </div>
            <div className="font-mono text-right">
              <span className="text-sm font-black text-amber-400">{stats.crystalsRare || 0}</span>
              <span className="block text-[7px] text-amber-500/60 uppercase leading-none mt-0.5">secured</span>
            </div>
          </div>

          {/* Blue Crystals */}
          <div className="flex items-center justify-between bg-[#00113a]/95 border border-sky-900/30 rounded-lg p-2.5 shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded bg-sky-950/20 border border-sky-800/30 flex items-center justify-center shrink-0 overflow-hidden">
                <img 
                  src="https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779941082/Screenshot_2026-05-28_110351-removebg-preview_q0opcn.png" 
                  alt="Blue Crystal" 
                  className="w-7 h-7 object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <h5 className="font-serif text-[11px] font-bold text-sky-300">Blue Crystals</h5>
                <p className="font-sans text-[8px] text-sky-400">Awarded for a perfect habits day</p>
              </div>
            </div>
            <div className="font-mono text-right">
              <span className="text-sm font-black text-sky-300">{stats.crystalsLegendary || 0}</span>
              <span className="block text-[7px] text-sky-400/80 uppercase leading-none mt-0.5">secured</span>
            </div>
          </div>
        </div>
      </section>

      {/* Commander Credentials Auth Login status block */}
      <div className="bg-[#002366]/90 border border-[#D4AF37]/45 rounded-lg p-5 shadow-inner">
        <h4 className="font-serif text-sm font-bold text-[#D4AF37] mb-3 border-b border-[#D4AF37]/20 pb-2 flex items-center gap-1.5">
          <span className="material-symbols-outlined text-base">military_tech</span>
          Commander Credentials Vault
        </h4>

        {user ? (
          <div className="flex items-center gap-4">
            <div className="relative">
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || "Commander Profile Logo"}
                  className="w-12 h-12 rounded-full border-2 border-[#D4AF37] object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-full border-2 border-[#D4AF37] bg-slate-800 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#D4AF37] text-2xl">account_circle</span>
                </div>
              )}
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#002366] animate-pulse" />
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="font-serif text-[14px] font-bold text-slate-100 truncate">
                {user.displayName || "Anonymous Commander"}
              </h4>
              <p className="font-mono text-[10px] text-slate-400 truncate leading-snug">
                {user.email || "castle-garrison-id"}
              </p>
              <span className="inline-block mt-1 font-sans text-[9px] uppercase tracking-wider font-extrabold bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] px-2 py-0.5 rounded-full">
                {standingTitle}
              </span>
            </div>

            <button
              onClick={onLogout}
              className="bg-[#4E0B0B] border border-[#ba1a1a]/40 text-rose-300 py-1 px-2.5 rounded font-sans text-[10px] font-bold active:scale-95 transition-transform shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div className="text-center py-2">
            <p className="font-sans text-xs text-slate-300 mb-4 leading-relaxed">
              Google sign-in links separate commander profiles to synchronize your castle defenses to the secure cloud!
            </p>
            
            <button
              onClick={onLogin}
              className="mx-auto h-10 bg-white hover:bg-slate-50 border border-slate-300 rounded px-4 text-slate-700 font-sans font-bold text-xs flex items-center gap-3 active:scale-95 transition-all duration-100 shadow-md cursor-pointer justify-center"
            >
              <img 
                src="https://lh3.googleusercontent.com/COgS4PbyXOnZ6WOf_9tK47v8W7T88K_p21H_p-5pY-eIDoG3-o5dZ7VfP-O9b_t_1R7z" 
                alt="Google emblem logo" 
                className="w-5 h-5 shrink-0" 
              />
              Authenticate with Google
            </button>
          </div>
        )}
      </div>

      {/* Gilded Legendary badges matrix section */}
      <section className="bg-slate-900 border border-[#D4AF37]/25 p-4 rounded-xl">
        <h4 className="font-serif font-bold text-[#D4AF37] text-sm mb-3.5 border-b border-white/5 pb-2 flex justify-between items-center">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-base">stars</span>
            Legendary Citadel Milestones
          </span>
          <span className="bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] font-mono text-[9px] px-2 py-0.5 rounded-full font-bold">
            {unlockedCount} / {BADGES.length} UNLOCKED
          </span>
        </h4>

        <div className="grid grid-cols-2 gap-3.5">
          {BADGES.map((b) => (
            <div 
              key={b.id}
              className={`p-3 rounded-lg border flex flex-col justify-between transition-all ${
                b.unlocked
                  ? 'bg-[#002366]/40 border-[#D4AF37] shadow-[0_0_8px_rgba(212,175,55,0.15)]'
                  : 'bg-slate-950/40 border-white/5 opacity-55'
              }`}
            >
              <div className="flex gap-2 items-start">
                <span className={`material-symbols-outlined text-xl select-none ${b.unlocked ? 'text-[#D4AF37]' : 'text-slate-500'}`}>
                  {b.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <h5 className="font-serif text-[12px] font-bold text-slate-100 leading-tight truncate">
                    {b.name}
                  </h5>
                  <p className="font-sans text-[9px] text-zinc-400 line-clamp-2 leading-relaxed mt-0.5">
                    {b.req}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 font-mono text-[8px] text-right font-semibold uppercase tracking-wider text-green-300">
                {b.unlocked ? b.reward : "LOCKED"}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sealed Journal Vault Reflections */}
      <section className="bg-[#ba1a1a]/15 border border-[#ba1a1a]/30 rounded-lg p-4">
        <h4 className="font-serif font-bold text-rose-300 text-sm mb-3 border-b border-[#ba1a1a]/20 pb-2 flex items-center justify-between">
          <span>Sealed Journal Archives</span>
          <span className="bg-[#ba1a1a]/30 text-rose-200 text-[10px] py-0.5 px-2 rounded-full font-mono font-bold">
            {sealedList.length}
          </span>
        </h4>

        {sealedList.length === 0 ? (
          <p className="text-slate-400 text-xs italic font-serif text-center py-4">
            No reflections have been sealed with fingerprints yet today. Complete your nightly Strategic Clarity reflection!
          </p>
        ) : (
          <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
            {sealedList.map((j) => (
              <div 
                key={j.id}
                className="bg-slate-900/40 p-2.5 rounded border border-white/5 text-[11px] leading-relaxed"
              >
                <div className="flex justify-between text-[10px] text-[#D4AF37]/85 font-mono mb-1">
                  <span>REF #{j.id.slice(-6).toUpperCase()}</span>
                  <span>{new Date(j.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-slate-200 font-serif italic">"{j.entry}"</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ADMIN OPERATIONS: DEVELOPER HARD RESET SECTION */}
      <section className="bg-red-950/20 border-2 border-red-900/40 rounded-xl p-4 shadow-lg">
        <h4 className="font-serif font-bold text-red-400 text-xs mb-1.5 pb-1.5 border-b border-red-900/30 flex items-center gap-1.5 uppercase tracking-wider">
          <span className="material-symbols-outlined text-sm">dangerous</span>
          Commander Command Center: Admin Operations
        </h4>
        <p className="font-sans text-[10px] text-zinc-400 mb-3.5 leading-relaxed">
          High-stakes simulation zone. Execute total demobilization to clear quest levels, inventory, ratings, and gold back to initial garrison states.
        </p>

        <button
          type="button"
          onClick={() => setShowResetConfirm(true)}
          className="w-full py-2.5 bg-[#990000] border-2 border-[#D4AF37] text-white font-sans font-bold text-xs tracking-widest uppercase flex items-center justify-center gap-2 shadow rounded hover:bg-red-900 transition-colors cursor-pointer active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-sm">skull</span>
          TOTAL DEMOBILIZATION
        </button>
      </section>

      {/* THE INTEGRATED SAFETY OVERLAY MODAL */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/85 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in animate-duration-150">
          <div className="bg-[#002366] border-2 border-[#D4AF37] rounded-xl max-w-sm w-full p-6 shadow-2xl relative">
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[#D4AF37] rounded-tr" />
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-[#D4AF37] text-5xl mb-3.5 animate-bounce">
                warning
              </span>
              <h3 className="font-serif text-base font-black text-[#D4AF37] mb-2 uppercase tracking-wide">
                DECREED ORDER DESERTION
              </h3>
              <p className="font-serif text-xs text-zinc-300 leading-relaxed italic mb-6 px-1">
                "Are you sure, Commander? All XP, Gold, and Ranks will be permanently stripped. This action cannot be undone."
              </p>
              
              <div className="flex flex-col gap-2.5 w-full">
                <button
                  type="button"
                  onClick={handleExecuteReset}
                  disabled={isResetting}
                  className="w-full py-2.5 bg-[#990000] hover:bg-red-800 border-2 border-[#D4AF37] text-white font-sans font-bold text-xs uppercase tracking-widest active:scale-95 transition-all text-center rounded flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isResetting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      DEMOBILIZING CASTLE...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-xs">delete_forever</span>
                      CONFIRM DEMOBILIZATION
                    </>
                  )}
                </button>
                
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  disabled={isResetting}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 font-sans font-semibold text-xs uppercase tracking-wider active:scale-95 transition-all text-center rounded cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  REMAIN AT POST
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
}
