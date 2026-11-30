# Tehnični pregled nadgradnje

Pregled vseh sprememb za tehnično poročilo. Arhitektura ostane enaka: Next.js (frontend), knjižnica komponent (Vite), Express + Drizzle + PostgreSQL (backend), vse v Dockerju.

## 1. Igra, ki jo vodi strežnik

Prej je odjemalec za vsako vprašanje poklical `/api/questions/check` in točke seštel sam. Rezultatov zato ni bilo mogoče pošteno shraniti na lestvico. Zdaj igro vodi strežnik, enako kot pri obstoječem načinu Ugotovi državo:

```
POST /api/quiz/games            → id igre, 10 vprašanj (brez odgovorov in zanimivosti)
POST /api/quiz/games/:id/answers → točke, pravilni odgovor, oblika, zanimivost
POST /api/quiz/games/:id/next    → začetek časa za naslednje vprašanje
POST /api/quiz/games/:id/finish  → povzetek, osebni rekord, mesto na lestvici
```

- Igra je zaklenjena v transakciji (`SELECT … FOR UPDATE`), da se hkratna odgovora ne prepletata.
- Igralec lahko odgovori samo na trenutno vprašanje (409), igro prijavljenega igralca lahko igra samo on (403).
- Zanimivost se ne pošlje vnaprej, ker pogosto izda odgovor (»Glavno mesto Slovenije …«).
- Stari endpoint `/api/questions` ostane za združljivost in testne podatke.

Datoteke: `backend/src/routes/quiz.ts`, `backend/src/results.ts`, `backend/src/gameModes.ts`.

## 2. Točkovanje do oblike

`scripts/build_feature_shapes.py` iz podatkov Natural Earth (javna domena) izvleče 79 oblik: reke kot črte, gorstva, nižine, polotoke, morja in jezera kot poligone, otoke kot kopno, na katerem leži točka iz seeda. Oblike so poenostavljene (Douglas-Peucker) in zaokrožene na ~100 m, datoteka ima 240 kB.

`featureShapes.ts` izračuna razdaljo klika do oblike: 0, če je klik znotraj poligona, sicer najmanjša razdalja do daljic roba ali črte. Uporabi lokalno ravninsko projekcijo okoli klika, kar je na razdaljah, pomembnih za točkovanje, dovolj natančno in veliko hitreje od geodetskega izračuna.

Frontend obliko dobi v odgovoru in jo izriše z novo metodo `showAnswerShape` v komponenti `EuropeMap`.

## 3. Težavnost

Pravila so v `backend/src/scoring.ts` (`RULES`). Maturitetni način ima manjšo toleranco, hitrejše upadanje točk, skrite namige in 25 s na vprašanje. Čas preverja strežnik (`question_started_at` in 3 s rezerve), odštevalnik na odjemalcu je samo prikaz. Ob izteku odjemalec pošlje `answer: null`.

Znana omejitev: vsa vprašanja igre se pošljejo ob začetku, zato igralec besedilo naslednjih vprašanj lahko vidi vnaprej. Ker je bistvo naloge iskanje na zemljevidu, smo to sprejeli; strožja različica bi vprašanja pošiljala posamično.

## 4. Lestvice in statistika

- `game_results` hrani dokončane igre prijavljenih igralcev. Lestvica je najboljši rezultat vsakega igralca (`GROUP BY` uporabnik, `max(score)`), ob enakem številu točk je višje, kdor ga je dosegel prej.
- Tedenska lestvica se začne v ponedeljek ob polnoči po slovenskem času (`date_trunc('week', now() at time zone 'Europe/Ljubljana')`).
- Lastno mesto se vrne v glavah odgovora (`X-Player-Rank`), da odgovor ostane seznam in stari odjemalci delujejo.
- Niz zaporednih dni je izračunan v SQL s tehniko »gaps and islands« (`routes/stats.ts`).

## 5. Ponavljanje z razmikom

`user_question_stats` ima za vsakega igralca in vprašanje škatlo 0–5 in čas naslednje ponovitve. Pravilen odgovor premakne vprašanje v višjo škatlo (interval 1, 3, 7, 14, 30 dni), delno pravilen ga ponovi jutri, napačen ga vrne v škatlo 0. Način Moje napake izbere do 10 vprašanj, ki so na vrsti, najprej tista v najnižjih škatlah. Posodobitev je en `INSERT … ON CONFLICT DO UPDATE` (`backend/src/reviews.ts`).

## 6. Razredi in izzivi

- Koda razreda ima 6 znakov iz abecede brez 0/O in 1/I/L. Ob redkem trku se ustvari znova (unikatni indeks).
- Lestvico razreda vidijo samo člani (403). Če razred zapusti lastnik, se izbriše.
- Izziv je vezan na dokončano igro; igra izziva prevzame njen način, težavnost in vprašanja. Primerjava zajame igre z istim `challenge_id`.

## 7. Frontend

| Datoteka | Vloga |
| --- | --- |
| `ui/service/quizService.ts`, `ui/api/apiQuizService.ts` | Klici novega API-ja; brez strežnika (`NEXT_PUBLIC_USE_MOCK_QUESTIONS=true`) delujeta prvotna načina |
| `ui/app/Game.tsx`, `useGame.ts` | Tok igre prek `/api/quiz`, odštevalnik, povzetek z rekordom, izziv |
| `ui/app/ModePicker.tsx` | Izbira težavnosti in kartice načinov |
| `ui/app/LeaderboardPanel.tsx` | Lestvica z obdobjem, težavnostjo in razredom |
| `ui/app/ProfileDialog.tsx` | Statistika, graf napredka, kategorije, razredi |
| `ui/app/Challenge.tsx` | Sprejem izziva iz povezave in primerjava rezultatov |
| `ui/app/useTheme.ts`, `themeScript.ts`, `ThemeToggle.tsx` | Temni način |
| `components/src/theme.css` | Oblikovni žetoni za svetli in temni način |
| `components/.../EuropeMap.tsx` | `showAnswerShape`, temna podlaga zemljevida, popup na telefonu |
| `components/.../ResultSummary.tsx`, `Leaderboards.tsx` | Nova polja `extra`, `actions`, `toolbar`, `footer` |

Trde barve v CSS modulih komponent so zamenjane z žetoni (`var(--color-*)` in `color-mix`), da temni način deluje v vseh komponentah.

## 8. Testiranje

- `backend/scripts/smoke-test.ts` (`npm run test:smoke`) preveri celoten potek: točkovanje do reke in gorstva, shranjen rezultat in lestvico, ponavljanje napak, maturitetni način in zaščito igre, razred, izziv, Ugotovi državo na lestvici in statistiko.
- Frontend: `tsc`, `eslint` in `next build` brez napak; potek je bil ročno preverjen v brskalniku na namizju (1440 × 900) in telefonu (390 × 844) v svetlem in temnem načinu.

## 9. Migracija

`backend/drizzle/0003_srednja_sola.sql` doda nove tabele, enume in stolpec `user_id` v `country_guess_games`. Obstoječi podatki ostanejo. Backend v Dockerju migracijo izvede sam ob zagonu.
