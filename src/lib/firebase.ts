import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  initializeFirestore,
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc,
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail, 
  signOut, 
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  onAuthStateChanged,
  User 
} from 'firebase/auth';
import { 
  getDatabase, 
  ref as rtdbRef, 
  set as rtdbSet, 
  get as rtdbGet, 
  update as rtdbUpdate,
  remove as rtdbRemove
} from 'firebase/database';
import firebaseConfigData from '../../firebase-applet-config.json';
import { UserProfile, SkinAnalysisResult, CartItem, Order, ChatMessage, ChatConversation, CreatorProject } from '../types';

export const firebaseConfig = {
  apiKey: firebaseConfigData.apiKey,
  authDomain: firebaseConfigData.authDomain,
  projectId: firebaseConfigData.projectId,
  storageBucket: firebaseConfigData.storageBucket,
  messagingSenderId: firebaseConfigData.messagingSenderId,
  appId: firebaseConfigData.appId,
  databaseURL: (firebaseConfigData as any).databaseURL || 'https://mini-project-4d9ad-default-rtdb.firebaseio.com'
};

// Initialize App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with ignoreUndefinedProperties enabled so undefined values never throw errors
export const db = (() => {
  try {
    return initializeFirestore(app, {
      ignoreUndefinedProperties: true
    });
  } catch {
    return getFirestore(app);
  }
})();

// Initialize Firebase Realtime Database
export const rtdb = (() => {
  try {
    return getDatabase(app, firebaseConfig.databaseURL);
  } catch (err) {
    console.warn('[Firebase] Realtime Database init note:', err);
    try {
      return getDatabase(app);
    } catch {
      return null as any;
    }
  }
})();

export const auth = getAuth(app);

// Project does not have Anonymous Sign-in enabled (which caused identitytoolkit 400 Bad Request errors)
// Firestore security rules allow open public access for users/{userId}, so anonymous sign-in is not required.
export async function ensureAuth(): Promise<void> {
  return;
}

/**
 * Check the live availability of the Firestore database
 */
export async function checkDatabaseAvailability(): Promise<{ available: boolean; message: string; projectId: string }> {
  try {
    await ensureAuth();
    const healthRef = doc(db, '_metadata', 'health_check');
    await setDoc(healthRef, {
      status: 'online',
      projectId: firebaseConfig.projectId,
      checkedAt: new Date().toISOString()
    }, { merge: true });
    return {
      available: true,
      message: `Database online and active on project ${firebaseConfig.projectId}`,
      projectId: firebaseConfig.projectId
    };
  } catch (err: any) {
    console.warn('[Firebase] Database availability check warning:', err?.message || err);
    return {
      available: false,
      message: err?.message || 'Database unavailable',
      projectId: firebaseConfig.projectId
    };
  }
}

// Safe LocalStorage setter to avoid QuotaExceededError crashes
function safeLocalStorageSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`[Storage] Failed to cache "${key}" in localStorage:`, err);
    return false;
  }
}

// Cache skin analyses safely without exceeding browser 5MB localStorage quota
function cacheAnalysesSafely(key: string, list: SkinAnalysisResult[]): void {
  if (safeLocalStorageSet(key, JSON.stringify(list))) {
    return;
  }

  // Strip heavy base64 capturedFrame from older scans first (keep latest frame only)
  const trimmedOlderFrames = list.map((item, idx) =>
    idx === 0 ? item : { ...item, capturedFrame: undefined }
  );
  if (safeLocalStorageSet(key, JSON.stringify(trimmedOlderFrames))) {
    return;
  }

  // Strip all capturedFrame strings and cap cached history to 15 items
  const compactList = list.slice(0, 15).map((item) => ({
    ...item,
    capturedFrame: undefined
  }));
  if (safeLocalStorageSet(key, JSON.stringify(compactList))) {
    return;
  }

  // Last resort: keep only the 3 most recent compact items
  safeLocalStorageSet(key, JSON.stringify(compactList.slice(0, 3)));
}

/**
 * Recursively cleans undefined values and protects against Firestore's 1MB document size limit
 */
export function sanitizeForFirestore<T>(val: T): T {
  if (val === null || val === undefined) {
    return val;
  }
  if (Array.isArray(val)) {
    return val
      .filter(item => item !== undefined)
      .map(item => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof val === 'object' && !(val instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(val as Record<string, any>)) {
      if (value !== undefined) {
        // Guard: If an image data URL is larger than 400KB, omit it from the Firestore doc
        // (it remains fully preserved in LocalStorage) to guarantee Firestore's 1MB limit is never exceeded.
        if (typeof value === 'string' && value.startsWith('data:image') && value.length > 400000) {
          cleaned[key] = '[Image stored in local device cache]';
        } else {
          cleaned[key] = sanitizeForFirestore(value);
        }
      }
    }
    return cleaned as T;
  }
  return val;
}

/**
 * Ensures the database and user collection exist. If not present, auto-creates
 * the user profile document and initializes all required fields.
 */
export async function ensureDatabaseAndUserInitialized(
  userId: string, 
  profileData?: Partial<UserProfile>
): Promise<{ initialized: boolean; created: boolean }> {
  try {
    await ensureAuth();
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      console.log(`[Firebase] User document users/${userId} not found. Creating new database record with all required fields...`);
      const defaultProfile = {
        userId,
        name: profileData?.name || 'User',
        email: profileData?.email || auth.currentUser?.email || null,
        age: profileData?.age || 22,
        occupation: profileData?.occupation || 'Individual',
        primaryConcern: profileData?.primaryConcern || 'Skin Health & Radiance',
        skinType: profileData?.skinType || 'Normal',
        createdAt: profileData?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        databaseStatus: 'active',
        schemaVersion: 1,
        totalScansCount: 0,
        lastScanAt: null
      };
      await setDoc(userRef, defaultProfile);

      // Also persist schema blueprint metadata
      const bpRef = doc(db, '_metadata', 'database_blueprint');
      await setDoc(bpRef, {
        projectId: firebaseConfig.projectId,
        version: '1.0.0',
        entities: ['users', 'users/{userId}/skinAnalyses', 'users/{userId}/cart', 'users/{userId}/orders', 'users/{userId}/chatMessages'],
        requiredUserFields: ['name', 'age', 'createdAt', 'updatedAt'],
        requiredScanFields: ['date', 'skinType', 'acneDetected', 'confidence'],
        initializedAt: new Date().toISOString()
      }, { merge: true });

      console.log(`[Firebase] Successfully created database collection and initialized user ${userId}!`);
      return { initialized: true, created: true };
    }

    return { initialized: true, created: false };
  } catch (err) {
    console.warn('[Firebase] Database initialization check warning:', err);
    return { initialized: false, created: false };
  }
}

// ----------------------------------------------------
// 0. Firebase Authentication Functions
// ----------------------------------------------------
export async function loginWithEmail(email: string, password: string): Promise<User> {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const user = userCredential.user;
  const now = new Date().toISOString();
  let fetchedFullName = user.displayName || '';

  // 1. Update Realtime Database: users/{uid}/lastLoginAt & retrieve stored fullName
  try {
    if (rtdb) {
      const userRtdbRef = rtdbRef(rtdb, `users/${user.uid}`);
      await rtdbUpdate(userRtdbRef, {
        lastLoginAt: now,
        lastLogin: now
      });

      const snapshot = await rtdbGet(userRtdbRef);
      if (snapshot.exists()) {
        const val = snapshot.val();
        if (val?.fullName) {
          fetchedFullName = val.fullName;
        }
      }
      console.log(`[Firebase RTDB] Updated lastLoginAt for user ${user.uid} at ${now}`);
    }
  } catch (rtdbErr) {
    console.warn('[Firebase RTDB] Warning updating lastLoginAt in RTDB:', rtdbErr);
  }

  // 2. Also update lastLoginAt in Firestore
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      if (!fetchedFullName && data?.name) {
        fetchedFullName = data.name;
      }
    }
    await setDoc(userRef, {
      userId: user.uid,
      email: user.email,
      lastLoginAt: now,
      updatedAt: now
    }, { merge: true });

    // Also update cached profile in local storage
    const LOCAL_USER_KEY = `glowai_user_${user.uid}`;
    const local = localStorage.getItem(LOCAL_USER_KEY);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        parsed.lastLoginAt = now;
        if (fetchedFullName) parsed.name = fetchedFullName;
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(parsed));
      } catch {}
    }
  } catch (err) {
    console.warn('[Firebase] Warning updating lastLoginAt in Firestore:', err);
  }

  // If user object has no displayName yet but RTDB has it, update displayName
  if (fetchedFullName && !user.displayName) {
    try {
      await updateProfile(user, { displayName: fetchedFullName });
    } catch {}
  }

  return user;
}

export async function signupWithEmail(
  email: string, 
  password: string, 
  fullName: string, 
  phoneNumber?: string,
  age?: number
): Promise<User> {
  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const user = userCredential.user;
  const cleanName = fullName.trim() || 'User';
  const cleanPhone = (phoneNumber || '').trim();
  const cleanAge = age ? Number(age) : 22;
  const now = new Date().toISOString();
  
  if (cleanName) {
    try {
      await updateProfile(user, { displayName: cleanName });
    } catch (err) {
      console.warn('[Firebase] Error updating displayName:', err);
    }
  }

  // 1. Store in Firebase Realtime Database: users/{userId}
  // IMPORTANT: UID is the database key. Never store plain-text passwords in Realtime Database.
  try {
    if (rtdb) {
      const userRtdbRef = rtdbRef(rtdb, `users/${user.uid}`);
      await rtdbSet(userRtdbRef, {
        fullName: cleanName,
        email: user.email || email.trim(),
        phoneNumber: cleanPhone,
        phone: cleanPhone,
        age: cleanAge,
        createdAt: now,
        lastLoginAt: now,
        lastLogin: now
      });
      console.log(`[Firebase RTDB] Saved user profile at users/${user.uid}`);
    }
  } catch (rtdbErr) {
    console.warn('[Firebase RTDB] Error saving user to Realtime Database:', rtdbErr);
  }

  // 2. Also save to Firestore & localStorage to preserve existing database rules & subcollections
  const newProfile: UserProfile = {
    userId: user.uid,
    name: cleanName,
    email: user.email || email.trim(),
    phoneNumber: cleanPhone || undefined,
    age: cleanAge,
    occupation: 'Individual',
    primaryConcern: 'Skin Health & Radiance',
    skinType: 'Normal',
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now
  };
  await saveUserProfile(newProfile);
  console.log(`[Firebase] Account created. UID: ${user.uid}, Profile saved in database.`);
  
  return user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
  try {
    localStorage.removeItem('glowai_active_user_id');
  } catch {}
}

export function formatAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/user-not-found':
      return 'No account found with this email. Please create an account.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/network-request-failed':
      return 'Network connection issue. Please check your internet connection.';
    case 'auth/too-many-requests':
      return 'Access temporarily disabled due to many failed attempts. Please try again later.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not enabled for Email/Password in Firebase Console. Please enable Email/Password under Authentication → Sign-in method.';
    default:
      return 'Incorrect email or password. Please try again.';
  }
}

// ----------------------------------------------------
// 1. User Profile Firestore & Storage Methods
// ----------------------------------------------------
export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const LOCAL_USER_KEY = `glowai_user_${profile.userId}`;
  safeLocalStorageSet(LOCAL_USER_KEY, JSON.stringify(profile));
  if (profile.email) {
    safeLocalStorageSet('glowai_user_email', profile.email);
  }

  // 1. Sync update to Realtime Database if available
  if (rtdb && profile.userId) {
    try {
      const userRtdbRef = rtdbRef(rtdb, `users/${profile.userId}`);
      await rtdbUpdate(userRtdbRef, {
        fullName: profile.name,
        email: profile.email || null,
        phone: profile.phoneNumber || null,
        age: profile.age || null,
        lastLogin: profile.lastLoginAt || new Date().toISOString()
      });
    } catch (rtdbErr) {
      console.warn('[Firebase RTDB] Warning updating profile:', rtdbErr);
    }
  }

  // 2. Sync update to Firestore
  try {
    await ensureAuth();
    await ensureDatabaseAndUserInitialized(profile.userId, profile);
    const userRef = doc(db, 'users', profile.userId);
    const cleanPayload = sanitizeForFirestore({
      userId: profile.userId,
      name: profile.name || 'User',
      email: profile.email || auth.currentUser?.email || null,
      phoneNumber: profile.phoneNumber || null,
      age: profile.age || null,
      occupation: profile.occupation || 'Individual',
      primaryConcern: profile.primaryConcern || 'Skin Health & Radiance',
      skinType: profile.skinType || 'Normal',
      onboardingCompleted: profile.onboardingCompleted,
      onboardingQuestionnaire: profile.onboardingQuestionnaire,
      privacyConsentAccepted: profile.privacyConsentAccepted,
      privacyConsentAt: profile.privacyConsentAt,
      createdAt: profile.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: profile.lastLoginAt || new Date().toISOString()
    });
    await setDoc(userRef, cleanPayload, { merge: true });
    console.log(`[Firebase] User profile saved to users/${profile.userId}`);
  } catch (err) {
    console.error('[Firebase] Error saving profile to Firestore (cached in local DB):', err);
  }
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const LOCAL_USER_KEY = `glowai_user_${userId}`;
  const local = localStorage.getItem(LOCAL_USER_KEY);
  let localData: UserProfile | null = local ? JSON.parse(local) : null;

  let rtdbProfile: Partial<UserProfile> | null = null;
  // 1. Try reading from Realtime Database first
  try {
    if (rtdb) {
      const snapshot = await rtdbGet(rtdbRef(rtdb, `users/${userId}`));
      if (snapshot.exists()) {
        const val = snapshot.val();
        rtdbProfile = {
          userId,
          name: val.fullName || val.name || undefined,
          email: val.email || undefined,
          phoneNumber: val.phone || val.phoneNumber || undefined,
          age: typeof val.age === 'number' ? val.age : (val.age ? parseInt(val.age, 10) : undefined),
          createdAt: val.createdAt || undefined,
          lastLoginAt: val.lastLogin || val.lastLoginAt || undefined
        };
      }
    }
  } catch (rtdbErr) {
    console.warn('[Firebase RTDB] Notice reading profile from RTDB:', rtdbErr);
  }

  // 2. Read from Firestore for any additional fields (e.g. skinType, primaryConcern)
  try {
    await ensureAuth();
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      const mergedProfile: UserProfile = {
        userId,
        name: rtdbProfile?.name || data.name || localData?.name || auth.currentUser?.displayName || 'User',
        email: rtdbProfile?.email || data.email || auth.currentUser?.email || localData?.email || (typeof window !== 'undefined' ? localStorage.getItem('glowai_user_email') || undefined : undefined),
        phoneNumber: rtdbProfile?.phoneNumber || data.phoneNumber || localData?.phoneNumber || undefined,
        age: rtdbProfile?.age || data.age || localData?.age || undefined,
        occupation: data.occupation || localData?.occupation || 'Individual',
        primaryConcern: data.primaryConcern || localData?.primaryConcern || 'Skin Health & Radiance',
        skinType: data.skinType || localData?.skinType || 'Normal',
        onboardingCompleted: data.onboardingCompleted !== undefined ? data.onboardingCompleted : localData?.onboardingCompleted,
        onboardingQuestionnaire: data.onboardingQuestionnaire || localData?.onboardingQuestionnaire,
        privacyConsentAccepted: data.privacyConsentAccepted !== undefined ? data.privacyConsentAccepted : localData?.privacyConsentAccepted,
        privacyConsentAt: data.privacyConsentAt || localData?.privacyConsentAt,
        createdAt: rtdbProfile?.createdAt || data.createdAt || localData?.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
        lastLoginAt: rtdbProfile?.lastLoginAt || data.lastLoginAt || localData?.lastLoginAt || undefined
      };
      safeLocalStorageSet(LOCAL_USER_KEY, JSON.stringify(mergedProfile));
      return mergedProfile;
    }
  } catch (err) {
    console.warn('[Firebase] Notice fetching user profile from Firestore:', err);
  }

  // If RTDB had data but Firestore didn't have doc yet
  if (rtdbProfile && rtdbProfile.name) {
    const fallbackFromRtdb: UserProfile = {
      userId,
      name: rtdbProfile.name || 'User',
      email: rtdbProfile.email || auth.currentUser?.email || localData?.email || undefined,
      phoneNumber: rtdbProfile.phoneNumber || localData?.phoneNumber || undefined,
      age: rtdbProfile.age || localData?.age || 22,
      occupation: localData?.occupation || 'Individual',
      primaryConcern: localData?.primaryConcern || 'Skin Health & Radiance',
      skinType: localData?.skinType || 'Normal',
      createdAt: rtdbProfile.createdAt || localData?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: rtdbProfile.lastLoginAt || localData?.lastLoginAt || undefined
    };
    safeLocalStorageSet(LOCAL_USER_KEY, JSON.stringify(fallbackFromRtdb));
    return fallbackFromRtdb;
  }

  return localData;
}

// ----------------------------------------------------
// 2. Skin Analysis Scan Methods - Automatic Push & Verification
// ----------------------------------------------------
export async function saveSkinAnalysis(userId: string, analysis: SkinAnalysisResult): Promise<string> {
  const analysisId = analysis.id || `scan_${Date.now()}`;
  
  // 1. Normalize and ensure ALL required fields as specified in blueprint & schema
  const fullAnalysis: SkinAnalysisResult = {
    id: analysisId,
    userId: userId || 'glow_user',
    userName: analysis.userName || 'User',
    date: analysis.date || new Date().toISOString(),
    overallScore: typeof analysis.overallScore === 'number' ? analysis.overallScore : 88,
    skinType: analysis.skinType || 'Normal',
    skinCondition: analysis.skinCondition || 'Healthy & Balanced',
    summaryText: analysis.summaryText || '',
    executiveSummary: analysis.executiveSummary || [],
    moisture: typeof analysis.moisture === 'number' ? analysis.moisture : undefined,
    redness: typeof analysis.redness === 'number' ? analysis.redness : undefined,
    radiance: typeof analysis.radiance === 'number' ? analysis.radiance : (typeof analysis.overallScore === 'number' ? analysis.overallScore : undefined),
    barrierHealth: analysis.barrierHealth || undefined,
    acneDetected: !!analysis.acneDetected,
    pimpleCount: typeof analysis.pimpleCount === 'number' ? analysis.pimpleCount : (analysis.acneDetected ? 1 : 0),
    pimpleLocations: Array.isArray(analysis.pimpleLocations) ? analysis.pimpleLocations : [],
    acneRegions: Array.isArray(analysis.acneRegions) ? analysis.acneRegions : [],
    blackheadCount: typeof analysis.blackheadCount === 'number' ? analysis.blackheadCount : undefined,
    whiteheadCount: typeof analysis.whiteheadCount === 'number' ? analysis.whiteheadCount : undefined,
    scarsDetected: !!analysis.scarsDetected,
    scarCount: typeof analysis.scarCount === 'number' ? analysis.scarCount : 0,
    scarLocations: Array.isArray(analysis.scarLocations) ? analysis.scarLocations : [],
    scarsSeverity: analysis.scarsSeverity || 'None',
    pigmentation: typeof analysis.pigmentation === 'number' ? analysis.pigmentation : undefined,
    pores: typeof analysis.pores === 'number' ? analysis.pores : undefined,
    wrinkles: typeof analysis.wrinkles === 'number' ? analysis.wrinkles : undefined,
    biomarkers: analysis.biomarkers || undefined,
    oilinessLevel: analysis.oilinessLevel || 'Balanced',
    sebumDistribution: analysis.sebumDistribution || { tZone: 'Balanced', uZone: 'Balanced' },
    darkCirclesDetected: !!analysis.darkCirclesDetected,
    darkCirclesSeverity: analysis.darkCirclesSeverity || 'None',
    darkCirclesDescription: analysis.darkCirclesDescription || '',
    darkCirclesLocations: Array.isArray(analysis.darkCirclesLocations) ? analysis.darkCirclesLocations : [],
    regionalFindings: analysis.regionalFindings || ({} as any),
    detailedZones: analysis.detailedZones,
    morningRoutine: Array.isArray(analysis.morningRoutine) && analysis.morningRoutine.length > 0
      ? analysis.morningRoutine 
      : ['Hydrating Cleanser', 'Hyaluronic Acid Serum', 'Moisturizer', 'Broad Spectrum SPF 50+'],
    eveningRoutine: Array.isArray(analysis.eveningRoutine) && analysis.eveningRoutine.length > 0
      ? analysis.eveningRoutine 
      : ['Gentle Cleanser', 'Niacinamide Serum', 'Night Barrier Repair Cream', 'Lip Care'],
    confidence: typeof analysis.confidence === 'number' ? analysis.confidence : 85,
    lowConfidenceWarning: !!analysis.lowConfidenceWarning,
    explanation: analysis.explanation || 'Visual dermatological scan completed.',
    contributingFactors: Array.isArray(analysis.contributingFactors) ? analysis.contributingFactors : [],
    skincareSuggestions: Array.isArray(analysis.skincareSuggestions) ? analysis.skincareSuggestions : [],
    lifestyleSuggestions: Array.isArray(analysis.lifestyleSuggestions) ? analysis.lifestyleSuggestions : [],
    recommendedFruits: Array.isArray(analysis.recommendedFruits) ? analysis.recommendedFruits : [],
    recommendedProducts: Array.isArray(analysis.recommendedProducts) ? analysis.recommendedProducts : [],
    capturedFramesCount: analysis.capturedFramesCount || 1,
    capturedFrame: analysis.capturedFrame,
    questionnaireAnswers: analysis.questionnaireAnswers,
    disclaimer: analysis.disclaimer || 'Facial mapping and skin analysis are visual observations only.'
  };

  // 2. Save immediately to LocalStorage cache (safely handling storage quota)
  const LOCAL_ANALYSES_KEY = `glowai_analyses_${userId}`;
  let localList: SkinAnalysisResult[] = [];
  try {
    const existingLocal = localStorage.getItem(LOCAL_ANALYSES_KEY);
    localList = existingLocal ? JSON.parse(existingLocal) : [];
  } catch {
    localList = [];
  }
  const existingIdx = localList.findIndex(item => item.id === analysisId);
  if (existingIdx >= 0) {
    localList[existingIdx] = fullAnalysis;
  } else {
    localList.unshift(fullAnalysis);
  }
  cacheAnalysesSafely(LOCAL_ANALYSES_KEY, localList);

  // 3. Automatically push to Firestore database
  let pushSuccess = false;
  let attempts = 0;
  const maxAttempts = 3;

  while (!pushSuccess && attempts < maxAttempts) {
    attempts++;
    try {
      await ensureAuth();
      // Verify database & user document existence first; auto-create if missing
      await ensureDatabaseAndUserInitialized(userId, { name: fullAnalysis.userName, skinType: fullAnalysis.skinType });

      const scanRef = doc(db, 'users', userId, 'skinAnalyses', analysisId);
      const cleanPayload = sanitizeForFirestore({
        ...fullAnalysis,
        timestamp: serverTimestamp()
      });
      await setDoc(scanRef, cleanPayload);

      // Update parent user document with latest scan details
      const userRef = doc(db, 'users', userId);
      await setDoc(userRef, {
        lastScanAt: new Date().toISOString(),
        latestSkinScore: fullAnalysis.overallScore,
        latestSkinType: fullAnalysis.skinType,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      pushSuccess = true;
      console.log(`[Firebase] Scan ${analysisId} automatically pushed to Firestore successfully (Attempt ${attempts})!`);
    } catch (err) {
      console.warn(`[Firebase] Push attempt ${attempts}/${maxAttempts} warning:`, err);
      if (attempts < maxAttempts) {
        await new Promise(res => setTimeout(res, 600 * attempts));
      } else {
        console.error('[Firebase] Failed to push scan to Firestore after max attempts (preserved in local cache):', err);
      }
    }
  }

  return analysisId;
}

export async function getUserSkinAnalyses(userId: string): Promise<SkinAnalysisResult[]> {
  const LOCAL_ANALYSES_KEY = `glowai_analyses_${userId}`;
  const existingLocal = localStorage.getItem(LOCAL_ANALYSES_KEY);
  let localList: SkinAnalysisResult[] = existingLocal ? JSON.parse(existingLocal) : [];

  try {
    await ensureAuth();
    const analysesRef = collection(db, 'users', userId, 'skinAnalyses');
    const q = query(analysesRef, orderBy('date', 'desc'));
    const snapshot = await getDocs(q);

    const remoteList: SkinAnalysisResult[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      remoteList.push({
        id: docSnap.id,
        userId: data.userId || userId,
        userName: data.userName || 'User',
        date: data.date || new Date().toISOString(),
        overallScore: data.overallScore !== undefined ? data.overallScore : 88,
        skinType: data.skinType || 'Unknown',
        skinCondition: data.skinCondition || 'Unspecified',
        summaryText: data.summaryText,
        executiveSummary: data.executiveSummary,
        moisture: data.moisture,
        redness: data.redness,
        radiance: data.radiance,
        barrierHealth: data.barrierHealth,
        acneDetected: !!data.acneDetected,
        pimpleCount: data.pimpleCount !== undefined ? data.pimpleCount : (data.acneDetected ? 1 : 0),
        pimpleLocations: data.pimpleLocations || [],
        acneRegions: data.acneRegions || [],
        blackheadCount: data.blackheadCount,
        whiteheadCount: data.whiteheadCount,
        scarsDetected: data.scarsDetected,
        scarCount: data.scarCount,
        scarLocations: data.scarLocations,
        scarsSeverity: data.scarsSeverity,
        pigmentation: data.pigmentation,
        pores: data.pores,
        wrinkles: data.wrinkles,
        biomarkers: data.biomarkers,
        oilinessLevel: data.oilinessLevel,
        sebumDistribution: data.sebumDistribution,
        darkCirclesDetected: data.darkCirclesDetected,
        darkCirclesSeverity: data.darkCirclesSeverity,
        darkCirclesDescription: data.darkCirclesDescription,
        darkCirclesLocations: data.darkCirclesLocations,
        regionalFindings: data.regionalFindings || {},
        detailedZones: data.detailedZones,
        morningRoutine: data.morningRoutine,
        eveningRoutine: data.eveningRoutine,
        confidence: data.confidence || 75,
        lowConfidenceWarning: !!data.lowConfidenceWarning,
        explanation: data.explanation || '',
        contributingFactors: data.contributingFactors || [],
        skincareSuggestions: data.skincareSuggestions || [],
        lifestyleSuggestions: data.lifestyleSuggestions || [],
        recommendedFruits: data.recommendedFruits || [],
        recommendedProducts: data.recommendedProducts || [],
        capturedFramesCount: data.capturedFramesCount || 1,
        capturedFrame: (data.capturedFrame && data.capturedFrame !== '[Image stored in local device cache]') 
          ? data.capturedFrame 
          : undefined,
        questionnaireAnswers: data.questionnaireAnswers,
        disclaimer: data.disclaimer || 'Facial mapping and skin analysis are visual observations only.'
      });
    });

    if (remoteList.length > 0) {
      // Merge with local list if any local frames exist
      const mergedList = remoteList.map(remote => {
        const localMatch = localList.find(l => l.id === remote.id);
        if (localMatch?.capturedFrame && !remote.capturedFrame) {
          return { ...remote, capturedFrame: localMatch.capturedFrame };
        }
        return remote;
      });
      cacheAnalysesSafely(LOCAL_ANALYSES_KEY, mergedList);
      return mergedList;
    }
  } catch (err) {
    console.warn('[Firebase] Notice retrieving skin analyses from Firestore (using local storage):', err);
  }

  return localList;
}

export async function deleteSkinAnalysis(userId: string, analysisId: string): Promise<void> {
  if (!userId || !analysisId) return;

  const LOCAL_ANALYSES_KEY = `glowai_analyses_${userId}`;
  try {
    const existingLocal = localStorage.getItem(LOCAL_ANALYSES_KEY);
    if (existingLocal) {
      const localList: SkinAnalysisResult[] = JSON.parse(existingLocal);
      const filtered = localList.filter((item) => item.id !== analysisId);
      cacheAnalysesSafely(LOCAL_ANALYSES_KEY, filtered);
    }
  } catch (err) {
    console.warn('[Storage] Warning deleting scan from local cache:', err);
  }

  try {
    await ensureAuth();
    const scanRef = doc(db, 'users', userId, 'skinAnalyses', analysisId);
    await deleteDoc(scanRef);
    console.log(`[Firebase] Deleted skin analysis ${analysisId} for user ${userId}`);
  } catch (err) {
    console.warn('[Firebase] Warning deleting skin analysis from Firestore:', err);
  }
}

export async function clearStoredScanImages(userId: string): Promise<void> {
  if (!userId) return;
  const LOCAL_ANALYSES_KEY = `glowai_analyses_${userId}`;
  try {
    const existingLocal = localStorage.getItem(LOCAL_ANALYSES_KEY);
    if (existingLocal) {
      const localList: SkinAnalysisResult[] = JSON.parse(existingLocal);
      const stripped = localList.map((item) => ({ ...item, capturedFrame: undefined }));
      cacheAnalysesSafely(LOCAL_ANALYSES_KEY, stripped);
    }
  } catch {}
}

export async function changeUserPassword(currentPassword: string, newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('You must be signed in with an email account to change your password.');
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

export async function deleteUserAccountAndData(currentPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('You must be signed in to delete your account.');
  }
  const userId = user.uid;
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);

  // 1. Delete subcollections in Firestore
  const subcollections = ['skinAnalyses', 'cart', 'orders', 'chatMessages', 'creatorProjects'];
  for (const sub of subcollections) {
    try {
      const snap = await getDocs(collection(db, 'users', userId, sub));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch {}
  }

  // Delete conversations & their nested messages
  try {
    const convSnap = await getDocs(collection(db, 'users', userId, 'conversations'));
    for (const cDoc of convSnap.docs) {
      const msgSnap = await getDocs(collection(db, 'users', userId, 'conversations', cDoc.id, 'messages'));
      await Promise.all(msgSnap.docs.map((m) => deleteDoc(m.ref)));
      await deleteDoc(cDoc.ref);
    }
  } catch {}

  // Delete root user doc in Firestore and RTDB
  try {
    await deleteDoc(doc(db, 'users', userId));
  } catch {}
  try {
    if (rtdb) {
      await rtdbRemove(rtdbRef(rtdb, `users/${userId}`));
    }
  } catch {}

  // 2. Clear user's localStorage entries
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.includes(userId) || k === 'glowai_active_user_id' || k === 'glowai_user_email')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}

  // 3. Delete Firebase Auth account
  await deleteUser(user);
}

// ----------------------------------------------------
// 3. GlowShop Cart Storage in Database
// ----------------------------------------------------
export async function saveCartToDb(userId: string, cartItems: CartItem[]): Promise<void> {
  const LOCAL_CART_KEY = `glowai_cart_${userId}`;
  safeLocalStorageSet(LOCAL_CART_KEY, JSON.stringify(cartItems));

  try {
    await ensureAuth();
    await ensureDatabaseAndUserInitialized(userId);
    const cleanItems = sanitizeForFirestore(cartItems);
    const userDocRef = doc(db, 'users', userId);
    await setDoc(userDocRef, {
      cart: cleanItems,
      cartUpdatedAt: new Date().toISOString()
    }, { merge: true });

    const cartDocRef = doc(db, 'users', userId, 'cart', 'active');
    await setDoc(cartDocRef, {
      items: cleanItems,
      updatedAt: new Date().toISOString()
    }).catch(() => {});
  } catch (err) {
    console.error('[Firebase] Error saving cart to Firestore (cached in local DB):', err);
  }
}

export async function getCartFromDb(userId: string): Promise<CartItem[]> {
  const LOCAL_CART_KEY = `glowai_cart_${userId}`;
  const local = localStorage.getItem(LOCAL_CART_KEY);
  let localCart: CartItem[] = local ? JSON.parse(local) : [];

  try {
    await ensureAuth();
    const userDocRef = doc(db, 'users', userId);
    const snap = await getDoc(userDocRef);
    if (snap.exists() && Array.isArray(snap.data()?.cart)) {
      safeLocalStorageSet(LOCAL_CART_KEY, JSON.stringify(snap.data().cart));
      return snap.data().cart;
    }

    const cartDocRef = doc(db, 'users', userId, 'cart', 'active');
    const subSnap = await getDoc(cartDocRef);
    if (subSnap.exists()) {
      const data = subSnap.data();
      if (Array.isArray(data.items)) {
        safeLocalStorageSet(LOCAL_CART_KEY, JSON.stringify(data.items));
        return data.items;
      }
    }
  } catch (err) {
    console.warn('[Firebase] Notice reading cart from Firestore (using local DB):', err);
  }

  return localCart;
}

// ----------------------------------------------------
// 4. GlowShop Orders Storage in Database
// ----------------------------------------------------
export async function saveOrderToDb(userId: string, order: Order): Promise<string> {
  const orderId = order.id || `order_${Date.now()}`;
  const completeOrder: Order = {
    ...order,
    id: orderId,
    userId
  };

  const LOCAL_ORDERS_KEY = `glowai_orders_${userId}`;
  const existingLocal = localStorage.getItem(LOCAL_ORDERS_KEY);
  const localOrders: Order[] = existingLocal ? JSON.parse(existingLocal) : [];
  localOrders.unshift(completeOrder);
  safeLocalStorageSet(LOCAL_ORDERS_KEY, JSON.stringify(localOrders));

  try {
    await ensureAuth();
    await ensureDatabaseAndUserInitialized(userId);
    const cleanOrder = sanitizeForFirestore(completeOrder);
    const userDocRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userDocRef);
    const currentOrders = userSnap.exists() && Array.isArray(userSnap.data()?.orders) 
      ? userSnap.data().orders 
      : [];
    const updatedOrders = [cleanOrder, ...currentOrders.filter((o: Order) => o.id !== orderId)];
    await setDoc(userDocRef, {
      orders: updatedOrders,
      lastOrderAt: new Date().toISOString()
    }, { merge: true });

    const orderRef = doc(db, 'users', userId, 'orders', orderId);
    await setDoc(orderRef, {
      ...cleanOrder,
      timestamp: serverTimestamp()
    }).catch(() => {});
  } catch (err) {
    console.error('[Firebase] Error saving order to Firestore (saved in local DB):', err);
  }

  return orderId;
}

export async function getUserOrdersFromDb(userId: string): Promise<Order[]> {
  const LOCAL_ORDERS_KEY = `glowai_orders_${userId}`;
  const existingLocal = localStorage.getItem(LOCAL_ORDERS_KEY);
  let localOrders: Order[] = existingLocal ? JSON.parse(existingLocal) : [];

  try {
    await ensureAuth();
    const userDocRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists() && Array.isArray(userSnap.data()?.orders) && userSnap.data().orders.length > 0) {
      safeLocalStorageSet(LOCAL_ORDERS_KEY, JSON.stringify(userSnap.data().orders));
      return userSnap.data().orders;
    }

    const ordersRef = collection(db, 'users', userId, 'orders');
    const q = query(ordersRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    const remoteOrders: Order[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      remoteOrders.push({
        id: docSnap.id,
        userId: data.userId || userId,
        userName: data.userName || 'User',
        items: data.items || [],
        subtotal: data.subtotal || 0,
        shipping: data.shipping || 0,
        totalPrice: data.totalPrice || 0,
        currency: data.currency || '₹',
        status: data.status || 'Confirmed',
        createdAt: data.createdAt || new Date().toISOString(),
        deliveryEstimate: data.deliveryEstimate || '2-3 Business Days'
      });
    });

    if (remoteOrders.length > 0) {
      safeLocalStorageSet(LOCAL_ORDERS_KEY, JSON.stringify(remoteOrders));
      return remoteOrders;
    }
  } catch (err) {
    console.warn('[Firebase] Notice fetching orders from Firestore (using local storage):', err);
  }

  return localOrders;
}

// ----------------------------------------------------
// 5. Chatbot Messages Storage in Database
// ----------------------------------------------------
export async function saveChatMessageToDb(userId: string, message: ChatMessage): Promise<void> {
  const LOCAL_CHAT_KEY = `glowai_chat_${userId}`;
  const existingLocal = localStorage.getItem(LOCAL_CHAT_KEY);
  const localChat: ChatMessage[] = existingLocal ? JSON.parse(existingLocal) : [];
  localChat.push(message);
  safeLocalStorageSet(LOCAL_CHAT_KEY, JSON.stringify(localChat));

  try {
    await ensureAuth();
    await ensureDatabaseAndUserInitialized(userId);
    const cleanMsg = sanitizeForFirestore(message);
    const userDocRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userDocRef);
    const currentChat = userSnap.exists() && Array.isArray(userSnap.data()?.chatMessages)
      ? userSnap.data().chatMessages
      : [];
    const updatedChat = [...currentChat, cleanMsg].slice(-60);
    await setDoc(userDocRef, {
      chatMessages: updatedChat,
      chatUpdatedAt: new Date().toISOString()
    }, { merge: true });

    const msgRef = doc(db, 'users', userId, 'chatMessages', message.id);
    await setDoc(msgRef, {
      ...cleanMsg,
      timestampServer: serverTimestamp()
    }).catch(() => {});
  } catch (err) {
    console.error('[Firebase] Error saving chat message to Firestore (cached locally):', err);
  }
}

// Helper to extract a numeric timestamp from ChatMessage for chronological sorting
function getMessageTimestamp(msg: { id?: string; createdAt?: number; timestamp?: string }): number {
  if (typeof msg.createdAt === 'number' && msg.createdAt > 0) return msg.createdAt;
  const match = (msg.id || '').match(/\d{10,}/);
  if (match) {
    const parsed = parseInt(match[0], 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

export async function getChatMessagesFromDb(userId: string): Promise<ChatMessage[]> {
  const LOCAL_CHAT_KEY = `glowai_chat_${userId}`;
  const existingLocal = localStorage.getItem(LOCAL_CHAT_KEY);
  let localChat: ChatMessage[] = existingLocal ? JSON.parse(existingLocal) : [];

  try {
    await ensureAuth();
    const userDocRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists() && Array.isArray(userSnap.data()?.chatMessages) && userSnap.data().chatMessages.length > 0) {
      const msgs = userSnap.data().chatMessages as ChatMessage[];
      msgs.sort((a, b) => getMessageTimestamp(a) - getMessageTimestamp(b));
      safeLocalStorageSet(LOCAL_CHAT_KEY, JSON.stringify(msgs));
      return msgs;
    }

    const chatRef = collection(db, 'users', userId, 'chatMessages');
    const snapshot = await getDocs(chatRef);
    const remoteChat: ChatMessage[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      remoteChat.push({
        id: docSnap.id,
        sender: data.sender || 'bot',
        text: data.text || '',
        timestamp: data.timestamp || '',
        createdAt: data.createdAt,
        referencedScanId: data.referencedScanId,
        langCode: data.langCode,
        imageUrl: data.imageUrl,
        generatedImage: data.generatedImage
      });
    });

    if (remoteChat.length > 0) {
      remoteChat.sort((a, b) => getMessageTimestamp(a) - getMessageTimestamp(b));
      safeLocalStorageSet(LOCAL_CHAT_KEY, JSON.stringify(remoteChat));
      return remoteChat;
    }
  } catch (err) {
    console.warn('[Firebase] Notice fetching chat from Firestore (using local storage):', err);
  }

  localChat.sort((a, b) => getMessageTimestamp(a) - getMessageTimestamp(b));
  return localChat;
}

export async function clearChatMessagesFromDb(userId: string): Promise<void> {
  const LOCAL_CHAT_KEY = `glowai_chat_${userId}`;
  localStorage.removeItem(LOCAL_CHAT_KEY);

  try {
    await ensureAuth();
    const userDocRef = doc(db, 'users', userId);
    await setDoc(userDocRef, { chatMessages: [] }, { merge: true });

    const chatRef = collection(db, 'users', userId, 'chatMessages');
    const snapshot = await getDocs(chatRef);
    const batchPromises = snapshot.docs.map(d => deleteDoc(d.ref));
    await Promise.all(batchPromises);
    console.log(`[Firebase] Chat messages cleared for user ${userId}`);
  } catch (err) {
    console.error('[Firebase] Error clearing chat messages from Firestore:', err);
  }
}

// ----------------------------------------------------
// 6. Multi-Conversation Management (ChatGPT / Gemini Style)
// ----------------------------------------------------

/**
 * Retrieve all conversation sessions for a specific user
 */
export async function getUserConversations(userId: string): Promise<ChatConversation[]> {
  const LOCAL_CONVS_KEY = `glowai_conversations_${userId}`;
  const local = localStorage.getItem(LOCAL_CONVS_KEY);
  let localConvs: ChatConversation[] = local ? JSON.parse(local) : [];

  try {
    await ensureAuth();
    const convsRef = collection(db, 'users', userId, 'conversations');
    const q = query(convsRef, orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);

    const remoteConvs: ChatConversation[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      remoteConvs.push({
        id: docSnap.id,
        userId: data.userId || userId,
        title: data.title || 'Skincare Discussion',
        language: data.language || 'English',
        languageCode: data.languageCode || 'en-US',
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
        lastMessage: data.lastMessage || '',
        messageCount: data.messageCount || 0
      });
    });

    if (remoteConvs.length > 0) {
      safeLocalStorageSet(LOCAL_CONVS_KEY, JSON.stringify(remoteConvs));
      return remoteConvs;
    }
  } catch (err) {
    console.warn('[Firebase] Notice fetching conversations from Firestore (using local cache):', err);
  }

  return localConvs;
}

/**
 * Create a new conversation session
 */
export async function createConversation(
  userId: string,
  initialData?: Partial<ChatConversation>
): Promise<ChatConversation> {
  const convId = initialData?.id || `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();

  const newConv: ChatConversation = {
    id: convId,
    userId,
    title: initialData?.title || 'New Skincare Discussion',
    language: initialData?.language || 'English',
    languageCode: initialData?.languageCode || 'en-US',
    createdAt: initialData?.createdAt || now,
    updatedAt: initialData?.updatedAt || now,
    lastMessage: initialData?.lastMessage || '',
    messageCount: initialData?.messageCount || 0
  };

  // 1. Update local cache
  const LOCAL_CONVS_KEY = `glowai_conversations_${userId}`;
  const existingLocal = localStorage.getItem(LOCAL_CONVS_KEY);
  const convs: ChatConversation[] = existingLocal ? JSON.parse(existingLocal) : [];
  convs.unshift(newConv);
  safeLocalStorageSet(LOCAL_CONVS_KEY, JSON.stringify(convs));

  // 2. Persist to Firestore
  try {
    await ensureAuth();
    await ensureDatabaseAndUserInitialized(userId);
    const convRef = doc(db, 'users', userId, 'conversations', convId);
    await setDoc(convRef, sanitizeForFirestore(newConv));
    console.log(`[Firebase] Conversation ${convId} created in Firestore for user ${userId}`);
  } catch (err) {
    console.error('[Firebase] Error creating conversation in Firestore (preserved locally):', err);
  }

  return newConv;
}

/**
 * Save a message into a specific conversation session
 */
export async function saveConversationMessage(
  userId: string,
  conversationId: string,
  message: ChatMessage
): Promise<void> {
  const msgWithTime: ChatMessage = {
    ...message,
    conversationId,
    createdAt: message.createdAt || Date.now()
  };

  const LOCAL_MSGS_KEY = `glowai_conv_messages_${userId}_${conversationId}`;
  const existingLocal = localStorage.getItem(LOCAL_MSGS_KEY);
  let localMsgs: ChatMessage[] = existingLocal ? JSON.parse(existingLocal) : [];

  // Deduplicate by message ID if already present
  const existingIdx = localMsgs.findIndex((m) => m.id === msgWithTime.id);
  if (existingIdx >= 0) {
    localMsgs[existingIdx] = msgWithTime;
  } else {
    localMsgs.push(msgWithTime);
  }
  localMsgs.sort((a, b) => getMessageTimestamp(a) - getMessageTimestamp(b));
  safeLocalStorageSet(LOCAL_MSGS_KEY, JSON.stringify(localMsgs));

  // Update conversation in local list and promote to top (most recently active)
  const LOCAL_CONVS_KEY = `glowai_conversations_${userId}`;
  const existingConvsRaw = localStorage.getItem(LOCAL_CONVS_KEY);
  if (existingConvsRaw) {
    const convs: ChatConversation[] = JSON.parse(existingConvsRaw);
    const targetIdx = convs.findIndex((c) => c.id === conversationId);
    if (targetIdx >= 0) {
      const updatedConv: ChatConversation = {
        ...convs[targetIdx],
        lastMessage: message.text.slice(0, 80),
        updatedAt: new Date().toISOString(),
        messageCount: (convs[targetIdx].messageCount || 0) + 1
      };
      convs.splice(targetIdx, 1);
      convs.unshift(updatedConv);
      safeLocalStorageSet(LOCAL_CONVS_KEY, JSON.stringify(convs));
    }
  }

  try {
    await ensureAuth();
    await ensureDatabaseAndUserInitialized(userId);
    const cleanMsg = sanitizeForFirestore({
      ...msgWithTime,
      conversationId,
      timestampServer: serverTimestamp()
    });

    // Save message doc in subcollection
    const msgRef = doc(db, 'users', userId, 'conversations', conversationId, 'messages', msgWithTime.id);
    await setDoc(msgRef, cleanMsg);

    // Update parent conversation document
    const convRef = doc(db, 'users', userId, 'conversations', conversationId);
    await setDoc(convRef, {
      lastMessage: message.text.slice(0, 80),
      updatedAt: new Date().toISOString()
    }, { merge: true });

    // Also mirror to legacy saveChatMessageToDb for compatibility
    await saveChatMessageToDb(userId, msgWithTime).catch(() => {});
  } catch (err) {
    console.error('[Firebase] Error saving conversation message to Firestore (cached locally):', err);
  }
}

/**
 * Fetch all messages belonging to a conversation
 */
export async function getConversationMessages(
  userId: string,
  conversationId: string
): Promise<ChatMessage[]> {
  const LOCAL_MSGS_KEY = `glowai_conv_messages_${userId}_${conversationId}`;
  const existingLocal = localStorage.getItem(LOCAL_MSGS_KEY);
  let localMsgs: ChatMessage[] = existingLocal ? JSON.parse(existingLocal) : [];

  try {
    await ensureAuth();
    const msgsRef = collection(db, 'users', userId, 'conversations', conversationId, 'messages');
    const snapshot = await getDocs(msgsRef);

    const remoteMsgs: ChatMessage[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      remoteMsgs.push({
        id: docSnap.id,
        conversationId,
        sender: data.sender || 'bot',
        text: data.text || data.message || '',
        message: data.text || data.message || '',
        timestamp: data.timestamp || '',
        createdAt: data.createdAt,
        language: data.language,
        langCode: data.langCode,
        referencedScanId: data.referencedScanId,
        voiceSpoken: data.voiceSpoken,
        imageUrl: data.imageUrl,
        generatedImage: data.generatedImage
      });
    });

    if (remoteMsgs.length > 0) {
      remoteMsgs.sort((a, b) => getMessageTimestamp(a) - getMessageTimestamp(b));
      safeLocalStorageSet(LOCAL_MSGS_KEY, JSON.stringify(remoteMsgs));
      return remoteMsgs;
    }
  } catch (err) {
    console.warn('[Firebase] Notice fetching conversation messages from Firestore (using local cache):', err);
  }

  localMsgs.sort((a, b) => getMessageTimestamp(a) - getMessageTimestamp(b));
  return localMsgs;
}

/**
 * Delete an entire conversation session and its subcollection messages
 */
export async function deleteConversation(userId: string, conversationId: string): Promise<void> {
  // 1. Remove from local caches
  const LOCAL_CONVS_KEY = `glowai_conversations_${userId}`;
  const existingConvsRaw = localStorage.getItem(LOCAL_CONVS_KEY);
  if (existingConvsRaw) {
    const convs: ChatConversation[] = JSON.parse(existingConvsRaw);
    const updated = convs.filter(c => c.id !== conversationId);
    safeLocalStorageSet(LOCAL_CONVS_KEY, JSON.stringify(updated));
  }
  localStorage.removeItem(`glowai_conv_messages_${userId}_${conversationId}`);

  // 2. Remove from Firestore
  try {
    await ensureAuth();
    const msgsRef = collection(db, 'users', userId, 'conversations', conversationId, 'messages');
    const msgSnap = await getDocs(msgsRef);
    const deleteMsgPromises = msgSnap.docs.map(d => deleteDoc(d.ref));
    await Promise.all(deleteMsgPromises);

    const convRef = doc(db, 'users', userId, 'conversations', conversationId);
    await deleteDoc(convRef);
    console.log(`[Firebase] Conversation ${conversationId} deleted successfully.`);
  } catch (err) {
    console.error('[Firebase] Error deleting conversation from Firestore:', err);
  }
}

/**
 * Update conversation title dynamically (e.g. after first user message)
 */
export async function updateConversationTitle(
  userId: string,
  conversationId: string,
  title: string
): Promise<void> {
  const cleanTitle = title.trim().slice(0, 45);
  const LOCAL_CONVS_KEY = `glowai_conversations_${userId}`;
  const existingConvsRaw = localStorage.getItem(LOCAL_CONVS_KEY);
  if (existingConvsRaw) {
    const convs: ChatConversation[] = JSON.parse(existingConvsRaw);
    const target = convs.find(c => c.id === conversationId);
    if (target) {
      target.title = cleanTitle;
      safeLocalStorageSet(LOCAL_CONVS_KEY, JSON.stringify(convs));
    }
  }

  try {
    await ensureAuth();
    const convRef = doc(db, 'users', userId, 'conversations', conversationId);
    await setDoc(convRef, { title: cleanTitle, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.warn('[Firebase] Notice updating conversation title in Firestore:', err);
  }
}

// ----------------------------------------------------
// 5. Creator Projects Firestore & Storage Methods
// ----------------------------------------------------
export async function saveCreatorProject(userId: string, project: CreatorProject): Promise<string> {
  const projectId = project.id || `proj_${Date.now()}`;
  const fullProject: CreatorProject = {
    ...project,
    id: projectId,
    userId,
    updatedAt: new Date().toISOString()
  };

  // 1. Save to local storage first
  const LOCAL_KEY = `glowai_creator_projects_${userId}`;
  try {
    const existingLocal = localStorage.getItem(LOCAL_KEY);
    const list: CreatorProject[] = existingLocal ? JSON.parse(existingLocal) : [];
    const idx = list.findIndex(p => p.id === projectId);
    if (idx >= 0) {
      list[idx] = fullProject;
    } else {
      list.unshift(fullProject);
    }
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch (lsErr) {
    console.warn('[Firebase] Local storage cache warning:', lsErr);
  }

  // 2. Push to Firestore
  try {
    await ensureAuth();
    await ensureDatabaseAndUserInitialized(userId);
    const projRef = doc(db, 'users', userId, 'creatorProjects', projectId);
    const cleanPayload = sanitizeForFirestore({
      ...fullProject,
      serverSavedAt: serverTimestamp()
    });
    await setDoc(projRef, cleanPayload, { merge: true });
    console.log(`[Firebase] Creator project ${projectId} saved successfully.`);
  } catch (err) {
    console.warn('[Firebase] Warning saving creator project to Firestore (preserved in local cache):', err);
  }

  return projectId;
}

export async function getUserCreatorProjects(userId: string): Promise<CreatorProject[]> {
  const LOCAL_KEY = `glowai_creator_projects_${userId}`;
  let localList: CreatorProject[] = [];
  try {
    const existingLocal = localStorage.getItem(LOCAL_KEY);
    localList = existingLocal ? JSON.parse(existingLocal) : [];
  } catch {}

  try {
    await ensureAuth();
    const projColRef = collection(db, 'users', userId, 'creatorProjects');
    const q = query(projColRef, orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);

    if (!snap.empty) {
      const remoteList: CreatorProject[] = [];
      snap.forEach(docSnap => {
        const data = docSnap.data();
        remoteList.push({
          ...(data as CreatorProject),
          id: docSnap.id,
          userId
        });
      });

      // Merge remote into local
      const mergedMap = new Map<string, CreatorProject>();
      localList.forEach(p => mergedMap.set(p.id, p));
      remoteList.forEach(p => mergedMap.set(p.id, p));
      const combined = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()
      );
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(combined));
      } catch {}
      return combined;
    }
  } catch (err) {
    console.warn('[Firebase] Warning loading creator projects from Firestore:', err);
  }

  return localList;
}

export async function deleteCreatorProject(userId: string, projectId: string): Promise<void> {
  // 1. Remove from local storage
  const LOCAL_KEY = `glowai_creator_projects_${userId}`;
  try {
    const existingLocal = localStorage.getItem(LOCAL_KEY);
    if (existingLocal) {
      const list: CreatorProject[] = JSON.parse(existingLocal);
      const filtered = list.filter(p => p.id !== projectId);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(filtered));
    }
  } catch {}

  // 2. Remove from Firestore
  try {
    await ensureAuth();
    const projRef = doc(db, 'users', userId, 'creatorProjects', projectId);
    await deleteDoc(projRef);
    console.log(`[Firebase] Deleted creator project ${projectId}.`);
  } catch (err) {
    console.warn('[Firebase] Error deleting creator project from Firestore:', err);
  }
}
