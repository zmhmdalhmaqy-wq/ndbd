// firebase.ts (معدل - للإشارة فقط)
// تم تعطيل Firebase واستبداله بنظام تخزين محلي (mockDB)
// جميع وظائف Firebase السابقة تم استبدالها بوظائف من mockDB

export const mockDBEnabled = true;

// تصدير دوال وهمية للحفاظ على التوافق مع الكود القديم
export const db = null;
export const auth = null;

// دوال وهمية
export const onAuthStateChanged = () => () => {};
export const signOut = () => Promise.resolve();
export const doc = () => ({});
export const getDoc = () => Promise.resolve({ exists: () => false, data: () => ({}) });
export const setDoc = () => Promise.resolve();
export const updateDoc = () => Promise.resolve();
export const deleteDoc = () => Promise.resolve();
export const getDocs = () => Promise.resolve({ docs: [] });
export const addDoc = () => Promise.resolve({ id: 'mock-id' });
export const collection = () => ({});
export const query = () => ({});
export const where = () => ({});
export const orderBy = () => ({});
export const limit = () => ({});
export const onSnapshot = () => () => {};
export const serverTimestamp = () => new Date().toISOString();
export const Timestamp = { now: () => new Date().toISOString() };

export type { UserProfile as FirebaseUser } from './types';