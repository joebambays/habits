import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HabitCard from './components/HabitCard';
import DetailView from './components/DetailView';
import Store from './components/Store';
import Profile from './components/Profile';
import Toast, { ToastMessage } from './components/Toast';
import ActionModal from './components/ActionModal';
import RaidModal from './components/RaidModal';
import Battlefield from './components/Battlefield';
import { 
  AuthUser, 
  subscribeToAuth, 
  loginWithGoogle, 
  logoutUser, 
  subscribeToStats, 
  saveUserStats, 
  subscribeToHabitsList, 
  saveHabit, 
  subscribeToJournalsList, 
  saveJournalEntry, 
  isRealFirebase 
} from './lib/firebase';
import { playGoldChime, playSuccessChime, playDamageChime } from './lib/audio';
import { CommanderState, HabitProgress, HabitType, JournalEntry } from './types';

export interface FloatingCrystal {
  id: string;
  type: 'common' | 'rare' | 'legendary';
  x: number;
  y: number;
  image: string;
  size: number;
  label: string;
  value: number;
}

export default function App() {
  
  // App views
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [activeDetailHabit, setActiveDetailHabit] = useState<HabitProgress | null>(null);

  // Floating XP Crystals collected-state
  const [crystals, setCrystals] = useState<FloatingCrystal[]>([]);

  const spawnCrystal = (type: 'common' | 'rare' | 'legendary', sourceLabel: string) => {
    const id = `crystal-${Date.now()}-${Math.random()}`;
    let image = "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779941081/Screenshot_2026-05-28_110315-removebg-preview_ko4tgj.png";
    let label = "Common XP Crystal";
    let size = 48;
    let value = 100;

    if (type === 'rare') {
      image = "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779941082/Screenshot_2026-05-28_110332-removebg-preview_kaiwmc.png";
      label = "Rare Streak Crystal";
      size = 56;
      value = 250;
    } else if (type === 'legendary') {
      image = "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779941082/Screenshot_2026-05-28_110351-removebg-preview_q0opcn.png";
      label = "Legendary Perfect Day Crystal";
      size = 68;
      value = 500;
    }

    const x = Math.floor(15 + Math.random() * 70);
    const y = Math.floor(35 + Math.random() * 35);

    const newCrystal: FloatingCrystal = {
      id,
      type,
      x,
      y,
      image,
      size,
      label,
      value
    };

    setCrystals(prev => [...prev, newCrystal]);
  };

  const handleHarvestCrystal = (crystal: FloatingCrystal) => {
    setCrystals(prev => prev.filter(c => c.id !== crystal.id));
    
    const goldDiff = Math.floor(crystal.value / 2);
    const xpDiff = crystal.value;
    
    // Play audio indicator
    playGoldChime();

    // Map crystal type to counter key
    const cKey = crystal.type === 'common' ? 'crystalsCommon' 
               : crystal.type === 'rare' ? 'crystalsRare' 
               : 'crystalsLegendary';

    const updated = {
      ...stats,
      health: Math.min(10, Math.max(0, stats.health)),
      gold: Math.max(0, stats.gold + goldDiff),
      xp: Math.max(0, stats.xp + xpDiff),
      [cKey]: (stats[cKey] || 0) + 1
    };

    mutateCommanderStats(updated);
    triggerToast(`✨ Harvested ${crystal.label}! (+${xpDiff} XP, +${goldDiff} Gold)`, "success");
  };

  // Authentication & DB states
  const [user, setUser] = useState<AuthUser | null>(null);
  const [stats, setStats] = useState<CommanderState>({
    level: 14,
    gold: 1420,
    xp: 2450,
    xpNeeded: 3000,
    health: 10,
    raidTimer: "08:00:00",
    lastRaidTimestamp: Date.now()
  });
  const [habits, setHabits] = useState<HabitProgress[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);

  // State for the item checked wax seal countdown
  const [completingHabitId, setCompletingHabitId] = useState<string | null>(null);

  // Instant simulated skirmish mode variables (5-15 minute accelerated automated skirmish)
  const [skirmishState, setSkirmishState] = useState<{
    active: boolean;
    duration: number; // in simulated seconds
    elapsed: number;  // in real seconds
    simulatedLeft: number; // in simulated seconds
    isWin: boolean;
  } | null>(null);

  // Overlays
  const [showActionModal, setShowActionModal] = useState(false);
  const [showRaidModal, setShowRaidModal] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dismissedVictory, setDismissedVictory] = useState<boolean>(false);
  const [drillSergeantRoast, setDrillSergeantRoast] = useState<string>("");
  const [loadingRoast, setLoadingRoast] = useState<boolean>(false);

  // Trigger Auth state changes
  useEffect(() => {
    const unsub = subscribeToAuth((detectedUser) => {
      setUser(detectedUser);
      // For local development, if no user, still subscribe to local stats
      const uid = detectedUser?.uid || 'commander-local';
      
      const unsubStats = subscribeToStats(uid, (serverStats) => {
        setStats(prev => ({
          ...serverStats,
          raidTimer: prev.raidTimer // Preserve running simulation timer from local ticks
        }));
      });

      const unsubHabits = subscribeToHabitsList(uid, (serverHabits) => {
        setHabits(serverHabits);
      });

      const unsubJournals = subscribeToJournalsList(uid, (serverJournals) => {
        setJournals(serverJournals);
      });

      return () => {
        unsubStats();
        unsubHabits();
        unsubJournals();
      };
    });

    return () => unsub();
  }, [user?.uid]);

  // Recalculate and synchronize dynamic accuracy/penalties based on daily logs
  useEffect(() => {
    if (habits.length === 0) return;
    
    // Base is 100%
    let baseAccuracy = 100;
    const completedCount = habits.filter(h => h.status === 'completed').length;
    baseAccuracy += completedCount * 5;

    // Sentry Training exercise penalty: -20% accuracy if not completed
    const sentryHabit = habits.find(h => h.id === 'sentry');
    const sentryMissed = !sentryHabit || sentryHabit.status !== 'completed';
    if (sentryMissed) {
      baseAccuracy -= 20;
    }

    // Junk food blocked check
    const nutritionFailed = habits.some(h => (h.id === 'nutrition' || h.title.toLowerCase().includes('nutri') || h.title.toLowerCase().includes('food')) && h.status !== 'completed');

    setStats(prev => {
      const accChanged = prev.accuracy !== baseAccuracy;
      const junkFoodChanged = prev.junkFoodActive !== nutritionFailed;
      
      if (accChanged || junkFoodChanged) {
        const nextStats = {
          ...prev,
          accuracy: baseAccuracy,
          junkFoodActive: nutritionFailed
        };
        const uid = user?.uid || 'commander-local';
        saveUserStats(uid, nextStats);
        return nextStats;
      }
      return prev;
    });
  }, [habits, user?.uid]);

  // Midnight automated habits reset to active (daily Mastery Loop)
  useEffect(() => {
    const checkMidnightReset = () => {
      const todayStr = new Date().toDateString();
      const lastReset = localStorage.getItem('citadel_last_midnight_reset');
      if (lastReset && lastReset !== todayStr) {
        setHabits(prev => {
          const updated = prev.map(h => {
            if (h.status === 'completed') {
              return {
                ...h,
                status: 'idle',
                loggedAmount: 0,
                lastUpdated: Date.now()
              };
            }
            return h;
          });
          const uid = user?.uid || 'commander-local';
          updated.forEach(h => {
            saveHabit(uid, h);
          });
          return updated;
        });
        localStorage.setItem('citadel_last_midnight_reset', todayStr);
        triggerToast("🌅 SUNRISE! A new day has dawned. Completed routines successfully reset for today's Mastery Loop!", "success");
      } else if (!lastReset) {
        localStorage.setItem('citadel_last_midnight_reset', todayStr);
      }
    };
    checkMidnightReset();
    const interval = setInterval(checkMidnightReset, 60000);
    return () => clearInterval(interval);
  }, [user?.uid]);

  // Fetch character-accurate Prussian Drill Sergeant Roaster in the background
  useEffect(() => {
    const fetchSergeantRoast = async () => {
      const incomplete = habits.filter(h => h.status !== 'completed').map(h => ({ id: h.id, title: h.title }));
      setLoadingRoast(true);
      try {
        const res = await fetch('/api/gemini/roast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ incompleteHabits: incomplete })
        });
        const data = await res.json();
        setDrillSergeantRoast(data.drillSergeantRoast);
      } catch (e) {
        setDrillSergeantRoast("ACHTUNG! SOLDIER! THE BATTLEMENTS ARE UNDER SIEGE! GET OFF YOUR BACKS AND DEFEND THE CITADEL!");
      } finally {
        setLoadingRoast(false);
      }
    };

    if (habits.length > 0) {
      fetchSergeantRoast();
    }
  }, [habits]);

  // Accelerated Simulated Skirmish Timer Game Loop (15 seconds)
  useEffect(() => {
    if (!skirmishState || !skirmishState.active) return;

    const intervalId = setInterval(() => {
      setSkirmishState(prev => {
        if (!prev) return null;
        
        const nextElapsed = prev.elapsed + 1;
        if (nextElapsed >= 15) {
          clearInterval(intervalId);
          setTimeout(() => {
            handleCompleteSkirmish(prev.isWin);
          }, 50);
          return null;
        }

        const rawSimulatedDecreased = prev.duration / 15;
        const nextSimulatedLeft = Math.max(0, prev.duration - (rawSimulatedDecreased * nextElapsed));

        return {
          ...prev,
          elapsed: nextElapsed,
          simulatedLeft: nextSimulatedLeft
        };
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [skirmishState?.active]);

  // Handle raid seconds ticking countdown simulation
  useEffect(() => {
    const timerInterval = setInterval(() => {
      setStats(prev => {
        let parts = prev.raidTimer.split(':').map(Number);
        let h = 0, m = 0, s = 0;
        
        if (parts.length === 3) {
          [h, m, s] = parts;
        } else if (parts.length === 2) {
          [m, s] = parts;
        }

        let totalSeconds = h * 3600 + m * 60 + s - 1;
        let isRaidTriggered = prev.isRaidActive || false;

        if (totalSeconds <= 0) {
          totalSeconds = 0;
          if (!isRaidTriggered) {
            isRaidTriggered = true;
            // First time transitioning to Midnight Raid Mode
            setTimeout(() => {
              triggerToast("🚨 THE TIME HAS COME! Nightfall initiates. The Midnight Raiders are breaching defenses!", "warning");
              playDamageChime();
            }, 100);
          }
        }

        const nextH = Math.floor(totalSeconds / 3600);
        const nextM = Math.floor((totalSeconds % 3600) / 60);
        const nextS = totalSeconds % 60;

        const formattedTimer = `${nextH.toString().padStart(2, '0')}:${nextM.toString().padStart(2, '0')}:${nextS.toString().padStart(2, '0')}`;
        
        return {
          ...prev,
          raidTimer: formattedTimer,
          isRaidActive: isRaidTriggered
        };
      });
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [habits]);

  // Authenticate methods wrapper
  const handleSignInGoogle = async () => {
    try {
      const profile = await loginWithGoogle();
      setUser(profile);
      triggerToast(`Glory to the Citadel! Logged in as ${profile.displayName}.`, "success");
      playSuccessChime();
    } catch (e) {
      triggerToast("Failed to establish secure SSO bridge.", "damage");
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    setUser(null);
    triggerToast("Sealed credentials. Switched to offline backup archives.", "info");
  };

  // Helper toasts dispatch
  const triggerToast = (text: string, type: 'success' | 'warning' | 'info' | 'damage') => {
    const newToast: ToastMessage = {
      id: `toast-${Date.now()}-${Math.random()}`,
      text,
      type
    };
    setToasts(prev => [newToast, ...prev]);
  };

  const handleRemoveToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // General state mutations with level calculations
  const mutateCommanderStats = async (newStats: CommanderState) => {
    const uid = user?.uid || 'commander-local';
    
    // Check level up boundary
    let lvl = newStats.level;
    let currentXp = newStats.xp;
    let gold = newStats.gold;
    let reqXp = newStats.xpNeeded;
    let hp = newStats.health;

    if (currentXp >= reqXp) {
      lvl += 1;
      currentXp = currentXp - reqXp;
      reqXp = Math.floor(reqXp * 1.15); // Scales exponentially
      hp = 10; // Max heals on level up
      
      triggerToast(`CITADEL COMMANDER LEVEL UP! You reached Rank level ${lvl}! Battlements fully restored!`, "success");
      playSuccessChime();
    }

    const compiled: CommanderState = {
      ...newStats,
      level: lvl,
      xp: currentXp,
      xpNeeded: reqXp,
      gold,
      health: hp
    };

    setStats(compiled);
    await saveUserStats(uid, compiled);
  };

  // Developer Testing - TOTAL DEMOBILIZATION Hard Reset logic
  const handleHardReset = async () => {
    const uid = user?.uid || 'commander-local';

    // 1. Build initial starter stats
    const wipedStats: CommanderState = {
      level: 1,
      xp: 0,
      xpNeeded: 3000,
      gold: 0,
      health: 10,
      currentRank: 'Soldat',
      inventory: [],
      defenseRating: 0,
      accuracy: 100,
      crystalsCommon: 0,
      crystalsRare: 0,
      crystalsLegendary: 0,
      raidTimer: "04:59",
      lastRaidTimestamp: Date.now()
    };

    // 2. Revert daily routines status & logs
    const wipedHabits: HabitProgress[] = habits.map(h => ({
      ...h,
      status: 'idle',
      loggedAmount: 0,
      lastUpdated: Date.now()
    }));

    try {
      // 3. Persist shifts to live databases
      await saveUserStats(uid, wipedStats);
      for (const h of wipedHabits) {
        await saveHabit(uid, h);
      }

      // 4. Update memory structures instantly
      setStats(wipedStats);
      setHabits(wipedHabits);

      // 5. Relocate commander to Starting Campaign tab & inform system
      setCurrentTab('home');
      triggerToast("⚔️ TOTAL DEMOBILIZATION executed! All stats and ranks stripped successfully.", "success");
      playSuccessChime();
    } catch (error) {
      console.error("Failed to complete demobilization reset:", error);
      triggerToast("🚨 Demobilization error: Live database connection was rejected.", "damage");
    }
  };

  // Quick Action triggers from Modal / Store / Detail Logger
  const handleModifyCommander = (healthDiff: number, goldDiff: number, xpDiff: number, note: string, isSilent: boolean = false) => {
    // Play sounds if not silent
    if (!isSilent) {
      if (goldDiff > 0) playGoldChime();
      else if (healthDiff < 0) playDamageChime();
      else if (xpDiff > 0) playSuccessChime();
    }

    const updated = {
      ...stats,
      health: Math.min(10, Math.max(0, stats.health + healthDiff)),
      gold: Math.max(0, stats.gold + goldDiff),
      xp: Math.max(0, stats.xp + xpDiff)
    };

    mutateCommanderStats(updated);
    
    if (!isSilent) {
      triggerToast(`${note} (+${xpDiff} XP, +${goldDiff} Gold)`, healthDiff < 0 ? "damage" : "success");
    }
  };

  const handleAwardSpecialItem = (itemId: string, note: string) => {
    const currentInventory = stats.inventory || [];
    const updated = {
      ...stats,
      inventory: [...currentInventory, itemId]
    };
    mutateCommanderStats(updated);
    triggerToast(`${note} (Focus Elixir added to Armory!)`, "success");
    playSuccessChime();
  };

  // Logging habit triggers
  const handleLogHabit = async (habitId: HabitType, amount: number, note?: string) => {
    const targetHabit = habits.find(h => h.id === habitId);
    if (!targetHabit) return;

    // Calculate progression metrics increments instantly
    const newLoggedAmount = targetHabit.id === 'strategic' 
      ? 1 
      : Math.min(targetHabit.targetAmount, targetHabit.loggedAmount + amount);

    const isFullyCompleted = newLoggedAmount >= targetHabit.targetAmount;
    
    // Rewards scaling
    let xpAward = 100;
    let goldAward = 120;
    
    if (habitId === 'strategic') {
      xpAward = 250;
      goldAward = 150;
    } else if (habitId === 'tactical') {
      xpAward = 300;
      goldAward = 180;
    } else if (habitId === 'restoration') {
      xpAward = 200;
      goldAward = 100;
    }

    const updatedHabit: HabitProgress = {
      ...targetHabit,
      loggedAmount: newLoggedAmount,
      status: isFullyCompleted ? 'completed' : 'warning',
      lastUpdated: Date.now(),
      completedAt: isFullyCompleted ? Date.now() : undefined
    };

    // Trigger complete animation if fully completed
    if (isFullyCompleted) {
      setCompletingHabitId(habitId);
      setTimeout(() => {
        setCompletingHabitId(null);
      }, 1500);
    }

    // Update locally and database
    setHabits(prev => prev.map(h => h.id === habitId ? updatedHabit : h));
    
    const uid = user?.uid || 'commander-local';
    await saveHabit(uid, updatedHabit);

    // Apply currency reward directly
    handleModifyCommander(0, goldAward, xpAward, note || `Logged metrics for ${targetHabit.title}!`);

    if (isFullyCompleted) {
      // Spawn standard Common XP crystal resource harvest
      spawnCrystal('common', targetHabit.title);

      // Spawn Rare Streak bonus if they already completed some security directives
      const completedOthers = habits.filter(h => h.id !== habitId && h.status === 'completed').length;
      if (completedOthers > 0) {
        spawnCrystal('rare', "Streak Bonus");
      }

      // Check Perfect academic day (all habits completed)
      const allDone = habits.every(h => h.id === habitId ? true : h.status === 'completed');
      if (allDone) {
        spawnCrystal('legendary', "Perfect Day Triumph");
      }

      // Secure current gate and instantly reset the raid countdown warning to Peace Mode
      setStats(prev => ({
        ...prev,
        raidTimer: "08:00:00",
        isRaidActive: false
      }));
      setTimeout(() => {
        triggerToast(`🛡️ RAID REPELLED! Sector secured by ${targetHabit.title}! Return to sunny Peace Mode.`, "success");
        playSuccessChime();
      }, 150);
    }

    // Synchronize detail views
    if (activeDetailHabit && activeDetailHabit.id === habitId) {
      setActiveDetailHabit(updatedHabit);
    }
  };

  // Add custom layout habits
  const handleAddNewCustomTask = async (title: string, category: string) => {
    const customId = `custom-${Date.now()}` as any;
    
    let targetAmount = 1;
    let description = "Conduct daily security directives under wise rule.";

    if (category === 'Exercise') {
      targetAmount = 30; // 30 minutes fitness training
      description = `Practice fitness drills to build focus: ${title}.`;
    } else if (category === 'Mind') {
      targetAmount = 1; // 1 reflection checkbox
      description = `Practice mindful strategic awareness: ${title}.`;
    } else if (category === 'School') {
      targetAmount = 2; // 2 hours research
      description = `Study academic/strategic material: ${title}.`;
    } else if (category === 'Sleep') {
      targetAmount = 8; // 8 hours restoration
      description = `Get peaceful sleep to recover health points: ${title}.`;
    }

    const newHabit: HabitProgress = {
      id: customId,
      title,
      description,
      status: 'idle',
      loggedAmount: 0,
      targetAmount,
      category,
      lastUpdated: Date.now()
    };

    setHabits(prev => [newHabit, ...prev]);
    const uid = user?.uid || 'commander-local';
    await saveHabit(uid, newHabit);

    triggerToast(`Assembled Training Directive: ${title} (${category} duty)!`, "success");
    playSuccessChime();
  };

  // Rotate a completed task to a fresh objective and fend off ongoing raids
  const handleRotateHabit = async (habitId: string) => {
    const targetHabit = habits.find(h => h.id === habitId);
    if (!targetHabit) return;

    // Roll new task details!
    const poolMap: Record<string, { title: string; description: string; targetAmount: number }[]> = {
      sentry: [
        { title: "Garrison Wall Drills", description: "Practice quick broadsword lunges and shield defenses with cadets.", targetAmount: 45 },
        { title: "Battlement Archery", description: "Fire 50 warning arrows into the eastern misty fog.", targetAmount: 30 },
        { title: "Drawbridge Sentry Check", description: "Inspect the primary entrance iron gears and oil levels.", targetAmount: 60 },
        { title: "Deep Perimeter Foot Patrol", description: "Scout the swampy borders for direct signs of night crawlers.", targetAmount: 90 }
      ],
      tactical: [
        { title: "Trebuchet Weight Math", description: "Recalibrate counterbalance calculations and physics ratios.", targetAmount: 2 },
        { title: "Topographic Recon Map", description: "Map out secondary flanking trails on the west hills.", targetAmount: 1.5 },
        { title: "Secure Grain Granary", description: "Double-check food rations and emergency reserve barrel storage.", targetAmount: 3 },
        { title: "Decrypt Pigeon Codes", description: "Deconstruct cipher papers retrieved from a royal courier pigeon.", targetAmount: 1 }
      ],
      strategic: [
        { title: "Citadel Mind Reflection", description: "Write down your key tactical breakthroughs and inner balance notes.", targetAmount: 1 },
        { title: "Cadet Briefing Planning", description: "Draft outline commands for tomorrow's troop parade and speech.", targetAmount: 1 },
        { title: "Revisit Map Alliances", description: "Review treaties signed with the neighboring kingdom of Highreach.", targetAmount: 1 }
      ],
      restoration: [
        { title: "Sleep Restoration Cycle", description: "Secure at least seven full hours of warm pillow rest.", targetAmount: 7 },
        { title: "Thermal Sulfur Baths Soak", description: "Bathe in steaming natural springs to wash away stress fatigue.", targetAmount: 1 },
        { title: "Warm Herbal Elixir Cup", description: "Log drinking a freshly-mashed chamomile nightcap.", targetAmount: 1 }
      ]
    };

    const isCustom = !['sentry', 'strategic', 'tactical', 'restoration'].includes(habitId);
    let newVal: { title: string; description: string; targetAmount: number };

    if (isCustom) {
      const prefixes = ["West Outpost", "East Bridge", "North Citadel", "South Moat", "Garrison Watch"];
      const functions = ["Audit", "Sentry", "Maintenance", "Cleanse", "Briefing"];
      const newTitle = `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${functions[Math.floor(Math.random() * functions.length)]}`;
      newVal = {
        title: newTitle,
        description: `Perform emergency duties on the castle borders to secure safety: ${newTitle}.`,
        targetAmount: Math.floor(Math.random() * 3) + 1
      };
    } else {
      const pool = poolMap[habitId] || poolMap.sentry;
      newVal = pool[Math.floor(Math.random() * pool.length)];
    }

    const updatedHabit: HabitProgress = {
      ...targetHabit,
      title: newVal.title,
      description: newVal.description,
      targetAmount: newVal.targetAmount,
      loggedAmount: 0,
      status: 'idle',
      lastUpdated: Date.now()
    };

    // Update locally and database
    setHabits(prev => prev.map(h => h.id === habitId ? updatedHabit : h));
    const uid = user?.uid || 'commander-local';
    await saveHabit(uid, updatedHabit);

    // Give bonus reward for successful repelled sector rotation!
    // And heal the commander!
    handleModifyCommander(1, 50, 75, `🛡️ SECTOR SECURED! Patrol duty rotated to: ${newVal.title}!`);

    // Reset raid simulation timer immediately to prevent raids
    setStats(prev => ({
      ...prev,
      raidTimer: "08:00:00",
      isRaidActive: false
    }));

    if (activeDetailHabit && activeDetailHabit.id === habitId) {
      setActiveDetailHabit(null);
    }
  };

  // Toggle habit checkbox (from Strategic / Restoration card buttons)
  const handleToggleHabitCheckbox = (habit: HabitProgress) => {
    if (habit.status === 'completed') {
      // Complete rotation and claiming instead of reverting
      handleRotateHabit(habit.id);
    } else {
      // Set transition check animation limit state
      setCompletingHabitId(habit.id);
      setTimeout(() => {
        setCompletingHabitId(null);
      }, 1500);
      
      // Complete habit
      handleLogHabit(habit.id, habit.targetAmount, `Toggled check completed on ${habit.title}!`);
    }
  };

  // Reduce health by exactly one and sync with Firebase without resetting other player stats.
  const subtractHeart = async () => {
    const nextHealth = Math.max(0, stats.health - 1);
    const isDefeated = nextHealth <= 0;
    
    // Create updated stats object
    const updated = {
      ...stats,
      health: nextHealth,
      raidTimer: "08:00:00", // Reset raid countdown timer
      isRaidActive: false // Back to peace mode
    };

    if (isDefeated) {
      // If and only if hearts reach 0, trigger the 'Defeated Mode' avatar descriptor and clear the inventory as per the 'Injured' penalty rules.
      updated.inventory = [];
      updated.currentRank = "Defeated Mode";
      updated.defenseRating = 0;
    }

    setStats(updated);

    const uid = user?.uid || 'commander-local';
    await saveUserStats(uid, updated);
  };

  // Handle triggering dynamic instant raid simulation skirmish
  const handleTriggerInstantRaid = () => {
    // 1. Calculate defense strength and threshold
    const completedCount = habits.filter(h => h.status === 'completed').length;
    const totalCount = habits.length;
    const habitCompletionRatio = totalCount > 0 ? completedCount / totalCount : 1.0;
    const threshold = stats.level < 5 ? 0.25 : stats.level < 10 ? 0.50 : stats.level < 15 ? 0.70 : 0.85;
    const isWin = habitCompletionRatio >= threshold;

    // 2. Clear notifications pre-skirmish
    setToasts([]);

    // 3. Forced Health Sync: Update the database with the calculated health / rewards change instantly
    if (isWin) {
      const goldReward = 150;
      const xpReward = 200;
      const updated = {
        ...stats,
        health: Math.min(10, stats.health + 1),
        gold: stats.gold + goldReward,
        xp: stats.xp + xpReward,
        raidTimer: "08:00:00", // Reset raid countdown timer
        isRaidActive: false // Back to peace mode
      };
      mutateCommanderStats(updated);
    } else {
      subtractHeart();
    }

    // 4. Roll a random simulated duration between 5 (300s) and 15 (900s) minutes
    const randomSimulatedDuration = Math.floor(Math.random() * (900 - 300 + 1)) + 300;

    // 5. Set active skirmish simulation details
    setSkirmishState({
      active: true,
      duration: randomSimulatedDuration,
      elapsed: 0,
      simulatedLeft: randomSimulatedDuration,
      isWin
    });

    // 6. Navigate to the Battle tab to watch the automated 16-bit isometric skirmish
    setCurrentTab('battle');
    setActiveDetailHabit(null);

    triggerToast("⚔️ ALERT! Hostile approach detected! Launching automated defensive skirmish...", "info");
    playSuccessChime();
  };

  // Handle skirmish simulation end
  const handleCompleteSkirmish = (isWin: boolean) => {
    // Clean all visual notifications & active logs
    setToasts([]);

    if (isWin) {
      triggerToast(`🏆 VICTORY! Garrison defense lines repelled the hostile wave! Gained +150 Gold, +200 XP, +1 Heart.`, "success");
      playSuccessChime();
    } else {
      triggerToast("⚠️ TACTICAL RETREAT! Securing surviving troops and establishing secondary defenses. Fort takes -1 Heart damage.", "warning");
      playDamageChime();
      setCurrentTab('home'); // transition back to the dashboard view with one fewer heart!
    }
  };

  // Purchase items from store
  const handleBuyStoreItem = (itemId: string, cost: number, type: string, amount: number) => {
    if (stats.gold < cost) {
      triggerToast("Insufficient treasury gold for purchases.", "damage");
      return;
    }

    playGoldChime();
    
    // Deduct cost and apply rewards
    let healthAdd = 0;
    let xpAdd = 0;
    
    if (itemId === 'health_potion') {
      healthAdd = 3; // +3 hearts
    } else if (itemId === 'xp_scroll') {
      xpAdd = amount; // +200 XP
    } else if (itemId === 'focus_elixir') {
      xpAdd = amount; // +250 XP
    }

    // Prepare compiled inventory array
    const currentInventory = stats.inventory || [];
    const nextInventory = [...currentInventory, itemId];

    // Compute new defense rating based on purchased troops & structures
    let defRatingAdd = 0;
    if (itemId === 'musketeer') defRatingAdd = 15;
    else if (itemId === 'grenadier') defRatingAdd = 35;
    else if (itemId === 'hussar') defRatingAdd = 100;
    else if (itemId === 'cannon') defRatingAdd = 180;
    else if (itemId === 'stone_palisade') defRatingAdd = 50;
    else if (itemId === 'reinforced_gates') defRatingAdd = 150;

    const updated = {
      ...stats,
      gold: stats.gold - cost,
      health: Math.min(10, stats.health + healthAdd),
      xp: stats.xp + xpAdd,
      inventory: nextInventory,
      defenseRating: (stats.defenseRating || 0) + defRatingAdd
    };

    mutateCommanderStats(updated);
    
    let label = itemId.toUpperCase().replace('_', ' ');
    triggerToast(`🛡️ ${label} successfully commissioned! Gained +${defRatingAdd} Fort Power!`, "success");
  };

  // Revive and reconstruct collapsed citadel
  const handleKingdomRevive = () => {
    const updated = {
      ...stats,
      level: Math.max(1, stats.level - 1),
      gold: 0,
      xp: 0,
      health: 10,
      inventory: [],
      defenseRating: 0
    };
    mutateCommanderStats(updated);
    triggerToast("Garrison reconstructed from smoking ashes. Take command, Leutnant!", "success");
    playSuccessChime();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-0 md:p-6 select-none">
      
      {/* PHONE CRADLE WRAPPER BOX (Mobile Constraints max-w-md / 480px) */}
      <main className="relative w-full max-w-[480px] h-screen md:h-[840px] md:rounded-[2rem] md:border-8 md:border-slate-800 bg-[#00113a] border-x-4 border-[#D4AF37] shadow-[0_0_80px_rgba(212,175,55,0.15)] flex flex-col overflow-hidden">
        
        {/* LEVEL 50 SOVEREIGN VICTORY PORTRAIT CELEBRATION OVERLAY */}
        {stats.level >= 50 && !dismissedVictory && (
          <div className="absolute inset-0 bg-gradient-to-b from-[#1a0033]/95 via-[#0d001a]/98 to-[#00113a]/95 flex flex-col items-center justify-center p-6 text-center z-50 animate-fade-in overflow-y-auto">
            {/* Animated Celebration Crown & Stars */}
            <div className="relative mb-2">
              <span className="material-symbols-outlined text-[#D4AF37] text-7xl select-none leading-none animate-pulse">
                workspace_premium
              </span>
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 flex gap-1">
                <span className="material-symbols-outlined text-amber-300 text-sm animate-ping">star</span>
                <span className="material-symbols-outlined text-yellow-300 text-xs animate-ping">star</span>
              </div>
            </div>

            <h1 className="font-serif text-4xl font-extrabold text-[#D4AF37] tracking-widest uppercase [text-shadow:0_2px_4px_rgba(0,0,0,0.8)]">
              Victoria!
            </h1>
            <p className="font-serif text-[11px] text-zinc-300 tracking-wider uppercase mt-1">
              The Citadel Stands Unbroken & Eternal
            </p>

            {/* Simulated Portrait Image Layout from reference */}
            <div 
              className="w-full max-w-[280px] h-48 rounded-xl border-2 border-[#D4AF37] mt-5 relative overflow-hidden shadow-2xl flex flex-col justify-end p-4 animate-scale-up"
              style={{
                backgroundImage: "linear-gradient(rgba(0,0,0,0.05), rgba(0,0,0,0.9)), url(https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939990/Screenshot_2026-05-28_104612_ihvtdb.png)",
                backgroundSize: "cover",
                backgroundPosition: "center"
              }}
            >
              {/* Virtual fireworks */}
              <div className="absolute inset-0 bg-amber-500/10 pointer-events-none mix-blend-color-dodge animate-pulse" />
              
              <div className="absolute top-2 left-2 bg-[#D4AF37] text-black font-serif font-extrabold text-[8px] px-1.5 py-0.5 rounded shadow uppercase">
                Rank 50+ Winner State
              </div>

              <div className="text-left">
                <p className="font-serif text-xs text-white font-black leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
                  Palace of Königsberg Secured
                </p>
                <p className="font-sans text-[9px] text-[#D4AF37] leading-relaxed [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
                  "No procrastination horde can now challenge thy wisdom."
                </p>
              </div>
            </div>

            {/* Hero stats ledger */}
            <div className="w-full max-w-[280px] mt-6 bg-slate-950/80 border border-[#D4AF37]/35 rounded-lg p-3.5 text-left font-mono text-xs text-zinc-300 flex flex-col gap-2">
              <div className="flex justify-between items-center border-b border-white/5 pb-1">
                <span className="text-[#D4AF37] font-semibold">SOVEREIGN LEVEL:</span>
                <span className="text-white font-extrabold">{stats.level} (Legend)</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/5 pb-1">
                <span className="text-[#D4AF37] font-semibold">EMPIRE GOLD RESOURCING:</span>
                <span className="text-amber-400 font-extrabold">{stats.gold} G</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#D4AF37] font-semibold">CITADEL FORT DEFENSE:</span>
                <span className="text-sky-400 font-extrabold">{(stats.defenseRating || 0)} Pwr</span>
              </div>
            </div>

            <button 
              onClick={() => setDismissedVictory(true)}
              className="mt-6 w-full max-w-[280px] bg-gradient-to-r from-amber-600 to-yellow-500 text-black font-serif font-extrabold text-sm uppercase py-3.5 px-6 rounded-lg shadow-xl shadow-amber-950 hover:brightness-110 active:scale-95 transition-all cursor-pointer border border-[#D4AF37]/50"
            >
              Enter Sandbox Legend State
            </button>
          </div>
        )}

        {/* FULL SCREEN GAME OVER OVERLAY */}
        {stats.health <= 0 && (!skirmishState || !skirmishState.active) && (
          <div className="absolute inset-0 bg-[#0f172a] bg-opacity-95 flex flex-col items-center justify-center p-6 text-center z-50 animate-fade-in">
            <span className="material-symbols-outlined text-[#ef4444] text-7xl select-none leading-none animate-bounce">local_fire_department</span>
            <h1 className="font-serif text-3xl font-extrabold text-[#ef4444] uppercase tracking-wider mt-4">Kingdom Collapsed</h1>
            <p className="font-serif text-xs text-amber-200 mt-2 italic">"The Procrastination Horde has breached your outer rings..."</p>
            
            <div className="bg-slate-900 border border-red-500/30 p-4 rounded-lg text-xs leading-relaxed text-slate-300 mt-6 max-w-xs font-mono">
              <p className="text-red-400 font-bold uppercase tracking-wider">Breach Consequences:</p>
              <ul className="text-left list-disc list-inside mt-2 space-y-1 text-slate-400">
                <li>Citadel Level reduced by <span className="text-red-400 font-bold">1</span></li>
                <li>Treasury Coffers wiped to <span className="text-red-400 font-bold">0 G</span></li>
                <li>All defenses breached (reset)</li>
              </ul>
            </div>
            
            <button 
              onClick={handleKingdomRevive}
              className="mt-8 bg-red-650 hover:bg-red-600 font-serif font-bold tracking-wider uppercase py-3 px-6 text-[#ef4444] bg-[#270808] border-2 border-red-500 rounded-lg active:scale-95 transition-all cursor-pointer shadow-md shadow-red-950"
            >
              Stand and Rise Again
            </button>
          </div>
        )}

        {/* Dynamic Float notification alerts panel */}
        <Toast toasts={toasts} onRemoveToast={handleRemoveToast} />

        {/* Global sticky header elements */}
        <Header 
          stats={stats} 
          onViewRaidDetail={() => setShowRaidModal(true)} 
          habits={habits}
          onTriggerInstantRaid={handleTriggerInstantRaid}
        />

        {/* GENERAL INDEPENDENT SCROLLING CONTAINER CONTAINER */}
        <div className="flex-1 overflow-y-auto pt-44 pb-28 px-4 flex flex-col gap-4">
          
          {/* HOME TAB RENDER SCREEN */}
          {currentTab === 'home' && (
            <div className="flex flex-col gap-4 animate-fade-in animate-duration-200">
              
              {/* Grand Citadel Interactive Campaign Map / Level Gated Territory */}
              <section className="relative w-full rounded-xl border border-[#D4AF37]/45 overflow-hidden shadow-2xl bg-slate-950 flex flex-col">
                <div className="absolute top-2.5 left-2.5 z-20 bg-[#00113a]/90 border border-[#D4AF37] px-2.5 py-0.5 rounded text-[9px] text-[#D4AF37] font-serif font-extrabold tracking-wider uppercase shadow">
                  Campaign Territory Map
                </div>
                
                {/* Horizontal sliding viewport */}
                <div className="relative h-44 w-full overflow-hidden">
                  <div 
                    className="flex h-full w-[400%] transition-transform duration-700 ease-in-out"
                    style={{ transform: `translateX(-${(stats.level < 5 ? 0 : stats.level < 20 ? 1 : stats.level < 50 ? 2 : 3) * 25}%)` }}
                  >
                    {[
                      {
                        title: "1. Training Ground (Lvl 1-4)",
                        url: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939988/Screenshot_2026-05-28_104535_pocdzz.png",
                        desc: "Muster forces here. Prepare your basic sentry focus habits."
                       },
                       {
                         title: "2. Jungle Borders (Lvl 5-19)",
                         url: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939988/Screenshot_2026-05-28_104559_r4osyu.png",
                         desc: "Looming shadow creatures patroll the overgrown bamboo paths."
                       },
                       {
                         title: "3. Mountain Fortress (Lvl 20-49)",
                         url: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939989/Screenshot_2026-05-28_104606_m453xy.png",
                         desc: "Impenetrable peaks of high defense. Distraction rates are fierce."
                       },
                       {
                         title: "4. Palace of Königsberg (Lvl 50+)",
                         url: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939990/Screenshot_2026-05-28_104612_ihvtdb.png",
                         desc: "The ultimate imperial seat of absolute peak concentration."
                       }
                    ].map((m, idx) => {
                      const isCurrent = (stats.level < 5 && idx === 0) ||
                                        (stats.level >= 5 && stats.level < 20 && idx === 1) ||
                                        (stats.level >= 20 && stats.level < 50 && idx === 2) ||
                                        (stats.level >= 50 && idx === 3);
                      
                      return (
                        <div 
                          key={idx} 
                          className="w-1/4 h-full relative"
                          style={{
                            backgroundImage: `linear-gradient(rgba(0,0,0,0.1), rgba(0,0,0,0.85)), url(${m.url})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center"
                          }}
                        >
                          {/* Info panel */}
                          <div className="absolute bottom-3 left-4 right-4 text-left">
                            <h3 className="font-serif text-base font-bold text-white flex items-center gap-1.5 leading-tight [text-shadow:0_1.5px_3px_rgba(0,0,0,0.95)]">
                              {m.title}
                              {isCurrent && (
                                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 border border-white animate-ping" />
                              )}
                            </h3>
                            <p className="font-sans text-[10px] text-[#D4AF37] font-semibold leading-relaxed mt-0.5 opacity-90 [text-shadow:0_1.5px_3px_rgba(0,0,0,0.95)]">
                              {m.desc} {isCurrent && "📍 ACTIVE AREA"}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Level Gated dots */}
                  <div className="absolute top-2.5 right-2.5 flex gap-1 z-20">
                    {[0, 1, 2, 3].map((idx) => {
                      const isCurrent = (stats.level < 5 && idx === 0) ||
                                        (stats.level >= 5 && stats.level < 20 && idx === 1) ||
                                        (stats.level >= 20 && stats.level < 50 && idx === 2) ||
                                        (stats.level >= 50 && idx === 3);
                      return (
                        <div 
                          key={idx} 
                          className={`w-2 h-2 rounded-full transition-all duration-300 ${isCurrent ? 'bg-[#D4AF37] scale-125' : 'bg-slate-800 border border-slate-600'}`} 
                        />
                      )
                    })}
                  </div>

                  {/* Floating harvestable crystals overlay */}
                  {crystals.map((c) => (
                    <button
                      key={c.id}
                      id={c.id}
                      className="absolute cursor-pointer animate-pulse z-30 transition-transform hover:scale-125 focus:outline-none drop-shadow-[0_4px_8px_rgba(212,175,55,0.7)]"
                      style={{
                        left: `${c.x}%`,
                        top: `${c.y}%`,
                        width: `${c.size}px`,
                        height: `${c.size}px`
                      }}
                      onClick={() => handleHarvestCrystal(c)}
                      title={`Click to harvest ${c.label}!`}
                    >
                      <img 
                        src={c.image} 
                        alt={c.label} 
                        className="w-full h-full object-contain" 
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-black/80 px-1.5 py-0.5 rounded text-[7px] text-yellow-400 font-bold border border-yellow-400/50 whitespace-nowrap leading-none">
                        +{c.value} XP
                       </span>
                     </button>
                   ))}
                 </div>

                 {/* Status Bar */}
                 <div className="bg-[#00113a] px-3 py-1.5 border-t border-[#D4AF37]/25 flex justify-between items-center text-[9px] text-[#D4AF37] font-mono font-bold uppercase select-none">
                   <span>🗺️ Active Combat Zone: <span className="text-white">{
                     stats.level < 5 ? "Training Ground" : stats.level < 20 ? "Jungle Borders" : stats.level < 50 ? "Mountain Fortress" : "Palace of Königsberg"
                   }</span></span>
                   <span>GARRISON STABILITY: <strong className="text-emerald-400">100% UNBROKEN</strong></span>
                 </div>
               </section>

               {/* PRUSSIAN DRILL SERGEANT PROCRASTINATION ROASTER */}
               <section className="relative overflow-hidden w-full rounded-xl border-x-4 border-t-4 border-[#ba1a1a] bg-[#120404] p-4 shadow-xl flex items-start gap-4">
                 <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-red-500 rounded-tr" />
                 
                 {/* Sergeant Avatar */}
                 <div className="relative shrink-0 flex flex-col items-center">
                   <div className="w-14 h-14 rounded-full border-2 border-[#D4AF37] bg-slate-900 overflow-hidden flex items-center justify-center shadow-lg">
                     <span className="material-symbols-outlined text-[#D4AF37] text-3xl animate-bounce">face_3</span>
                   </div>
                   <span className="text-[7px] uppercase tracking-widest font-bold text-red-500 mt-1.5 bg-red-950/80 px-1 border border-red-800 rounded whitespace-nowrap">
                     DRILL SERGEANT
                   </span>
                 </div>

                 {/* Roast content */}
                 <div className="flex-1 text-left min-w-0">
                   <h5 className="font-serif text-[11px] font-extrabold text-[#D4AF37] tracking-wider uppercase leading-none mb-1">
                     PRUSSIAN DISCIPLINE AUDIT
                   </h5>
                   <p className="font-sans text-[11px] text-[#ffdad6] leading-relaxed font-bold">
                     {loadingRoast ? (
                       <span className="flex items-center gap-1.5 text-zinc-400 italic">
                         <span className="material-symbols-outlined animate-spin text-xs">autorenew</span>
                         Inspecting lazy soldier quarters...
                       </span>
                     ) : drillSergeantRoast || "ACHTUNG! THE BATTLEMENTS ARE UNDER SIEGE! GET OFF YOUR BACKS AND DEFEND THE CITADEL!"}
                   </p>
                 </div>
               </section>

              {/* Active habits scroll board layout (Screenshot 1 lists items) */}
              <div className="flex flex-col gap-3.5 mt-2">
                <div className="flex justify-between items-center px-1">
                  <h4 className="font-serif font-extrabold text-[#D4AF37] text-sm tracking-widest uppercase">
                    Security Directives
                  </h4>
                  <span className="font-mono text-[9px] text-[#D4AF37]/70 font-semibold uppercase">
                    {habits.filter(h => h.status !== 'completed').length} Core Routines Active
                  </span>
                </div>

                {habits
                  .filter(h => h.status !== 'completed' || h.id === completingHabitId)
                  .map((h) => (
                    <HabitCard 
                      key={h.id} 
                      habit={h} 
                      isCompleting={h.id === completingHabitId}
                      onSelect={() => setActiveDetailHabit(h)} 
                      onToggleCheck={() => handleToggleHabitCheckbox(h)}
                    />
                  ))}

                {/* Safe bottom area height spacer so cards don't get stuck block */}
                <div className="h-6" />
              </div>

            </div>
          )}

          {/* 16-BIT ISOMETRIC PIXEL ART BATTLEGROUND */}
          {currentTab === 'battle' && (
            <Battlefield 
              stats={stats}
              onModifyCommander={handleModifyCommander}
              triggerToast={triggerToast}
              onToggleRaidActive={() => {
                setStats(prev => {
                  const transitionToRaid = !prev.isRaidActive;
                  return {
                    ...prev,
                    isRaidActive: transitionToRaid,
                    raidTimer: transitionToRaid ? "00:00:00" : "08:00:00"
                  };
                });
              }}
              skirmishState={skirmishState}
            />
          )}

          {/* GILDED STORE MERCH VIEW */}
          {currentTab === 'store' && (
            <Store 
              gold={stats.gold} 
              hearts={stats.health}
              onBuyItem={handleBuyStoreItem} 
            />
          )}

          {/* COMMANDER AUTH PROFILE DETAILS & CREDENTIALS VAULT */}
          {currentTab === 'profile' && (
            <Profile 
              user={user} 
              stats={stats}
              onLogin={handleSignInGoogle} 
              onLogout={handleSignOut} 
              savedJournals={journals}
              onHardReset={handleHardReset}
            />
          )}

        </div>

        {/* Global sticky gilded navigator bottom footer element */}
        <Footer 
          currentView={currentTab} 
          onSetView={(v) => {
            setCurrentTab(v);
            setActiveDetailHabit(null); // Close detail when navigating tabs
          }} 
          onTriggerActionModal={() => setShowActionModal(true)} 
        />

        {/* Sliding detail view overlay panels */}
        {activeDetailHabit && (
          <DetailView 
            habit={activeDetailHabit}
            userId={user?.uid || 'commander-local'}
            onBack={() => setActiveDetailHabit(null)}
            onLogHabit={handleLogHabit}
            onSealJournal={async (entry) => {
              const uid = user?.uid || 'commander-local';
              await saveJournalEntry(uid, entry);
              setJournals(prev => {
                const exists = prev.some(j => j.id === entry.id);
                return exists ? prev.map(j => j.id === entry.id ? entry : j) : [entry, ...prev];
              });
            }}
            savedJournals={journals}
            onAddNewCustomTask={handleAddNewCustomTask}
            onAwardSpecialItem={handleAwardSpecialItem}
            onModifyStats={mutateCommanderStats}
            stats={stats}
          />
        )}

        {/* Quick action quest logger panels */}
        {showActionModal && (
          <ActionModal 
            onClose={() => setShowActionModal(false)}
            onModifyCommander={handleModifyCommander}
            onAddNewCustomTask={handleAddNewCustomTask}
          />
        )}

        {/* Approach alerts and warnings */}
        {showRaidModal && (
          <RaidModal 
            onClose={() => setShowRaidModal(false)}
            health={stats.health}
            onModifyCommander={handleModifyCommander}
          />
        )}

      </main>
    </div>
  );
}
