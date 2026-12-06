// Preizkus API-ja od začetka do konca. Potrebuje bazo z migracijami in seedom ter zagnan API:
//   npm run dev        (v drugem terminalu)
//   npm run test:smoke
import assert from "node:assert/strict";
import { seedQuestions } from "../src/db/seedQuestions.js";
import { seedQuestionsNorthAmerica } from "../src/db/seedQuestionsNorthAmerica.js";
import { seedQuestionsSouthAmerica } from "../src/db/seedQuestionsSouthAmerica.js";
import { seedQuestionsAsia } from "../src/db/seedQuestionsAsia.js";
import { shapeForQuestion } from "../src/featureShapes.js";
import { scoreCountryAnswer, scoreShapeAnswer } from "../src/scoring.js";

const API = process.env.API_URL ?? "http://localhost:8080/api";
const coordinates = new Map(
  [...seedQuestions, ...seedQuestionsNorthAmerica, ...seedQuestionsSouthAmerica, ...seedQuestionsAsia].map(({ id, lng, lat }) => [id, { lng, lat }]),
);

const call = async (path: string, { token, body, method }: { token?: string; body?: unknown; method?: string } = {}) => {
  const response = await fetch(`${API}${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  return { status: response.status, data, headers: response.headers };
};

const step = (name: string) => console.log(`✓ ${name}`);
const suffix = Date.now().toString(36);

const register = async (name: string) => {
  const { status, data } = await call("/auth/register", {
    body: { email: `${name}-${suffix}@primer.si`, username: `${name}_${suffix}`, password: "dolgogeslo" },
  });
  assert.equal(status, 201);
  return { token: data.token as string, username: data.user.username as string };
};

type Answer = (questionId: number) => { lng: number; lat: number } | null;

const play = async (token: string | undefined, game: { id: string; questions: { id: number }[] }, answer: Answer) => {
  for (const question of game.questions) {
    const { status, data } = await call(`/quiz/games/${game.id}/answers`, {
      token,
      body: { questionId: question.id, answer: answer(question.id) },
    });
    assert.equal(status, 200, JSON.stringify(data));
    await call(`/quiz/games/${game.id}/next`, { token, body: {} });
  }
  return (await call(`/quiz/games/${game.id}/finish`, { token, body: {} })).data;
};

// Točkovanje do oblike: klik v Budimpešti je na Donavi, klik v Tirolah je v Alpah
const danube = scoreShapeAnswer({ lng: 19.05, lat: 47.5 }, shapeForQuestion(8001)!);
assert.equal(danube.correctness, "yes");
const alps = scoreShapeAnswer({ lng: 11.4, lat: 47.1 }, shapeForQuestion(4001)!);
assert.equal(alps.distanceKm, 0);
const farFromAlps = scoreShapeAnswer({ lng: 2.35, lat: 48.85 }, shapeForQuestion(4001)!);
assert.equal(farFromAlps.correctness, "no");
step("točkovanje do reke in gorstva");

// Amerika: klik v St. Louisu je na Mississippiju, klik pri Aconcagui je v Andih, klik v Manausu je v Braziliji
assert.equal(scoreShapeAnswer({ lng: -90.19, lat: 38.63 }, shapeForQuestion(108001)!).correctness, "yes");
assert.equal(scoreShapeAnswer({ lng: -70.0, lat: -32.65 }, shapeForQuestion(204001)!).distanceKm, 0);
assert.equal(scoreCountryAnswer({ lng: -60.02, lat: -3.12 }, { lng: 0, lat: 0 }, "Brazil").points, 1000);
assert.equal(scoreCountryAnswer({ lng: -58.38, lat: -34.6 }, { lng: 0, lat: 0 }, "Brazil").correctness, "no");
step("točkovanje v Severni in Južni Ameriki");

// Azija: klik v Wuhanu je na Jangceju, klik v Katmanduju je v Himalaji, Tokio je na Honšuju,
// New Delhi je v Indiji, Karači ni
assert.equal(scoreShapeAnswer({ lng: 114.3, lat: 30.59 }, shapeForQuestion(308001)!).correctness, "yes");
assert.equal(scoreShapeAnswer({ lng: 85.32, lat: 27.7 }, shapeForQuestion(304001)!).distanceKm, 0);
assert.equal(scoreShapeAnswer({ lng: 139.69, lat: 35.69 }, shapeForQuestion(306001)!).distanceKm, 0);
assert.equal(scoreShapeAnswer({ lng: 116.4, lat: 39.9 }, shapeForQuestion(304003)!).correctness, "no");
assert.equal(scoreCountryAnswer({ lng: 77.2, lat: 28.6 }, { lng: 0, lat: 0 }, "India").points, 1000);
assert.notEqual(scoreCountryAnswer({ lng: 67.0, lat: 24.86 }, { lng: 0, lat: 0 }, "India").correctness, "yes");
step("točkovanje v Aziji");

const anna = await register("ana");
const bor = await register("bor");
const cene = await register("cene");

// Celotna igra prijavljenega igralca gre na lestvico
const capitals = (await call("/quiz/games", { token: anna.token, body: { mode: "capitals" } })).data;
assert.equal(capitals.questions.length, 10);
assert.ok(capitals.questions.every((q: { fact: string }) => q.fact === ""), "zanimivost ne sme biti vidna pred odgovorom");
const capitalsSummary = await play(anna.token, capitals, (id) => coordinates.get(id)!);
assert.equal(capitalsSummary.score, 10000);
assert.equal(capitalsSummary.saved, true);
assert.equal(capitalsSummary.isPersonalBest, true);
assert.equal(capitalsSummary.weeklyRank !== null, true);
step("igra glavnih mest, rezultat shranjen");

const board = await call("/leaderboard?mode=capitals&period=week", { token: anna.token });
assert.ok(board.data.some((entry: { name: string; score: number }) => entry.name === anna.username && entry.score === 10000));
assert.ok(board.headers.get("x-player-rank"));
step("tedenska lestvica in lastno mesto");

// Napačni odgovori gredo v ponavljanje
const waters = (await call("/quiz/games", { token: anna.token, body: { mode: "waters" } })).data;
const watersSummary = await play(anna.token, waters, () => ({ lng: -20, lat: 72 }));
assert.equal(watersSummary.correct, 0);
const mistakes = await call("/quiz/games", { token: anna.token, body: { mode: "mistakes" } });
assert.equal(mistakes.status, 201);
assert.ok(mistakes.data.questions.length > 0);
const guestMistakes = await call("/quiz/games", { body: { mode: "mistakes" } });
assert.equal(guestMistakes.status, 401);
// Pravilen odgovor v ponavljanju premakne vprašanje naprej
await play(anna.token, mistakes.data, (id) => coordinates.get(id)!);
const afterReview = (await call("/me/stats", { token: anna.token })).data;
assert.equal(afterReview.mistakesDue, 0);
step("ponavljanje napak (spaced repetition)");

// Maturitetni način: brez namigov, časovna omejitev, izpuščen odgovor da 0 točk
const matura = (await call("/quiz/games", { token: anna.token, body: { mode: "regions", difficulty: "matura" } })).data;
assert.equal(matura.timeLimitSec, 25);
assert.ok(matura.questions.every((q: { hint: string }) => q.hint === ""));
const timeout = await call(`/quiz/games/${matura.id}/answers`, {
  token: anna.token,
  body: { questionId: matura.questions[0].id, answer: null },
});
assert.equal(timeout.data.timedOut, true);
assert.equal(timeout.data.points, 0);
const wrongOrder = await call(`/quiz/games/${matura.id}/answers`, {
  token: anna.token,
  body: { questionId: matura.questions[0].id, answer: { lng: 0, lat: 0 } },
});
assert.equal(wrongOrder.status, 409);
const notMine = await call(`/quiz/games/${matura.id}/answers`, {
  token: bor.token,
  body: { questionId: matura.questions[1].id, answer: { lng: 0, lat: 0 } },
});
assert.equal(notMine.status, 403);
step("maturitetni način in zaščita igre");

// Razred
const created = await call("/classes", { token: anna.token, body: { name: "4. a Gimnazija Celje" } });
assert.equal(created.status, 201);
const joined = await call("/classes/join", { token: bor.token, body: { code: created.data.code.toLowerCase() } });
assert.equal(joined.data.memberCount, 2);
const classBoard = await call(`/leaderboard?mode=capitals&period=all&classId=${created.data.id}`, { token: bor.token });
assert.equal(classBoard.status, 200);
assert.equal(classBoard.data[0].name, anna.username);
const outsider = await call(`/leaderboard?mode=capitals&classId=${created.data.id}`, { token: cene.token });
assert.equal(outsider.status, 403);
step("razred s kodo in razredna lestvica");

// Izziv prijatelju
const challenge = await call("/challenges", { token: anna.token, body: { gameId: capitals.id } });
assert.equal(challenge.status, 201);
const accepted = (await call("/quiz/games", { token: bor.token, body: { challengeId: challenge.data.id } })).data;
assert.deepEqual(
  accepted.questions.map((q: { id: number }) => q.id),
  capitals.questions.map((q: { id: number }) => q.id),
);
await play(bor.token, accepted, () => ({ lng: 0, lat: 0 }));
const challengeView = (await call(`/challenges/${challenge.data.id}`)).data;
assert.equal(challengeView.creator, anna.username);
assert.equal(challengeView.results.length, 2);
assert.equal(challengeView.results[0].isCreator, true);
step("izziv prijatelju z enakimi vprašanji");

// Ugotovi državo za prijavljenega igralca
const guess = (await call("/country-guess/games", { token: bor.token, body: {} })).data;
for (const question of guess.questions) {
  await call(`/country-guess/games/${guess.id}/skip`, { token: bor.token, body: { questionId: question.id } });
}
const guessResult = (await call(`/country-guess/games/${guess.id}/finish`, { token: bor.token, body: {} })).data;
assert.equal(guessResult.score, 0);
const guessBoard = (await call("/leaderboard?mode=guess_country&period=week")).data;
assert.ok(guessBoard.some((entry: { name: string }) => entry.name === bor.username));
step("Ugotovi državo na lestvici");

// Celine: vprašanja, lestvice, napake in naloge so ločene po celini
const invalidContinent = await call("/quiz/games", { token: anna.token, body: { mode: "capitals", continent: "antarctica" } });
assert.equal(invalidContinent.status, 400);
const naCapitals = (await call("/quiz/games", { token: anna.token, body: { mode: "capitals", continent: "north_america" } })).data;
assert.equal(naCapitals.continent, "north_america");
assert.ok(naCapitals.questions.every((q: { id: number }) => q.id >= 100000 && q.id < 200000));
const naSummary = await play(anna.token, naCapitals, (id) => coordinates.get(id)!);
assert.equal(naSummary.score, 10000);
assert.equal(naSummary.continent, "north_america");
// Rekord v Evropi ne šteje za Severno Ameriko
assert.equal(naSummary.isPersonalBest, true);
const naBoard = (await call("/leaderboard?mode=capitals&continent=north_america&period=week")).data;
assert.ok(naBoard.some((entry: { name: string }) => entry.name === anna.username));

const saCountries = (await call("/quiz/games", { token: cene.token, body: { mode: "countries", continent: "south_america" } })).data;
assert.ok(saCountries.questions.every((q: { id: number }) => q.id >= 200000));
await play(cene.token, saCountries, () => ({ lng: 15, lat: 46 }));
const saBoard = (await call("/leaderboard?mode=countries&continent=south_america&period=week")).data;
const euBoard = (await call("/leaderboard?mode=countries&continent=europe&period=week")).data;
assert.ok(saBoard.some((entry: { name: string }) => entry.name === cene.username));
assert.ok(!euBoard.some((entry: { name: string }) => entry.name === cene.username));
assert.equal((await call("/leaderboard?mode=countries&continent=mars")).status, 400);
step("igre in lestvice po celinah");

const ceneStats = (await call("/me/stats", { token: cene.token })).data;
assert.equal(ceneStats.mistakesDueByContinent.europe, 0);
assert.ok(ceneStats.mistakesDueByContinent.south_america > 0);
const euMistakes = await call("/quiz/games", { token: cene.token, body: { mode: "mistakes", continent: "europe" } });
assert.equal(euMistakes.status, 409);
const saMistakes = await call("/quiz/games", { token: cene.token, body: { mode: "mistakes", continent: "south_america" } });
assert.equal(saMistakes.status, 201);
assert.ok(saMistakes.data.questions.every((q: { id: number }) => q.id >= 200000));
step("ponavljanje napak po celinah");

const saGuess = (await call("/country-guess/games", { body: { continent: "south_america" } })).data;
assert.equal(saGuess.continent, "south_america");
assert.ok(saGuess.questions.every((q: { id: number }) => q.id >= 201 && q.id < 300));
const naAssignment = await call(`/classes/${created.data.id}/assignments`, {
  token: anna.token,
  body: { title: "Reke Severne Amerike", topics: ["waters"], questionCount: 5, continent: "north_america" },
});
assert.equal(naAssignment.status, 201, JSON.stringify(naAssignment.data));
assert.equal(naAssignment.data.continent, "north_america");
const assignmentGame = (await call("/quiz/games", { token: bor.token, body: { assignmentId: naAssignment.data.id } })).data;
assert.equal(assignmentGame.continent, "north_america");
assert.ok(assignmentGame.questions.every((q: { id: number }) => q.id >= 100000 && q.id < 200000));
step("Ugotovi državo in razredna naloga za Ameriko");

// Analitika razreda: Bor je izziv odigral napačno, Dana pravilno in Eva napačno, zato ima vsako
// vprašanje tri odgovore (en pravilen). Učiteljica Ana ni med dijaki, Borova nedokončana naloga ne šteje.
const dana = await register("dana");
const eva = await register("eva");
for (const member of [dana, eva]) {
  await call("/classes/join", { token: member.token, body: { code: created.data.code } });
  const game = (await call("/quiz/games", { token: member.token, body: { challengeId: challenge.data.id } })).data;
  await play(member.token, game, member === dana ? (id) => coordinates.get(id)! : () => ({ lng: 0, lat: 0 }));
}
const analyticsPath = `/classes/${created.data.id}/analytics`;
assert.equal((await call(analyticsPath, { token: bor.token })).status, 403);
assert.equal((await call(analyticsPath, { token: cene.token })).status, 404);
assert.equal((await call(`${analyticsPath}?continent=mars`, { token: anna.token })).status, 400);
const analytics = await call(analyticsPath, { token: anna.token });
assert.equal(analytics.status, 200, JSON.stringify(analytics.data));
assert.deepEqual(analytics.data.summary, { students: 3, activeThisWeek: 3, games: 3, answered: 30, accuracy: 33 });
assert.deepEqual(
  analytics.data.categories.map(({ category, answered, correct }: { category: string; answered: number; correct: number }) => [category, answered, correct]),
  [["capitals", 30, 10]],
);
assert.equal(analytics.data.hardestQuestions.length, 10);
assert.ok(analytics.data.hardestQuestions.every((q: { answered: number; accuracy: number }) => q.answered === 3 && q.accuracy === 33));
assert.equal(analytics.data.weekly.length, 8);
assert.deepEqual({ ...analytics.data.weekly.at(-1), week: undefined }, { week: undefined, games: 3, students: 3 });
const student = (name: string) => analytics.data.students.find((row: { username: string }) => row.username === name);
assert.equal(student(anna.username), undefined);
assert.equal(student(bor.username).games, 1);
assert.equal(student(bor.username).belowAverage, true);
assert.equal(student(bor.username).inactive, false);
assert.deepEqual(student(bor.username).weakestCategory, { category: "capitals", accuracy: 0 });
assert.equal(student(dana.username).accuracy, 100);
assert.equal(student(dana.username).belowAverage, false);
const naAnalytics = (await call(`${analyticsPath}?continent=north_america`, { token: anna.token })).data;
assert.equal(naAnalytics.summary.students, 3);
assert.equal(naAnalytics.summary.answered, 0);
assert.equal(naAnalytics.categories.length, 0);
assert.ok(naAnalytics.students.every((row: { inactive: boolean }) => row.inactive));
step("analitika razreda za učitelja");

// Azija: igre, lestvice, napake, Ugotovi državo in razredna naloga so ločene od drugih celin
const goran = await register("goran");
const asiaCapitals = (await call("/quiz/games", { token: goran.token, body: { mode: "capitals", continent: "asia" } })).data;
assert.equal(asiaCapitals.continent, "asia");
assert.ok(asiaCapitals.questions.every((q: { id: number }) => q.id >= 300000 && q.id < 400000));
const asiaSummary = await play(goran.token, asiaCapitals, (id) => coordinates.get(id)!);
assert.equal(asiaSummary.score, 10000);
assert.equal(asiaSummary.isPersonalBest, true);
const asiaBoard = (await call("/leaderboard?mode=capitals&continent=asia&period=week")).data;
const europeBoard = (await call("/leaderboard?mode=capitals&continent=europe&period=week")).data;
assert.ok(asiaBoard.some((entry: { name: string }) => entry.name === goran.username));
assert.ok(!europeBoard.some((entry: { name: string }) => entry.name === goran.username));
const asiaCountries = (await call("/quiz/games", { token: goran.token, body: { mode: "countries", continent: "asia" } })).data;
await play(goran.token, asiaCountries, () => ({ lng: 15, lat: 46 }));
const goranStats = (await call("/me/stats", { token: goran.token })).data;
assert.ok(goranStats.mistakesDueByContinent.asia > 0);
assert.equal(goranStats.mistakesDueByContinent.europe, 0);
assert.equal((await call("/quiz/games", { token: goran.token, body: { mode: "mistakes", continent: "europe" } })).status, 409);
const asiaMistakes = await call("/quiz/games", { token: goran.token, body: { mode: "mistakes", continent: "asia" } });
assert.equal(asiaMistakes.status, 201);
assert.ok(asiaMistakes.data.questions.every((q: { id: number }) => q.id >= 300000));
const asiaGuess = (await call("/country-guess/games", { body: { continent: "asia" } })).data;
assert.equal(asiaGuess.continent, "asia");
assert.ok(asiaGuess.questions.every((q: { id: number }) => q.id >= 301 && q.id < 400));
const asiaAssignment = await call(`/classes/${created.data.id}/assignments`, {
  token: anna.token,
  body: { title: "Reke in jezera Azije", topics: ["waters"], questionCount: 5, continent: "asia" },
});
assert.equal(asiaAssignment.status, 201, JSON.stringify(asiaAssignment.data));
const asiaAssignmentGame = (await call("/quiz/games", { token: eva.token, body: { assignmentId: asiaAssignment.data.id } })).data;
assert.ok(asiaAssignmentGame.questions.every((q: { id: number }) => q.id >= 300000));
step("Azija: igre, lestvice, napake, Ugotovi državo in naloga");

const stats = (await call("/me/stats", { token: anna.token })).data;
assert.ok(stats.games >= 3);
assert.equal(stats.streakDays, 1);
assert.ok(stats.categories.length > 0);
assert.ok(stats.recent.length >= 3);
step("osebna statistika");

console.log("Vsi preizkusi so uspeli.");
