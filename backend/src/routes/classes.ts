import { randomInt } from "node:crypto";
import { and, count, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { classAssignments, classes, classMembers, questions, quizAnswers, quizGames, type Question } from "../db/schema.js";
import { classAnalytics } from "../analytics.js";
import { CONTINENTS, DEFAULT_CONTINENT, isContinent, isQuizMode, QUIZ_MODE_CATEGORIES } from "../gameModes.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Brez znakov, ki se jih da zamenjati (0/O, 1/I/L), ker kodo pogosto prepišejo s table
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;
const MAX_NAME_LENGTH = 80;
const MAX_CLASSES_PER_OWNER = 20;

const createCode = () => Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const classesRouter = Router();
classesRouter.use(requireAuth);

const myClasses = (userId: string) =>
  db
    .select({
      id: classes.id,
      name: classes.name,
      code: classes.code,
      isOwner: sql<boolean>`${classes.ownerId} = ${userId}`,
      memberCount: sql<number>`(select count(*) from ${classMembers} m where m.class_id = ${classes.id})`.mapWith(Number),
    })
    .from(classes)
    .innerJoin(classMembers, and(eq(classMembers.classId, classes.id), eq(classMembers.userId, userId)))
    .orderBy(classes.createdAt);

classesRouter.get("/", async (_req, res) => {
  res.json(await myClasses(res.locals.userId));
});

// Ustvari razred; ustvarjalec (učitelj) postane tudi član, da vidi lestvico
classesRouter.post("/", async (req, res) => {
  const userId: string = res.locals.userId;
  const { name } = (req.body ?? {}) as Record<string, unknown>;
  if (typeof name !== "string" || !name.trim() || name.trim().length > MAX_NAME_LENGTH) {
    res.status(400).json({ error: `Ime razreda mora imeti od 1 do ${MAX_NAME_LENGTH} znakov` });
    return;
  }

  const [{ owned }] = await db.select({ owned: count() }).from(classes).where(eq(classes.ownerId, userId));
  if (owned >= MAX_CLASSES_PER_OWNER) {
    res.status(409).json({ error: `Ustvariš lahko največ ${MAX_CLASSES_PER_OWNER} razredov` });
    return;
  }

  // Ob redkem trku kode poskusi znova
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const created = await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(classes)
          .values({ name: name.trim(), code: createCode(), ownerId: userId })
          .returning();
        await tx.insert(classMembers).values({ classId: row.id, userId });
        return row;
      });
      res.status(201).json({ id: created.id, name: created.name, code: created.code, isOwner: true, memberCount: 1 });
      return;
    } catch (error) {
      const { code, constraint } = ((error as Error).cause ?? {}) as { code?: string; constraint?: string };
      if (code !== "23505" || constraint !== "classes_code_idx") {
        throw error;
      }
    }
  }
  throw new Error("Kode razreda ni bilo mogoče ustvariti");
});

classesRouter.post("/join", async (req, res) => {
  const userId: string = res.locals.userId;
  const { code } = (req.body ?? {}) as Record<string, unknown>;
  if (typeof code !== "string" || normalizeCode(code).length !== CODE_LENGTH) {
    res.status(400).json({ error: `Koda razreda ima ${CODE_LENGTH} znakov` });
    return;
  }

  const [found] = await db.select().from(classes).where(eq(classes.code, normalizeCode(code)));
  if (!found) {
    res.status(404).json({ error: "Razreda s to kodo ni" });
    return;
  }

  await db.insert(classMembers).values({ classId: found.id, userId }).onConflictDoNothing();
  const joined = (await myClasses(userId)).find(({ id }) => id === found.id);
  res.json(joined);
});

// Član razred zapusti; če ga zapusti lastnik, se razred izbriše
classesRouter.delete("/:classId/membership", async (req, res) => {
  const userId: string = res.locals.userId;
  const { classId } = req.params;
  if (!UUID_PATTERN.test(classId)) {
    res.status(404).json({ error: "Razred ne obstaja" });
    return;
  }

  const [found] = await db.select().from(classes).where(eq(classes.id, classId));
  if (!found) {
    res.status(404).json({ error: "Razred ne obstaja" });
    return;
  }
  if (found.ownerId === userId) {
    await db.delete(classes).where(eq(classes.id, classId));
  } else {
    await db.delete(classMembers).where(and(eq(classMembers.classId, classId), eq(classMembers.userId, userId)));
  }
  res.json({ classId, deleted: found.ownerId === userId });
});

const memberClass = async (classId: string, userId: string) => {
  const [schoolClass] = UUID_PATTERN.test(classId)
    ? await db.select({ id: classes.id, ownerId: classes.ownerId })
        .from(classes)
        .innerJoin(classMembers, and(eq(classMembers.classId, classes.id), eq(classMembers.userId, userId)))
        .where(eq(classes.id, classId))
    : [];
  return schoolClass;
};

const assignmentTopic = (value: unknown) => isQuizMode(value) && value !== "mix" && value !== "mistakes" ? value : null;

classesRouter.get("/:classId/assignments", async (req, res) => {
  const userId: string = res.locals.userId;
  const schoolClass = await memberClass(req.params.classId, userId);
  if (!schoolClass) {
    res.status(404).json({ error: "Razred ne obstaja" });
    return;
  }
  const assignments = await db.select({
    id: classAssignments.id,
    title: classAssignments.title,
    continent: classAssignments.continent,
    questionCount: sql<number>`cardinality(${classAssignments.questionIds})`,
    completed: sql<boolean>`coalesce(${quizGames.position} = cardinality(${classAssignments.questionIds}), false)`,
  })
    .from(classAssignments)
    .leftJoin(quizGames, and(eq(quizGames.assignmentId, classAssignments.id), eq(quizGames.userId, userId)))
    .where(eq(classAssignments.classId, schoolClass.id))
    .orderBy(desc(classAssignments.createdAt));
  res.json(assignments);
});

classesRouter.post("/:classId/assignments", async (req, res) => {
  const userId: string = res.locals.userId;
  const schoolClass = await memberClass(req.params.classId, userId);
  if (!schoolClass || schoolClass.ownerId !== userId) {
    res.status(403).json({ error: "Naloge lahko objavi samo lastnik razreda" });
    return;
  }

  const { title, topics, questionCount, continent = DEFAULT_CONTINENT } = (req.body ?? {}) as Record<string, unknown>;
  const selected = Array.isArray(topics) ? [...new Set(topics)].map(assignmentTopic) : [];
  if (!isContinent(continent)) {
    res.status(400).json({ error: "Celina mora biti europe, north_america ali south_america" });
    return;
  }
  if (typeof title !== "string" || !title.trim() || title.trim().length > MAX_NAME_LENGTH ||
      typeof questionCount !== "number" || !Number.isInteger(questionCount) || questionCount < 1 || questionCount > 30 ||
      !selected.length || selected.some((topic) => topic === null) || selected.length > questionCount) {
    res.status(400).json({ error: "Vnesi naslov, izberi teme in določi od 1 do 30 vprašanj, vsaj eno na temo" });
    return;
  }

  const categories: readonly Question["category"][][] = selected.flatMap((topic) => topic ? [[...QUIZ_MODE_CATEGORIES[topic]]] : []);
  const available = await db.select({ id: questions.id, category: questions.category })
    .from(questions)
    .where(and(inArray(questions.category, categories.flat()), eq(questions.continent, continent)))
    .orderBy(sql`random()`);
  const pools = categories.map((group) => available.filter(({ category }) => group.includes(category)));
  if (available.length < questionCount || pools.some((pool) => !pool.length)) {
    res.status(409).json({ error: "Za izbrane teme ni dovolj vprašanj" });
    return;
  }

  const questionIds: number[] = [];
  for (let round = 0; questionIds.length < questionCount; round++) {
    for (const pool of pools) {
      if (pool[round]) questionIds.push(pool[round].id);
      if (questionIds.length === questionCount) break;
    }
  }

  const [assignment] = await db.insert(classAssignments)
    .values({ classId: schoolClass.id, title: title.trim(), continent, questionIds })
    .returning({ id: classAssignments.id, title: classAssignments.title, continent: classAssignments.continent });
  res.status(201).json({ ...assignment, questionCount, completed: false });
});

// Analitika razreda za učitelja: šibke kategorije, najtežja vprašanja, aktivnost in dijaki
classesRouter.get("/:classId/analytics", async (req, res) => {
  const userId: string = res.locals.userId;
  const schoolClass = await memberClass(req.params.classId, userId);
  if (!schoolClass) {
    res.status(404).json({ error: "Razred ne obstaja" });
    return;
  }
  if (schoolClass.ownerId !== userId) {
    res.status(403).json({ error: "Analitiko lahko vidi samo lastnik razreda" });
    return;
  }
  const { continent } = req.query;
  if (continent !== undefined && continent !== "" && !isContinent(continent)) {
    res.status(400).json({ error: `Celina mora biti ena od: ${CONTINENTS.join(", ")}` });
    return;
  }
  res.json(await classAnalytics(schoolClass.id, userId, isContinent(continent) ? continent : null));
});

classesRouter.get("/:classId/assignments/:assignmentId/results", async (req, res) => {
  const userId: string = res.locals.userId;
  const { classId, assignmentId } = req.params;
  const schoolClass = await memberClass(classId, userId);
  if (!schoolClass || schoolClass.ownerId !== userId) {
    res.status(403).json({ error: "Rezultate lahko vidi samo lastnik razreda" });
    return;
  }
  const [assignment] = UUID_PATTERN.test(assignmentId)
    ? await db.select({ questionIds: classAssignments.questionIds }).from(classAssignments)
        .where(and(eq(classAssignments.id, assignmentId), eq(classAssignments.classId, classId)))
    : [];
  if (!assignment) {
    res.status(404).json({ error: "Naloga ne obstaja" });
    return;
  }

  const submittedGames = db.select({ id: quizGames.id }).from(quizGames)
    .innerJoin(classMembers, and(eq(classMembers.userId, quizGames.userId), eq(classMembers.classId, classId)))
    .where(and(eq(quizGames.assignmentId, assignmentId), isNotNull(quizGames.finishedAt),
      sql`${quizGames.position} = cardinality(${quizGames.questionIds})`));
  const submittedAnswers = db.select().from(quizAnswers).where(inArray(quizAnswers.gameId, submittedGames)).as("submitted_answers");

  const rows = await db.select({
    id: questions.id,
    prompt: questions.prompt,
    answered: count(submittedAnswers.gameId),
    correct: sql<number>`count(${submittedAnswers.gameId}) filter (where ${submittedAnswers.correctness} = 'yes')`.mapWith(Number),
    partial: sql<number>`count(${submittedAnswers.gameId}) filter (where ${submittedAnswers.correctness} = 'partially')`.mapWith(Number),
  })
    .from(questions)
    .leftJoin(submittedAnswers, eq(submittedAnswers.questionId, questions.id))
    .where(inArray(questions.id, assignment.questionIds))
    .groupBy(questions.id);
  res.json({
    submitted: Math.max(0, ...rows.map(({ answered }) => answered)),
    questions: rows.sort((a, b) => a.correct - b.correct || a.partial - b.partial ||
      assignment.questionIds.indexOf(a.id) - assignment.questionIds.indexOf(b.id)),
  });
});
