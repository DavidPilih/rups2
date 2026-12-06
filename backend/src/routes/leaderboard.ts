import { and, eq } from "drizzle-orm";
import { Router } from "express";
import { optionalAuth } from "../auth.js";
import { db } from "../db/index.js";
import { classMembers, type Difficulty, type GameMode } from "../db/schema.js";
import { CONTINENTS, DEFAULT_CONTINENT, isContinent, isLeaderboardMode } from "../gameModes.js";
import { leaderboard, playerRank, type Period } from "../results.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Stari odjemalci pošiljajo številko načina
const LEGACY_MODE_IDS: Record<string, GameMode> = { "1": "capitals", "2": "countries", "3": "guess_country" };

export const leaderboardRouter = Router();

// GET /api/leaderboard?mode=capitals&continent=europe&difficulty=standard&period=week&classId=...
leaderboardRouter.get("/", optionalAuth, async (req, res) => {
  const {
    mode: requestedMode,
    gameModeId,
    continent = DEFAULT_CONTINENT,
    difficulty = "standard",
    period = "week",
    classId,
  } = req.query;
  const mode = requestedMode ?? LEGACY_MODE_IDS[String(gameModeId)];
  if (!isLeaderboardMode(mode)) {
    res.status(400).json({ error: "Parameter mode ni veljaven način igre" });
    return;
  }
  if (!isContinent(continent)) {
    res.status(400).json({ error: `Parameter continent mora biti ena od: ${CONTINENTS.join(", ")}` });
    return;
  }
  if (difficulty !== "standard" && difficulty !== "matura") {
    res.status(400).json({ error: "Parameter difficulty mora biti standard ali matura" });
    return;
  }
  if (period !== "week" && period !== "all") {
    res.status(400).json({ error: "Parameter period mora biti week ali all" });
    return;
  }

  const userId: string | null = res.locals.userId;
  if (classId !== undefined) {
    if (typeof classId !== "string" || !UUID_PATTERN.test(classId)) {
      res.status(400).json({ error: "Neveljaven razred" });
      return;
    }
    // Razredno lestvico vidijo samo člani razreda
    const [membership] = userId
      ? await db
          .select()
          .from(classMembers)
          .where(and(eq(classMembers.classId, classId), eq(classMembers.userId, userId)))
      : [];
    if (!membership) {
      res.status(403).json({ error: "Lestvico razreda vidijo samo njegovi člani" });
      return;
    }
  }

  const filter = {
    mode,
    continent,
    difficulty: difficulty as Difficulty,
    period: period as Period,
    classId: (classId as string | undefined) ?? null,
  };
  const entries = await leaderboard(filter);
  const me = userId ? await playerRank(userId, filter) : null;

  // Odgovor ostane seznam zaradi združljivosti; lastno mesto je v glavi
  if (me) {
    res.setHeader("X-Player-Rank", String(me.rank));
    res.setHeader("X-Player-Score", String(me.score));
  }
  res.json(entries);
});
