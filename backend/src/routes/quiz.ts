import { and, asc, eq, gt, inArray, isNotNull, lt, lte, or, sql } from "drizzle-orm";
import { Router } from "express";
import { optionalAuth } from "../auth.js";
import { db } from "../db/index.js";
import {
  challenges,
  classAssignments,
  classMembers,
  classes,
  questions,
  quizAnswers,
  quizGames,
  userQuestionStats,
  users,
  type Continent,
  type Difficulty,
  type QuizGame,
} from "../db/schema.js";
import { shapeForQuestion } from "../featureShapes.js";
import {
  DEFAULT_CONTINENT,
  isContinent,
  isQuizMode,
  MASTERED_BOX,
  MATURA_SECONDS_PER_QUESTION,
  QUESTIONS_PER_GAME,
  QUIZ_MODE_CATEGORIES,
  TIME_LIMIT_GRACE_MS,
} from "../gameModes.js";
import { playerRank, previousBest, saveResult } from "../results.js";
import { recordReview } from "../reviews.js";
import { scoreAnswer, scoreCountryAnswer, scoreShapeAnswer, type LngLat } from "../scoring.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const httpError = (status: number, message: string) => Object.assign(new Error(message), { status });

const isDifficulty = (value: unknown): value is Difficulty => value === "standard" || value === "matura";

const isLngLat = (value: unknown): value is LngLat => {
  const { lng, lat } = (value ?? {}) as Record<string, unknown>;
  return typeof lng === "number" && typeof lat === "number" && Math.abs(lng) <= 180 && Math.abs(lat) <= 90;
};

const timeLimitSec = (difficulty: Difficulty) => (difficulty === "matura" ? MATURA_SECONDS_PER_QUESTION : null);

// Igra prijavljenega igralca je samo njegova; igre gostov so dosegljive z (neugibljivim) id-jem
const lockGame = async (tx: Transaction, gameId: string, userId: string | null) => {
  const [game] = UUID_PATTERN.test(gameId)
    ? await tx.select().from(quizGames).where(eq(quizGames.id, gameId)).for("update")
    : [];
  if (!game) {
    throw httpError(404, `Igra ${gameId} ne obstaja`);
  }
  if (game.userId && game.userId !== userId) {
    throw httpError(403, "To ni tvoja igra");
  }
  if (game.assignmentId && (!userId || !(await assignmentMembership(tx, game.assignmentId, userId)))) {
    throw httpError(403, "Nalogo lahko rešujejo samo člani razreda");
  }
  return game;
};

const assignmentMembership = async (tx: Transaction, assignmentId: string, userId: string, lock = false) => {
  const query = tx.select({ questionIds: classAssignments.questionIds, continent: classAssignments.continent, ownerId: classes.ownerId })
    .from(classAssignments)
    .innerJoin(classes, eq(classes.id, classAssignments.classId))
    .innerJoin(classMembers, and(eq(classMembers.classId, classes.id), eq(classMembers.userId, userId)))
    .where(eq(classAssignments.id, assignmentId));
  const [assignment] = lock ? await query.for("update", { of: classAssignments }) : await query;
  return assignment;
};

const startAssignment = (assignmentId: string, userId: string) =>
  db.transaction(async (tx) => {
    const assignment = await assignmentMembership(tx, assignmentId, userId, true);
    if (!assignment || assignment.ownerId === userId) {
      throw httpError(403, "Nalogo lahko rešujejo samo učenci tega razreda");
    }

    const [existing] = await tx.select().from(quizGames)
      .where(and(eq(quizGames.assignmentId, assignmentId), eq(quizGames.userId, userId)))
      .for("update");
    if (existing?.finishedAt && existing.position === existing.questionIds.length) {
      throw httpError(409, "Nalogo si že oddal");
    }
    if (existing) await tx.delete(quizGames).where(eq(quizGames.id, existing.id));

    const [game] = await tx.insert(quizGames)
      .values({ userId, mode: "mix", continent: assignment.continent, assignmentId, questionIds: assignment.questionIds })
      .returning();
    return game;
  });

const randomQuestionIds = async (mode: keyof typeof QUIZ_MODE_CATEGORIES, continent: Continent) => {
  const rows = await db
    .select({ id: questions.id })
    .from(questions)
    .where(and(inArray(questions.category, [...QUIZ_MODE_CATEGORIES[mode]]), eq(questions.continent, continent)))
    .orderBy(sql`random()`)
    .limit(QUESTIONS_PER_GAME);
  return rows.map(({ id }) => id);
};

// Vprašanja izbrane celine, na katera je igralec odgovoril napačno ali delno in so po razporedu ponavljanja na vrsti
const dueMistakeIds = async (userId: string, continent: Continent) => {
  const rows = await db
    .select({ id: userQuestionStats.questionId })
    .from(userQuestionStats)
    .innerJoin(questions, eq(questions.id, userQuestionStats.questionId))
    .where(
      and(
        eq(userQuestionStats.userId, userId),
        eq(questions.continent, continent),
        lt(userQuestionStats.box, MASTERED_BOX),
        lte(userQuestionStats.dueAt, new Date()),
        or(gt(userQuestionStats.wrongCount, 0), gt(userQuestionStats.partialCount, 0)),
      ),
    )
    .orderBy(asc(userQuestionStats.box), asc(userQuestionStats.dueAt))
    .limit(QUESTIONS_PER_GAME);
  return rows.map(({ id }) => id);
};

// Pravilnega odgovora in zanimivosti ne pošljemo vnaprej, ker zanimivost pogosto izda odgovor
const publicQuestions = async (questionIds: number[], difficulty: Difficulty) => {
  const rows = await db
    .select({ id: questions.id, prompt: questions.prompt, hint: questions.hint, category: questions.category })
    .from(questions)
    .where(inArray(questions.id, questionIds));
  const byId = new Map(rows.map((row) => [row.id, row]));
  return questionIds
    .map((id) => byId.get(id))
    .filter((row) => row !== undefined)
    .map((row) => ({ ...row, hint: difficulty === "matura" ? "" : row.hint, fact: "" }));
};

const answeredRounds = (tx: Transaction, gameId: string) =>
  tx
    .select({
      questionId: quizAnswers.questionId,
      prompt: questions.prompt,
      points: quizAnswers.points,
      correctness: quizAnswers.correctness,
      distanceKm: quizAnswers.distanceKm,
      timedOut: quizAnswers.timedOut,
    })
    .from(quizAnswers)
    .innerJoin(questions, eq(questions.id, quizAnswers.questionId))
    .where(eq(quizAnswers.gameId, gameId))
    .orderBy(asc(quizAnswers.position));

// Konča igro; rezultat gre na lestvico samo, če je igralec prijavljen in je odgovoril na vsa vprašanja
const finishGame = async (tx: Transaction, game: QuizGame) => {
  if (game.finishedAt) {
    return game;
  }
  const [finished] = await tx
    .update(quizGames)
    .set({ finishedAt: new Date() })
    .where(eq(quizGames.id, game.id))
    .returning();

  const complete = finished.position >= finished.questionIds.length;
  if (finished.userId && complete && !finished.assignmentId) {
    await saveResult(tx, {
      gameId: finished.id,
      userId: finished.userId,
      mode: finished.mode,
      continent: finished.continent,
      difficulty: finished.difficulty,
      score: finished.score,
      correct: finished.correct,
      total: finished.questionIds.length,
      elapsedMs: finished.finishedAt!.getTime() - finished.startedAt.getTime(),
    });
  }
  return finished;
};

export const quizRouter = Router();
quizRouter.use(optionalAuth);

// Ustvari igro: { mode, difficulty, continent } ali { challengeId } za izziv prijatelja
quizRouter.post("/games", async (req, res) => {
  const userId: string | null = res.locals.userId;
  const {
    mode: requestedMode,
    difficulty: requestedDifficulty = "standard",
    continent: requestedContinent = DEFAULT_CONTINENT,
    challengeId,
    assignmentId,
  } = (req.body ?? {}) as Record<string, unknown>;

  if (assignmentId !== undefined) {
    if (!userId) throw httpError(401, "Za reševanje naloge se prijavi");
    if (typeof assignmentId !== "string" || !UUID_PATTERN.test(assignmentId) || challengeId !== undefined) {
      throw httpError(400, "Neveljavna razredna naloga");
    }
    const game = await startAssignment(assignmentId, userId);
    res.status(201).json({
      id: game.id, mode: game.mode, continent: game.continent, difficulty: game.difficulty, timeLimitSec: null,
      questions: await publicQuestions(game.questionIds, game.difficulty),
    });
    return;
  }

  let mode: QuizGame["mode"];
  let continent: Continent;
  let difficulty: Difficulty;
  let questionIds: number[];

  if (challengeId !== undefined) {
    if (typeof challengeId !== "string" || !UUID_PATTERN.test(challengeId)) {
      res.status(400).json({ error: "Neveljaven izziv" });
      return;
    }
    const [source] = await db
      .select({ mode: quizGames.mode, continent: quizGames.continent, difficulty: quizGames.difficulty, questionIds: quizGames.questionIds })
      .from(challenges)
      .innerJoin(quizGames, eq(quizGames.id, challenges.sourceGameId))
      .where(eq(challenges.id, challengeId));
    if (!source) {
      res.status(404).json({ error: "Izziv ne obstaja" });
      return;
    }
    ({ mode, continent, difficulty, questionIds } = source);
  } else {
    if (!isQuizMode(requestedMode) || !isDifficulty(requestedDifficulty) || !isContinent(requestedContinent)) {
      res.status(400).json({
        error: "Telo zahteve mora vsebovati veljaven mode, difficulty (standard ali matura) in continent (europe, north_america ali south_america)",
      });
      return;
    }
    mode = requestedMode;
    continent = requestedContinent;
    difficulty = requestedDifficulty;
    if (requestedMode === "mistakes") {
      if (!userId) {
        res.status(401).json({ error: "Za ponavljanje napak se prijavi" });
        return;
      }
      questionIds = await dueMistakeIds(userId, continent);
      if (questionIds.length === 0) {
        res.status(409).json({ error: "Trenutno nimaš napak za ponavljanje. Odigraj kakšen kviz in se vrni." });
        return;
      }
    } else {
      questionIds = await randomQuestionIds(requestedMode, continent);
    }
  }

  if (questionIds.length === 0) {
    res.status(503).json({ error: "V bazi ni vprašanj. Poženi npm run db:seed." });
    return;
  }

  const [game] = await db
    .insert(quizGames)
    .values({ userId, mode, continent, difficulty, questionIds, challengeId: (challengeId as string | undefined) ?? null })
    .returning({ id: quizGames.id });

  res.status(201).json({
    id: game.id,
    mode,
    continent,
    difficulty,
    timeLimitSec: timeLimitSec(difficulty),
    questions: await publicQuestions(questionIds, difficulty),
  });
});

// Odgovor na trenutno vprašanje. answer: null pomeni, da se je čas iztekel ali je igralec vprašanje preskočil.
quizRouter.post("/games/:gameId/answers", async (req, res) => {
  const userId: string | null = res.locals.userId;
  const { questionId, answer } = (req.body ?? {}) as Record<string, unknown>;
  if (!Number.isInteger(questionId) || !(answer === null || isLngLat(answer))) {
    res.status(400).json({ error: "Telo zahteve mora vsebovati questionId in answer z lng in lat ali null" });
    return;
  }

  const result = await db.transaction(async (tx) => {
    const game = await lockGame(tx, req.params.gameId, userId);
    if (game.finishedAt) {
      throw httpError(409, "Igra je že končana");
    }
    if (game.questionIds[game.position] !== questionId) {
      throw httpError(409, `Vprašanje ${questionId} ni trenutno vprašanje te igre`);
    }

    const [question] = await tx.select().from(questions).where(eq(questions.id, questionId as number));
    if (!question) {
      throw httpError(404, `Vprašanje ${questionId} ne obstaja`);
    }

    const limitSec = timeLimitSec(game.difficulty);
    const tooLate = limitSec !== null && Date.now() - game.questionStartedAt.getTime() > limitSec * 1000 + TIME_LIMIT_GRACE_MS;
    const timedOut = answer === null || tooLate;

    const correctAnswer = { lng: question.lng, lat: question.lat };
    const shape = question.country ? null : shapeForQuestion(question.id);
    const score = timedOut
      ? { distanceKm: null, correctness: "no" as const, points: 0 }
      : question.country
        ? scoreCountryAnswer(answer as LngLat, correctAnswer, question.country, game.difficulty)
        : shape
          ? scoreShapeAnswer(answer as LngLat, shape, game.difficulty)
          : scoreAnswer(answer as LngLat, correctAnswer, game.difficulty);

    await tx.insert(quizAnswers).values({
      gameId: game.id,
      position: game.position,
      questionId: question.id,
      points: score.points,
      correctness: score.correctness,
      distanceKm: score.distanceKm,
      timedOut,
    });

    const [updated] = await tx
      .update(quizGames)
      .set({
        position: game.position + 1,
        score: game.score + score.points,
        correct: game.correct + Number(score.correctness === "yes"),
        questionStartedAt: new Date(),
      })
      .where(eq(quizGames.id, game.id))
      .returning();

    if (game.userId) {
      await recordReview(tx, game.userId, question.id, score.correctness);
    }

    const finished = updated.position >= updated.questionIds.length;
    if (finished) {
      await finishGame(tx, updated);
    }

    return {
      correctAnswer,
      shape,
      fact: question.fact,
      timedOut,
      finished,
      ...score,
    };
  });

  res.json(result);
});

// Igralec je prebral odgovor in odprl naslednje vprašanje: od zdaj teče čas zanj
quizRouter.post("/games/:gameId/next", async (req, res) => {
  await db.transaction(async (tx) => {
    const game = await lockGame(tx, req.params.gameId, res.locals.userId);
    if (!game.finishedAt) {
      await tx.update(quizGames).set({ questionStartedAt: new Date() }).where(eq(quizGames.id, game.id));
    }
  });
  res.json({ gameId: req.params.gameId });
});

// Konča igro (tudi predčasno) in vrne povzetek s primerjavo z osebnim rekordom
quizRouter.post("/games/:gameId/finish", async (req, res) => {
  const userId: string | null = res.locals.userId;
  const summary = await db.transaction(async (tx) => {
    const game = await finishGame(tx, await lockGame(tx, req.params.gameId, userId));
    const answers = await answeredRounds(tx, game.id);
    const complete = game.position >= game.questionIds.length;
    const best = game.userId && !game.assignmentId
      ? await previousBest(tx, game.userId, { mode: game.mode, continent: game.continent, difficulty: game.difficulty }, game.id)
      : null;
    return {
      gameId: game.id,
      mode: game.mode,
      continent: game.continent,
      difficulty: game.difficulty,
      score: game.score,
      correct: game.correct,
      total: game.questionIds.length,
      complete,
      saved: Boolean(game.userId && complete),
      previousBest: best,
      isPersonalBest: Boolean(game.userId && !game.assignmentId && complete && (best === null || game.score > best)),
      challengeId: game.challengeId,
      assignmentId: game.assignmentId,
      answers,
    };
  });

  const weeklyRank =
    summary.saved && userId && !summary.assignmentId && summary.mode !== "mistakes"
      ? await playerRank(userId, { mode: summary.mode, continent: summary.continent, difficulty: summary.difficulty, period: "week" })
      : null;

  res.json({ ...summary, weeklyRank: weeklyRank?.rank ?? null });
});

// Za izzive: kdo je že odigral iste naloge
export const challengeResults = async (challengeId: string, sourceGameId: string) =>
  db
    .select({ name: users.username, score: quizGames.score, correct: quizGames.correct, gameId: quizGames.id })
    .from(quizGames)
    .innerJoin(users, eq(users.id, quizGames.userId))
    .where(
      and(
        or(eq(quizGames.challengeId, challengeId), eq(quizGames.id, sourceGameId)),
        isNotNull(quizGames.finishedAt),
        sql`${quizGames.position} >= cardinality(${quizGames.questionIds})`,
      ),
    )
    .orderBy(sql`${quizGames.score} desc`);
