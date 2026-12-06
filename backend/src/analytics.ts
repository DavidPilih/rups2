import { sql, type SQL } from "drizzle-orm";
import { db } from "./db/index.js";
import type { Continent } from "./db/schema.js";

// Analitika razreda za učitelja. Šteje vse dokončane igre na zemljevidu, ki so jih člani razreda
// odigrali (proste igre, naloge, izzivi in ponavljanje napak). Ugotovi državo ni vključen, ker
// nima vprašanj po kategorijah. Lastnik razreda (učitelj) ni med dijaki.

export const ANALYTICS_WEEKS = 8;
// Vprašanje mora imeti toliko odgovorov, da se uvrsti med najtežja, sicer bi en zgrešen klik
// pomenil 0 % pravilnih
export const MIN_ANSWERS_PER_QUESTION = 3;
export const MIN_ANSWERS_PER_CATEGORY = 3;
const HARDEST_QUESTIONS = 10;
// Dijak brez igre toliko dni se označi kot neaktiven
export const INACTIVE_DAYS = 7;
// Dijak, ki ima delež pravilnih nižji od povprečja razreda za toliko odstotnih točk, se označi
export const BELOW_AVERAGE_POINTS = 15;

const LJUBLJANA_WEEK = sql`date_trunc('week', now() at time zone 'Europe/Ljubljana')`;

const accuracy = (correctFilter: SQL, totalExpression: SQL) =>
  sql`round(100.0 * count(*) filter (where ${correctFilter}) / nullif(${totalExpression}, 0))::int`;

// Skupni del vseh poizvedb: člani razreda brez lastnika, njihove dokončane igre in odgovori
const classScope = (classId: string, ownerId: string, continent: Continent | null) => sql`
  members as (
    select m.user_id, u.username
    from class_members m
    join users u on u.id = m.user_id
    where m.class_id = ${classId} and m.user_id <> ${ownerId}
  ),
  games as (
    select g.id, g.user_id, g.finished_at
    from quiz_games g
    join members m on m.user_id = g.user_id
    where g.finished_at is not null
      and g.position >= cardinality(g.question_ids)
      ${continent ? sql`and g.continent = ${continent}` : sql``}
  ),
  answers as (
    select a.question_id, a.correctness, a.distance_km, g.user_id, q.category
    from quiz_answers a
    join games g on g.id = a.game_id
    join questions q on q.id = a.question_id
  )`;

type StudentRow = {
  userId: string;
  username: string;
  games: number;
  answered: number;
  accuracy: number | null;
  lastPlayedAt: Date | null;
}

type StudentCategoryRow = {
  userId: string;
  category: string;
  answered: number;
  accuracy: number;
}

type CategoryRow = {
  category: string;
  answered: number;
  correct: number;
  partial: number;
  accuracy: number;
}

type QuestionRow = {
  id: number;
  prompt: string;
  category: string;
  continent: Continent;
  answered: number;
  correct: number;
  partial: number;
  accuracy: number;
  medianDistanceKm: number | null;
}

type WeekRow = {
  week: string;
  games: number;
  students: number;
}

export const classAnalytics = async (classId: string, ownerId: string, continent: Continent | null) => {
  const scope = classScope(classId, ownerId, continent);
  const isCorrect = sql`correctness = 'yes'`;

  const [students, studentCategories, categories, hardestQuestions, weekly] = await Promise.all([
    db.execute<StudentRow>(sql`
      with ${scope}
      select m.user_id as "userId", m.username,
        (select count(*) from games g where g.user_id = m.user_id)::int as games,
        (select count(*) from answers a where a.user_id = m.user_id)::int as answered,
        (select ${accuracy(isCorrect, sql`count(*)`)} from answers a where a.user_id = m.user_id) as accuracy,
        (select max(finished_at) from games g where g.user_id = m.user_id) as "lastPlayedAt"
      from members m
      order by lower(m.username)
    `),
    db.execute<StudentCategoryRow>(sql`
      with ${scope}
      select user_id as "userId", category, count(*)::int as answered, ${accuracy(isCorrect, sql`count(*)`)} as accuracy
      from answers
      group by user_id, category
      having count(*) >= ${MIN_ANSWERS_PER_CATEGORY}
    `),
    db.execute<CategoryRow>(sql`
      with ${scope}
      select category, count(*)::int as answered,
        count(*) filter (where ${isCorrect})::int as correct,
        count(*) filter (where correctness = 'partially')::int as partial,
        ${accuracy(isCorrect, sql`count(*)`)} as accuracy
      from answers
      group by category
      order by accuracy asc, answered desc
    `),
    db.execute<QuestionRow>(sql`
      with ${scope}
      select q.id, q.prompt, q.category, q.continent,
        count(*)::int as answered,
        count(*) filter (where a.${isCorrect})::int as correct,
        count(*) filter (where a.correctness = 'partially')::int as partial,
        ${accuracy(sql`a.${isCorrect}`, sql`count(*)`)} as accuracy,
        round((percentile_cont(0.5) within group (order by a.distance_km))::numeric)::int as "medianDistanceKm"
      from answers a
      join questions q on q.id = a.question_id
      group by q.id
      having count(*) >= ${MIN_ANSWERS_PER_QUESTION}
      order by accuracy asc, partial asc, answered desc, q.id
      limit ${HARDEST_QUESTIONS}
    `),
    db.execute<WeekRow>(sql`
      with ${scope},
      weeks as (
        select generate_series(${LJUBLJANA_WEEK} - interval '${sql.raw(String(ANALYTICS_WEEKS - 1))} weeks', ${LJUBLJANA_WEEK}, interval '1 week') as week
      )
      select to_char(w.week, 'YYYY-MM-DD') as week,
        count(g.id)::int as games,
        count(distinct g.user_id)::int as students
      from weeks w
      left join games g on date_trunc('week', g.finished_at at time zone 'Europe/Ljubljana') = w.week
      group by w.week
      order by w.week
    `),
  ]).then((results) => results.map((result) => result.rows) as [
    StudentRow[], StudentCategoryRow[], CategoryRow[], QuestionRow[], WeekRow[],
  ]);

  const answered = categories.reduce((sum, row) => sum + row.answered, 0);
  const correct = categories.reduce((sum, row) => sum + row.correct, 0);
  const classAccuracy = answered === 0 ? null : Math.round((100 * correct) / answered);
  const inactiveBefore = Date.now() - INACTIVE_DAYS * 24 * 60 * 60 * 1000;

  // Najšibkejša kategorija vsakega dijaka, z vsaj nekaj odgovori, da je ocena smiselna
  const weakest = new Map<string, StudentCategoryRow>();
  for (const row of studentCategories) {
    const current = weakest.get(row.userId);
    if (!current || row.accuracy < current.accuracy || (row.accuracy === current.accuracy && row.answered > current.answered)) {
      weakest.set(row.userId, row);
    }
  }

  return {
    continent,
    // Pragovi, da jih prikaz lahko razloži brez podvajanja številk
    rules: {
      inactiveDays: INACTIVE_DAYS,
      belowAveragePoints: BELOW_AVERAGE_POINTS,
      minAnswersPerQuestion: MIN_ANSWERS_PER_QUESTION,
    },
    summary: {
      students: students.length,
      activeThisWeek: weekly.at(-1)?.students ?? 0,
      games: students.reduce((sum, row) => sum + row.games, 0),
      answered,
      accuracy: classAccuracy,
    },
    categories,
    hardestQuestions,
    weekly,
    students: students.map((row) => {
      const lastPlayedAt = row.lastPlayedAt ? new Date(row.lastPlayedAt) : null;
      const weakCategory = weakest.get(row.userId);
      return {
        userId: row.userId,
        username: row.username,
        games: row.games,
        answered: row.answered,
        accuracy: row.accuracy,
        lastPlayedAt: lastPlayedAt?.toISOString() ?? null,
        weakestCategory: weakCategory ? { category: weakCategory.category, accuracy: weakCategory.accuracy } : null,
        inactive: !lastPlayedAt || lastPlayedAt.getTime() < inactiveBefore,
        belowAverage: row.accuracy !== null && classAccuracy !== null && row.accuracy < classAccuracy - BELOW_AVERAGE_POINTS,
      };
    }),
  };
};
