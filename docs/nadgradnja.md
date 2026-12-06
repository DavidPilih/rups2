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
- Stari endpoint `/api/questions` ostane za združljivost in testne podatke. Vrača samo evropska vprašanja.
- Igra ima tudi celino (`continent`), glej razdelek 10.

Datoteke: `backend/src/routes/quiz.ts`, `backend/src/results.ts`, `backend/src/gameModes.ts`.

## 2. Točkovanje do oblike

`scripts/build_feature_shapes.py` iz podatkov Natural Earth (javna domena) izvleče oblike: reke kot črte, gorstva, nižine, polotoke, morja in jezera kot poligone, otoke kot kopno, na katerem leži točka iz seeda. Oblike so poenostavljene (Douglas-Peucker) in zaokrožene na ~100 m. Prvotno je bilo 79 evropskih oblik (240 kB). Z Ameriko jih je 191, datoteka ima 843 kB (glej razdelek 10.5).

`featureShapes.ts` izračuna razdaljo klika do oblike: 0, če je klik znotraj poligona, sicer najmanjša razdalja do daljic roba ali črte. Uporabi lokalno ravninsko projekcijo okoli klika, kar je na razdaljah, pomembnih za točkovanje, dovolj natančno in veliko hitreje od geodetskega izračuna.

Frontend obliko dobi v odgovoru in jo izriše z novo metodo `showAnswerShape` v komponenti `EuropeMap`.

## 3. Težavnost

Pravila so v `backend/src/scoring.ts` (`RULES`). Maturitetni način ima manjšo toleranco, hitrejše upadanje točk, skrite namige in 25 s na vprašanje. Čas preverja strežnik (`question_started_at` in 3 s rezerve), odštevalnik na odjemalcu je samo prikaz. Ob izteku odjemalec pošlje `answer: null`.

Znana omejitev: vsa vprašanja igre se pošljejo ob začetku, zato igralec besedilo naslednjih vprašanj lahko vidi vnaprej. Ker je bistvo naloge iskanje na zemljevidu, smo to sprejeli; strožja različica bi vprašanja pošiljala posamično.

## 4. Lestvice in statistika

- `game_results` hrani dokončane igre prijavljenih igralcev. Lestvica je najboljši rezultat vsakega igralca (`GROUP BY` uporabnik, `max(score)`), ob enakem številu točk je višje, kdor ga je dosegel prej.
- Vsaka kombinacija načina, celine in težavnosti ima svojo lestvico.
- Tedenska lestvica se začne v ponedeljek ob polnoči po slovenskem času (`date_trunc('week', now() at time zone 'Europe/Ljubljana')`).
- Lastno mesto se vrne v glavah odgovora (`X-Player-Rank`), da odgovor ostane seznam in stari odjemalci delujejo.
- Niz zaporednih dni je izračunan v SQL s tehniko »gaps and islands« (`routes/stats.ts`).

## 5. Ponavljanje z razmikom

`user_question_stats` ima za vsakega igralca in vprašanje škatlo 0–5 in čas naslednje ponovitve. Pravilen odgovor premakne vprašanje v višjo škatlo (interval 1, 3, 7, 14, 30 dni), delno pravilen ga ponovi jutri, napačen ga vrne v škatlo 0. Način Moje napake izbere do 10 vprašanj izbrane celine, ki so na vrsti, najprej tista v najnižjih škatlah. Posodobitev je en `INSERT … ON CONFLICT DO UPDATE` (`backend/src/reviews.ts`).

## 6. Razredi in izzivi

- Koda razreda ima 6 znakov iz abecede brez 0/O in 1/I/L. Ob redkem trku se ustvari znova (unikatni indeks).
- Lestvico razreda vidijo samo člani (403). Če razred zapusti lastnik, se izbriše.
- Izziv je vezan na dokončano igro; igra izziva prevzame njen način, celino, težavnost in vprašanja. Primerjava zajame igre z istim `challenge_id`.
- Razredna naloga ima celino, ki jo izbere učitelj; vprašanja so samo s te celine.

## 7. Frontend

| Datoteka | Vloga |
| --- | --- |
| `ui/service/quizService.ts`, `ui/api/apiQuizService.ts` | Klici novega API-ja; brez strežnika (`NEXT_PUBLIC_USE_MOCK_QUESTIONS=true`) delujeta prvotna načina za Evropo |
| `ui/app/Game.tsx`, `useGame.ts` | Tok igre prek `/api/quiz`, odštevalnik, povzetek z rekordom, izziv, izbrana celina |
| `ui/app/ModePicker.tsx` | Izbira celine, težavnosti in kartice načinov |
| `ui/app/continents.ts` | Seznam celin, pogled zemljevida za vsako celino, shranjevanje izbire |
| `ui/app/LeaderboardPanel.tsx` | Lestvica z obdobjem, težavnostjo, razredom in celino |
| `ui/app/ProfileDialog.tsx` | Statistika, graf napredka, kategorije, razredi, ponavljanje napak po celinah |
| `ui/app/ClassAssignments.tsx` | Objava in reševanje razrednih nalog, izbira celine |
| `ui/app/Challenge.tsx` | Sprejem izziva iz povezave in primerjava rezultatov |
| `ui/app/useTheme.ts`, `themeScript.ts`, `ThemeToggle.tsx` | Temni način |
| `components/src/theme.css` | Oblikovni žetoni za svetli in temni način |
| `components/.../EuropeMap.tsx` | `showAnswerShape`, temna podlaga zemljevida, popup na telefonu, pogled na celino (`view`), barve ameriških držav |
| `components/.../ResultSummary.tsx`, `Leaderboards.tsx` | Nova polja `extra`, `actions`, `toolbar`, `footer` |

Trde barve v CSS modulih komponent so zamenjane z žetoni (`var(--color-*)` in `color-mix`), da temni način deluje v vseh komponentah.

## 8. Testiranje

- `backend/scripts/smoke-test.ts` (`npm run test:smoke`) preveri celoten potek: točkovanje do reke in gorstva, shranjen rezultat in lestvico, ponavljanje napak, maturitetni način in zaščito igre, razred, izziv, Ugotovi državo na lestvici, statistiko, celine (razdelka 10.8 in 12.6) in analitiko razreda (razdelek 11.5).
- Frontend: `tsc`, `eslint` in `next build` brez napak; potek je bil ročno preverjen v brskalniku na namizju (1440 × 900) in telefonu (390 × 844) v svetlem in temnem načinu.

## 9. Migracija

- `backend/drizzle/0003_srednja_sola.sql` doda nove tabele, enume in stolpec `user_id` v `country_guess_games`.
- `backend/drizzle/0005_continents.sql` doda celine (razdelek 10.2).

Obstoječi podatki ostanejo. Backend v Dockerju migracije izvede sam ob zagonu.

## 10. Severna in Južna Amerika

### 10.1 Obseg in odločitve

Igralec pri izbiri načina izbere celino: Evropo, Severno Ameriko ali Južno Ameriko. Vsi načini delujejo za vsako celino posebej: glavna mesta, države, mesta, relief, reke in jezera, morja in otoki, regije, vse kategorije, Ugotovi državo in Moje napake.

| Celina | Vprašanj | Oblik za točkovanje | Držav za Ugotovi državo | Obrisov držav na zemljevidu |
| --- | --- | --- | --- | --- |
| Evropa | 248 | 79 | 43 | 49 |
| Severna Amerika | 131 | 70 | 16 | 39 |
| Južna Amerika | 95 | 42 | 12 | 16 |

Odločitve:

- **Celina je lastnost igre, ne nov način.** Tako ni treba podvajati načinov (`capitals_na`, `capitals_sa` …), vsi obstoječi deli (lestvice, napake, izzivi, naloge) pa celino dobijo z enim dodatnim stolpcem.
- **Mehika, Srednja Amerika in Karibi spadajo k Severni Ameriki**, kot je običajno v geografski delitvi na celine.
- **Privzeta celina je Evropa.** Stari odjemalci, ki celine ne pošljejo, in vsi obstoječi podatki tako delujejo kot prej.
- **Rezultati so ločeni po celini.** Rekord v Evropi ne pomeni rekorda v Ameriki, lestvice niso pomešane.

### 10.2 Podatkovni model

Migracija `backend/drizzle/0005_continents.sql`:

```sql
CREATE TYPE "public"."continent" AS ENUM('europe', 'north_america', 'south_america');
ALTER TABLE "questions"           ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;
ALTER TABLE "guess_countries"     ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;
ALTER TABLE "quiz_games"          ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;
ALTER TABLE "country_guess_games" ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;
ALTER TABLE "game_results"        ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;
ALTER TABLE "class_assignments"   ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;
-- indeks lestvice zdaj vključuje celino
CREATE INDEX "game_results_leaderboard_idx" ON "game_results" ("continent", "mode", "difficulty", "created_at");
```

| Tabela | Zakaj celina |
| --- | --- |
| `questions`, `guess_countries` | Izbira vprašanj oziroma držav za igro |
| `quiz_games`, `country_guess_games` | Igra si zapomni celino za rezultat in izziv |
| `game_results` | Ločene lestvice, rekordi in statistika |
| `class_assignments` | Učitelj objavi nalogo za eno celino |

`user_question_stats` celine nima, ker jo dobi prek vprašanja (`JOIN questions`).

### 10.3 API

| Endpoint | Sprememba |
| --- | --- |
| `POST /api/quiz/games` | Telo `{ mode, difficulty, continent }`; `continent` je neobvezen (privzeto `europe`), neveljavna vrednost vrne 400. Odgovor vsebuje `continent`. |
| `POST /api/quiz/games` z `challengeId` | Celina se prevzame iz izvirne igre |
| `POST /api/quiz/games` z `assignmentId` | Celina se prevzame iz naloge |
| `POST /api/quiz/games/:id/finish` | Povzetek vsebuje `continent`; osebni rekord in tedensko mesto veljata za celino |
| `POST /api/country-guess/games` | Telo `{ continent }`, privzeto `europe` |
| `GET /api/leaderboard` | Parameter `continent`, privzeto `europe` |
| `GET /api/challenges/:id` | Vsebuje `continent` |
| `POST /api/classes/:id/assignments` | Telo `{ title, topics, questionCount, continent }` |
| `GET /api/classes/:id/assignments` | Vsaka naloga ima `continent` |
| `GET /api/me/stats` | Novo polje `mistakesDueByContinent`; vrstice v `modes` in `recent` imajo `continent` |
| `GET /api/questions` | Samo Evropa (združljivost s starimi odjemalci) |

Primer:

```http
POST /api/quiz/games
Content-Type: application/json

{ "mode": "rivers", "difficulty": "matura", "continent": "south_america" }
```

Backend datoteke:

| Datoteka | Sprememba |
| --- | --- |
| `src/db/schema.ts` | Enum `continent`, stolpci, tip `Continent` |
| `src/gameModes.ts` | `CONTINENTS`, `DEFAULT_CONTINENT`, `isContinent` |
| `src/routes/quiz.ts` | Izbira vprašanj in napak po celini, celina v igri, izzivu, nalogi in povzetku |
| `src/routes/countryGuess.ts` | Izbira držav po celini, celina v rezultatu |
| `src/results.ts` | Celina v filtru lestvice, `playerRank` in `previousBest` |
| `src/routes/leaderboard.ts` | Parameter `continent` |
| `src/routes/stats.ts` | Celina v statistiki, `mistakesDueByContinent` |
| `src/routes/classes.ts` | Celina naloge |
| `src/routes/challenges.ts` | Celina izziva |
| `src/routes/questions.ts` | Omejitev na Evropo |
| `src/countryShapes.ts` | Naloži `europe.geo.json` in `americas.geo.json` |
| `src/db/seed.ts` | Združi vprašanja vseh celin, evropskim doda `continent: "europe"` |

### 10.4 Vprašanja

Vprašanja so v `src/db/seedQuestionsNorthAmerica.ts` in `src/db/seedQuestionsSouthAmerica.ts`. Številke so stalne, da seed ob ponovnem zagonu posodobi obstoječe vrstice in napredek igralcev ostane:

```
Severna Amerika: 100000 + kategorija × 1000 + zaporedna številka   (npr. 108001 Mississippi)
Južna Amerika:   200000 + kategorija × 1000 + zaporedna številka   (npr. 208001 Amazonka)
```

Kategorije imajo enake številke kot pri Evropi (1 glavna mesta, 2 države, 3 mesta, 4 relief, 5 morja, 6 otoki, 7 jezera, 8 reke, 11 regije).

| Kategorija | Severna Amerika | Južna Amerika |
| --- | --- | --- |
| Glavna mesta | 16 | 13 (Bolivija: La Paz in Sucre) |
| Države | 16 | 12 |
| Mesta | 20 | 18 |
| Relief | 22 | 15 |
| Morja | 13 | 5 |
| Otoki | 12 | 7 |
| Jezera | 11 | 5 |
| Reke | 11 | 10 |
| Regije | 10 | 10 |

Regije sledijo gimnazijskemu učnemu načrtu: Silicijeva dolina, Rjavi pas, koruzni pas, BosWash, makiladore, naftni peski Athabasca, Panamski prekop; lok krčenja Amazonije, litijev trikotnik, Chuquicamata, Itaipú, cerrado, Vaca Muerta, Carajás. Hint pri regijah je država, v maturitetnem načinu je skrit.

Za Ugotovi državo je v `seedGuessCountries.ts` 16 držav Severne (številke 101–116) in 12 Južne Amerike (201–212). Male države Malih Antilov niso vključene, ker so na zemljevidu premajhne, enako kot evropske mikrodržave.

Vse točke vprašanj o državah so bile preverjene z `isInsideCountry`, da ležijo znotraj pravega obrisa.

### 10.5 Geografski podatki

Obrisi držav:

- `scripts/build_countries.mjs americas` (prvotno `build_americas_countries.mjs`, glej razdelek 12.4) iz istega vira kot `europe.geo.json` (Natural Earth prek github.com/datasets/geo-countries) izvleče 55 držav in ozemelj Amerike v enaki obliki (lastnost `country`).
- Kanada (1,5 MB), Grenlandija in Čile so v izvirniku zelo podrobni, zato skripta obrise poenostavi (Douglas-Peucker, 0,01° ≈ 1 km), koordinate zaokroži na ~10 m in odstrani otočke, manjše od ~2 km². Datoteka ima 1,3 MB.
- Rezultat se zapiše v `backend/src/data/americas.geo.json` (točkovanje) in `frontend/ui/api/americas.geo.json` (zemljevid).

Oblike za točkovanje:

- `scripts/build_feature_shapes.py` bere vprašanja iz vseh treh seed datotek in vsako obliko obreže na območje njene celine (po številki vprašanja). Okvirja sta `box(-180, 0, -10, 85)` za Severno in `box(-112, -66, -25, 15)` za Južno Ameriko. Južna meja −66° je potrebna, da Drakov preliv ni obrezan.
- Posebni primeri: reka svetega Lovrenca je v Natural Earth le kratka črta pri Montrealu, zato se uporabi poligon ustja (`marine`). Jezeri Maracaibo in Patos sta laguni (`marine`), Galapaški in Falklandski otoki ter Marajó pa regije (`regions`).
- Reka Paragvaj v podatkih ni, zato je ni med vprašanji.
- Evropske oblike so po ponovni gradnji ostale enake (preverjeno po bajtih).

Ponovna gradnja podatkov (vir prenesi z naturalearthdata.com oziroma GitHuba):

```bash
cd backend
node scripts/build_countries.mjs americas <pot>/countries.geojson
node scripts/build_countries.mjs asia <pot>/countries.geojson
# brez lokalnega Pythona, v Dockerju
docker run --rm -v "$PWD:/app" -v "<mapa z ne_10m_*.geojson>:/ne" -w /app python:3.12-slim \
  sh -c "pip install -q shapely && python scripts/build_feature_shapes.py /ne"
```

### 10.6 Točkovanje

Pravila točkovanja (`RULES`) so enaka za vse celine. `countryShapes.ts` naloži obe datoteki z obrisi, zato `scoreCountryAnswer` deluje za ameriške države brez sprememb. Mornariška baza Guantanamo je v podatkih ločeno ozemlje. V Ugotovi državo se označi skupaj s Kubo, pri vprašanju o Kubi pa je klik vanjo le nekaj kilometrov od meje Kube in zato šteje kot pravilen.

### 10.7 Frontend

| Datoteka | Sprememba |
| --- | --- |
| `ui/app/continents.ts` | Seznam celin, pogled zemljevida (`CONTINENT_VIEWS`), shranjevanje izbire v `localStorage` |
| `ui/app/ModePicker.tsx` | `ContinentSwitch` in `GameOptions`; opisi načinov po celini |
| `ui/app/useGame.ts` | `continent` v stanju igre, akcija `continent`; izziv in naloga določita celino sama |
| `ui/app/Game.tsx` | Celina pri ustvarjanju igre, pogled zemljevida, oznaka »Način · Celina«, značka v povzetku, napake po celini |
| `ui/app/LeaderboardPanel.tsx` | Lestvica za izbrano celino; celina je v nadnaslovu (»LESTVICA · JUŽNA AMERIKA«) |
| `ui/app/ProfileDialog.tsx` | Celina v tabeli rekordov in grafu; gumb za ponavljanje napak za vsako celino |
| `ui/app/ClassAssignments.tsx` | Izbira celine pri objavi naloge, celina v seznamu |
| `ui/app/Challenge.tsx` | Celina v opisu izziva |
| `ui/app/gameText.ts` | Imena in opisi celin, opisi načinov po celini, `modeWithContinent` |
| `ui/api/apiGeoService.ts` | Evropa in Amerika v enem sloju |
| `ui/api/types.ts`, `apiQuizService.ts`, `apiCountryGuessService.ts` | Tip `Continent`, celina v zahtevah in odgovorih |
| `ui/service/quizService.ts`, `ui/api/mockCountryGuess.ts` | Brez strežnika je na voljo samo Evropa |
| `components/.../EuropeMap.tsx` | Lastnost `view`, barve ameriških držav, `minZoom` 1,5 |

Zemljevid:

- Evropa in Amerika sta v enem sloju GeoJSON, zato ob menjavi celine ni treba nalagati novih podatkov. Zemljevid se z `easeTo` premakne na pogled celine, `clear()` pa se vrne na pogled trenutne celine namesto na Evropo.
- Pogledi: Evropa `[4, 52.5]` z zoomom 3,6 (kot prej), Severna Amerika `[-96, 42]` z zoomom 2,35, Južna Amerika `[-60, -22]` z zoomom 2,65. `minZoom` je znižan s 3 na 1,5, da je cela celina na zaslonu.
- Barve držav so v `COUNTRY_COLOR_GROUPS` (pet barv); iz njih se zgradita izraz za MapLibre in preslikava za oznako odgovora. Ameriške države so razporejene tako, da sosednje nimajo enake barve.
- Ime komponente `EuropeMap` je ostalo, da se javni API knjižnice ne spremeni.

Izbira celine se shrani v `localStorage` (`meridiani-continent`). Igra se izriše samo na odjemalcu (`ssr: false`), zato se shranjena celina prebere že ob prvem izrisu.

### 10.8 Testiranje

Smoke test ima štiri nove sklope:

| Sklop | Preveri |
| --- | --- |
| Točkovanje v Ameriki | Klik v St. Louisu je na Mississippiju, klik pri Aconcagui je v Andih, Manaus je v Braziliji, Buenos Aires ni |
| Igre in lestvice po celinah | Neveljavna celina vrne 400, vprašanja so s prave celine, rekord v Evropi ne velja za Severno Ameriko, igralec iz Južne Amerike ni na evropski lestvici |
| Ponavljanje napak po celinah | `mistakesDueByContinent`, napake iz Južne Amerike niso v evropskem ponavljanju |
| Ugotovi državo in naloga za Ameriko | Države Južne Amerike, razredna naloga za Severno Ameriko ima samo severnoameriška vprašanja |

Rezultat: vseh 13 sklopov uspe. Backend in frontend sta brez napak v `tsc`, frontend tudi v `eslint` in `next build`.

V brskalniku je bilo preverjeno:

- **Namizje (1440 × 900):** izbira celine, igra glavnih mest v Severni Ameriki z odgovorom, Ugotovi državo v Južni Ameriki z rezultatom in lestvico.
- **Telefon (390 × 844):** stikalo celin ostane v eni vrstici (280 px), Južna Amerika je v celoti na zaslonu.

### 10.9 Znane omejitve

- Brez strežnika (`NEXT_PUBLIC_USE_MOCK_QUESTIONS=true`) je na voljo samo Evropa, ker vzorčni podatki obsegajo le njo.
- Pri morjih Južne Amerike je 5 vprašanj; način Morja in otoki ima skupaj z otoki 12 vprašanj, kar zadošča za igro z 10 vprašanji.
- Francoska Gvajana je na zemljevidu del Francije (tako je v izvornih podatkih), zato ni vprašanja o njej kot državi; Cayenne je med mesti.
- Na telefonu lahko lestvica z več rezultati prekrije gumb za začetek. Težava obstaja tudi pri Evropi in ni povezana z razširitvijo.

### 10.10 Dodajanje nove celine

1. Dodaj vrednost v enum `continent` v `schema.ts` in ustvari migracijo (`npm run db:generate -- --name=…`).
2. Dodaj celino v `CONTINENTS` v `backend/src/gameModes.ts` in `frontend/ui/app/continents.ts` (s pogledom zemljevida) ter ime in opis v `gameText.ts`.
3. Dodaj seznam držav v `REGIONS` v `scripts/build_countries.mjs`, poženi skripto in novo datoteko dodaj v `countryShapes.ts` in `apiGeoService.ts`.
4. Napiši seed datoteko z novim obsegom številk (npr. 300000) in jo dodaj v `seed.ts` in `SEED_FILES` v `build_feature_shapes.py`.
5. V `build_feature_shapes.py` dodaj okvir celine v `clip_area` in vire oblik, nato skripto poženi znova.
6. Dodaj barve novih držav v `COUNTRY_COLOR_GROUPS`.

## 11. Analitika razreda za učitelja

### 11.1 Namen in obseg

Pred tem je učitelj videl samo rezultate posamezne razredne naloge. Analitika pokaže cel razred: kako dijaki obvladajo posamezne kategorije, katera vprašanja so najtežja, kako redno vadijo in kdo zaostaja. Utemeljitev z vidika ciljne skupine je v `docs/srednjesolci.md` (»Učitelj: podpora namesto nadzora«).

Odločitve:

- **Štejejo vse dokončane igre na zemljevidu**, ki so jih odigrali člani razreda: proste igre, razredne naloge, izzivi in ponavljanje napak. Igre razrednih nalog niso v `game_results` (ne gredo na lestvico), zato analitika bere iz `quiz_games` in `quiz_answers`, ne iz `game_results`.
- **Ugotovi državo ni vključen**, ker nima vprašanj po kategorijah in ne razdalje klika.
- **Lastnik razreda ni med dijaki**, da učiteljeve preizkusne igre ne popačijo povprečja.
- **Štejejo tudi igre pred vstopom v razred**: pomembno je znanje dijaka, ne trenutek, ko je vpisal kodo.
- Nedokončane igre niso štete (enako kot pri rezultatih naloge).
- Nova migracija ni potrebna, vsi podatki so že v bazi.

### 11.2 API

```http
GET /api/classes/:classId/analytics?continent=south_america
Authorization: Bearer <žeton lastnika razreda>
```

| Status | Kdaj |
| --- | --- |
| 200 | Lastnik razreda |
| 400 | Neveljavna celina (prazen ali izpuščen parameter pomeni vse celine) |
| 403 | Član razreda, ki ni lastnik |
| 404 | Razred ne obstaja ali uporabnik ni član (ne izda, da razred obstaja) |

Odgovor:

| Polje | Vsebina |
| --- | --- |
| `continent` | Izbrana celina ali `null` za vse |
| `rules` | Pragovi `inactiveDays` (7), `belowAveragePoints` (15), `minAnswersPerQuestion` (3), da jih frontend prikaže brez podvajanja |
| `summary` | `students`, `activeThisWeek`, `games`, `answered`, `accuracy` (delež pravilnih odgovorov v %) |
| `categories` | Za vsako kategorijo `answered`, `correct`, `partial`, `accuracy`; od najslabše |
| `hardestQuestions` | 10 vprašanj z najmanjšim deležem pravilnih in vsaj 3 odgovori; tudi `medianDistanceKm` |
| `weekly` | Zadnjih 8 tednov (od ponedeljka, po slovenskem času): `games` in `students`; tedni brez iger imajo 0 |
| `students` | `username`, `games`, `answered`, `accuracy`, `lastPlayedAt`, `weakestCategory` (vsaj 3 odgovori), `inactive`, `belowAverage` |

### 11.3 Izvedba

- `backend/src/analytics.ts`: vse poizvedbe imajo skupen del (CTE `members` → `games` → `answers`), ki ga filter celine omeji na enem mestu. Pet poizvedb teče vzporedno (`Promise.all`).
- Tedni brez iger dobijo vrstico z `generate_series`, da graf vedno pokaže 8 stolpcev.
- Mediana razdalje (`percentile_cont(0.5)`) je pri vprašanjih boljša od povprečja, ker en klik na drugi celini ne pokvari vrednosti.
- Najmanjše število odgovorov (3) prepreči, da bi eno vprašanje z enim zgrešenim klikom pristalo na vrhu z 0 %.
- Oznaka »pod povprečjem« pomeni delež pravilnih vsaj 15 odstotnih točk pod povprečjem razreda; »neaktiven« pomeni brez dokončane igre 7 dni ali nikoli.
- Ruta: `GET /:classId/analytics` v `backend/src/routes/classes.ts`, preverjanje lastništva z obstoječim `memberClass`.

### 11.4 Frontend

| Datoteka | Sprememba |
| --- | --- |
| `ui/app/ClassAnalytics.tsx` | Nova komponenta: filter celine, štiri ključne številke, graf aktivnosti po tednih, kategorije, tabela najtežjih vprašanj, tabela dijakov z oznakama |
| `ui/app/ProfileDialog.tsx` | Gumb »Analitika« pri razredih, ki jih ima uporabnik v lasti; pod razredom je odprt en pogled (naloge ali analitika) |
| `ui/app/gameText.ts` | Besedila `analytics` |
| `ui/app/ui.module.css` | Barvne vrstice kategorij (zelena, rumena, rdeča), oznaki `badgeWarning` in `badgeDanger`, vodoravno pomikanje tabel na telefonu (`tableScroll`) |
| `ui/api/types.ts`, `apiQuizService.ts`, `service/quizService.ts` | Tip `ClassAnalytics` in klic `getClassAnalytics` |

Grafi so izrisani s SVG in CSS kot v profilu, brez nove knjižnice. Vse barve so žetoni `--color-*`, zato analitika deluje tudi v temnem načinu.

### 11.5 Testiranje

Nov sklop smoke testa »analitika razreda za učitelja«: trije dijaki odigrajo isti izziv (Bor in Eva napačno, Dana pravilno), zato ima vsako vprašanje tri odgovore. Test preveri:

- 403 za člana, 404 za nečlana, 400 za neveljavno celino;
- povzetek (3 dijaki, 3 igre, 30 odgovorov, 33 % pravilnih), da lastnik ni med dijaki in da Borova nedokončana naloga ni šteta;
- kategorije, 10 najtežjih vprašanj s po tremi odgovori, 8 tednov aktivnosti;
- oznake dijakov (Bor pod povprečjem, Dana ne) in najšibkejšo kategorijo;
- filter celine (za Severno Ameriko ni odgovorov, vsi dijaki so neaktivni).

Rezultat: vseh 14 sklopov uspe. Backend je brez napak v `tsc`, frontend v `eslint` in `next build`.

## 12. Azija

### 12.1 Obseg in odločitve

Azija je četrta celina in sledi postopku iz razdelka 10.10. Vsi načini (glavna mesta, države, mesta, relief, reke in jezera, morja in otoki, regije, vse kategorije, Ugotovi državo in Moje napake), lestvice, izzivi, razredne naloge in analitika razreda delujejo zanjo enako kot za druge celine.

| Celina | Vprašanj | Oblik za točkovanje | Držav za Ugotovi državo | Obrisov držav na zemljevidu |
| --- | --- | --- | --- | --- |
| Azija | 107 | 50 | 35 | 51 |

Odločitve:

- **Rusija in Turčija ostaneta pri Evropi.** Obe sta v `europe.geo.json` v celoti, zato v Aziji nista med vprašanji o državah ali v Ugotovi državo. Vprašanja o azijskem delu Rusije (Ob, Jenisej, Amur, Bajkalsko jezero, Zahodnosibirsko nižavje, Kamčatka, Kuzbas, Vladivostok) so vključena, ker se točkujejo do oblike ali točke, ne do države.
- **Kavkaz** (Gruzija, Armenija, Azerbajdžan) spada k Aziji, **Ciper** ostane pri Evropi, **Egipt** spada k Afriki in ga na zemljevidu ni.
- **Tajvan** je na zemljevidu in med otoki, ni pa med državami za Ugotovi državo; Hongkong in Macao sta pri Ugotovi državo del Kitajske.
- Majhne države (Bahrajn, Katar, Kuvajt, Libanon, Singapur, Brunej, Maldivi) niso v Ugotovi državo, ker so na pogledu celine premajhne, enako kot evropske mikrodržave.
- Kozmodrom Bajkonur in ledenik Siachen sta v izvornih podatkih ločeni ozemlji. Na zemljevidu sta vključena, da v obrisu Kazahstana in Indije ni lukenj; Bajkonur se pri Ugotovi državo označi skupaj s Kazahstanom.

### 12.2 Podatkovni model in API

- Migracija `backend/drizzle/0006_asia.sql`: `ALTER TYPE "public"."continent" ADD VALUE 'asia';`. Drugih sprememb sheme ni, ker so vse tabele celino dobile že v razdelku 10.2.
- `CONTINENTS` v `backend/src/gameModes.ts` in `frontend/ui/app/continents.ts` ima `asia`. Vsi endpointi s parametrom `continent` (igre, Ugotovi državo, lestvica, naloge, analitika) ga sprejmejo brez drugih sprememb.
- Sporočila o neveljavni celini se zdaj sestavijo iz `CONTINENTS`, da jih ob novi celini ni treba popravljati.

### 12.3 Vprašanja

Vprašanja so v `src/db/seedQuestionsAsia.ts`, številke `300000 + kategorija × 1000 + zaporedna številka` (npr. 308001 Jangce). Države za Ugotovi državo imajo številke 301–335.

| Kategorija | Vprašanj | Primeri |
| --- | --- | --- |
| Glavna mesta | 18 | Peking, Tokio, New Delhi, Teheran, Astana, Džakarta, Tbilisi |
| Države | 18 | Kitajska, Indija, Kazahstan, Savdska Arabija, Indonezija, Gruzija |
| Mesta | 14 | Šanghaj, Mumbaj, Dubaj, Singapur, Samarkand, Vladivostok |
| Relief | 14 | Himalaja, Tibetanska planota, Gobi, Dekansko višavje, Karakorum, Mount Everest |
| Morja | 9 | Rdeče morje, Perzijski zaliv, Malaška ožina, Južnokitajsko morje, Ohotsko morje |
| Otoki | 7 | Honšu, Hokaido, Borneo, Sumatra, Java, Šrilanka, Tajvan |
| Jezera | 6 | Bajkalsko, Kaspijsko, Aralsko jezero, Balhaš, Mrtvo morje, Isik-Kul |
| Reke | 11 | Jangce, Huang He, Ganges, Ind, Brahmaputra, Mekong, Evfrat, Tigris, Ob, Jenisej, Amur |
| Regije | 10 | Ghawar, Sundarbani, jez Treh sotesk, Šenžen, Bangalore, Kašmirska dolina, delta Mekonga, Šindžjang, Ferganska dolina, Kuzbas |

Regije sledijo gimnazijskemu učnemu načrtu: energetski viri (Ghawar, Kuzbas, jez Treh sotesk), gospodarski preobrat Kitajske in Indije (Šenžen, Bangalore), kmetijstvo in okoljska tveganja (delta Mekonga, Sundarbani, Aralsko jezero) ter politično sporna območja (Kašmir, Šindžjang, Ferganska dolina).

Preverjanje: vse točke vprašanj o državah ležijo znotraj pravega obrisa (`isInsideCountry`), glavna mesta in mesta pa v pričakovani državi. Izjema je Mount Everest, ki leži na meji med Nepalom in Kitajsko in se točkuje do točke.

### 12.4 Geografski podatki

Obrisi držav:

- Skripta `build_americas_countries.mjs` je posplošena v `scripts/build_countries.mjs <americas|asia> <countries.geojson>`. Seznam držav vsake datoteke je v `REGIONS`, poenostavitev in zaokroževanje sta enaka. Za Ameriko da skripta po bajtih enak rezultat kot prej.
- `asia.geo.json` ima 51 držav in ozemelj (673 kB). Indonezija, Filipini in Japonska so poenostavljeni enako kot Kanada.
- Rezultat je v `backend/src/data/asia.geo.json` (točkovanje) in `frontend/ui/api/asia.geo.json` (zemljevid).

Oblike za točkovanje (`scripts/build_feature_shapes.py`):

- Okvir `ASIA = box(25, -12, 180, 82)`; zahodna meja zajame Rdeče morje, vzhodna Kamčatko in Ohotsko morje.
- Posebni primeri: Jangce je v Natural Earth razdeljen na imeni `Chang Jiang` in `Yangtze`, Kaspijsko jezero je morski poligon (`marine`), Aralsko jezero sta danes dve jezeri (`North Aral Sea`, `South Aral Sea`). Sundarbani, Kašmirska dolina, delta Mekonga in Ferganska dolina so regije z obliko.
- Mount Everest je vrh in nima oblike, zato ostane točkovanje do točke.
- Skupno je 241 oblik (1015 kB). Evropske in ameriške oblike so po ponovni gradnji ostale enake (preverjeno po bajtih).

### 12.5 Frontend

| Datoteka | Sprememba |
| --- | --- |
| `ui/api/types.ts` | `Continent` ima `asia` |
| `ui/app/continents.ts` | Pogled `asia: { center: [92, 32], zoom: 2.3 }` |
| `ui/app/gameText.ts` | Ime, kratko ime in opis celine, opisi načinov za Azijo, naslov strani |
| `ui/app/ModePicker.tsx`, `ui.module.css` | Na telefonu stikalo celin pokaže kratka imena (S. Amerika, J. Amerika), da štiri celine ostanejo v eni vrstici; bralnik zaslona prebere polno ime (`aria-label`) |
| `ui/api/apiGeoService.ts` | Vse tri datoteke z obrisi v enem sloju |
| `components/.../EuropeMap.tsx` | Barve azijskih držav v `COUNTRY_COLOR_GROUPS`; razporejene so tako, da se ne ujemajo s sosedami, tudi z Rusijo in Turčijo iz evropskega dela |
| `ui/service/quizService.ts`, `ui/api/mockCountryGuess.ts` | Sporočilo brez strežnika velja za vse celine razen Evrope |

### 12.6 Testiranje

Smoke test ima dva nova sklopa:

| Sklop | Preveri |
| --- | --- |
| Točkovanje v Aziji | Klik v Wuhanu je na Jangceju, Katmandu je v Himalaji, Tokio na Honšuju, Peking ni v Gobiju, New Delhi je v Indiji, Karači ni |
| Azija: igre, lestvice, napake, Ugotovi državo in naloga | Vprašanja so iz Azije, rekord v Evropi ne velja za Azijo, igralec iz Azije ni na evropski lestvici, napake iz Azije niso v evropskem ponavljanju, Ugotovi državo ima azijske države, razredna naloga za Azijo ima samo azijska vprašanja |

Obstoječi test za neveljavno celino zdaj uporablja `antarctica` namesto `asia`. Rezultat: vseh 16 sklopov uspe. Backend in frontend sta brez napak v `tsc`, frontend tudi v `eslint` in `next build`.

### 12.7 Znane omejitve

- Brez strežnika je na voljo samo Evropa (enako kot pri Ameriki).
- Afrike na zemljevidu ni, zato je na pogledu Azije Egipt prazen; Rdeče morje in Sueški prekop sta vidna.
- Male otoške države (Maldivi, Bahrajn) so na pogledu celine zelo majhne; vključene so samo na zemljevidu.
