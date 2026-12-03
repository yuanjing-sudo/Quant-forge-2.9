import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User 
} from 'firebase/auth';
import { 
  initializeFirestore,
  getFirestore, 
  setLogLevel,
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  getDocFromServer,
  query, 
  where, 
  orderBy, 
  limit, 
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase with forced long-polling for proxy/iframe reliability
const app = initializeApp(firebaseConfig);
setLogLevel('silent');

export const db = (() => {
  try {
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
})();

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Boot connection verification as required by Firebase Integration Skill
export async function testConnection(): Promise<boolean> {
  try {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('the client is offline (connection timeout)')), 7500)
    );
    await Promise.race([
      getDocFromServer(doc(db, 'test', 'connection')),
      timeoutPromise,
    ]);
    return true;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('permission'))) {
      // Operating cleanly in local-resilient mode when offline or unauthenticated
      return false;
    }
    return false;
  }
}

// Authentication Helpers
export async function loginWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    // Provision user profile record
    if (result.user) {
      const userRef = doc(db, 'users', result.user.uid);
      try {
        await setDoc(userRef, {
          uid: result.user.uid,
          email: result.user.email || 'quant@institution.internal',
          displayName: result.user.displayName || 'Quantitative Trader',
          accountTier: 'institutional',
          defaultLeverage: 1,
          riskTolerance: 'moderate',
          createdAt: new Date().toISOString()
        }, { merge: true });
      } catch (err) {
        console.warn('Profile sync notice:', err);
      }
    }
    return result.user;
  } catch (error: any) {
    // If user closed the popup or cancelled before signing in, exit gracefully without throwing
    if (
      error?.code === 'auth/popup-closed-by-user' ||
      error?.code === 'auth/cancelled-popup-request' ||
      error?.message?.includes('popup-closed-by-user') ||
      error?.message?.includes('cancelled-popup-request')
    ) {
      return null;
    }
    console.warn('Google Sign-In notice:', error?.message || error);
    return null;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

// Trade Simulation Firestore Storage
export interface StoredTradeSimulation {
  id: string;
  userId: string;
  symbol: string;
  assetClass: 'EQUITY' | 'CRYPTO' | 'COMMODITY' | 'FOREX' | 'INDEX';
  setupType: string;
  orderSizeUsd: number;
  leverage: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  iterations: number;
  expectedReturnPct: number;
  calibratedWinProb: number;
  var95Pct: number;
  cvar95Pct: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  kellyFraction: number;
  status: 'EXECUTABLE' | 'HIGH_RISK_VETO' | 'SAVED_STUDY';
  createdAt: string;
}

export async function saveTradeSimulationToDb(sim: Omit<StoredTradeSimulation, 'id' | 'userId' | 'createdAt'>): Promise<string> {
  if (!auth.currentUser) throw new Error('Authentication required to save simulations.');
  const simId = `sim_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const fullRecord: StoredTradeSimulation = {
    ...sim,
    id: simId,
    userId: auth.currentUser.uid,
    createdAt: new Date().toISOString(),
  };

  const path = `simulations/${simId}`;
  try {
    await setDoc(doc(db, 'simulations', simId), fullRecord);
    return simId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserSimulations(): Promise<StoredTradeSimulation[]> {
  if (!auth.currentUser) return [];
  const path = 'simulations';
  try {
    const q = query(
      collection(db, 'simulations'),
      where('userId', '==', auth.currentUser.uid)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as StoredTradeSimulation);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserSimulation(simId: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `simulations/${simId}`;
  try {
    await deleteDoc(doc(db, 'simulations', simId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Decision Journal Firestore Storage
export interface StoredDecisionLog {
  id: string;
  userId: string;
  symbol: string;
  candidateId?: string;
  action: 'ALLOCATE' | 'VETO' | 'WATCHLIST' | 'PAPER_TRADE';
  allocationUsd?: number;
  committeeNote?: string;
  convictionScore?: number;
  timestamp: string;
}

export async function saveDecisionLogToDb(entry: Omit<StoredDecisionLog, 'id' | 'userId' | 'timestamp'>): Promise<string> {
  if (!auth.currentUser) throw new Error('Authentication required to save committee journal.');
  const logId = `dec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const record: StoredDecisionLog = {
    ...entry,
    id: logId,
    userId: auth.currentUser.uid,
    timestamp: new Date().toISOString()
  };

  const path = `decisions/${logId}`;
  try {
    await setDoc(doc(db, 'decisions', logId), record);
    return logId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserDecisionLogs(): Promise<StoredDecisionLog[]> {
  if (!auth.currentUser) return [];
  const path = 'decisions';
  try {
    const q = query(
      collection(db, 'decisions'),
      where('userId', '==', auth.currentUser.uid)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as StoredDecisionLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
