export interface CommanderState {
  level: number;
  gold: number;
  xp: number;
  xpNeeded: number;
  health: number; // 0 to 10 scale representing the 10 hearts
  raidTimer: string; // MM:SS count down
  lastRaidTimestamp: number;
  inventory?: string[]; // list of purchased item IDs
  defenseRating?: number; // total defense rating
  accuracy?: number; // percentage accuracy: default 100
  junkFoodActive?: boolean; // block gold earning
  heavyLockdownActive?: boolean; // ignore troop defenses
  isRaidActive?: boolean; // track night raid state
  crystalsCommon?: number; // Iron Crystal
  crystalsRare?: number; // Gold Crystal
  crystalsLegendary?: number; // Blue Crystal
  currentRank?: string; // Optional custom/tracked rank (e.g. Soldat)
}

export type HabitType = 'sentry' | 'strategic' | 'tactical' | 'restoration' | string;

export interface HabitProgress {
  id: HabitType;
  title: string;
  description: string;
  status: 'idle' | 'warning' | 'completed' | 'failed';
  loggedAmount: number; // minutes for Sentry, character count or boolean for Strategic, hours for Tactical/Restoration
  targetAmount: number; // e.g. 120 (mins), 1 (reflection boolean), 2 (hours), 7 (hours)
  lastUpdated: number; // timestamp
  category?: 'Exercise' | 'Mind' | 'School' | 'Sleep' | string; // Quest category
}

export interface JournalEntry {
  id: string;
  userId: string;
  entry: string;
  timestamp: number;
  isSealed: boolean;
}

export interface HabitLog {
  id: string;
  userId: string;
  habitId: HabitType;
  amount: number;
  timestamp: number;
  note?: string;
  xpEarned: number;
  goldEarned: number;
}

export interface AvatarAndRank {
  rankUrl: string;
  rankName: string;
  uniformDescription: string;
}

export function getAvatarAndRank(level: number, health?: number): AvatarAndRank {
  if (health !== undefined && health <= 0) {
    return {
      rankUrl: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779969217/Screenshot_2026-05-28_185208-removebg-preview_trepp9.png",
      rankName: "Defeated Mode",
      uniformDescription: "INJURED: Under active tactical triage after the Procrastination horde breached. High training discipline is required to restore combat rank state!"
    };
  }
  if (level >= 1 && level <= 4) {
    return {
      rankUrl: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779969217/Screenshot_2026-05-28_185208-removebg-preview_trepp9.png",
      rankName: "Entry Officer",
      uniformDescription: "A smart Entry Officer in tactical training robes, leading basic fortress disciplines at the Training Ground."
    };
  } else if (level >= 5 && level <= 14) {
    return {
      rankUrl: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779969217/Screenshot_2026-05-28_185220-removebg-preview_fo3aow.png",
      rankName: "Major",
      uniformDescription: "An experienced Major clad in tactical navy vestments, directing the Jungle Borders with high concentration."
    };
  } else if (level >= 15 && level <= 19) {
    // Upgraded visual version of Tactical Commander using decorated border effect
    return {
      rankUrl: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779969217/Screenshot_2026-05-28_185220-removebg-preview_fo3aow.png",
      rankName: "Tactical Commander",
      uniformDescription: "A highly decorated Tactical Commander adorned with double-layered gold epaulets and active honor guard ribbons."
    };
  } else {
    // Level 20+
    return {
      rankUrl: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779969217/Screenshot_2026-05-28_185235-removebg-preview_nwrove.png",
      rankName: "Field marshal",
      uniformDescription: "The legendary Field marshal supreme, wielding absolute victory stars and eternal prestige!"
    };
  }
}
