import { and, desc, eq, gte, inArray, max, min, sql, type SQL } from "drizzle-orm";
import { db } from "./db/index.js";
import { classMembers, gameResults, users, type Continent, type Difficulty, type GameMode } from "./db/schema.js";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Transaction;

export type Period = "week" | "all";
export const LEADERBOARD_SIZE = 20;

// Teden se začne v ponedeljek ob polnoči po slovenskem času
export const weekStart = sql<Date>`(date_trunc('week', now() at time zone 'Europe/Ljubljana') at time zone 'Europe/Ljubljana')`;

export interface NewResult {
  gameId: string;
  userId: string;
  mode: GameMode;
  continent: Continent;
  difficulty: Difficulty;
  score: number;
  correct: number;
  total: number;
  elapsedMs?: number | null;
}

// Ista igra se zapiše samo enkrat, tudi če odjemalec pokliče finish večkrat
export const saveResult = (tx: Executor, result: NewResult) =>
  tx.insert(gameResults).values(result).onConflictDoNothing({ target: gameResults.gameId });

// Vsaka kombinacija načina, celine in težavnosti ima svojo lestvico
interface ResultCategory {
  mode: GameMode;
  continent: Continent;
  difficulty: Difficulty;
}

interface LeaderboardFilter extends ResultCategory {
  period: Period;
  classId?: string | null;
}

const filterConditions = ({ mode, continent, difficulty, period, classId }: LeaderboardFilter) => {
  const conditions: SQL[] = [
    eq(gameResults.mode, mode),
    eq(gameResults.continent, continent),
    eq(gameResults.difficulty, difficulty),
  ];
  if (period === "week") {
    conditions.push(gte(gameResults.createdAt, weekStart));
  }
  if (classId) {
    conditions.push(
      inArray(
        gameResults.userId,
        db.select({ userId: classMembers.userId }).from(classMembers).where(eq(classMembers.classId, classId)),
      ),
    );
  }
  return and(...conditions);
};

// Najboljši rezultat vsakega igralca; ob enakem številu točk je višje tisti, ki ga je dosegel prej
export const leaderboard = async (filter: LeaderboardFilter) => {
  const rows = await db
    .select({ name: users.username, score: max(gameResults.score).mapWith(Number) })
    .from(gameResults)
    .innerJoin(users, eq(users.id, gameResults.userId))
    .where(filterConditions(filter))
    .groupBy(users.id, users.username)
    .orderBy(desc(max(gameResults.score)), min(gameResults.createdAt))
    .limit(LEADERBOARD_SIZE);

  return rows.map((row, index) => ({ ...row, rank: index + 1 }));
};

// Mesto igralca na lestvici, tudi če ni med prvimi dvajsetimi
export const playerRank = async (userId: string, filter: LeaderboardFilter) => {
  const best = db
    .select({ userId: gameResults.userId, score: max(gameResults.score).as("score") })
    .from(gameResults)
    .where(filterConditions(filter))
    .groupBy(gameResults.userId)
    .as("best");

  const [mine] = await db.select({ score: best.score }).from(best).where(eq(best.userId, userId));
  if (!mine?.score) {
    return null;
  }
  const better = await db.$count(best, sql`${best.score} > ${mine.score}`);
  return { rank: better + 1, score: Number(mine.score) };
};

export const previousBest = async (tx: Executor, userId: string, { mode, continent, difficulty }: ResultCategory, gameId: string) => {
  const [row] = await tx
    .select({ score: max(gameResults.score) })
    .from(gameResults)
    .where(
      and(
        eq(gameResults.userId, userId),
        eq(gameResults.mode, mode),
        eq(gameResults.continent, continent),
        eq(gameResults.difficulty, difficulty),
        sql`${gameResults.gameId} <> ${gameId}`,
      ),
    );
  return row?.score ?? null;
};
