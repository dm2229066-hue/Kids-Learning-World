import { useCallback, useEffect, useState } from 'react';
import { AgeGroup, Language, LearningProgress, SavedDrawing } from '../types/learning';

const STORAGE_KEY = 'kids_learning_world_progress_v1';

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_PROGRESS: LearningProgress = {
  stars: 0,
  coins: 0,
  learnedIds: [],
  quizzesCompleted: 0,
  puzzlesSolved: 0,
  gamesWon: 0,
  trophies: [],
  bestScores: {},
  completedGames: {},
  dailyCompletedDate: '',
  dailyTasksCompleted: [],
  dailyStreak: 0,
  language: 'en',
  ageGroup: '5-7',
  voiceEnabled: true,
  sfxEnabled: true,
  speechRate: 0.9,
  testAdsEnabled: true,
  adTestMode: false,
  savedDrawings: [],
};

function loadProgress(): LearningProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    const today = getTodayDateString();
    const isSameDay = parsed.dailyCompletedDate === today;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      coins: typeof parsed.coins === 'number' ? parsed.coins : 0,
      learnedIds: Array.isArray(parsed.learnedIds) ? parsed.learnedIds : [],
      trophies: Array.isArray(parsed.trophies) ? parsed.trophies : [],
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      completedGames:
        parsed.completedGames && typeof parsed.completedGames === 'object' ? parsed.completedGames : {},
      dailyCompletedDate: isSameDay ? today : '',
      dailyTasksCompleted: isSameDay && Array.isArray(parsed.dailyTasksCompleted) ? parsed.dailyTasksCompleted : [],
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      savedDrawings: Array.isArray(parsed.savedDrawings) ? parsed.savedDrawings : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useLearningProgress() {
  const [progress, setProgress] = useState<LearningProgress>(loadProgress);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const addStars = useCallback((amount: number) => {
    setProgress((prev) => ({
      ...prev,
      stars: prev.stars + amount,
    }));
  }, []);

  const addCoins = useCallback((amount: number) => {
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + amount,
    }));
  }, []);

  const markLearned = useCallback((id: string, starReward = 1) => {
    setProgress((prev) => {
      if (prev.learnedIds.includes(id)) return prev;
      return {
        ...prev,
        stars: prev.stars + starReward,
        coins: prev.coins + 2,
        learnedIds: [...prev.learnedIds, id],
      };
    });
  }, []);

  const recordQuizWin = useCallback((starsEarned: number) => {
    setProgress((prev) => ({
      ...prev,
      stars: prev.stars + starsEarned,
      coins: prev.coins + starsEarned * 5,
      quizzesCompleted: prev.quizzesCompleted + 1,
      bestScores: {
        ...prev.bestScores,
        quiz: Math.max(prev.bestScores.quiz ?? 0, starsEarned),
      },
      completedGames: {
        ...prev.completedGames,
        quiz: (prev.completedGames.quiz ?? 0) + 1,
      },
    }));
  }, []);

  const recordPuzzleSolve = useCallback((starsEarned = 3, coinsEarned = 15) => {
    setProgress((prev) => ({
      ...prev,
      stars: prev.stars + starsEarned,
      coins: prev.coins + coinsEarned,
      puzzlesSolved: prev.puzzlesSolved + 1,
      trophies: prev.trophies.includes('jigsaw_artist')
        ? prev.trophies
        : [...prev.trophies, 'jigsaw_artist'],
      completedGames: {
        ...prev.completedGames,
        puzzle: (prev.completedGames.puzzle ?? 0) + 1,
      },
    }));
  }, []);

  const recordGameWin = useCallback((starsEarned = 2) => {
    setProgress((prev) => ({
      ...prev,
      stars: prev.stars + starsEarned,
      coins: prev.coins + starsEarned * 5,
      gamesWon: prev.gamesWon + 1,
    }));
  }, []);

  const recordGameResult = useCallback(
    (
      gameKey: string,
      score: number,
      starsEarned: number,
      coinsEarned: number,
      trophyId?: string
    ) => {
      setProgress((prev) => {
        const nextTrophies =
          trophyId && !prev.trophies.includes(trophyId)
            ? [...prev.trophies, trophyId]
            : prev.trophies;
        return {
          ...prev,
          stars: prev.stars + starsEarned,
          coins: prev.coins + coinsEarned,
          gamesWon: prev.gamesWon + 1,
          trophies: nextTrophies,
          bestScores: {
            ...prev.bestScores,
            [gameKey]: Math.max(prev.bestScores[gameKey] ?? 0, score),
          },
          completedGames: {
            ...prev.completedGames,
            [gameKey]: (prev.completedGames[gameKey] ?? 0) + 1,
          },
        };
      });
    },
    []
  );

  const completeDailyTask = useCallback(
    (taskId: string, starsEarned: number, coinsEarned: number) => {
      const today = getTodayDateString();
      setProgress((prev) => {
        const existingTasks =
          prev.dailyCompletedDate === today ? prev.dailyTasksCompleted : [];
        if (existingTasks.includes(taskId)) {
          return prev;
        }
        const nextTasks = [...existingTasks, taskId];
        const allFourCompleted = nextTasks.length === 4;
        const nextTrophies = prev.trophies.includes('daily_hero')
          ? prev.trophies
          : [...prev.trophies, 'daily_hero'];
        return {
          ...prev,
          stars: prev.stars + starsEarned + (allFourCompleted ? 5 : 0),
          coins: prev.coins + coinsEarned + (allFourCompleted ? 25 : 0),
          dailyCompletedDate: today,
          dailyTasksCompleted: nextTasks,
          dailyStreak: allFourCompleted ? prev.dailyStreak + 1 : prev.dailyStreak,
          trophies: nextTrophies,
          completedGames: {
            ...prev.completedGames,
            daily: (prev.completedGames.daily ?? 0) + 1,
          },
        };
      });
    },
    []
  );

  const setLanguage = useCallback((language: Language) => {
    setProgress((prev) => ({ ...prev, language }));
  }, []);

  const setAgeGroup = useCallback((ageGroup: AgeGroup) => {
    setProgress((prev) => ({ ...prev, ageGroup }));
  }, []);

  const setVoiceEnabled = useCallback((voiceEnabled: boolean) => {
    setProgress((prev) => ({ ...prev, voiceEnabled }));
  }, []);

  const setSfxEnabled = useCallback((sfxEnabled: boolean) => {
    setProgress((prev) => ({ ...prev, sfxEnabled }));
  }, []);

  const setSpeechRate = useCallback((speechRate: number) => {
    setProgress((prev) => ({ ...prev, speechRate }));
  }, []);

  const setTestAdsEnabled = useCallback((testAdsEnabled: boolean) => {
    setProgress((prev) => ({ ...prev, testAdsEnabled }));
  }, []);

  const setAdTestMode = useCallback((adTestMode: boolean) => {
    setProgress((prev) => ({ ...prev, adTestMode }));
  }, []);

  const saveDrawing = useCallback((drawing: SavedDrawing) => {
    setProgress((prev) => ({
      ...prev,
      stars: prev.stars + 2,
      coins: prev.coins + 10,
      savedDrawings: [drawing, ...prev.savedDrawings].slice(0, 12),
    }));
  }, []);

  const deleteDrawing = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      savedDrawings: prev.savedDrawings.filter((d) => d.id !== id),
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    progress,
    addStars,
    addCoins,
    markLearned,
    recordQuizWin,
    recordPuzzleSolve,
    recordGameWin,
    recordGameResult,
    completeDailyTask,
    setLanguage,
    setAgeGroup,
    setVoiceEnabled,
    setSfxEnabled,
    setSpeechRate,
    setTestAdsEnabled,
    setAdTestMode,
    saveDrawing,
    deleteDrawing,
    resetProgress,
  };
}
