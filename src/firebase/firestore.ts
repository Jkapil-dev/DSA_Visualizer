import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  type DocumentReference,
  type FirestoreError,
  type Timestamp,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./config";

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  createdAt?: Timestamp | null;
  lastLoginAt?: Timestamp | null;
}

export interface UserProgressDoc {
  uid: string;
  lastVisitedStructure: string | null;
  completedStructures: string[];
  totalOperations: number;
  successfulOperations: number;
  failedOperations: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  updatedAt?: Timestamp | null;
}

export interface UserSettingsDoc {
  theme: string;
  animationSpeed: number;
  showColors: boolean;
  showPseudocode: boolean;
  soundEnabled: boolean;
}

export const defaultUserProgress: UserProgressDoc = {
  uid: "",
  lastVisitedStructure: null,
  completedStructures: [],
  totalOperations: 0,
  successfulOperations: 0,
  failedOperations: 0,
  currentStreak: 0,
  bestStreak: 0,
  lastActiveDate: null,
};

export const defaultUserSettings: UserSettingsDoc = {
  theme: "dark-futuristic",
  animationSpeed: 1250,
  showColors: true,
  showPseudocode: true,
  soundEnabled: false,
};

export const userProfileRef = (uid: string): DocumentReference<UserProfileDoc> =>
  doc(db, "users", uid) as DocumentReference<UserProfileDoc>;

export const userProgressRef = (uid: string): DocumentReference<UserProgressDoc> =>
  doc(db, "progress", uid) as DocumentReference<UserProgressDoc>;

export const userSettingsRef = (uid: string): DocumentReference<UserSettingsDoc> =>
  doc(db, "settings", uid) as DocumentReference<UserSettingsDoc>;

export function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getPreviousDayKey(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const previous = new Date(year, month - 1, day);
  previous.setDate(previous.getDate() - 1);
  const prevYear = previous.getFullYear();
  const prevMonth = String(previous.getMonth() + 1).padStart(2, "0");
  const prevDay = String(previous.getDate()).padStart(2, "0");
  return `${prevYear}-${prevMonth}-${prevDay}`;
}

export function isFirestoreOfflineError(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String((error as FirestoreError).code) : "";
  return code.includes("unavailable") || code.includes("failed-precondition") || code.includes("deadline-exceeded");
}

export async function ensureUserBaseDocuments(user: User) {
  const profile = userProfileRef(user.uid);
  const progress = userProgressRef(user.uid);
  const settings = userSettingsRef(user.uid);

  return runTransaction(db, async (transaction) => {
    const [profileSnapshot, progressSnapshot, settingsSnapshot] = await Promise.all([
      transaction.get(profile),
      transaction.get(progress),
      transaction.get(settings),
    ]);

    if (!profileSnapshot.exists()) {
      transaction.set(profile, {
        uid: user.uid,
        email: user.email ?? "",
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: serverTimestamp() as unknown as Timestamp,
        lastLoginAt: serverTimestamp() as unknown as Timestamp,
      });
    } else {
      transaction.set(
        profile,
        {
          uid: user.uid,
          email: user.email ?? "",
          displayName: user.displayName,
          photoURL: user.photoURL,
          lastLoginAt: serverTimestamp() as unknown as Timestamp,
        },
        { merge: true },
      );
    }

    if (!progressSnapshot.exists()) {
      transaction.set(progress, {
        ...defaultUserProgress,
        uid: user.uid,
        updatedAt: serverTimestamp() as unknown as Timestamp,
      });
    }

    if (!settingsSnapshot.exists()) {
      transaction.set(settings, defaultUserSettings);
    }
  });
}

export async function readUserDocument<T>(reference: DocumentReference<T>) {
  const snapshot = await getDoc(reference);
  return snapshot.exists() ? snapshot.data() : null;
}

export async function mergeUserDocument<T extends object>(reference: DocumentReference<T>, payload: Partial<T>) {
  await setDoc(reference, payload, { merge: true });
}
