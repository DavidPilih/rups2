'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { EuropeMapClickEvent, EuropeMapRefHandle, EuropeMapReviewAnswer, QuestionFeedback } from '@meridiani/components';
import {
  CardsModal,
  CountryGuessPanel,
  EuropeMap,
  FloatingPanel,
  GameButton,
  GameplayInstructions,
  LoadingSpinner,
  Overlay,
  PlayerScore,
  QuestionPanel,
  ResultSummary,
} from '@meridiani/components';
import type { ResultSummaryContent } from '@meridiani/components';
import type { Challenge, ClassAssignment, Continent, LeaderboardMode, PlayerStats, QuizGame, SchoolClass } from '@/api/types';
import { getBundledMapGeoData } from '@/api/apiGeoService';
import {
  checkCountryGuess,
  createCountryGuessGame,
  finishCountryGuessGame,
  pauseCountryGuessGame,
  resumeCountryGuessGame,
  skipCountry,
} from '@/service/countryGuessService';
import { getMapGeoData } from '@/service/geoService';
import {
  answerQuizQuestion,
  createChallenge,
  createQuizGame,
  finishQuizGame,
  getChallenge,
  getClasses,
  getPlayerStats,
  startNextQuizQuestion,
} from '@/service/quizService';
import { CONTINENT_VIEWS, storeContinent } from './continents';
import { continentName, formatDistance, formatPlaceName, formatTime, gameText } from './gameText';
import { GAME_MODES, type GameMode, type GamePhase, type QuestionResult, useGame } from './useGame';
import { useAuth } from './useAuth';
import { useTheme } from './useTheme';
import { useMediaQuery } from './useMediaQuery';
import AccountControls from './AccountControls';
import AuthDialog from './AuthDialog';
import { ChallengeDialog, ChallengeResults, challengeUrl, clearChallengeFromUrl, readChallengeId } from './Challenge';
import LeaderboardPanel from './LeaderboardPanel';
import { GameOptions, ModeCards } from './ModePicker';
import PointsAward from './PointsAward';
import ProfileDialog from './ProfileDialog';
import QuestionTimer from './QuestionTimer';
import ThemeToggle from './ThemeToggle';
import styles from './page.module.css';
import ui from './ui.module.css';

import { LngLat as MapLngLat, Marker, setWorkerUrl } from 'maplibre-gl';
setWorkerUrl('maplibre-gl-worker.mjs');

const RESULT_SUMMARY_CONTENT: ResultSummaryContent = {
  ...gameText.results,
  correctAnswerLabel: (answer) => gameText.results.correctAnswerLabel(String(answer)),
};
const COUNTRY_GUESS_SUMMARY_CONTENT: ResultSummaryContent = {
  ...RESULT_SUMMARY_CONTENT,
  ...gameText.countryGuess.results,
};

const maxPointsPerQuestion = 1000;
const pointsPerCountryHit = 1;
const STOPWATCH_INTERVAL_MS = 100;
const DEFAULT_DISPLAY = { country: true };

const quizLoaded = (mode: GameMode, game: QuizGame) => ({
  type: 'modeLoaded' as const,
  mode,
  questions: game.questions,
  quizGameId: game.id,
  timeLimitSec: game.timeLimitSec,
  difficulty: game.difficulty,
  continent: game.continent,
});

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : gameText.errors.unknown);

const toLeaderboardMode = (mode: GameMode | null): LeaderboardMode | null =>
  !mode ? null : mode.kind === 'countryGuess' ? 'guess_country' : mode.mode === 'mistakes' ? null : mode.mode;

function Game() {
  const [game, dispatch] = useGame();
  const auth = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  // Na telefonu bi lestvica prekrila rezultat igre, mesto na lestvici je že v povzetku
  const isNarrow = useMediaQuery('(max-width: 600px)');
  const currentPlayer = auth.user?.username ?? gameText.playerName;
  const mapRef = useRef<EuropeMapRefHandle>(null);
  const gameStateRef = useRef(game.phase);
  const selectedMarker = useRef<Marker | null>(null);
  const checkingAnswer = useRef(false);
  const modeRequestId = useRef(0);
  const answerRequestId = useRef(0);
  const [geojson, setGeojson] = useState(getBundledMapGeoData);
  const [mapDataVersion, setMapDataVersion] = useState(0);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loadedClasses, setClasses] = useState<SchoolClass[]>([]);
  const [loadedMistakes, setMistakes] = useState<Pick<PlayerStats, 'mistakesDue' | 'mistakesDueByContinent'> | null>(null);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [challengeNotice, setChallengeNotice] = useState<string | null>(null);
  const [isCreatingChallenge, setIsCreatingChallenge] = useState(false);
  const [leaderboardMode, setLeaderboardMode] = useState<LeaderboardMode>('capitals');
  const [leaderboardRefresh, setLeaderboardRefresh] = useState(0);
  const [mapError, setMapError] = useState<string | null>(null);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const gameState = game.phase;
  const display = game.activeMode?.display ?? DEFAULT_DISPLAY;
  const currentQuestion = game.questions[game.questionIndex];
  const isAnswerSubmitted = game.questionResults[game.questionIndex] !== undefined;
  const feedback = game.answerFeedbacks[game.questionIndex];
  const isQuizComplete = game.phase === 'completed';
  const mapAnswers = useMemo(() => game.questionResults.flatMap((result, index): EuropeMapReviewAnswer[] =>
    result.mapAnswer ? [{ ...result.mapAnswer, number: index + 1, name: result.correctAnswer }] : [],
  ), [game.questionResults]);
  const hasMapReview = isQuizComplete && mapAnswers.length > 0;
  const reviewedAnswer = reviewIndex === null ? undefined : game.questionResults[reviewIndex];
  const visibleAnswers = useMemo(() => reviewIndex === null ? mapAnswers
    : mapAnswers.filter(({ number }) => number === reviewIndex + 1), [mapAnswers, reviewIndex]);
  const isPaused = game.phase === 'paused';
  const isModalOpen = game.phase === 'selecting' || isPaused;
  const isCountryGuess = game.activeMode?.kind === 'countryGuess';
  const isCountryGuessRunning = isCountryGuess && game.phase === 'started';
  const highlightedCountries =
    (isCountryGuessRunning || (isCountryGuess && isPaused)) && currentQuestion && 'mapCountries' in currentQuestion
      ? currentQuestion.mapCountries
      : null;
  const lastResult = game.questionResults[game.questionResults.length - 1];
  const notices = [mapError, leaderboardError, game.error, challengeNotice].filter(
    (notice): notice is string => notice !== null,
  );
  const showTimer =
    game.phase === 'started' &&
    !isCountryGuess &&
    !isAnswerSubmitted &&
    game.timeLimitSec !== null &&
    game.questionStartedAt !== null;

  useEffect(() => {
    gameStateRef.current = game.phase;
  }, [game.phase]);

  // Razredi in število napak za ponavljanje se naložijo po prijavi in po vsaki igri
  const userId = auth.user?.id ?? null;
  // Po odjavi podatkov prejšnjega igralca ne prikazujemo
  const classes = userId ? loadedClasses : [];
  // Ponavljanje napak se igra za izbrano celino
  const mistakesDue = userId && loadedMistakes
    ? (loadedMistakes.mistakesDueByContinent?.[game.continent] ?? loadedMistakes.mistakesDue)
    : null;
  useEffect(() => {
    if (!userId) return;
    getClasses().then(setClasses).catch(() => setClasses([]));
  }, [userId]);

  useEffect(() => {
    if (!userId || (game.phase !== 'ready' && game.phase !== 'selecting')) return;
    getPlayerStats()
      .then(({ mistakesDue: due, mistakesDueByContinent }) => setMistakes({ mistakesDue: due, mistakesDueByContinent }))
      .catch(() => setMistakes(null));
  }, [userId, game.phase]);

  // Povezava z ?izziv=... odpre izziv prijatelja
  useEffect(() => {
    const challengeId = readChallengeId();
    if (!challengeId) return;
    getChallenge(challengeId)
      .then(setChallenge)
      .catch((error: unknown) => {
        clearChallengeFromUrl();
        dispatch({ type: 'error', message: gameText.errors.challenge(errorMessage(error)) });
      });
  }, [dispatch]);

  const clearMap = () => {
    selectedMarker.current = null;
    mapRef.current?.clear();
  };

  const drawMapAnswer = ({ guess, correctAnswer, shape }: NonNullable<QuestionResult['mapAnswer']>) => {
    const map = mapRef.current;
    const location = new MapLngLat(correctAnswer.lng, correctAnswer.lat);
    if (guess && !shape) map?.addDottedLine(new MapLngLat(guess.lng, guess.lat), location);
    if (shape) {
      map?.showAnswerShape(shape);
    } else {
      map?.showAnswerLocation(location);
      map?.addAnswerMarker(location);
    }
    return location;
  };

  const reviewAnswer = (index: number) => {
    setReviewIndex(index);
    document.getElementById('quiz-review-map')?.focus();
  };

  const resetGame = (phase: GamePhase) => {
    setReviewIndex(null);
    modeRequestId.current += 1;
    answerRequestId.current += 1;
    checkingAnswer.current = false;
    clearMap();
    setChallengeNotice(null);
    dispatch({ type: 'reset', phase });
  };

  const start = () => {
    dispatch({ type: 'error', message: null });
    dispatch({ type: 'phase', phase: 'selecting' });
  };

  const back = () => resetGame('ready');
  const stop = () => {
    if (isCountryGuess) {
      void finishCountryGuess();
      return;
    }
    // Nedokončana igra se zaključi brez rezultata na lestvici
    if (game.quizGameId) {
      void finishQuizGame(game.quizGameId).catch(() => undefined);
    }
    resetGame('ready');
  };
  const newGame = () => resetGame('selecting');
  const pause = async () => {
    dispatch({ type: 'phase', phase: 'paused' });
    if (!game.countryGuessGameId) return;
    try {
      await pauseCountryGuessGame(game.countryGuessGameId);
    } catch (error) {
      dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
    }
  };
  const resume = async () => {
    try {
      if (game.countryGuessGameId) {
        await resumeCountryGuessGame(game.countryGuessGameId);
      }
      dispatch({ type: 'error', message: null });
      dispatch({ type: 'phase', phase: 'started' });
    } catch (error) {
      dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
    }
  };

  const loadMode = async (mode: GameMode, request: () => Promise<Parameters<typeof dispatch>[0] | null>) => {
    resetGame('selecting');
    const requestId = ++modeRequestId.current;
    dispatch({ type: 'loading', modeId: mode.id });
    try {
      const action = await request();
      if (requestId !== modeRequestId.current || !action) return;
      dispatch(action);
    } catch (error) {
      if (requestId === modeRequestId.current) {
        dispatch({ type: 'error', message: gameText.errors.loadQuestions(errorMessage(error)) });
      }
    } finally {
      if (requestId === modeRequestId.current) {
        dispatch({ type: 'loading', modeId: null });
      }
    }
  };

  const changeContinent = (continent: Continent) => {
    storeContinent(continent);
    dispatch({ type: 'continent', continent });
  };

  // continent je podan, kadar je bila celina izbrana v istem koraku (npr. ponavljanje iz profila)
  const selectMode = (mode: GameMode, continent: Continent = game.continent) => {
    if (mode.kind === 'map' && mode.requiresLogin && !auth.user) {
      setIsAuthOpen(true);
      return;
    }
    void loadMode(mode, async () => {
      if (mode.kind === 'countryGuess') {
        const created = await createCountryGuessGame(continent);
        return {
          type: 'modeLoaded',
          mode,
          questions: created.questions,
          countryGuessGameId: created.id,
          continent: created.continent ?? continent,
        };
      }
      const created = await createQuizGame({ mode: mode.mode, difficulty: game.difficulty, continent });
      if (created.questions.length === 0) {
        dispatch({ type: 'error', message: gameText.errors.noQuestions });
        return null;
      }
      return quizLoaded(mode, created);
    });
  };

  const acceptChallenge = (accepted: Challenge) => {
    clearChallengeFromUrl();
    setChallenge(null);
    const mode = GAME_MODES.find((candidate) => candidate.kind === 'map' && candidate.mode === accepted.mode);
    if (!mode) return;
    dispatch({ type: 'phase', phase: 'selecting' });
    void loadMode(mode, async () => {
      const created = await createQuizGame({ challengeId: accepted.id });
      return quizLoaded(mode, created);
    });
  };

  const playAssignment = async (assignment: ClassAssignment) => {
    const mode = GAME_MODES.find((candidate) => candidate.kind === 'map' && candidate.mode === 'mix');
    if (!mode) return;
    const requestId = ++modeRequestId.current;
    const created = await createQuizGame({ assignmentId: assignment.id });
    if (requestId !== modeRequestId.current) return;
    resetGame('selecting');
    setIsProfileOpen(false);
    dispatch(quizLoaded({ ...mode, name: assignment.title }, created));
  };

  const selectMapLocation = (data: EuropeMapClickEvent) => {
    if (game.phase !== 'started' || isCountryGuess || isAnswerSubmitted || checkingAnswer.current) {
      return;
    }
    const coordinates = { lng: data.lngLat.lng, lat: data.lngLat.lat };
    const answer = formatPlaceName(data.city, data.country, coordinates);
    if (selectedMarker.current) {
      mapRef.current?.remove(selectedMarker.current);
    }
    selectedMarker.current = mapRef.current?.addMarker(data.lngLat) ?? null;
    dispatch({ type: 'selectAnswer', coordinates, answer });
  };

  // answer === null: čas je potekel
  const submitAnswer = async (answer: string | null) => {
    const gameId = game.quizGameId;
    const coordinates = answer === null ? null : game.selectedCoordinates;
    if (
      game.phase !== 'started' ||
      !gameId ||
      !currentQuestion ||
      (answer !== null && !coordinates) ||
      isAnswerSubmitted ||
      checkingAnswer.current
    ) {
      return;
    }

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      const result = await answerQuizQuestion(gameId, currentQuestion.id, coordinates);
      if (requestId !== answerRequestId.current) return;

      const mapAnswer = {
        guess: result.timedOut ? null : coordinates,
        correctAnswer: result.correctAnswer,
        shape: result.shape,
      };
      if (result.timedOut && selectedMarker.current) {
        mapRef.current?.remove(selectedMarker.current);
        selectedMarker.current = null;
      }
      const correctLocation = drawMapAnswer(mapAnswer);
      const locationName = currentQuestion.locationName ?? currentQuestion.prompt.replace(/^Poišči\s+/i, '').trim();
      const tier = result.correctness === 'yes' ? 'good' : result.correctness === 'partially' ? 'medium' : 'far';
      mapRef.current?.addAnswerPopup(
        correctLocation,
        locationName,
        result.fact,
        result.timedOut ? gameText.results.timedOut : formatDistance(result.distanceKm),
        tier,
      );

      const answerFeedback: QuestionFeedback =
        result.correctness === 'yes' ? 'correct' : result.correctness === 'partially' ? 'close' : 'incorrect';

      const questionResult: QuestionResult = {
        prompt: currentQuestion.prompt,
        submittedAnswer: result.timedOut ? gameText.results.timedOut : (answer ?? ''),
        correctAnswer: locationName,
        isCorrect: result.correctness === 'yes',
        pointsEarned: result.points,
        quality: result.correctness === 'yes' ? 'good' : result.correctness === 'partially' ? 'medium' : 'bad',
        distanceKm: result.timedOut ? undefined : result.distanceKm,
        mapAnswer,
      };
      dispatch({ type: 'submitAnswer', feedback: answerFeedback, result: questionResult });
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({ type: 'error', message: gameText.errors.checkAnswer(errorMessage(error)) });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  const expireQuestion = () => void submitAnswer(null);

  const nextQuestion = async () => {
    if (!isAnswerSubmitted || checkingAnswer.current || !game.quizGameId) return;
    if (game.questionIndex === game.questions.length - 1) {
      checkingAnswer.current = true;
      const requestId = ++answerRequestId.current;
      try {
        const summary = await finishQuizGame(game.quizGameId);
        if (requestId !== answerRequestId.current) return;
        clearMap();
        dispatch({ type: 'quizFinished', summary });
        const finishedMode = summary.assignmentId ? null : toLeaderboardMode(game.activeMode);
        if (finishedMode) {
          setLeaderboardMode(finishedMode);
          setLeaderboardRefresh((value) => value + 1);
        }
      } catch (error) {
        if (requestId === answerRequestId.current) {
          dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
        }
      } finally {
        if (requestId === answerRequestId.current) checkingAnswer.current = false;
      }
      return;
    }
    clearMap();
    dispatch({ type: 'nextQuestion' });
    // Časovna omejitev na strežniku začne teči, ko igralec vidi novo vprašanje
    void startNextQuizQuestion(game.quizGameId).catch(() => undefined);
  };

  const showCountryGuessResult = async (gameId: string, requestId: number) => {
    const result = await finishCountryGuessGame(gameId);
    if (requestId !== answerRequestId.current) return;
    dispatch({
      type: 'countryGuessFinished',
      hits: result.hits,
      score: result.score ?? null,
      elapsedMs: result.elapsedMs,
      questionResults: result.rounds.map((round) => ({
        prompt: gameText.countryGuess.prompt,
        submittedAnswer: round.submittedAnswer
          ? gameText.countryGuess.submittedAnswer(round.submittedAnswer)
          : gameText.countryGuess.skippedAnswer,
        correctAnswer: round.correctAnswer,
        isCorrect: round.isCorrect,
        pointsEarned: round.isCorrect ? pointsPerCountryHit : 0,
        quality: round.isCorrect ? 'good' : 'bad',
      })),
    });
    setLeaderboardMode('guess_country');
    setLeaderboardRefresh((value) => value + 1);
  };

  // Brez odgovora je to preskok države
  const answerCountryGuess = async (answer?: string) => {
    const gameId = game.countryGuessGameId;
    if (!isCountryGuessRunning || !gameId || !currentQuestion || checkingAnswer.current) return;

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      const round = { gameId, questionId: currentQuestion.id };
      const result = answer ? await checkCountryGuess({ ...round, answer }) : await skipCountry(round);
      if (requestId !== answerRequestId.current) return;

      // Napačen poskus ne konča vprašanja; igralec lahko poskuša znova ali gre naprej
      if (answer && !result.isCorrect) {
        dispatch({ type: 'wrongGuess', answer });
        return;
      }

      dispatch({
        type: 'submitAnswer',
        feedback: result.isCorrect ? 'correct' : 'incorrect',
        result: {
          prompt: currentQuestion.prompt,
          submittedAnswer: answer ?? '',
          correctAnswer: result.correctAnswer ?? '',
          isCorrect: result.isCorrect,
          pointsEarned: result.isCorrect ? pointsPerCountryHit : 0,
          quality: result.isCorrect ? 'good' : 'bad',
        },
      });
      if (result.finished) {
        await showCountryGuessResult(gameId, requestId);
      } else {
        dispatch({ type: 'nextQuestion' });
      }
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({ type: 'error', message: gameText.errors.checkAnswer(errorMessage(error)) });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  const finishCountryGuess = async () => {
    const gameId = game.countryGuessGameId;
    if (!gameId || checkingAnswer.current) return;

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      await showCountryGuessResult(gameId, requestId);
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  const shareChallenge = async () => {
    const gameId = game.summary?.gameId;
    if (!gameId || isCreatingChallenge) return;
    setIsCreatingChallenge(true);
    try {
      const { id } = await createChallenge(gameId);
      const url = challengeUrl(id);
      // Na telefonu odpre sistemsko deljenje, drugje kopira povezavo
      if (navigator.share) {
        await navigator.share({ title: gameText.metadata.title, url }).catch(() => undefined);
        setChallengeNotice(gameText.results.challengeLink(url));
      } else {
        await navigator.clipboard.writeText(url).catch(() => undefined);
        setChallengeNotice(`${gameText.results.challengeCopied} ${url}`);
      }
    } catch (error) {
      setChallengeNotice(gameText.errors.challenge(errorMessage(error)));
    } finally {
      setIsCreatingChallenge(false);
    }
  };

  const reviewMistakes = (continent: Continent) => {
    setIsProfileOpen(false);
    const mistakesMode = GAME_MODES.find((mode) => mode.kind === 'map' && mode.mode === 'mistakes');
    if (mistakesMode) {
      changeContinent(continent);
      dispatch({ type: 'phase', phase: 'selecting' });
      selectMode(mistakesMode, continent);
    }
  };

  useEffect(() => {
    if (!isCountryGuessRunning) return;
    let lastTick = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      dispatch({ type: 'tick', milliseconds: now - lastTick });
      lastTick = now;
    }, STOPWATCH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [isCountryGuessRunning, dispatch]);

  useEffect(() => {
    mapRef.current?.highlightCountries(highlightedCountries);
  }, [highlightedCountries]);

  useEffect(() => {
    const controller = new AbortController();
    void getMapGeoData(controller.signal)
      .then((mapData) => {
        if (gameStateRef.current !== 'ready') {
          return;
        }
        setIsMapLoaded(false);
        setGeojson(mapData);
        setMapDataVersion((version) => version + 1);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMapError(gameText.errors.mapApiFallback(errorMessage(error)));
        }
      });

    return () => controller.abort();
  }, []);

  const summary = game.summary;
  const missedCount = game.questionResults.filter(({ quality }) => quality !== 'good').length;
  const quizExtra = summary && (
    <div className={ui.resultExtra}>
      <div className={ui.resultBadges}>
        <span className={ui.badge}>{continentName(summary.continent)}</span>
        {game.difficulty === 'matura' && <span className={ui.badge}>Matura</span>}
        {summary.isPersonalBest && <span className={`${ui.badge} ${ui.badgeSuccess}`}>{gameText.results.personalBest}</span>}
        {!summary.isPersonalBest && summary.previousBest !== null && (
          <span className={ui.badge}>{gameText.results.previousBest(summary.previousBest)}</span>
        )}
        {summary.weeklyRank !== null && <span className={ui.badge}>{gameText.results.weeklyRank(summary.weeklyRank)}</span>}
      </div>
      {summary.assignmentId && <p className={ui.muted}>Razredna naloga je oddana.</p>}
      {!auth.user && <p className={ui.muted}>{gameText.results.notSaved}</p>}
      {auth.user && missedCount > 0 && <p className={ui.muted}>{gameText.results.mistakesHint(missedCount)}</p>}
      {summary.challengeId && (
        <ChallengeResults challengeId={summary.challengeId} playerName={currentPlayer} playerScore={summary.score} />
      )}
    </div>
  );
  const quizActions = summary?.saved && !summary.assignmentId && summary.mode !== 'mistakes' && (
    <button type="button" className={ui.secondaryButton} onClick={() => void shareChallenge()} disabled={isCreatingChallenge}>
      {isCreatingChallenge ? gameText.results.challengeCreating : gameText.results.challengeAction}
    </button>
  );
  const countryGuessExtra = isCountryGuess && game.countryGuessScore !== null && (
    <div className={ui.resultExtra}>
      <p className={ui.muted}>{gameText.countryGuess.score(game.countryGuessScore)}</p>
      {!auth.user && <p className={ui.muted}>{gameText.results.notSaved}</p>}
    </div>
  );

  const resultSummary = (
    <ResultSummary
      points={game.points}
      correctAnswers={game.correctAnswers}
      totalQuestions={game.questions.length}
      maxPointsPerQuestion={isCountryGuess ? pointsPerCountryHit : maxPointsPerQuestion}
      questionResults={game.questionResults}
      onReplay={newGame}
      expanded={hasMapReview}
      renderAnswerAction={(index) => game.questionResults[index].mapAnswer && (
        <button type="button" className={styles.account} onClick={() => reviewAnswer(index)}>
          Pokaži na zemljevidu
        </button>
      )}
      content={isCountryGuess ? COUNTRY_GUESS_SUMMARY_CONTENT : RESULT_SUMMARY_CONTENT}
      distanceLabels={gameText.results.distanceLabels}
      stat={isCountryGuess ? { label: gameText.countryGuess.timeLabel, value: formatTime(game.elapsedMs) } : undefined}
      extra={isCountryGuess ? countryGuessExtra : quizExtra}
      actions={isCountryGuess ? undefined : quizActions}
    />
  );
  const leaderboard = (
    <LeaderboardPanel
      currentPlayerName={currentPlayer}
      isLoggedIn={Boolean(auth.user)}
      classes={classes}
      mode={leaderboardMode}
      continent={game.continent}
      difficulty={game.difficulty}
      onModeChange={setLeaderboardMode}
      refreshKey={leaderboardRefresh}
      onError={setLeaderboardError}
    />
  );

  return (
    <main className={hasMapReview ? `${styles.shell} ${styles.resultsPage}` : styles.shell}>
      <div className={styles.map} id={hasMapReview ? 'quiz-review-map' : undefined} tabIndex={hasMapReview ? -1 : undefined}>
        <EuropeMap
          key={`${mapDataVersion}-${theme}`}
          ref={mapRef}
          geojson={geojson}
          view={CONTINENT_VIEWS[game.continent]}
          display={display}
          theme={theme}
          style={{ width: '100%', height: '100%' }}
          reviewAnswers={hasMapReview ? visibleAnswers : undefined}
          onClick={selectMapLocation}
          onLoaded={() => setIsMapLoaded(true)}
        />
        {hasMapReview && (
          <>
            <div className={styles.mapReview}>
              <strong>{reviewedAnswer?.prompt ?? 'Pregled na zemljevidu'}</strong>
              <div className={styles.mapLegend}>
                <span>Tvoj klik</span>
                <span>Pravilna lokacija</span>
              </div>
              {reviewedAnswer && (
                <button type="button" className={styles.account} onClick={() => setReviewIndex(null)}>
                  Prikaži vse odgovore
                </button>
              )}
            </div>
            <a className={`${styles.account} ${styles.resultsLink}`} href="#quiz-results">
              Rezultat in odgovori <span aria-hidden="true">↓</span>
            </a>
          </>
        )}
      </div>
      {gameState !== 'started' && !hasMapReview && (
        <Overlay blur className={styles.mapBlurOverlay}>
          {gameState === 'ready' && !isHelpOpen && (
            <div className={styles.startButton}>
              <GameButton
                type="start"
                disabled={!isMapLoaded}
                onClick={() => {
                  setIsHelpOpen(false);
                  start();
                }}
              />
              {!isMapLoaded && (
                <LoadingSpinner className={styles.startSpinner} role="status" aria-label={gameText.map.loadingState} />
              )}
            </div>
          )}
          {isQuizComplete && resultSummary}
        </Overlay>
      )}
      {hasMapReview && (
        <div className={styles.resultDetails} id="quiz-results" tabIndex={-1}>
          {resultSummary}
          {!isNarrow && !summary?.assignmentId && <div className={styles.resultLeaderboard}>{leaderboard}</div>}
        </div>
      )}
      <GameplayInstructions
        isOpen={gameState === 'ready' && isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        backLabel={gameText.instructions.backLabel}
        eyebrow={gameText.instructions.eyebrow}
        title={gameText.instructions.title}
        description={gameText.instructions.description}
        steps={[...gameText.instructions.steps]}
      />
      {notices.length > 0 && (
        <div className={styles.notices} role="status">
          {notices.map((notice) => (
            <p key={notice}>{notice}</p>
          ))}
        </div>
      )}
      {(gameState === 'ready' || isQuizComplete) && !hasMapReview && !isHelpOpen && (
        <FloatingPanel position="top-left" priority="high" className={styles.readyControls}>
          <GameButton type="help" label={gameText.instructions.eyebrow} hover onClick={() => setIsHelpOpen(true)} />
          <AccountControls
            user={auth.user}
            onLogin={() => setIsAuthOpen(true)}
            onLogout={auth.logout}
            onProfile={() => setIsProfileOpen(true)}
          />
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </FloatingPanel>
      )}
      {gameState === 'started' && (
        <FloatingPanel position="top-left" priority="high" className={styles.gameControls}>
          <span className={styles.activeMode}>
            {game.activeMode?.name}
            {` · ${continentName(game.continent)}`}
            {game.difficulty === 'matura' && !isCountryGuess && ' · Matura'}
          </span>
          {isCountryGuess && (
            <span className={styles.stopwatch} role="timer" aria-label={gameText.countryGuess.timeLabel}>
              {formatTime(game.elapsedMs)}
            </span>
          )}
          <GameButton type="pause" label={gameText.controls.pause} hover onClick={() => void pause()} />
          <GameButton type="stop" label={gameText.controls.stop} hover onClick={stop} />
        </FloatingPanel>
      )}
      {game.activeMode && (
        <>
          {!isQuizComplete && (
            <PlayerScore
              name={currentPlayer}
              points={game.points}
              pointsLabel={isCountryGuess ? gameText.countryGuess.hitsLabel : gameText.playerPointsLabel}
            />
          )}
          {isAnswerSubmitted && !isCountryGuess && !isQuizComplete && (
            <PointsAward points={game.questionResults[game.questionIndex].pointsEarned} />
          )}
          {isCountryGuessRunning && currentQuestion && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center">
              <CountryGuessPanel
                key={currentQuestion.id}
                prompt={currentQuestion.prompt}
                questionLabel={gameText.countryGuess.label(game.questionIndex + 1, game.questions.length)}
                inputLabel={gameText.countryGuess.inputLabel}
                placeholder={gameText.countryGuess.placeholder}
                skipLabel={gameText.countryGuess.skipLabel}
                wrongAnswer={game.selectedAnswer}
                wrongAnswerMessage={gameText.countryGuess.wrongAnswer}
                previousResult={
                  lastResult && {
                    isCorrect: lastResult.isCorrect,
                    message: lastResult.isCorrect
                      ? gameText.countryGuess.previousCorrect(String(lastResult.correctAnswer))
                      : gameText.countryGuess.previousSkipped(String(lastResult.correctAnswer)),
                  }
                }
                onSubmit={(answer) => void answerCountryGuess(answer)}
                onSkip={() => void answerCountryGuess()}
              />
            </FloatingPanel>
          )}
          {gameState === 'started' && !isCountryGuess && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center" className={ui.questionDock}>
              {showTimer && (
                <QuestionTimer
                  key={`${game.questionIndex}-${game.questionStartedAt}`}
                  startedAt={game.questionStartedAt!}
                  limitSec={game.timeLimitSec!}
                  onExpire={expireQuestion}
                />
              )}
              <QuestionPanel
                question={currentQuestion}
                selectedAnswer={game.selectedAnswer ?? undefined}
                onSubmit={(answer) => void submitAnswer(answer)}
                feedback={feedback}
                onNext={() => void nextQuestion()}
                questionLabel={gameText.question.label(game.questionIndex + 1, game.questions.length)}
                submitLabel={gameText.question.submitLabel}
                nextLabel={gameText.question.nextLabel}
              />
            </FloatingPanel>
          )}
        </>
      )}
      {(!game.activeMode || (isQuizComplete && !hasMapReview && !isNarrow)) && leaderboard}
      <CardsModal
        isOpen={isModalOpen}
        backButton={gameState === 'selecting' ? { onClick: back, label: gameText.controls.back } : undefined}
        eyebrow={isPaused ? gameText.controls.pausedEyebrow : gameText.controls.readyEyebrow}
        title={isPaused ? gameText.controls.pausedTitle : gameText.controls.chooseModeTitle}
        description={
          isPaused ? (
            gameText.controls.pausedDescription
          ) : (
            <GameOptions
              continent={game.continent}
              difficulty={game.difficulty}
              onContinentChange={changeContinent}
              onDifficultyChange={(difficulty) => dispatch({ type: 'difficulty', difficulty })}
            />
          )
        }
        footer={
          game.activeMode && (
            <div className={styles.pauseActions}>
              <GameButton type="resume" label={gameText.controls.resume} onClick={() => void resume()} />
              <GameButton type="new-game" label={gameText.controls.newGame} onClick={newGame} />
            </div>
          )
        }
      >
        {!game.activeMode && (
          <ModeCards
            modes={GAME_MODES}
            continent={game.continent}
            loadingModeId={game.loadingModeId}
            isLoggedIn={Boolean(auth.user)}
            mistakesDue={mistakesDue}
            onSelect={selectMode}
          />
        )}
      </CardsModal>
      {challenge && gameState === 'ready' && (
        <ChallengeDialog
          challenge={challenge}
          onAccept={() => acceptChallenge(challenge)}
          onDismiss={() => {
            clearChallengeFromUrl();
            setChallenge(null);
          }}
        />
      )}
      {isAuthOpen && (
        <AuthDialog onClose={() => setIsAuthOpen(false)} onLogin={auth.login} onRegister={auth.register} />
      )}
      {isProfileOpen && auth.user && (
        <ProfileDialog
          user={auth.user}
          classes={classes}
          onClassesChange={setClasses}
          onClose={() => setIsProfileOpen(false)}
          onReviewMistakes={reviewMistakes}
          onPlayAssignment={playAssignment}
        />
      )}
      <footer className={styles.projectFooter}>
        <strong>{gameText.footer.name}</strong>
        <span>{gameText.footer.description}</span>
      </footer>
    </main>
  );
}

export default Game;
