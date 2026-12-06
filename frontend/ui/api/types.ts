import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  Position,
} from 'geojson';

export interface LngLat {
  lng: number;
  lat: number;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegistrationData extends LoginData {
  username: string;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  rank: number;
}

export interface Question {
  id: number;
  prompt: string;
  hint: string;
  fact: string;
  locationName?: string;
}

export interface CheckQuestionAnswer {
  questionId: number;
  answer: LngLat;
}

export interface QuestionAnswerFeedback {
  correctAnswer: LngLat;
  correctness: 'yes' | 'no' | 'partially';
  points: number;
  distanceKm: number;
}

export interface CountryGuessQuestion extends Question {
  mapCountries: string[];
}

export interface CountryGuessGame {
  id: string;
  continent?: Continent;
  questions: CountryGuessQuestion[];
}

export interface CountryGuessRound {
  gameId: string;
  questionId: number;
}

export interface CheckCountryGuess extends CountryGuessRound {
  answer: string;
}

export interface CountryGuessFeedback {
  isCorrect: boolean;
  // Strežnik ime razkrije šele, ko je država uganjena ali preskočena
  correctAnswer: string | null;
  finished: boolean;
}

export interface CountryGuessResult {
  hits: number;
  // Točke za lestvico: 100 na državo in bonus za hitrost
  score?: number;
  totalQuestions: number;
  elapsedMs: number;
  rounds: {
    questionId: number;
    correctAnswer: string;
    submittedAnswer: string | null;
    isCorrect: boolean;
  }[];
}

// Načini igre na zemljevidu, ki jih vodi strežnik (/api/quiz)
export type QuizMode =
  | 'capitals'
  | 'countries'
  | 'cities'
  | 'landforms'
  | 'waters'
  | 'seas'
  | 'regions'
  | 'mix'
  | 'mistakes';
export type LeaderboardMode = Exclude<QuizMode, 'mistakes'> | 'guess_country';

// Celina, na kateri se igra; Srednja Amerika in Karibi spadajo k Severni Ameriki
export type Continent = 'europe' | 'north_america' | 'south_america' | 'asia';
export type Difficulty = 'standard' | 'matura';
export type LeaderboardPeriod = 'week' | 'all';

export type QuizGameRequest =
  | { mode: QuizMode; difficulty: Difficulty; continent: Continent }
  | { challengeId: string }
  | { assignmentId: string };

export type AssignmentTopic = Exclude<QuizMode, 'mix' | 'mistakes'>;

export interface NewClassAssignment {
  title: string;
  topics: AssignmentTopic[];
  questionCount: number;
  continent: Continent;
}

export interface ClassAssignment {
  id: string;
  title: string;
  continent: Continent;
  questionCount: number;
  completed: boolean;
}

export interface ClassAssignmentResults {
  submitted: number;
  questions: { id: number; prompt: string; answered: number; correct: number; partial: number }[];
}

export interface ClassAnalytics {
  // null pomeni vse celine
  continent: Continent | null;
  rules: { inactiveDays: number; belowAveragePoints: number; minAnswersPerQuestion: number };
  summary: { students: number; activeThisWeek: number; games: number; answered: number; accuracy: number | null };
  categories: { category: string; answered: number; correct: number; partial: number; accuracy: number }[];
  hardestQuestions: {
    id: number;
    prompt: string;
    category: string;
    continent: Continent;
    answered: number;
    correct: number;
    partial: number;
    accuracy: number;
    medianDistanceKm: number | null;
  }[];
  // Zadnjih osem tednov, od najstarejšega do tekočega; week je ponedeljek (YYYY-MM-DD)
  weekly: { week: string; games: number; students: number }[];
  students: {
    userId: string;
    username: string;
    games: number;
    answered: number;
    accuracy: number | null;
    lastPlayedAt: string | null;
    weakestCategory: { category: string; accuracy: number } | null;
    inactive: boolean;
    belowAverage: boolean;
  }[];
}

export interface QuizQuestion extends Question {
  category: string;
}

export interface QuizGame {
  id: string;
  mode: QuizMode;
  continent: Continent;
  difficulty: Difficulty;
  // Sekunde za vprašanje v maturitetnem načinu, sicer null
  timeLimitSec: number | null;
  questions: QuizQuestion[];
}

export interface QuizAnswerFeedback extends QuestionAnswerFeedback {
  // Prava oblika (reka, gorstvo, morje ...), če jo vprašanje ima
  shape: GeoJsonGeometry | null;
  fact: string;
  timedOut: boolean;
  finished: boolean;
  distanceKm: number;
}

export interface QuizSummary {
  gameId: string;
  mode: QuizMode;
  continent: Continent;
  difficulty: Difficulty;
  score: number;
  correct: number;
  total: number;
  complete: boolean;
  saved: boolean;
  previousBest: number | null;
  isPersonalBest: boolean;
  weeklyRank: number | null;
  challengeId: string | null;
  assignmentId: string | null;
}

export interface LeaderboardQuery {
  mode: LeaderboardMode;
  continent: Continent;
  difficulty: Difficulty;
  period: LeaderboardPeriod;
  classId?: string | null;
}

export interface LeaderboardResult {
  entries: LeaderboardEntry[];
  // Mesto prijavljenega igralca, tudi če ni med prikazanimi
  playerRank: { rank: number; score: number } | null;
}

export interface PlayerStats {
  games: number;
  accuracy: number | null;
  streakDays: number;
  mistakesDue: number;
  // Število napak za ponavljanje po celinah, ker se ponavljanje igra za izbrano celino
  mistakesDueByContinent?: Partial<Record<Continent, number>>;
  mistakesTotal: number;
  mastered: number;
  modes: {
    mode: LeaderboardMode | 'mistakes';
    continent: Continent;
    difficulty: Difficulty;
    games: number;
    bestScore: number | null;
    averageScore: number;
    accuracy: number | null;
  }[];
  categories: { category: string; answered: number; accuracy: number | null }[];
  recent: {
    mode: LeaderboardMode | 'mistakes';
    continent: Continent;
    difficulty: Difficulty;
    score: number;
    correct: number;
    total: number;
    createdAt: string;
  }[];
}

export interface SchoolClass {
  id: string;
  name: string;
  code: string;
  isOwner: boolean;
  memberCount: number;
}

export interface Challenge {
  id: string;
  creator: string;
  mode: QuizMode;
  continent: Continent;
  difficulty: Difficulty;
  creatorScore: number;
  totalQuestions: number;
  results: { name: string; score: number; correct: number; isCreator: boolean }[];
}

export enum QuestionType {
  COUNTRIES = 'countries',
  CITIES = 'cities',
}

export type GeoJsonPosition = Position;
export type GeoJsonGeometry = Geometry;
export type GeoJsonFeature = Feature<Geometry, GeoJsonProperties>;
export type MapGeoData = FeatureCollection<Geometry, GeoJsonProperties>;
