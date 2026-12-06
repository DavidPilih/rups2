import { and, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { challenges, quizGames, users } from "../db/schema.js";
import { challengeResults } from "./quiz.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const challengesRouter = Router();

// Iz lastne končane igre naredi izziv; za isto igro vrne obstoječega
challengesRouter.post("/", requireAuth, async (req, res) => {
  const userId: string = res.locals.userId;
  const { gameId } = (req.body ?? {}) as Record<string, unknown>;
  if (typeof gameId !== "string" || !UUID_PATTERN.test(gameId)) {
    res.status(400).json({ error: "Telo zahteve mora vsebovati gameId" });
    return;
  }

  const [game] = await db.select().from(quizGames).where(eq(quizGames.id, gameId));
  if (!game || game.userId !== userId) {
    res.status(404).json({ error: "Igra ne obstaja" });
    return;
  }
  if (!game.finishedAt || game.position < game.questionIds.length) {
    res.status(409).json({ error: "Izziv lahko narediš samo iz dokončane igre" });
    return;
  }
  if (game.assignmentId) {
    res.status(409).json({ error: "Razredne naloge ni mogoče deliti kot izziv" });
    return;
  }
  if (game.mode === "mistakes") {
    res.status(409).json({ error: "Ponavljanje napak je osebna vaja in ne more biti izziv" });
    return;
  }

  const [existing] = await db
    .select({ id: challenges.id })
    .from(challenges)
    .where(and(eq(challenges.sourceGameId, gameId), eq(challenges.creatorId, userId)));
  if (existing) {
    res.json({ id: existing.id });
    return;
  }

  const [created] = await db
    .insert(challenges)
    .values({ creatorId: userId, sourceGameId: gameId })
    .returning({ id: challenges.id });
  res.status(201).json({ id: created.id });
});

// Podatki za stran izziva; dosegljivi tudi gostom, ki so dobili povezavo
challengesRouter.get("/:challengeId", async (req, res) => {
  const { challengeId } = req.params;
  const [challenge] = UUID_PATTERN.test(challengeId)
    ? await db
        .select({
          id: challenges.id,
          creator: users.username,
          sourceGameId: challenges.sourceGameId,
          mode: quizGames.mode,
          continent: quizGames.continent,
          difficulty: quizGames.difficulty,
          creatorScore: quizGames.score,
          totalQuestions: sql<number>`cardinality(${quizGames.questionIds})`.mapWith(Number),
          createdAt: challenges.createdAt,
        })
        .from(challenges)
        .innerJoin(users, eq(users.id, challenges.creatorId))
        .innerJoin(quizGames, eq(quizGames.id, challenges.sourceGameId))
        .where(eq(challenges.id, challengeId))
    : [];
  if (!challenge) {
    res.status(404).json({ error: "Izziv ne obstaja" });
    return;
  }

  const { sourceGameId, ...rest } = challenge;
  const results = await challengeResults(challenge.id, sourceGameId);
  res.json({
    ...rest,
    results: results.map(({ gameId, ...result }) => ({ ...result, isCreator: gameId === sourceGameId })),
  });
});
