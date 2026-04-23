import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import {
  getUserProgressBundle,
  recordVisualizerVisit,
  syncUserSettings,
  trackVisualizerOperation,
} from "../services/userProgressService";
import { defaultUserProgress, defaultUserSettings, isFirestoreOfflineError } from "../firebase/firestore";

type ToastTone = "success" | "error" | "info";

interface UseUserProgressOptions {
  onToast?: (message: string, tone?: ToastTone) => void;
}

export function useUserProgress(options: UseUserProgressOptions = {}) {
  const { onToast } = options;
  const { user } = useAuth();
  const [progress, setProgress] = useState(defaultUserProgress);
  const [settings, setSettings] = useState(defaultUserSettings);
  const [loading, setLoading] = useState(false);
  const hasWelcomedRef = useRef(false);
  const pendingVisitRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      setProgress(defaultUserProgress);
      setSettings(defaultUserSettings);
      setLoading(false);
      hasWelcomedRef.current = false;
      return;
    }

    let cancelled = false;
    setLoading(true);

    getUserProgressBundle(user.uid)
      .then(({ progress: nextProgress, settings: nextSettings }) => {
        if (cancelled) return;
        setProgress(nextProgress);
        setSettings(nextSettings);
        if (!hasWelcomedRef.current && nextProgress.currentStreak > 0) {
          hasWelcomedRef.current = true;
          onToast?.("Welcome back, streak continues.", "info");
        }
      })
      .catch(() => {
        if (cancelled) return;
        onToast?.("Unable to sync progress right now.", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [onToast, user]);

  const saveVisit = async (structureLabel: string) => {
    if (!user || pendingVisitRef.current === structureLabel) return;
    pendingVisitRef.current = structureLabel;

    try {
      const streak = await recordVisualizerVisit(user.uid, structureLabel);
      setProgress((current) => ({
        ...current,
        uid: user.uid,
        lastVisitedStructure: structureLabel,
        currentStreak: streak.currentStreak,
        bestStreak: streak.bestStreak,
        lastActiveDate: streak.lastActiveDate,
      }));
      if (streak.streakContinuedToday && !hasWelcomedRef.current) {
        hasWelcomedRef.current = true;
        onToast?.("Welcome back, streak continues.", "info");
      }
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        onToast?.("Unable to sync progress right now.", "error");
      }
    } finally {
      pendingVisitRef.current = null;
    }
  };

  const trackOperation = async (params: {
    structureLabel: string;
    successful: boolean;
    operationType: "insert" | "delete" | "search" | "update";
  }) => {
    if (!user) return;

    try {
      const result = await trackVisualizerOperation({
        uid: user.uid,
        structureLabel: params.structureLabel,
        successful: params.successful,
        operationType: params.operationType,
      });
      setProgress(result.progress);

      if (result.completedNow) {
        onToast?.(`Completed ${params.structureLabel}.`, "success");
      }

      if (result.streak.streakContinuedToday && !hasWelcomedRef.current) {
        hasWelcomedRef.current = true;
        onToast?.("Welcome back, streak continues.", "info");
      }
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        onToast?.("Unable to sync progress right now.", "error");
      }
    }
  };

  const saveSettings = async (
    nextSettings: Partial<typeof defaultUserSettings>,
    options?: { silent?: boolean },
  ) => {
    if (!user) {
      setSettings((current) => ({ ...current, ...nextSettings }));
      return;
    }

    const mergedSettings = { ...settings, ...nextSettings };
    setSettings(mergedSettings);

    try {
      await syncUserSettings(user.uid, nextSettings);
      if (!options?.silent) {
        onToast?.("Settings synced.", "info");
      }
    } catch (error) {
      setSettings(settings);
      if (isFirestoreOfflineError(error)) {
        onToast?.("Unable to sync progress right now.", "error");
      }
    }
  };

  return useMemo(
    () => ({
      progress,
      settings,
      loading,
      isReady: Boolean(user),
      saveVisit,
      trackOperation,
      saveSettings,
    }),
    [loading, progress, settings, user],
  );
}
