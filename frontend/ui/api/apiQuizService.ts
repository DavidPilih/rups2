import { requestJson } from './api';
import type {
  Challenge,
  ClassAnalytics,
  ClassAssignment,
  ClassAssignmentResults,
  Continent,
  LeaderboardQuery,
  LeaderboardResult,
  LngLat,
  NewClassAssignment,
  PlayerStats,
  QuizAnswerFeedback,
  QuizGame,
  QuizGameRequest,
  QuizSummary,
  SchoolClass,
} from './types';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/+$/, '');

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// Odgovor preverimo le toliko, da napačen API ne povzroči nejasne napake globlje v igri
const expect = <T>(value: unknown, check: (data: Record<string, unknown>) => boolean, what: string): T => {
  if (!isRecord(value) || !check(value)) {
    throw new TypeError(`Invalid ${what} returned by the API`);
  }
  return value as T;
};

const post = (path: string, body: unknown = {}) =>
  requestJson(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const createQuizGame = async (request: QuizGameRequest): Promise<QuizGame> =>
  expect(await post('/quiz/games', request), (data) => typeof data.id === 'string' && Array.isArray(data.questions), 'quiz game');

export const answerQuizQuestion = async (
  gameId: string,
  questionId: number,
  answer: LngLat | null,
): Promise<QuizAnswerFeedback> =>
  expect(
    await post(`/quiz/games/${gameId}/answers`, { questionId, answer }),
    (data) => isRecord(data.correctAnswer) && typeof data.points === 'number',
    'quiz answer',
  );

export const startNextQuizQuestion = async (gameId: string): Promise<void> => {
  await post(`/quiz/games/${gameId}/next`);
};

export const finishQuizGame = async (gameId: string): Promise<QuizSummary> =>
  expect(await post(`/quiz/games/${gameId}/finish`), (data) => typeof data.score === 'number', 'quiz summary');

// Lastno mesto je v glavah odgovora, zato tukaj ne uporabimo requestJson
export const getLeaderboard = async (query: LeaderboardQuery, authorization?: string | null): Promise<LeaderboardResult> => {
  const params = new URLSearchParams({
    mode: query.mode,
    continent: query.continent,
    difficulty: query.difficulty,
    period: query.period,
  });
  if (query.classId) params.set('classId', query.classId);
  const response = await fetch(`${API_BASE_URL}/leaderboard?${params}`, {
    headers: authorization ? { Authorization: authorization } : {},
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : `Lestvica ni na voljo (${response.status})`);
  }
  if (!Array.isArray(data)) {
    throw new TypeError('Invalid leaderboard returned by the API');
  }
  const rank = response.headers.get('X-Player-Rank');
  const score = response.headers.get('X-Player-Score');
  return {
    entries: data,
    playerRank: rank && score ? { rank: Number(rank), score: Number(score) } : null,
  };
};

export const getPlayerStats = async (): Promise<PlayerStats> =>
  expect(await requestJson('/me/stats'), (data) => typeof data.games === 'number', 'stats');

export const getClasses = async (): Promise<SchoolClass[]> => {
  const data = await requestJson('/classes');
  if (!Array.isArray(data)) throw new TypeError('Invalid classes returned by the API');
  return data;
};

export const createClass = async (name: string): Promise<SchoolClass> =>
  expect(await post('/classes', { name }), (data) => typeof data.code === 'string', 'class');

export const joinClass = async (code: string): Promise<SchoolClass> =>
  expect(await post('/classes/join', { code }), (data) => typeof data.code === 'string', 'class');

export const leaveClass = async (classId: string): Promise<void> => {
  await requestJson(`/classes/${classId}/membership`, { method: 'DELETE' });
};

const assignmentsPath = (classId: string) => `/classes/${encodeURIComponent(classId)}/assignments`;

export const getClassAssignments = async (classId: string): Promise<ClassAssignment[]> => {
  const data = await requestJson(assignmentsPath(classId));
  if (!Array.isArray(data)) throw new TypeError('Invalid assignments returned by the API');
  return data;
};

export const createClassAssignment = async (classId: string, assignment: NewClassAssignment): Promise<ClassAssignment> =>
  expect(await post(assignmentsPath(classId), assignment), (data) => typeof data.id === 'string', 'assignment');

export const getAssignmentResults = async (classId: string, assignmentId: string): Promise<ClassAssignmentResults> =>
  expect(await requestJson(`${assignmentsPath(classId)}/${encodeURIComponent(assignmentId)}/results`),
    (data) => Array.isArray(data.questions) && typeof data.submitted === 'number', 'assignment results');

export const getClassAnalytics = async (classId: string, continent: Continent | null): Promise<ClassAnalytics> =>
  expect(await requestJson(`/classes/${encodeURIComponent(classId)}/analytics${continent ? `?continent=${continent}` : ''}`),
    (data) => Array.isArray(data.students) && Array.isArray(data.categories), 'class analytics');

export const createChallenge = async (gameId: string): Promise<{ id: string }> =>
  expect(await post('/challenges', { gameId }), (data) => typeof data.id === 'string', 'challenge');

export const getChallenge = async (challengeId: string): Promise<Challenge> =>
  expect(await requestJson(`/challenges/${challengeId}`), (data) => typeof data.creator === 'string', 'challenge');
