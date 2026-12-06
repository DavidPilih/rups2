# Meridiani

Učna igra iz geografije Evrope, Severne in Južne Amerike ter Azije za srednješolce in maturante. Igralec izbere celino, dobi nalogo, klikne na zemljevid in vidi pravilni odgovor, točke in zanimivost iz učne snovi. Projekt je nadgradnja igre, ki je bila prvotno namenjena 7.–9. razredu osnovne šole.

## Kaj je novega v nadgradnji

| Področje | Kaj prinaša |
| --- | --- |
| Shranjevanje rezultatov | Igro vodi strežnik (`/api/quiz`), točke se računajo na strežniku, rezultati prijavljenih igralcev gredo v bazo |
| Lestvice | Tedenska in vseh časov, po načinih in težavnosti, lestvica razreda; lastno mesto, tudi če nisi med prvimi 20 |
| Profil | Število iger, delež pravilnih, zaporedni dnevi, napredek v zadnjih igrah, najšibkejše kategorije, rekordi |
| Novi načini | Relief, Reke in jezera, Morja in otoki, Regije (gimnazijski učni načrt), Vse kategorije |
| Točkovanje do oblike | Pri rekah, gorstvih, morjih, jezerih in otokih šteje razdalja do prave oblike (Natural Earth), ki se po odgovoru izriše na zemljevidu |
| Maturitetni način | Brez namigov, 25 s na vprašanje (preverja tudi strežnik), strožje točkovanje, ločena lestvica |
| Moje napake | Ponavljanje z razmikom (Leitnerjev sistem): zgrešena vprašanja se vračajo po 1, 3, 7, 14 in 30 dneh |
| Razredi | Učitelj ustvari razred, deli kodo, člani vidijo razredno lestvico |
| Analitika razreda | Učitelj vidi šibke kategorije razreda, najtežja vprašanja, aktivnost po tednih in dijake, ki zaostajajo ali ne igrajo |
| Izziv prijatelju | Povezava `?izziv=...` z enakimi vprašanji in primerjavo rezultatov |
| UI/UX | Odrasel ton besedil brez emojijev, temni način, prilagoditev za telefon |
| Severna in Južna Amerika | Stikalo celine pri izbiri načina; vsi načini, lestvice, napake, izzivi in razredne naloge delujejo za vsako celino posebej (226 novih vprašanj, 28 držav za Ugotovi državo) |
| Azija | Četrta celina z vsemi načini, lestvicami, napakami, izzivi in nalogami (107 vprašanj, 50 oblik za točkovanje, 35 držav za Ugotovi državo) |

Utemeljitev sprememb za novo ciljno skupino je v [docs/srednjesolci.md](docs/srednjesolci.md), tehnični pregled pa v [docs/nadgradnja.md](docs/nadgradnja.md).

| Mapa | Vsebina |
| --- | --- |
| `frontend` | Aplikacija (Next.js) in knjižnica komponent |
| `backend` | API (Express) in baza (PostgreSQL z Drizzle) |
| `mock` | Prvi prototip, ni del Dockerja |

## Zagon z Dockerjem

Potrebuješ samo Docker Desktop. V korenu repozitorija zaženi:

```bash
docker compose up --build -d
```

Prvi zagon traja nekaj minut, ker se gradita sliki. Ukaz se konča, ko sta baza in API pripravljena. Backend ob vsakem zagonu sam izvede migracije in napolni vprašanja, datotek `.env` ni treba ustvarjati.

| Storitev | Naslov |
| --- | --- |
| Aplikacija | [http://localhost:3000](http://localhost:3000) |
| API | [http://localhost:8080/api](http://localhost:8080/api/questions?type=cities) |
| Baza | `localhost:5434` |

Po `git pull` isti ukaz zaženi znova, da se sliki posodobita. Nove migracije se izvedejo same ob zagonu backenda.

Ko teče API, lahko celoten potek (igre, lestvice, napake, razrede, izzive) preveriš z `npm run test:smoke` v mapi `backend`.

## Uporabni ukazi

| Ukaz | Kaj naredi |
| --- | --- |
| `docker compose ps` | Pokaže stanje storitev |
| `docker compose logs -f backend` | Sproti izpisuje dnevnik backenda |
| `docker compose down` | Ustavi vse, podatki v bazi ostanejo |
| `docker compose down -v` | Ustavi vse in **izbriše podatke v bazi** |

## Nastavitve

Privzete vrednosti so primerne za razvoj. Če jih želiš spremeniti, jih zapiši v datoteko `.env` v korenu repozitorija.

| Spremenljivka | Privzeto | Opomba |
| --- | --- | --- |
| `FRONTEND_PORT` | `3000` | Ob spremembi prilagodi tudi `CORS_ORIGIN` |
| `BACKEND_PORT` | `8080` | Ob spremembi prilagodi tudi `PUBLIC_API_URL` |
| `DB_PORT` | `5434` | Vrata baze na tvojem računalniku |
| `PUBLIC_API_URL` | `http://localhost:8080/api` | Naslov API-ja, ki ga kliče brskalnik. Zapeče se ob gradnji, zato je po spremembi potreben `--build` |
| `CORS_ORIGIN` | `http://localhost:3000` | Naslov aplikacije, ki sme klicati API |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | `meridiani` | Veljajo ob prvem ustvarjanju baze. Na strežniku nastavi svoje geslo |
| `JWT_SECRET` | Vrednost za razvoj | Ključ za podpisovanje žetonov, vsaj 32 znakov. Na strežniku nastavi svojo naključno vrednost |

## Razvoj brez Dockerja

Med razvojem je priročno, da v Dockerju teče samo baza, backend in frontend pa lokalno. Vsebnika aplikacije in API-ja zasedata vrata 3000 in 8080, zato ju prej ustavi:

```bash
docker compose stop frontend backend
```

Navodila so v [backend/README.md](backend/README.md) in [frontend/README.md](frontend/README.md).
