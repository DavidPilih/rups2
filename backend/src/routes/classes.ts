import { randomInt } from "node:crypto";
import { and, count, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { classes, classMembers } from "../db/schema.js";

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
