import type { Continent, Difficulty, LeaderboardMode, LngLat, QuizMode } from '@/api/types';

// Besedila so namenjena srednješolcem: neposredna, kratka, brez otroškega nagrajevanja.
// Poudarek je na napredku in pripravi na test oziroma maturo (glej docs/srednjesolci.md).

type ModeText = { name: string; short: string; description: string; tag: string };

const modeTexts: Record<QuizMode | 'guess_country', ModeText> = {
  capitals: {
    name: 'Glavna mesta',
    short: 'Prestolnice',
    description: 'Vseh 44 evropskih prestolnic, tudi tiste, ki jih ljudje radi zamešajo.',
    tag: 'Osnove',
  },
  countries: {
    name: 'Države',
    short: 'Države',
    description: 'Klik mora pasti znotraj meja države.',
    tag: 'Osnove',
  },
  cities: {
    name: 'Večja mesta',
    short: 'Mesta',
    description: 'Gospodarska, pristaniška in zgodovinska središča.',
    tag: 'Osnove',
  },
  landforms: {
    name: 'Relief',
    short: 'Relief',
    description: 'Gorstva, nižine, polotoki in vulkani. Šteje razdalja do roba območja.',
    tag: 'Oblike',
  },
  waters: {
    name: 'Reke in jezera',
    short: 'Vode',
    description: 'Klikni kjerkoli na reko ali jezero. Šteje razdalja do struge, ne do ene točke.',
    tag: 'Oblike',
  },
  seas: {
    name: 'Morja in otoki',
    short: 'Morja',
    description: 'Morja, zalivi, ožine in otoki z njihovimi pravimi obrisi.',
    tag: 'Oblike',
  },
  regions: {
    name: 'Regije',
    short: 'Regije',
    description: 'Gospodarske in kulturne regije iz učnega načrta za gimnazije: Porurje, Randstad, Mezzogiorno …',
    tag: 'Matura',
  },
  mix: {
    name: 'Vse kategorije',
    short: 'Mešano',
    description: 'Naključna vprašanja iz vseh kategorij. Najboljša priprava na test.',
    tag: 'Izziv',
  },
  mistakes: {
    name: 'Moje napake',
    short: 'Napake',
    description: 'Vprašanja, ki si jih zgrešil, se vračajo v vedno daljših presledkih, dokler jih ne obvladaš.',
    tag: 'Ponavljanje',
  },
  guess_country: {
    name: 'Ugotovi državo',
    short: 'Ugotovi',
    description: 'Država je označena na zemljevidu. Vpiši ime, štoparica teče.',
    tag: 'Hitrost',
  },
};

// Opisi načinov, ki se razlikujejo po celini; ostali načini imajo skupen opis
const continentModeDescriptions: Record<Continent, Partial<Record<QuizMode, string>>> = {
  europe: {},
  north_america: {
    capitals: 'Prestolnice Severne in Srednje Amerike ter Karibov, od Ottawe do Port of Spaina.',
    regions: 'Silicijeva dolina, Rjavi pas, koruzni pas, makiladore, Panamski prekop …',
  },
  south_america: {
    capitals: 'Prestolnice vseh 12 držav; pri Boliviji šteje tudi Sucre.',
    regions: 'Lok krčenja Amazonije, litijev trikotnik, Itaipú, Chuquicamata …',
  },
  asia: {
    capitals: 'Prestolnice od Tbilisija do Tokia in od Astane do Džakarte.',
    countries: 'Rusija in Turčija sta pri Evropi. Klik mora pasti znotraj meja države.',
    regions: 'Ghawar, Sundarbani, jez Treh sotesk, Šenžen, Ferganska dolina …',
  },
};

// short: krajše ime za stikalo celin na telefonu
const continents: Record<Continent, { name: string; short: string; description: string }> = {
  europe: { name: 'Evropa', short: 'Evropa', description: 'Od Islandije do Urala in Kavkaza' },
  north_america: { name: 'Severna Amerika', short: 'S. Amerika', description: 'Z Mehiko, Srednjo Ameriko in Karibi' },
  south_america: { name: 'Južna Amerika', short: 'J. Amerika', description: 'Od Kolumbije do Ognjene zemlje' },
  asia: { name: 'Azija', short: 'Azija', description: 'Od Kavkaza in Arabije do Japonske; Rusija in Turčija sta pri Evropi' },
};

const categoryNames: Record<string, string> = {
  capitals: 'Glavna mesta',
  countries: 'Države',
  cities: 'Mesta',
  landforms: 'Relief',
  rivers: 'Reke',
  lakes: 'Jezera',
  seas: 'Morja',
  islands: 'Otoki',
  regions: 'Regije',
};

export const gameText = {
  metadata: {
    title: 'Meridiani | Geografija Evrope, Amerike in Azije',
    description:
      'Vadi geografijo Evrope, Severne in Južne Amerike ter Azije na zemljevidu: prestolnice, relief, reke, morja in regije. Za srednješolce in maturante.',
  },
  modeTexts,
  categoryNames,
  continents,
  continentLabel: 'Celina',
  difficulty: {
    label: 'Težavnost',
    options: {
      standard: { name: 'Običajno', description: 'Z namigi, brez časovne omejitve' },
      matura: { name: 'Matura', description: 'Brez namigov, 25 s na vprašanje, strožje točkovanje' },
    } satisfies Record<Difficulty, { name: string; description: string }>,
  },
  modes: {
    startAction: 'Začni',
    loadingAction: 'Nalaganje …',
    actionArrow: '→',
    loginRequired: 'Prijava potrebna',
    mistakesDue: (count: number) => (count === 0 ? 'Trenutno nič za ponoviti' : `Za ponoviti: ${count}`),
  },
  leaderboard: {
    tabsLabel: 'Lestvice po načinu igre',
    loadingState: 'Nalaganje lestvice …',
    eyebrow: 'LESTVICA',
    title: 'Najboljši rezultati',
    subtitle: 'Šteje najboljša igra vsakega igralca.',
    periods: { week: 'Ta teden', all: 'Vse čase' },
    scopeLabel: 'Prikaži',
    everyone: 'Vsi igralci',
    scoreNote: 'Najboljši rezultat',
    youLabel: 'TI',
    pointsLabel: 'točk',
    emptyState: 'Tu še ni rezultatov. Prvi rezultat bo tvoj.',
    currentPlayerSummary: (rank: number) => `Trenutno si ${rank}.`,
    playerRank: (rank: number, score: number) => `Tvoje mesto: ${rank}. (${score.toLocaleString('sl-SI')} točk)`,
    loginHint: 'Prijavi se, da gre tvoj rezultat na lestvico.',
  },
  map: {
    loadingState: 'Nalaganje zemljevida …',
  },
  results: {
    heading: 'Rezultat',
    pointsLabel: (maximumPoints: number) => `od ${maximumPoints.toLocaleString('sl-SI')} točk`,
    resultMessage: (correctAnswers: number, totalQuestions: number, percentage: number) =>
      `${correctAnswers}/${totalQuestions} pravilnih (${percentage} %)`,
    correctLabel: 'Pravilno',
    partiallyCorrectLabel: 'Blizu',
    incorrectLabel: 'Napačno',
    reviewLabel: 'Pregled',
    answersHeading: 'Pregled odgovorov',
    questionLabel: (questionNumber: number) => `${questionNumber}.`,
    correctAnswerLabel: (answer: string) => `Pravilno: ${answer}`,
    pointsUnit: 'točk',
    replayLabel: 'Nova igra',
    distanceLabels: ['Odmik:', 'Odmik:'] as [string, string],
    timedOut: 'Čas je potekel',
    personalBest: 'Nov osebni rekord',
    previousBest: (score: number) => `Tvoj rekord: ${score.toLocaleString('sl-SI')}`,
    weeklyRank: (rank: number) => `${rank}. mesto ta teden`,
    notSaved: 'Rezultat ni shranjen. Prijavi se, da ti štejejo igre in napredek.',
    incomplete: 'Igra ni dokončana, zato rezultat ne gre na lestvico.',
    challengeAction: 'Izzovi prijatelja',
    challengeCreating: 'Ustvarjam povezavo …',
    challengeCopied: 'Povezava je kopirana. Pošlji jo prijatelju.',
    challengeLink: (url: string) => `Povezava do izziva: ${url}`,
    mistakesHint: (count: number) => `${count} vprašanj je šlo v ponavljanje (Moje napake).`,
  },
  playerName: 'Gost',
  playerPointsLabel: 'Točke',
  question: {
    label: (questionNumber: number, totalQuestions: number) => `${questionNumber} / ${totalQuestions}`,
    selectedAnswerLabel: 'Izbrano:',
    checkingAnswerLabel: 'Preverjanje …',
    submitLabel: 'Oddaj',
    nextLabel: 'Naprej',
    timeLeft: (seconds: number) => `${seconds} s`,
    timeLabel: 'Preostali čas',
  },
  countryGuess: {
    label: (questionNumber: number, totalQuestions: number) => `${questionNumber} / ${totalQuestions}`,
    prompt: 'Katera država je označena?',
    inputLabel: 'Ime označene države',
    placeholder: 'Ime države',
    skipLabel: 'Preskoči',
    wrongAnswer: 'Ne. Poskusi znova ali preskoči.',
    previousCorrect: (country: string) => `Pravilno: ${country}`,
    previousSkipped: (country: string) => `Bila je: ${country}`,
    skippedAnswer: 'Preskočeno',
    submittedAnswer: (answer: string) => `Tvoj odgovor: ${answer}`,
    hitsLabel: 'Zadetki',
    timeLabel: 'Čas',
    results: {
      pointsLabel: (totalQuestions: number) => `od ${totalQuestions} držav`,
      resultMessage: (correctAnswers: number, totalQuestions: number) =>
        `Prepoznal si ${correctAnswers} od ${totalQuestions} držav.`,
      pointsUnit: 'od 1',
    },
    score: (score: number) => `${score.toLocaleString('sl-SI')} točk za lestvico (100 na državo + bonus za hitrost)`,
  },
  errors: {
    unknown: 'Prišlo je do napake. Poskusi znova.',
    mapApiFallback: (error: string) =>
      `Podatkov zemljevida ni bilo mogoče naložiti iz API-ja. Uporabljen bo priloženi zemljevid. ${error}`,
    leaderboardUnavailable: (error: string) => `Lestvica trenutno ni na voljo. ${error}`,
    noQuestions: 'Za ta način še ni vprašanj.',
    loadQuestions: (error: string) => `Igre ni bilo mogoče začeti. ${error}`,
    checkAnswer: (error: string) => `Odgovora ni bilo mogoče preveriti. ${error}`,
    updateGame: (error: string) => `Igre ni bilo mogoče posodobiti. ${error}`,
    challenge: (error: string) => `Izziva ni bilo mogoče odpreti. ${error}`,
  },
  feedback: {
    correct: 'Pravilno.',
    partiallyCorrect: 'Blizu.',
    correctLocation: (coordinates: string) => `Pravilna lokacija je ${coordinates}.`,
  },
  instructions: {
    backLabel: 'Nazaj',
    eyebrow: 'KAKO DELUJE',
    title: 'Klikni na zemljevid. Bližje kot si, več točk dobiš.',
    description: 'Vsaka igra ima 10 vprašanj in največ 10.000 točk.',
    steps: [
      {
        title: 'Izberi celino, način in težavnost.',
        description: 'Evropa, Severna ali Južna Amerika ali Azija. Običajno ima namige in nima časovne omejitve. Matura je brez namigov, s 25 s na vprašanje in strožjim točkovanjem.',
      },
      {
        title: 'Klikni in oddaj.',
        description: 'Pri rekah, gorstvih in morjih šteje razdalja do prave oblike, zato je dovolj klik kamorkoli na reko ali v gorstvo.',
      },
      {
        title: 'Ponavljaj napake.',
        description: 'Zgrešena vprašanja se ti vračajo v načinu Moje napake, dokler jih ne znaš. V profilu vidiš, katere kategorije ti gredo najslabše.',
      },
      {
        title: 'Primerjaj se.',
        description: 'Tedenska lestvica, lestvica razreda s kodo in izziv prijatelju z enakimi vprašanji.',
      },
    ],
  },
  controls: {
    pause: 'Premor',
    stop: 'Končaj igro',
    back: 'Nazaj',
    pausedEyebrow: 'PREMOR',
    readyEyebrow: 'NOVA IGRA',
    pausedTitle: 'Igra je ustavljena',
    chooseModeTitle: 'Kaj boš vadil?',
    pausedDescription: 'Nadaljuj ali začni znova.',
    chooseModeDescription: 'Izberi celino, težavnost in način.',
    resume: 'Nadaljuj',
    newGame: 'Nova igra',
  },
  theme: {
    toDark: 'Vklopi temni način',
    toLight: 'Vklopi svetli način',
  },
  profile: {
    openLabel: 'Profil',
    closeLabel: 'Zapri',
    eyebrow: 'PROFIL',
    loading: 'Nalaganje statistike …',
    games: 'Odigranih iger',
    accuracy: 'Pravilnih',
    streak: 'Zaporednih dni',
    mastered: 'Obvladanih vprašanj',
    mistakes: 'Za ponoviti',
    reviewNow: (count: number) => `Ponovi ${count} vprašanj`,
    reviewContinent: (count: number, continent: string) => `${continent}: ponovi ${count}`,
    noReview: 'Nič ni na vrsti za ponavljanje.',
    progressTitle: 'Zadnje igre',
    progressEmpty: 'Odigraj nekaj iger in tu boš videl svoj napredek.',
    progressLabel: 'Delež pravilnih odgovorov v zadnjih igrah',
    weakestTitle: 'Kategorije',
    weakestHint: 'Od najslabše do najboljše. Vadi tisto na vrhu.',
    bestTitle: 'Najboljši rezultati',
    modeColumn: 'Način',
    bestColumn: 'Rekord',
    gamesColumn: 'Iger',
    accuracyColumn: 'Pravilnih',
    classesTitle: 'Razredi',
    classesHint: 'Učitelj ustvari razred in deli kodo. Člani vidijo razredno lestvico.',
    noClasses: 'Nisi v nobenem razredu.',
    joinLabel: 'Koda razreda',
    joinPlaceholder: 'npr. K7PQ2M',
    joinAction: 'Pridruži se',
    createLabel: 'Ime novega razreda',
    createPlaceholder: 'npr. 3. b Gimnazija Celje',
    createAction: 'Ustvari razred',
    members: (count: number) => (count === 1 ? '1 član' : count === 2 ? '2 člana' : count < 5 ? `${count} člani` : `${count} članov`),
    ownerBadge: 'Tvoj razred',
    code: 'Koda',
    copyCode: 'Kopiraj kodo',
    copied: 'Kopirano',
    leave: 'Zapusti',
    deleteClass: 'Izbriši',
    confirmDelete: 'Razred bo izbrisan za vse člane. Nadaljujem?',
    assignmentsAction: 'Naloge',
    analyticsAction: 'Analitika',
  },
  analytics: {
    title: 'Analitika razreda',
    hint: 'Vse dokončane igre na zemljevidu, ki so jih dijaki odigrali: proste igre, naloge in izzivi. Tvoje igre niso štete.',
    loading: 'Nalaganje analitike …',
    allContinents: 'Vse celine',
    noStudents: 'V razredu še ni dijakov. Deli kodo razreda, da se pridružijo.',
    noGames: 'Dijaki še niso dokončali nobene igre za izbrano celino.',
    students: 'Dijakov',
    activeThisWeek: 'Aktivnih ta teden',
    games: 'Dokončanih iger',
    accuracy: 'Pravilnih',
    weeklyTitle: 'Aktivnost po tednih',
    weeklyLabel: 'Število dokončanih iger v zadnjih osmih tednih',
    weekTooltip: (week: string, games: number, students: number) => `Teden od ${week}: ${games} iger, ${students} dijakov`,
    categoriesTitle: 'Kategorije razreda',
    categoriesHint: 'Od najslabše do najboljše. Kategorija na vrhu potrebuje največ razlage.',
    hardestTitle: 'Najtežja vprašanja',
    hardestHint: (min: number) => `Vprašanja z najmanjšim deležem pravilnih, z vsaj ${min} odgovori.`,
    hardestEmpty: 'Premalo odgovorov za zanesljivo oceno posameznih vprašanj.',
    questionColumn: 'Vprašanje',
    correctColumn: 'Pravilnih',
    partialColumn: 'Delno',
    answersColumn: 'Odgovorov',
    distanceColumn: 'Mediana',
    studentsTitle: 'Dijaki',
    studentsHint: (days: number, points: number) =>
      `Neaktiven: brez igre ${days} dni ali več. Pod povprečjem: delež pravilnih vsaj ${points} odstotnih točk pod povprečjem razreda.`,
    studentColumn: 'Dijak',
    gamesColumn: 'Iger',
    weakestColumn: 'Najšibkejše',
    lastPlayedColumn: 'Zadnja igra',
    inactive: 'Neaktiven',
    belowAverage: 'Pod povprečjem',
    never: 'še ni igral',
    daysAgo: (days: number) =>
      days === 0 ? 'danes' : days === 1 ? 'včeraj' : days === 2 ? 'pred 2 dnevoma' : `pred ${days} dnevi`,
  },
  challenge: {
    eyebrow: 'IZZIV',
    title: (creator: string) => `${creator} te izziva`,
    description: (mode: string, difficulty: string, score: number, total: number) =>
      `${mode} (${difficulty}), ${total} vprašanj. Rezultat za premagati: ${score.toLocaleString('sl-SI')} točk.`,
    accept: 'Sprejmi izziv',
    dismiss: 'Ne zdaj',
    resultsTitle: 'Rezultati izziva',
    you: 'ti',
    won: 'Zmagal si izziv.',
    lost: (difference: number) => `Do zmage ti je manjkalo ${difference.toLocaleString('sl-SI')} točk.`,
    tie: 'Izenačeno.',
  },
  auth: {
    eyebrow: 'MERIDIANI',
    openLabel: 'Prijava',
    logoutLabel: 'Odjava',
    closeLabel: 'Zapri',
    emailLabel: 'E-pošta',
    usernameLabel: 'Uporabniško ime',
    passwordLabel: 'Geslo',
    passwordHint: 'Vsaj 8 znakov',
    showPassword: 'Pokaži geslo',
    hidePassword: 'Skrij geslo',
    login: {
      title: 'Prijava',
      description: 'Da se ti shranjujejo rezultati, napake in napredek.',
      submit: 'Prijavi se',
      switchQuestion: 'Še nimaš računa?',
      switchAction: 'Ustvari ga',
    },
    register: {
      title: 'Nov račun',
      description: 'Uporabniško ime vidijo drugi na lestvici.',
      submit: 'Ustvari račun',
      switchQuestion: 'Že imaš račun?',
      switchAction: 'Prijavi se',
    },
    errors: {
      email: 'Vpiši veljaven e-poštni naslov.',
      username: 'Uporabniško ime ima od 3 do 50 znakov: črke, številke, pike, vezaje in podčrtaje.',
      passwordRequired: 'Vpiši geslo.',
      passwordLength: 'Geslo mora imeti od 8 do 128 znakov.',
      unavailable: 'Strežnik trenutno ni dosegljiv. Poskusi znova.',
    },
  },
  footer: {
    name: 'Meridiani',
    description: 'Geografija Evrope in Amerike za srednje šole',
  },
} as const;

export const modeName = (mode: QuizMode | LeaderboardMode) => modeTexts[mode].name;

export const continentName = (continent: Continent) => continents[continent].name;

// Ime načina s celino, npr. »Glavna mesta · Severna Amerika«
export const modeWithContinent = (mode: QuizMode | LeaderboardMode, continent: Continent) =>
  `${modeName(mode)} · ${continentName(continent)}`;

export const modeDescription = (mode: QuizMode | 'guess_country', continent: Continent) =>
  (mode !== 'guess_country' && continentModeDescriptions[continent][mode]) || modeTexts[mode].description;

export const formatTime = (milliseconds: number) => {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
};

export const formatDistance = (distanceKm: number) =>
  distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${Math.round(distanceKm).toLocaleString('sl-SI')} km`;

export const formatCoordinates = ({ lng, lat }: LngLat) => `${lat.toFixed(2)}, ${lng.toFixed(2)}`;

export const formatPlaceName = (city: string | undefined, country: string | undefined, coordinates: LngLat) =>
  city && country ? `${city}, ${country}` : (country ?? formatCoordinates(coordinates));
