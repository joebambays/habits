import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  collection, 
  onSnapshot, 
  query, 
  orderBy,
  getDocFromServer
} from 'firebase/firestore';
import { CommanderState, HabitProgress, JournalEntry } from '../types';
import firebaseConfig from '../../firebase-applet-config.json';

// Detect if real Firebase config is active
const isRealFirebase = 
  firebaseConfig.apiKey && 
  !firebaseConfig.apiKey.includes('PlaceholderKey') &&
  firebaseConfig.projectId && 
  !firebaseConfig.projectId.includes('placeholder-project-id');

let app;
let db: any = null;
let auth: any = null;

if (isRealFirebase) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);

    // Validate connection to Firestore as requested by skill
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error: any) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.warn("Please check your Firebase configuration: Client is offline.");
        }
      }
    };
    testConnection();
  } catch (err) {
    console.error("Firebase failed to initialize with provided config, falling back to Local Storage mode", err);
    app = null;
    db = null;
    auth = null;
  }
}

// Custom error logger as required by skill
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentAuth = auth;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentAuth?.currentUser?.uid || null,
      email: currentAuth?.currentUser?.email || null,
      emailVerified: currentAuth?.currentUser?.emailVerified || null,
      isAnonymous: currentAuth?.currentUser?.isAnonymous || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error Details: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Global default habits
const DEFAULT_HABITS: HabitProgress[] = [
  {
    id: 'sentry',
    title: 'Sentry Training',
    description: 'At least 30 minutes of active sports; target 1-2 hours daily.',
    status: 'warning',
    loggedAmount: 15, // 15 minutes logged - matches 15% shown on Sentry Training
    targetAmount: 100, // XP / Minute scales
    lastUpdated: Date.now()
  },
  {
    id: 'strategic',
    title: 'Strategic Clarity',
    description: 'Nightly reflection on Emotions, Thoughts, and Challenges.',
    status: 'idle',
    loggedAmount: 0,
    targetAmount: 1,
    lastUpdated: Date.now()
  },
  {
    id: 'tactical',
    title: 'Tactical Research',
    description: "At least 2 hours of effective studying and tactical review for the upcoming siege.",
    status: 'completed',
    loggedAmount: 2, // 100% completed
    targetAmount: 2,
    lastUpdated: Date.now()
  },
  {
    id: 'restoration',
    title: 'Restoration',
    description: "Aim for at least 7 hours of high-quality sleep.",
    status: 'idle',
    loggedAmount: 0,
    targetAmount: 7,
    lastUpdated: Date.now()
  }
];

const DEFAULT_STATE: CommanderState = {
  level: 14,
  gold: 1250,
  xp: 2450,
  xpNeeded: 3000,
  health: 10, // 10 hearts
  raidTimer: "04:59",
  lastRaidTimestamp: Date.now()
};

// Simulated Local Storage service
const LocalStorageDB = {
  getStats: (): CommanderState => {
    const saved = localStorage.getItem('citadel_commander_stats');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_STATE;
      }
    }
    localStorage.setItem('citadel_commander_stats', JSON.stringify(DEFAULT_STATE));
    return DEFAULT_STATE;
  },

  saveStats: (stats: CommanderState) => {
    localStorage.setItem('citadel_commander_stats', JSON.stringify(stats));
  },

  getHabits: (): HabitProgress[] => {
    const saved = localStorage.getItem('citadel_commander_habits');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_HABITS;
      }
    }
    localStorage.setItem('citadel_commander_habits', JSON.stringify(DEFAULT_HABITS));
    return DEFAULT_HABITS;
  },

  saveHabits: (habits: HabitProgress[]) => {
    localStorage.setItem('citadel_commander_habits', JSON.stringify(habits));
  },

  getJournals: (): JournalEntry[] => {
    const saved = localStorage.getItem('citadel_commander_journals');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  },

  saveJournals: (journals: JournalEntry[]) => {
    localStorage.setItem('citadel_commander_journals', JSON.stringify(journals));
  }
};

// Check if using standard firebase or mock local state
export { isRealFirebase };

// Clean interfaces
export interface AuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

// 1. Authentication Hooks
export function subscribeToAuth(callback: (user: AuthUser | null) => void) {
  if (isRealFirebase && auth) {
    return onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        callback({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName,
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL
        });
      } else {
        callback(null);
      }
    });
  } else {
    // Local storage persistence of sign in
    const activeMock = localStorage.getItem('citadel_commander_mock_user');
    if (activeMock) {
      try {
        callback(JSON.parse(activeMock));
      } catch (e) {
        callback(null);
      }
    } else {
      callback(null);
    }
    // Return empty unsubscribe
    return () => {};
  }
}

export async function loginWithGoogle(): Promise<AuthUser> {
  if (isRealFirebase && auth) {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const u = result.user;
    return {
      uid: u.uid,
      displayName: u.displayName,
      email: u.email,
      photoURL: u.photoURL
    };
  } else {
    // Generate lovely mockup commander profiles
    const mockUser: AuthUser = {
      uid: 'commander-123',
      displayName: 'Commander Galahad',
      email: 'galahad@citadel.king',
      photoURL: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCh1KO6GOJVlQHODWAcOn73YFTZrsh9GBVy4faqBzHBNY-tCYDCx3OWrbWSMDluXWpJ69Do8IP6UheEGem_r2YRoziDirL98xX-uU6IrrMdr_QihAJHsGnkCOJ5OtyOfCj1I6BvQv_eKUSjF3d-Uq776M4N8jYKG-DgeKa0zur754dRynH6q5WaOAly_1vAc9qH9_UoKIA2_PoKdE4WiA7MmXm7Rv2T1Yp6u6aPaaXFkgPT5Su05xK1-XfPdKWSPBzolZ0GW0Swkfc'
    };
    localStorage.setItem('citadel_commander_mock_user', JSON.stringify(mockUser));
    return mockUser;
  }
}

export async function logoutUser(): Promise<void> {
  if (isRealFirebase && auth) {
    await signOut(auth);
  } else {
    localStorage.removeItem('citadel_commander_mock_user');
  }
}

// 2. User Stats Subscription / Updates
export function subscribeToStats(userId: string, callback: (stats: CommanderState) => void) {
  if (isRealFirebase && db) {
    const path = `users/${userId}/stats/current`;
    return onSnapshot(doc(db, path), (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data() as CommanderState);
      } else {
        // Document does not exist yet – bootstrap with default
        const bootstrap = { ...DEFAULT_STATE, uid: userId };
        setDoc(doc(db, path), bootstrap).catch(e => handleFirestoreError(e, OperationType.WRITE, path));
        callback(bootstrap as any);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });
  } else {
    // Setup interval/listener trigger for mock
    const fetchLocal = () => {
      callback(LocalStorageDB.getStats());
    };
    fetchLocal();
    // Watch custom storage updates
    window.addEventListener('citadel_db_update', fetchLocal);
    return () => {
      window.removeEventListener('citadel_db_update', fetchLocal);
    };
  }
}

export async function saveUserStats(userId: string, stats: CommanderState) {
  if (isRealFirebase && db) {
    const path = `users/${userId}/stats/current`;
    try {
      await setDoc(doc(db, path), { ...stats, uid: userId, updatedAt: Date.now() });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    LocalStorageDB.saveStats(stats);
    window.dispatchEvent(new Event('citadel_db_update'));
  }
}

// 3. Habits Subscription / Updates
export function subscribeToHabitsList(userId: string, callback: (habits: HabitProgress[]) => void) {
  if (isRealFirebase && db) {
    const path = `users/${userId}/habits`;
    const colRef = collection(db, path);
    return onSnapshot(colRef, (snapshot) => {
      if (!snapshot.empty) {
        const list: HabitProgress[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as HabitProgress);
        });
        // Guarantee we have all standard ones, backfill missing
        const listIds = list.map(h => h.id);
        const missing = DEFAULT_HABITS.filter(h => !listIds.includes(h.id));
        if (missing.length > 0) {
          missing.forEach(async (h) => {
            await setDoc(doc(db, `${path}/${h.id}`), { ...h, userId });
          });
        } else {
          callback(list.sort((a, b) => b.lastUpdated - a.lastUpdated));
        }
      } else {
        // Seed default habits
        DEFAULT_HABITS.forEach(async (h) => {
          await setDoc(doc(db, `${path}/${h.id}`), { ...h, userId });
        });
        callback(DEFAULT_HABITS);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  } else {
    const fetchLocal = () => {
      callback(LocalStorageDB.getHabits());
    };
    fetchLocal();
    window.addEventListener('citadel_db_update', fetchLocal);
    return () => {
      window.removeEventListener('citadel_db_update', fetchLocal);
    };
  }
}

export async function saveHabit(userId: string, habit: HabitProgress) {
  if (isRealFirebase && db) {
    const path = `users/${userId}/habits/${habit.id}`;
    try {
      await setDoc(doc(db, path), { ...habit, userId, lastUpdated: Date.now() });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const currentList = LocalStorageDB.getHabits();
    const exists = currentList.some(h => h.id === habit.id);
    const updated = exists 
      ? currentList.map(h => h.id === habit.id ? { ...habit, lastUpdated: Date.now() } : h)
      : [{ ...habit, lastUpdated: Date.now() }, ...currentList];
    LocalStorageDB.saveHabits(updated);
    window.dispatchEvent(new Event('citadel_db_update'));
  }
}

// 4. Journals Subscription / Log
export function subscribeToJournalsList(userId: string, callback: (journals: JournalEntry[]) => void) {
  if (isRealFirebase && db) {
    const path = `users/${userId}/journals`;
    const colRef = collection(db, path);
    return onSnapshot(colRef, (snapshot) => {
      const list: JournalEntry[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as JournalEntry);
      });
      callback(list.sort((a, b) => b.timestamp - a.timestamp));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  } else {
    const fetchLocal = () => {
      callback(LocalStorageDB.getJournals());
    };
    fetchLocal();
    window.addEventListener('citadel_db_update', fetchLocal);
    return () => {
      window.removeEventListener('citadel_db_update', fetchLocal);
    };
  }
}

export async function saveJournalEntry(userId: string, entry: JournalEntry) {
  if (isRealFirebase && db) {
    const path = `users/${userId}/journals/${entry.id}`;
    try {
      await setDoc(doc(db, path), { ...entry, userId });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const current = LocalStorageDB.getJournals();
    const exists = current.some(j => j.id === entry.id);
    const updated = exists 
      ? current.map(j => j.id === entry.id ? entry : j)
      : [entry, ...current];
    LocalStorageDB.saveJournals(updated);
    window.dispatchEvent(new Event('citadel_db_update'));
  }
}

export async function saveVerificationEntry(userId: string, verification: any) {
  if (isRealFirebase && db) {
    const path = `users/${userId}/verifications/${verification.id}`;
    try {
      await setDoc(doc(db, path), { ...verification, userId, lastUpdated: Date.now() });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const saved = localStorage.getItem('citadel_commander_verifications') || '[]';
    let list = [];
    try { list = JSON.parse(saved); } catch (e) {}
    const exists = list.some((v: any) => v.id === verification.id);
    const updated = exists 
      ? list.map((v: any) => v.id === verification.id ? verification : v)
      : [verification, ...list];
    localStorage.setItem('citadel_commander_verifications', JSON.stringify(updated));
    window.dispatchEvent(new Event('citadel_db_update'));
  }
}
