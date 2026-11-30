import { sql } from "drizzle-orm";
import type { db } from "./db/index.js";
import { userQuestionStats } from "./db/schema.js";
import { REVIEW_INTERVAL_DAYS } from "./gameModes.js";
import type { Correctness } from "./scoring.js";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_BOX = REVIEW_INTERVAL_DAYS.length - 1;

// Pravilen odgovor: škatla višje. Delno pravilen: ista škatla, ponovitev jutri. Napačen: škatla 0, takoj na vrsto.
export const recordReview = async (tx: Transaction, userId: string, questionId: number, correctness: Correctness) => {
  const now = new Date();
  const firstBox = correctness === "yes" ? 1 : 0;
  const firstDue =
    correctness === "yes" ? new Date(now.getTime() + REVIEW_INTERVAL_DAYS[1] * DAY_MS) : correctness === "partially" ? new Date(now.getTime() + DAY_MS) : now;

  const box = userQuestionStats.box;
  const nextBox =
    correctness === "yes"
      ? sql`least(${box} + 1, ${LAST_BOX})`
      : correctness === "partially"
        ? sql`${box}`
        : sql`0`;
  // Intervali v dnevih po škatlah; Postgres tabele se začnejo z 1
  const intervals = sql.raw(`ARRAY[${REVIEW_INTERVAL_DAYS.join(",")}]`);
  const nextDue =
    correctness === "yes"
      ? sql`now() + make_interval(days => (${intervals})[least(${box} + 1, ${LAST_BOX}) + 1])`
      : correctness === "partially"
        ? sql`now() + interval '1 day'`
        : sql`now()`;

  await tx
    .insert(userQuestionStats)
    .values({
      userId,
      questionId,
      box: firstBox,
      dueAt: firstDue,
      correctCount: Number(correctness === "yes"),
      partialCount: Number(correctness === "partially"),
      wrongCount: Number(correctness === "no"),
      lastAnsweredAt: now,
    })
    .onConflictDoUpdate({
      target: [userQuestionStats.userId, userQuestionStats.questionId],
      set: {
        box: nextBox,
        dueAt: nextDue,
        correctCount: sql`${userQuestionStats.correctCount} + ${Number(correctness === "yes")}`,
        partialCount: sql`${userQuestionStats.partialCount} + ${Number(correctness === "partially")}`,
        wrongCount: sql`${userQuestionStats.wrongCount} + ${Number(correctness === "no")}`,
        lastAnsweredAt: now,
      },
    });
};
