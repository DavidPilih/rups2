import * as api from '../api/apiQuizService';
import { getAuthorization } from '../api/api';
import { checkMockQuestionAnswer, getMockLeaderboard, getMockQuestionsForType } from '../api/mockQuestions';
import {
  QuestionType,
  type LeaderboardQuery,
  type LeaderboardResult,
  type LngLat,
  type QuizAnswerFeedback,
  type QuizGame,
  type QuizGameRequest,
  type QuizMode,
  type QuizSummary,
} from '../api/types';

const useMock = process.env.NEXT_PUBLIC_USE_MOCK_QUESTIONS === 'true';
const OFFLINE_ERROR = 'Ta možnost potrebuje strežnik. Nastavi NEXT_PUBLIC_USE_MOCK_QUESTIONS=false.';
const OFFLINE_CONTINENT_ERROR = 'Ta celina potrebuje strežnik. Nastavi NEXT_PUBLIC_USE_MOCK_QUESTIONS=false.';

// Brez strežnika delujeta samo prvotna načina z vzorčnimi vprašanji
const mockGames = new Map<string, { game: QuizGame; score: number; correct: number; answered: number }>();
const MOCK_TYPES: Partial<Record<QuizMode, QuestionType>> = {
  capitals: QuestionType.CITIES,
  countries: QuestionType.COUNTRIES,
};

const mock = {
  createQuizGame: async (request: QuizGameRequest) => {
    const type = 'mode' in request ? MOCK_TYPES[request.mode] : undefined;
    if (!('mode' in request) || !type) throw new Error(OFFLINE_ERROR);
    // Vzorčna vprašanja so samo za Evropo
    if (request.continent !== 'europe') throw new Error(OFFLINE_CONTINENT_ERROR);
    const questions = (await getMockQuestionsForType(type)).map((question) => ({ ...question, category: type }));
    const game: QuizGame = {
      id: crypto.randomUUID(),
      mode: request.mode,
      continent: request.continent,
      difficulty: request.difficulty,
      timeLimitSec: request.difficulty === 'matura' ? 25 : null,
      questions,
    };
    mockGames.set(game.id, { game, score: 0, correct: 0, answered: 0 });
    return game;
  },
  answerQuizQuestion: async (gameId: string, questionId: number, answer: LngLat | null): Promise<QuizAnswerFeedback> => {
    const state = mockGames.get(gameId)!;
    const question = state.game.questions.find(({ id }) => id === questionId)!;
    const result = await checkMockQuestionAnswer({ questionId, answer: answer ?? { lng: 0, lat: 0 } });
    const points = answer ? result.points : 0;
    state.answered += 1;
    state.score += points;
    state.correct += Number(answer !== null && result.correctness === 'yes');
    return {
      ...result,
      points,
      correctness: answer ? result.correctness : 'no',
      shape: null,
      fact: question.fact,
      timedOut: answer === null,
      finished: state.answered >= state.game.questions.length,
    };
  },
  startNextQuizQuestion: async () => undefined,
  finishQuizGame: async (gameId: string): Promise<QuizSummary> => {
    const { game, score, correct } = mockGames.get(gameId)!;
    return {
      gameId,
      mode: game.mode,
      continent: game.continent,
      difficulty: game.difficulty,
      score,
      correct,
      total: game.questions.length,
      complete: true,
      saved: false,
      previousBest: null,
      isPersonalBest: false,
      weeklyRank: null,
      challengeId: null,
      assignmentId: null,
    };
  },
  getLeaderboard: async (query: LeaderboardQuery): Promise<LeaderboardResult> => ({
    entries: query.continent !== 'europe' ? [] : query.mode === 'capitals' ? await getMockLeaderboard(1) : query.mode === 'countries' ? await getMockLeaderboard(2) : [],
    playerRank: null,
  }),
};

export const createQuizGame = useMock ? mock.createQuizGame : api.createQuizGame;
export const answerQuizQuestion = useMock ? mock.answerQuizQuestion : api.answerQuizQuestion;
export const startNextQuizQuestion = useMock ? mock.startNextQuizQuestion : api.startNextQuizQuestion;
export const finishQuizGame = useMock ? mock.finishQuizGame : api.finishQuizGame;
export const getLeaderboard = useMock
  ? mock.getLeaderboard
  : (query: LeaderboardQuery) => api.getLeaderboard(query, getAuthorization());

const offline = async (): Promise<never> => {
  throw new Error(OFFLINE_ERROR);
};

export const getPlayerStats = useMock ? offline : api.getPlayerStats;
export const getClasses = useMock ? offline : api.getClasses;
export const createClass = useMock ? offline : api.createClass;
export const joinClass = useMock ? offline : api.joinClass;
export const leaveClass = useMock ? offline : api.leaveClass;
export const getClassAssignments = useMock ? offline : api.getClassAssignments;
export const createClassAssignment = useMock ? offline : api.createClassAssignment;
export const getAssignmentResults = useMock ? offline : api.getAssignmentResults;
export const getClassAnalytics = useMock ? offline : api.getClassAnalytics;
export const createChallenge = useMock ? offline : api.createChallenge;
export const getChallenge = useMock ? offline : api.getChallenge;
