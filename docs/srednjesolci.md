# Prilagoditev za novo ciljno skupino: srednješolci

Prvotna igra Meridiani je bila namenjena učencem 7.–9. razreda osnovne šole. Nadgradnja jo usmeri k dijakom srednjih šol, predvsem gimnazij, ki se pripravljajo na teste iz geografije in na splošno maturo. Ta dokument utemelji, kako sprememba ciljne skupine vpliva na **motivacijo** in na **uporabniško izkušnjo (UI/UX)**, ter navede, kje v kodi je posamezna odločitev uresničena.

## 1. Kaj se spremeni pri uporabniku

| Lastnost | Osnovnošolec (prej) | Srednješolec (zdaj) | Posledica za zasnovo |
| --- | --- | --- | --- |
| Predznanje | Spoznava države in prestolnice | Pozna osnove, potrebuje relief, vode, regije in gospodarstvo | Novi načini in kategorija Regije |
| Zakaj igra | Igra v razredu, ker jo da učitelj | Ker želi boljšo oceno ali uspeh na maturi | Poudarek na napredku, šibkih področjih in maturitetnem načinu |
| Odnos do nagrajevanja | Ga motivirajo pohvale, emojiji, »raziskovalec« | Otročje nagrajevanje doživlja kot pokroviteljsko | Kratek, neposreden ton, brez emojijev |
| Socialni vpliv | Razred kot celota | Primerjava z vrstniki in prijatelji | Lestvice, razred s kodo, izziv prijatelju |
| Naprava | Šolski računalnik | Večinoma lasten telefon, pogosto zvečer | Postavitev za telefon, temni način |
| Čas | Šolska ura | Kratki odmori, pot z avtobusom | Igra ostane kratka (10 vprašanj), ponavljanje v kratkih serijah |

## 2. Motivacija

Za utemeljitev uporabljamo **teorijo samodeterminacije** (Self-Determination Theory, Deci in Ryan), po kateri notranjo motivacijo podpirajo tri psihološke potrebe: **avtonomija**, **kompetentnost** in **povezanost**. Pri mladostnikih je ključno, da zunanje nagrade (točke, značke) ne izpodrinejo notranje motivacije, zato jih uporabljamo kot povratno informacijo o napredku in ne kot cilj sam po sebi.

### Avtonomija: igralec sam izbere, kaj in kako vadi

- Izbira med desetimi načini, tudi »Vse kategorije« za splošno pripravo (`frontend/ui/app/useGame.ts`, `GAME_MODES`).
- Izbira težavnosti Običajno ali Matura pred vsako igro (`ModePicker.tsx`, `DifficultySwitch`).
- Igra je mogoča brez prijave. Prijava je ponujena kot korist (shranjen napredek), ne kot pogoj; obvezna je samo za Moje napake, ki brez zgodovine nimajo smisla.
- Igralec sam izbere svetel ali temen videz (`ThemeToggle.tsx`).

### Kompetentnost: igralec vidi, da napreduje, in ve, kaj še mora znati

- **Točkovanje do prave oblike** (reka, gorstvo, morje): ocena je poštena, ker klik na Donavo pri Budimpešti šteje kot pravilen, čeprav je točka iz seeda drugje. Nepošteno točkovanje bi zmanjšalo občutek kompetentnosti (`backend/src/featureShapes.ts`).
- Po odgovoru se izriše **cela oblika** (struga reke, obris gorstva) in zanimivost. Napaka tako postane učna priložnost.
- **Profil** pokaže delež pravilnih po kategorijah od najslabše do najboljše in napredek v zadnjih igrah (`ProfileDialog.tsx`, `GET /api/me/stats`). Dijak tako ve, kaj naj vadi, kar je pri pripravi na test pomembnejše od skupnega števila točk.
- **Moje napake** uporabljajo ponavljanje z razmikom (Leitnerjev sistem, intervali 1, 3, 7, 14 in 30 dni), ki je ena najbolje podprtih tehnik učenja za dolgoročno pomnjenje (`backend/src/reviews.ts`). Vprašanje je »obvladano«, ko doseže 4. škatlo, kar se šteje v profilu.
- **Osebni rekord** v povzetku igre: primerjava s samim seboj je za šibkejše dijake bolj motivacijska kot samo lestvica.
- **Maturitetni način** je strožji (manjša toleranca, hitrejše upadanje točk, časovna omejitev). Dijak, ki ga obvlada, ima utemeljen občutek, da je pripravljen. Ločena lestvica preprečuje, da bi bili igralci v različnih težavnostih primerjani med seboj.

### Povezanost: igralec se primerja z ljudmi, ki jih pozna

- **Razred s kodo**: učitelj ustvari razred, dijaki se pridružijo s 6-mestno kodo (brez zamenljivih znakov, ker jo pogosto prepišejo s table). Lestvica razreda je smiselnejša od globalne, kjer bi povprečen dijak videl samo, da je daleč od vrha.
- **Izziv prijatelju**: po igri ustvariš povezavo, prijatelj odigra *ista* vprašanja in rezultata se primerjata. Enaka vprašanja zagotovijo pošteno primerjavo, deljenje prek sistemskega menija na telefonu (Web Share API) pa ustreza temu, kako mladostniki dejansko komunicirajo.
- **Tedenska lestvica** se vsak ponedeljek začne znova, zato ima tudi nov igralec možnost priti na vrh. Pri trajni lestvici bi prvi igralci za vedno zasedli vrh, kar druge demotivira.

### Učitelj: podpora namesto nadzora

Srednješolec vadi večinoma sam, doma in na telefonu, zato učitelj brez podatkov ne ve, kje razred potrebuje razlago. **Analitika razreda** (`ClassAnalytics.tsx`, `backend/src/analytics.ts`) mu pokaže:

- **kategorije razreda** od najslabše do najboljše, da uro ponavljanja nameni temu, kar razredu dejansko ne gre (na primer rekam namesto prestolnicam);
- **najtežja vprašanja** z mediano razdalje klika, ki loči »skoraj zadel« od »sploh ne ve, kje je«;
- **aktivnost po tednih**, ki pokaže, ali dijaki vadijo tudi pred testom ali samo, ko dobijo nalogo;
- **dijake**, ki ne igrajo ali močno zaostajajo za povprečjem, da jim lahko pomaga, preden dobijo slabo oceno.

Odločitve z vidika motivacije in zasebnosti:

- Analitiko vidi **samo učitelj** (lastnik razreda). Dijaki ne vidijo oznak »neaktiven« ali »pod povprečjem« drug pri drugem, ker bi javno označevanje šibkejših škodilo njihovemu občutku kompetentnosti in povezanosti.
- Učitelj vidi samo igre **članov svojega razreda**, ne pa tudi tega, kaj so dijaki počeli zunaj igre.
- Oznake so podlaga za pogovor, ne za oceno: prag je opisan v vmesniku, da učitelj ve, kaj pomenijo.

### Kaj smo zavestno opustili

- Emojiji na karticah, nazivi »Raziskovalec« in pretirane pohvale (»Odlično!«): za mladostnike delujejo otročje in pokroviteljsko (to naj potrdi uporabniški test v poglavju 4).
- Značke za vsako malenkost: preveč zunanjih nagrad lahko zmanjša notranjo motivacijo (učinek prekomerne upravičenosti).
- Javna lestvica z vsemi igralci kot edina primerjava: zamenjali smo jo s tedensko, razredno in osebno primerjavo.

## 3. Uporabniški vmesnik in izkušnja (UI/UX)

| Odločitev | Utemeljitev | Kje v kodi |
| --- | --- | --- |
| Ton besedil: kratko, neposredno, brez emojijev | Srednješolci pričakujejo vmesnik, kot ga poznajo iz aplikacij za odrasle. Besedila so zbrana na enem mestu, da jih lahko oblikovalec spreminja brez programiranja | `frontend/ui/app/gameText.ts` |
| Temni način, privzeto po nastavitvi sistema | Mladostniki pogosto vadijo zvečer na telefonu; temni način zmanjša bleščanje. Izbira se zapomni, skripta v `<head>` prepreči utripanje svetle strani | `themeScript.ts`, `useTheme.ts`, `components/src/theme.css` |
| Barve kot oblikovni žetoni (`--color-*`) | Vse komponente uporabljajo iste spremenljivke, zato temni način deluje povsod. Svetle barvne podlage se v temnem načinu samodejno zatemnijo (`--tint-mix`) | `components/src/theme.css` |
| Postavitev najprej za telefon | Kartice načinov so nižje, da jih je na zaslonu več; na telefonu lestvica ne prekrije rezultata; kartica z zanimivostjo je nad točko, da ne sega čez rob; `100dvh` prepreči, da bi vrstica brskalnika prekrila igro | `ui.module.css`, `page.module.css`, `EuropeMap.tsx` |
| Več informacij na enem zaslonu | Srednješolec prenese več informacij kot učenec: profil ima štiri ključne številke, graf napredka, kategorije in tabelo rekordov v enem pogledu | `ProfileDialog.tsx` |
| Odštevalnik kot vrstica | Preostali čas je viden na prvi pogled, zadnjih 5 s se obarva rdeče; zmanjšanje gibanja (`prefers-reduced-motion`) je upoštevano | `QuestionTimer.tsx` |
| Dostopnost | Segmentni gumbi so `role="radio"`, vidni fokus, opisni `aria-label`, `lang="sl"` | `ModePicker.tsx`, `layout.tsx` |

## 4. Kako preverimo, ali sprememba deluje

Predlagamo kratek uporabniški test s 5 dijaki (2. do 4. letnik):

1. Naloga brez navodil: »Vadi reke za test.« Merimo, ali najdejo način Reke in jezera ter maturitetni način.
2. Po treh igrah: »Kje vidiš, kaj ti gre najslabše?« Merimo, ali najdejo profil in kategorije.
3. Izziv prijatelju med dvema dijakoma na telefonih.
4. Kratek vprašalnik (lestvica 1–5): zanimivost, občutek napredka, ali bi igro uporabljali sami doma.

Rezultate testa vključimo v skupinsko poročilo.
