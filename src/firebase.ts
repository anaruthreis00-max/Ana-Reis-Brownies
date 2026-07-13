import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  User,
  onAuthStateChanged
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc 
} from 'firebase/firestore';
import { 
  Category, 
  Product, 
  InventoryItem, 
  Customer, 
  Supplier, 
  Sale, 
  Revenue, 
  Expense, 
  CashFlow, 
  SystemConfig 
} from './types';

const firebaseConfig = {
  projectId: "conductive-vortex-bn50x",
  appId: "1:560127889375:web:a07b0c3e5eec2e2ded3e6a",
  apiKey: "AIzaSyDAC1ftu5Ywhoz48GdcqYzmdixVei8dFGc",
  authDomain: "conductive-vortex-bn50x.firebaseapp.com",
  storageBucket: "conductive-vortex-bn50x.firebasestorage.app",
  messagingSenderId: "560127889375",
  measurementId: ""
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Configure Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Initialize Firestore with the custom database ID from the config
const firestoreDatabaseId = "ai-studio-anareiscontrolef-a399149a-047b-4b40-9135-ac41bde301dd";
export const db = getFirestore(app, firestoreDatabaseId);

// Auth Helper Functions
export const loginWithGoogle = async (): Promise<User> => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Erro ao fazer login com o Google:", error);
    throw error;
  }
};

export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Erro ao fazer logout:", error);
    throw error;
  }
};

// Firestore Data Synchronization Helpers
export const saveUserDataDoc = async (userId: string, key: string, list: any[]): Promise<void> => {
  try {
    const docRef = doc(db, 'users', userId, 'state', key);
    await setDoc(docRef, { list, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error(`Erro ao salvar coleção ${key} no Firestore:`, error);
    throw error;
  }
};

export const saveUserConfigDoc = async (userId: string, config: SystemConfig): Promise<void> => {
  try {
    const docRef = doc(db, 'users', userId, 'state', 'config');
    await setDoc(docRef, { data: config, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Erro ao salvar config no Firestore:", error);
    throw error;
  }
};

export const getUserDataDoc = async (userId: string, key: string): Promise<any[] | null> => {
  try {
    const docRef = doc(db, 'users', userId, 'state', key);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data().list || [];
    }
    return null;
  } catch (error) {
    console.error(`Erro ao buscar coleção ${key} do Firestore:`, error);
    throw error;
  }
};

export const getUserConfigDoc = async (userId: string): Promise<SystemConfig | null> => {
  try {
    const docRef = doc(db, 'users', userId, 'state', 'config');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data().data || null;
    }
    return null;
  } catch (error) {
    console.error("Erro ao buscar config do Firestore:", error);
    throw error;
  }
};
