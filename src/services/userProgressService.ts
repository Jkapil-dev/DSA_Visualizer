import { runTransaction, serverTimestamp } from "firebase/firestore";
import type { User } from "firebase/auth";
import {
  db,
} from "../firebase/config";
import {
  defaultUserProgress,
  defaultUserSettings,
  ensureUserBaseDocuments,
  getPreviousDayKey,
  getTodayKey,
  mergeUserDocument,
  readUserDocument,
  userProgressRef,
  userSettingsRef,
} from "../firebase/firestore";
import type { UserProgressDoc, UserSettingsDoc } from "../firebase/firestore";

export interface UserProgressBundle {
  progress: UserProgressDoc;
  settings: UserSettingsDoc;
}

interface OperationTrackingInput {
  uid: string;
  structureLabel: string;
  successful: boolean;
  operationType: "insert" | "delete" | "search" | "update";
}

interface StreakUpdate {
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string;
  streakAdvanced: boolean;
  streakContinuedToday: boolean;
}

function buildDefaultProgress(uid: string): UserProgressDoc {
  return { ...defaultUserProgress, uid };
}

function resolveStreak(progress: UserProgressDoc): StreakUpdate {
  const today = getTodayKey();
  const yesterday = getPreviousDayKey(today);

  if (progress.lastActiveDate === today) {
    return {
      currentStreak: progress.currentStreak || 1,
      bestStreak: Math.max(progress.bestStreak, progress.currentStreak || 1),
      lastActiveDate: today,
      streakAdvanced: false,
      streakContinuedToday: true,
    };
  }

  const currentStreak =
    progress.lastActiveDate === yesterday ? Math.max(progress.currentStreak, 1) + 1 : 1;

  return {
    currentStreak,
    bestStreak: Math.max(progress.bestStreak, currentStreak),
    lastActiveDate: today,
    streakAdvanced: true,
    streakContinuedToday: progress.lastActiveDate === yesterday,
  };
}

export async function ensureUserData(user: User) {
  await ensureUserBaseDocuments(user);
}

export async function getUserProgressBundle(uid: string): Promise<UserProgressBundle> {
  const [progress, settings] = await Promise.all([
    readUserDocument(userProgressRef(uid)),
    readUserDocument(userSettingsRef(uid)),
  ]);

  return {
    progress: progress ?? buildDefaultProgress(uid),
    settings: settings ?? defaultUserSettings,
  };
}

export async function recordVisualizerVisit(uid: string, structureLabel: string) {
  const reference = userProgressRef(uid);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(reference);
    const current = snapshot.exists() ? snapshot.data() : buildDefaultProgress(uid);
    const streak = resolveStreak(current);

    transaction.set(
      reference,
      {
        ...current,
        uid,
        lastVisitedStructure: structureLabel,
        currentStreak: streak.currentStreak,
        bestStreak: streak.bestStreak,
        lastActiveDate: streak.lastActiveDate,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    return streak;
  });
}

export async function trackVisualizerOperation({
  uid,
  structureLabel,
  successful,
}: OperationTrackingInput) {
  const reference = userProgressRef(uid);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(reference);
    const current = snapshot.exists() ? snapshot.data() : buildDefaultProgress(uid);
    const streak = resolveStreak(current);
    const completedStructures = successful && !current.completedStructures.includes(structureLabel)
      ? [...current.completedStructures, structureLabel]
      : current.completedStructures;

    const next: UserProgressDoc = {
      ...current,
      uid,
      lastVisitedStructure: structureLabel,
      completedStructures,
      totalOperations: current.totalOperations + 1,
      successfulOperations: current.successfulOperations + (successful ? 1 : 0),
      failedOperations: current.failedOperations + (successful ? 0 : 1),
      currentStreak: streak.currentStreak,
      bestStreak: streak.bestStreak,
      lastActiveDate: streak.lastActiveDate,
      updatedAt: serverTimestamp() as never,
    };

    transaction.set(reference, next, { merge: true });

    return {
      progress: {
        ...next,
        updatedAt: current.updatedAt ?? null,
      },
      streak,
      completedNow: successful && !current.completedStructures.includes(structureLabel),
    };
  });
}

export async function syncUserSettings(uid: string, settings: Partial<UserSettingsDoc>) {
  await mergeUserDocument(userSettingsRef(uid), settings);
}
