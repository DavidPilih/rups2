import { and, avg, count, desc, eq, gt, lt, lte, max, or, sql } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { gameResults, questions, userQuestionStats } from "../db/schema.js";
import { CONTINENTS, MASTERED_BOX } from "../gameModes.js";

const RECENT_RESULTS = 20;

export const statsRouter = Router();
statsRouter.use(requireAuth);

// Osebna statistika: napredek po načinih, zadnje igre, niz dni in najšibkejše kategorije
statsRouter.get("/", async (_req, res) => {
  const userId: string = res.locals.userId;

  const modes = await db
    .select({
      mode: gameResults.mode,
      continent: gameResults.continent,
      difficulty: gameResults.difficulty,
      games: count(),
      bestScore: max(gameResults.score),
      averageScore: sql<number>`round(avg(${gameResults.score}))`.mapWith(Number),
      accuracy: sql<number>`round(100.0 * sum(${gameResults.correct}) / nullif(sum(${gameResults.total}), 0))`.mapWith(Number),
    })
    .from(gameResults)
    .where(eq(gameResults.userId, userId))
    .groupBy(gameResults.mode, gameResults.continent, gameResults.difficulty)
    .orderBy(desc(count()));

  const recent = await db
    .select({
      mode: gameResults.mode,
      continent: gameResults.continent,
      difficulty: gameResults.difficulty,
      score: gameResults.score,
      correct: gameResults.correct,
      total: gameResults.total,
      createdAt: gameResults.createdAt,
    })
    .from(gameResults)
    .where(eq(gameResults.userId, userId))
    .orderBy(desc(gameResults.createdAt))
    .limit(RECENT_RESULTS);

  // Zaporedni dnevi z vsaj eno igro, ki se končajo danes ali včeraj (po slovenskem času)
  const [streak] = await db.execute<{ days: number }>(sql`
    with days as (
      select distinct (created_at at time zone 'Europe/Ljubljana')::date as day
      from ${gameResults} where user_id = ${userId}
    ), groups as (
      select day, day - (row_number() over (order by day))::int as grp from days
    ), runs as (
      select max(day) as last_day, count(*) as days from groups group by grp
    )
    select coalesce(max(days), 0)::int as days from runs
    where last_day >= (now() at time zone 'Europe/Ljubljana')::date - 1
  `).then((result) => result.rows);

  const mistakeCondition = and(
    eq(userQuestionStats.userId, userId),
    lt(userQuestionStats.box, MASTERED_BOX),
    or(gt(userQuestionStats.wrongCount, 0), gt(userQuestionStats.partialCount, 0)),
  );
  const mistakesTotal = await db.$count(userQuestionStats, mistakeCondition);
  const mistakesDue = await db.$count(userQuestionStats, and(mistakeCondition, lte(userQuestionStats.dueAt, new Date())));
  // Ponavljanje napak se igra za izbrano celino, zato frontend potrebuje število po celinah
  const dueByContinent = await db
    .select({ continent: questions.continent, count: count() })
    .from(userQuestionStats)
    .innerJoin(questions, eq(questions.id, userQuestionStats.questionId))
    .where(and(mistakeCondition, lte(userQuestionStats.dueAt, new Date())))
    .groupBy(questions.continent);
  const mistakesDueByContinent = Object.fromEntries(CONTINENTS.map((continent) => [
    continent,
    dueByContinent.find((row) => row.continent === continent)?.count ?? 0,
  ]));
  const mastered = await db.$count(
    userQuestionStats,
    and(eq(userQuestionStats.userId, userId), sql`${userQuestionStats.box} >= ${MASTERED_BOX}`),
  );

  // Kategorije z najnižjim deležem pravilnih odgovorov, da igralec ve, kaj ponoviti
  const categories = await db
    .select({
      category: questions.category,
      answered: sql<number>`sum(${userQuestionStats.correctCount} + ${userQuestionStats.partialCount} + ${userQuestionStats.wrongCount})`.mapWith(Number),
      accuracy: sql<number>`round(100.0 * sum(${userQuestionStats.correctCount}) / nullif(sum(${userQuestionStats.correctCount} + ${userQuestionStats.partialCount} + ${userQuestionStats.wrongCount}), 0))`.mapWith(Number),
    })
    .from(userQuestionStats)
    .innerJoin(questions, eq(questions.id, userQuestionStats.questionId))
    .where(eq(userQuestionStats.userId, userId))
    .groupBy(questions.category)
    .orderBy(sql`3 asc`);

  const [totals] = await db
    .select({ games: count(), accuracy: avg(sql`100.0 * ${gameResults.correct} / ${gameResults.total}`) })
    .from(gameResults)
    .where(eq(gameResults.userId, userId));

  res.json({
    games: totals.games,
    accuracy: totals.accuracy === null ? null : Math.round(Number(totals.accuracy)),
    streakDays: streak?.days ?? 0,
    mistakesDue,
    mistakesDueByContinent,
    mistakesTotal,
    mastered,
    modes,
    categories,
    recent,
  });
});
