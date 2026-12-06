import type { Continent, GameMode } from "./db/schema.js";

// Celine, za katere so pripravljena vprašanja; brez izbire se igra Evropa, kot pred razširitvijo
export const CONTINENTS: Continent[] = ["europe", "north_america", "south_america", "asia"];
export const DEFAULT_CONTINENT: Continent = "europe";

export const isContinent = (value: unknown): value is Continent =>
  typeof value === "string" && (CONTINENTS as string[]).includes(value);

type Category =
  | "capitals"
  | "countries"
  | "cities"
  | "landforms"
  | "seas"
  | "islands"
  | "lakes"
  | "rivers"
  | "regions";

// Kategorije vprašanj za vsak način na zemljevidu. Povodja (basins) niso vključena,
// ker zanje ni zanesljivih oblik in bi točkovanje do ene točke bilo nepošteno.
export const QUIZ_MODE_CATEGORIES = {
  capitals: ["capitals"],
  countries: ["countries"],
  cities: ["cities"],
  landforms: ["landforms"],
  waters: ["rivers", "lakes"],
  seas: ["seas", "islands"],
  regions: ["regions"],
  mix: ["capitals", "countries", "cities", "landforms", "rivers", "lakes", "seas", "islands", "regions"],
} as const satisfies Partial<Record<GameMode, Category[]>>;

export type QuizMode = keyof typeof QUIZ_MODE_CATEGORIES | "mistakes";

export const isQuizMode = (value: unknown): value is QuizMode =>
  value === "mistakes" || (typeof value === "string" && Object.hasOwn(QUIZ_MODE_CATEGORIES, value));

// Načini, ki imajo lestvico; ponavljanje napak je osebna vaja in ne tekmovanje
export const LEADERBOARD_MODES = [...Object.keys(QUIZ_MODE_CATEGORIES), "guess_country"] as GameMode[];

export const isLeaderboardMode = (value: unknown): value is GameMode =>
  typeof value === "string" && (LEADERBOARD_MODES as string[]).includes(value);

export const QUESTIONS_PER_GAME = 10;
// Čas za posamezno vprašanje v maturitetnem načinu in rezerva za zakasnitev omrežja
export const MATURA_SECONDS_PER_QUESTION = 25;
export const TIME_LIMIT_GRACE_MS = 3000;

// Leitnerjev sistem: po pravilnem odgovoru gre vprašanje v višjo škatlo in se ponovi kasneje
export const REVIEW_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
export const MASTERED_BOX = 4;
