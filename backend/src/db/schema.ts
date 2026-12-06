import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull(),
    username: varchar("username", { length: 50 }).notNull(),
    // Nikoli gesla, samo hash (bcrypt ali argon2), ki ga naredi API ob registraciji
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // Unikatnost ne loči velikih in malih črk, da Luka@... in luka@... nista dva računa
  (t) => [
    uniqueIndex("users_email_lower_idx").on(sql`lower(${t.email})`),
    uniqueIndex("users_username_lower_idx").on(sql`lower(${t.username})`),
  ],
);

// Celina, na kateri leži odgovor; vsak način igre deluje za vsako celino posebej
export const continent = pgEnum("continent", ["europe", "north_america", "south_america", "asia"]);

export const questionCategory = pgEnum("question_category", [
  "capitals",
  "countries",
  "cities",
  "landforms",
  "seas",
  "islands",
  "lakes",
  "rivers",
  "basins",
  "guess_country",
  "regions",
]);

export const questions = pgTable("questions", {
  // Brez samodejnega štetja, ker seed določi stalne številke vprašanj
  id: integer("id").primaryKey(),
  continent: continent("continent").notNull().default("europe"),
  category: questionCategory("category").notNull(),
  prompt: text("prompt").notNull(),
  hint: text("hint").notNull(),
  fact: text("fact").notNull(),
  // Besedilni odgovor, samo pri vprašanjih iz kategorije guess_country
  answer: text("answer"),
  // Pravilni odgovor, ki ga API razkrije šele po oddanem odgovoru
  lng: doublePrecision("lng").notNull(),
  lat: doublePrecision("lat").notNull(),
  // Ime v europe.geo.json, americas.geo.json ali asia.geo.json, nastavljeno samo, ko je odgovor država
  country: text("country"),
});

export const guessCountries = pgTable("guess_countries", {
  // Brez samodejnega štetja, ker seed določi stalne številke držav
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  continent: continent("continent").notNull().default("europe"),
  // Imena v europe.geo.json, americas.geo.json ali asia.geo.json, nekatere države so tam razdeljene na več delov
  mapCountries: text("map_countries").array().notNull(),
  // Druga sprejeta imena poleg name
  aliases: text("aliases").array().notNull().default(sql`'{}'::text[]`),
});

export const countryGuessGames = pgTable("country_guess_games", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Prazen pri gostih; rezultat prijavljenega igralca gre na lestvico
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  continent: continent("continent").notNull().default("europe"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  // Nastavljen, dokler je igra začasno ustavljena
  pausedAt: timestamp("paused_at", { withTimezone: true }),
  // Skupen čas prejšnjih pavz, ki se ne šteje v čas igre
  pausedMs: integer("paused_ms").notNull().default(0),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const countryGuessRoundStatus = pgEnum("country_guess_round_status", ["pending", "correct", "skipped"]);

export const countryGuessRounds = pgTable(
  "country_guess_rounds",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => countryGuessGames.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    countryId: integer("country_id")
      .notNull()
      .references(() => guessCountries.id, { onDelete: "cascade" }),
    status: countryGuessRoundStatus("status").notNull().default("pending"),
    // Pravilen ali zadnji napačen odgovor igralca
    lastAnswer: text("last_answer"),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.position] })],
);

// Načini igre, ki se shranjujejo v rezultate in lestvice
export const gameMode = pgEnum("game_mode", [
  "capitals",
  "countries",
  "cities",
  "landforms",
  "waters",
  "seas",
  "regions",
  "mix",
  "mistakes",
  "guess_country",
]);

// standard: običajno točkovanje; matura: strožje točkovanje, brez namigov in s časovno omejitvijo
export const difficulty = pgEnum("difficulty", ["standard", "matura"]);

export const answerCorrectness = pgEnum("answer_correctness", ["yes", "partially", "no"]);

// Igra na zemljevidu, ki jo vodi strežnik, da točk ni mogoče ponarediti na odjemalcu
export const quizGames = pgTable(
  "quiz_games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    mode: gameMode("mode").notNull(),
    continent: continent("continent").notNull().default("europe"),
    difficulty: difficulty("difficulty").notNull().default("standard"),
    // Igra, ki jo je igralec sprejel kot izziv, ima enaka vprašanja kot izvirna
    challengeId: uuid("challenge_id"),
    assignmentId: uuid("assignment_id").references(() => classAssignments.id, { onDelete: "cascade" }),
    questionIds: integer("question_ids").array().notNull(),
    // Vprašanje, na katero igralec trenutno odgovarja
    position: integer("position").notNull().default(0),
    // Začetek trenutnega vprašanja, za časovno omejitev
    questionStartedAt: timestamp("question_started_at", { withTimezone: true }).notNull().defaultNow(),
    score: integer("score").notNull().default(0),
    correct: integer("correct").notNull().default(0),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    index("quiz_games_challenge_idx").on(t.challengeId),
    uniqueIndex("quiz_games_assignment_user_idx").on(t.assignmentId, t.userId),
  ],
);

export const quizAnswers = pgTable(
  "quiz_answers",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => quizGames.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    points: integer("points").notNull(),
    correctness: answerCorrectness("correctness").notNull(),
    // Prazno, ko se je čas iztekel brez odgovora
    distanceKm: doublePrecision("distance_km"),
    timedOut: boolean("timed_out").notNull().default(false),
    answeredAt: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.position] })],
);

// Končani rezultati prijavljenih igralcev; iz njih se računajo lestvice in statistika
export const gameResults = pgTable(
  "game_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Igra, iz katere je rezultat (quiz_games ali country_guess_games), da se ne zapiše dvakrat
    gameId: uuid("game_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: gameMode("mode").notNull(),
    continent: continent("continent").notNull().default("europe"),
    difficulty: difficulty("difficulty").notNull().default("standard"),
    score: integer("score").notNull(),
    correct: integer("correct").notNull(),
    total: integer("total").notNull(),
    elapsedMs: integer("elapsed_ms"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("game_results_game_idx").on(t.gameId),
    index("game_results_leaderboard_idx").on(t.continent, t.mode, t.difficulty, t.createdAt),
    index("game_results_user_idx").on(t.userId, t.createdAt),
  ],
);

// Ponavljanje z razmikom (Leitnerjev sistem): vsako vprašanje ima škatlo 0–5 in čas naslednje ponovitve
export const userQuestionStats = pgTable(
  "user_question_stats",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    box: integer("box").notNull().default(0),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull().defaultNow(),
    correctCount: integer("correct_count").notNull().default(0),
    partialCount: integer("partial_count").notNull().default(0),
    wrongCount: integer("wrong_count").notNull().default(0),
    lastAnsweredAt: timestamp("last_answered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] }), index("user_question_stats_due_idx").on(t.userId, t.dueAt)],
);

// Razred ustvari učitelj (ali kdorkoli) in deli kodo, s katero se drugi pridružijo
export const classes = pgTable(
  "classes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 80 }).notNull(),
    code: varchar("code", { length: 8 }).notNull(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("classes_code_idx").on(t.code)],
);

export const classMembers = pgTable(
  "class_members",
  {
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.classId, t.userId] })],
);

// Seznam vprašanj je določen ob objavi in je enak za ves razred.
export const classAssignments = pgTable(
  "class_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    classId: uuid("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 80 }).notNull(),
    continent: continent("continent").notNull().default("europe"),
    questionIds: integer("question_ids").array().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("class_assignments_class_idx").on(t.classId, t.createdAt)],
);

// Izziv prijatelju: povezava na končano igro, ki jo drugi odigra z enakimi vprašanji
export const challenges = pgTable("challenges", {
  id: uuid("id").primaryKey().defaultRandom(),
  creatorId: uuid("creator_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  sourceGameId: uuid("source_game_id")
    .notNull()
    .references(() => quizGames.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Question = typeof questions.$inferSelect;
export type NewQuestion = typeof questions.$inferInsert;
export type NewGuessCountry = typeof guessCountries.$inferInsert;
export type QuizGame = typeof quizGames.$inferSelect;
export type GameMode = (typeof gameMode.enumValues)[number];
export type Difficulty = (typeof difficulty.enumValues)[number];
export type Continent = (typeof continent.enumValues)[number];
