export type Language = 'en' | 'hi';

export type AgeGroup = '2-4' | '5-7' | '8-10';

export type ModuleId =
  | 'home'
  | 'abc'
  | 'hindi'
  | 'numbers'
  | 'math'
  | 'tables'
  | 'brain'
  | 'daily'
  | 'fruits'
  | 'animals'
  | 'colors'
  | 'spelling'
  | 'memory'
  | 'puzzle'
  | 'drawing'
  | 'quiz';

export interface SavedDrawing {
  id: string;
  title: string;
  dataUrl: string;
  createdAt: number;
}

export interface LearningProgress {
  stars: number;
  coins: number;
  learnedIds: string[];
  quizzesCompleted: number;
  puzzlesSolved: number;
  gamesWon: number;
  trophies: string[];
  bestScores: Record<string, number>;
  completedGames: Record<string, number>;
  dailyCompletedDate: string;
  dailyTasksCompleted: string[];
  dailyStreak: number;
  language: Language;
  ageGroup: AgeGroup;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
  testAdsEnabled: boolean;
  adTestMode: boolean;
  savedDrawings: SavedDrawing[];
}
