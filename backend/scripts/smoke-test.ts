// Preizkus API-ja od začetka do konca. Potrebuje bazo z migracijami in seedom ter zagnan API:
//   npm run dev        (v drugem terminalu)
//   npm run test:smoke
import assert from "node:assert/strict";
import { seedQuestions } from "../src/db/seedQuestions.js";
import { shapeForQuestion } from "../src/featureShapes.js";
import { scoreShapeAnswer } from "../src/scoring.js";

const API = process.env.API_URL ?? "http://localhost:8080/api";
const coordinates = new Map(seedQuestions.map(({ id, lng, lat }) => [id, { lng, lat }]));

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

const stats = (await call("/me/stats", { token: anna.token })).data;
assert.ok(stats.games >= 3);
assert.equal(stats.streakDays, 1);
assert.ok(stats.categories.length > 0);
assert.ok(stats.recent.length >= 3);
step("osebna statistika");

console.log("Vsi preizkusi so uspeli.");
