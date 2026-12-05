import { useReducer } from 'react';
import type { EuropeMapDisplay, QuestionFeedback } from '@meridiani/components';
import type {
  CountryGuessQuestion,
  Difficulty,
  LngLat,
  Question,
  QuizAnswerFeedback,
  QuizMode,
  QuizSummary,
} from '@/api/types';
import { gameText } from './gameText';

type ModeBase = { id: string; name: string; description: string; tag: string; display: EuropeMapDisplay };

export type GameMode =
  | (ModeBase & { kind: 'map'; mode: QuizMode; requiresLogin: boolean })
  | (ModeBase & { kind: 'countryGuess' });

const mapMode = (mode: QuizMode): GameMode => ({
  id: mode,
  kind: 'map',
  mode,
  requiresLogin: mode === 'mistakes',
  display: { country: true },
  ...gameText.modeTexts[mode],
});

// Vrstni red je vrstni red kartic: najprej osnove, nato oblike, na koncu izzivi in ponavljanje
export const GAME_MODES: GameMode[] = [
  mapMode('capitals'),
  mapMode('countries'),
  mapMode('cities'),
  mapMode('landforms'),
  mapMode('waters'),
  mapMode('seas'),
  mapMode('regions'),
  mapMode('mix'),
  { id: 'guess_country', kind: 'countryGuess', display: {}, ...gameText.modeTexts.guess_country },
  mapMode('mistakes'),
];

export type GamePhase = 'ready' | 'selecting' | 'started' | 'paused' | 'completed';

export type QuestionResult = {
  prompt: string;
  submittedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  quality: 'good' | 'medium' | 'bad';
  distanceKm?: number;
  mapAnswer?: Pick<QuizAnswerFeedback, 'correctAnswer' | 'shape'> & { guess: LngLat | null };
};

export type GameData = {
  phase: GamePhase;
  activeMode: GameMode | null;
  difficulty: Difficulty;
  questions: (Question | CountryGuessQuestion)[];
  points: number;
  correctAnswers: number;
  questionResults: QuestionResult[];
  answerFeedbacks: QuestionFeedback[];
  selectedAnswer: string | null;
  selectedCoordinates: LngLat | null;
  questionIndex: number;
  loadingModeId: string | null;
  error: string | null;
  elapsedMs: number;
  countryGuessGameId: string | null;
  countryGuessScore: number | null;
  quizGameId: string | null;
  timeLimitSec: number | null;
  // Začetek trenutnega vprašanja za odštevalnik (Date.now())
  questionStartedAt: number | null;
  summary: QuizSummary | null;
};

export type GameAction =
  | { type: 'reset'; phase: GamePhase }
  | { type: 'phase'; phase: GamePhase }
  | { type: 'error'; message: string | null }
  | { type: 'loading'; modeId: string | null }
  | { type: 'difficulty'; difficulty: Difficulty }
  | {
      type: 'modeLoaded';
      mode: GameMode;
      questions: GameData['questions'];
      countryGuessGameId?: string;
      quizGameId?: string;
      timeLimitSec?: number | null;
      difficulty?: Difficulty;
    }
  | { type: 'selectAnswer'; coordinates: LngLat; answer: string }
  | { type: 'submitAnswer'; result: QuestionResult; feedback: QuestionFeedback }
  | { type: 'wrongGuess'; answer: string }
  | { type: 'tick'; milliseconds: number }
  | {
      type: 'countryGuessFinished';
      hits: number;
      score: number | null;
      elapsedMs: number;
      questionResults: QuestionResult[];
    }
  | { type: 'quizFinished'; summary: QuizSummary }
  | { type: 'nextQuestion' };

export const initialGameData = (phase: GamePhase = 'ready', difficulty: Difficulty = 'standard'): GameData => ({
  phase,
  activeMode: null,
  difficulty,
  questions: [],
  points: 0,
  correctAnswers: 0,
  questionResults: [],
  answerFeedbacks: [],
  selectedAnswer: null,
  selectedCoordinates: null,
  questionIndex: 0,
  loadingModeId: null,
  error: null,
  elapsedMs: 0,
  countryGuessGameId: null,
  countryGuessScore: null,
  quizGameId: null,
  timeLimitSec: null,
  questionStartedAt: null,
  summary: null,
});

export const gameReducer = (state: GameData, action: GameAction): GameData => {
  switch (action.type) {
    case 'reset':
      // Izbrana težavnost ostane, ker jo igralec običajno obdrži za več iger
      return initialGameData(action.phase, state.difficulty);
    case 'phase':
      return { ...state, phase: action.phase };
    case 'error':
      return { ...state, error: action.message };
    case 'loading':
      return { ...state, loadingModeId: action.modeId };
    case 'difficulty':
      return { ...state, difficulty: action.difficulty };
    case 'modeLoaded':
      return {
        ...state,
        phase: 'started',
        activeMode: action.mode,
        questions: action.questions,
        countryGuessGameId: action.countryGuessGameId ?? null,
        quizGameId: action.quizGameId ?? null,
        timeLimitSec: action.timeLimitSec ?? null,
        difficulty: action.difficulty ?? state.difficulty,
        questionStartedAt: Date.now(),
      };
    case 'selectAnswer':
      return { ...state, selectedCoordinates: action.coordinates, selectedAnswer: action.answer };
    case 'submitAnswer':
      return {
        ...state,
        questionResults: [...state.questionResults, action.result],
        answerFeedbacks: [...state.answerFeedbacks, action.feedback],
        points: state.points + action.result.pointsEarned,
        correctAnswers: state.correctAnswers + Number(action.result.isCorrect),
        questionStartedAt: null,
      };
    case 'wrongGuess':
      return { ...state, selectedAnswer: action.answer };
    case 'tick':
      return { ...state, elapsedMs: state.elapsedMs + action.milliseconds };
    case 'countryGuessFinished':
      return {
        ...state,
        phase: 'completed',
        points: action.hits,
        correctAnswers: action.hits,
        countryGuessScore: action.score,
        elapsedMs: action.elapsedMs,
        questionResults: action.questionResults,
      };
    case 'quizFinished':
      return {
        ...state,
        phase: 'completed',
        summary: action.summary,
        points: action.summary.score,
        correctAnswers: action.summary.correct,
      };
    case 'nextQuestion':
      return {
        ...state,
        questionIndex: state.questionIndex + 1,
        selectedAnswer: null,
        selectedCoordinates: null,
        questionStartedAt: Date.now(),
      };
  }
};

export function useGame() {
  return useReducer(gameReducer, initialGameData());
}
