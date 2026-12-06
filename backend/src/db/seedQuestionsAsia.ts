import type { NewQuestion } from "./schema.js";

// Azija. Številke so 300000 + kategorija × 1000 + zaporedna številka (kategorije kot pri Evropi).
// Rusija in Turčija sta v europe.geo.json, zato nista med vprašanji o državah; reke, jezera in
// relief v azijskem delu Rusije (Sibirija) so med vprašanji, ker se točkujejo do oblike.
const question = (q: Omit<NewQuestion, "continent" | "answer"> & { country?: string | null }): NewQuestion => ({
  ...q,
  continent: "asia",
  answer: null,
  country: q.country ?? null,
});

export const seedQuestionsAsia: NewQuestion[] = [
  // Glavna mesta
  question({ id: 301001, category: "capitals", prompt: "Poišči Peking", hint: "", fact: "Glavno mesto Kitajske; v središču je Prepovedano mesto, nekdanja cesarska palača dinastij Ming in Čing.", lng: 116.4074, lat: 39.9042 }),
  question({ id: 301002, category: "capitals", prompt: "Poišči Tokio", hint: "", fact: "Glavno mesto Japonske in središče največje mestne aglomeracije na svetu z okoli 37 milijoni prebivalcev; do leta 1868 se je imenovalo Edo.", lng: 139.6917, lat: 35.6895 }),
  question({ id: 301003, category: "capitals", prompt: "Poišči Seul", hint: "", fact: "Glavno mesto Južne Koreje ob reki Han; v njegovi aglomeraciji živi skoraj polovica prebivalcev države.", lng: 126.978, lat: 37.5665 }),
  question({ id: 301004, category: "capitals", prompt: "Poišči Pjongjang", hint: "", fact: "Glavno mesto Severne Koreje ob reki Taedong; v državo je dostop za tujce močno omejen.", lng: 125.7625, lat: 39.0392 }),
  question({ id: 301005, category: "capitals", prompt: "Poišči New Delhi", hint: "", fact: "Glavno mesto Indije, ki so ga Britanci načrtno zgradili med letoma 1911 in 1931 kot novo prestolnico Britanske Indije namesto Kalkute.", lng: 77.209, lat: 28.6139 }),
  question({ id: 301006, category: "capitals", prompt: "Poišči Islamabad", hint: "", fact: "Načrtno zgrajeno glavno mesto Pakistana iz 60. let 20. stoletja, ki je nadomestilo Karači.", lng: 73.0479, lat: 33.6844 }),
  question({ id: 301007, category: "capitals", prompt: "Poišči Kabul", hint: "", fact: "Glavno mesto Afganistana na okoli 1800 m nadmorske višine, v dolini med gorami Hindukuša.", lng: 69.2075, lat: 34.5553 }),
  question({ id: 301008, category: "capitals", prompt: "Poišči Teheran", hint: "", fact: "Glavno mesto Irana ob južnem vznožju gorovja Elburz, na okoli 1200 m nadmorske višine.", lng: 51.389, lat: 35.6892 }),
  question({ id: 301009, category: "capitals", prompt: "Poišči Bagdad", hint: "", fact: "Glavno mesto Iraka ob reki Tigris; od 8. do 13. stoletja je bilo središče abasidskega kalifata.", lng: 44.3661, lat: 33.3152 }),
  question({ id: 301010, category: "capitals", prompt: "Poišči Rijad", hint: "", fact: "Glavno mesto Savdske Arabije sredi Arabskega polotoka; iz oaze je v 20. stoletju zraslo v velemesto z denarjem od nafte.", lng: 46.6753, lat: 24.7136 }),
  question({ id: 301011, category: "capitals", prompt: "Poišči Astano", hint: "", fact: "Glavno mesto Kazahstana od leta 1997, ko je nadomestila Almati; med letoma 2019 in 2022 se je imenovala Nur-Sultan.", lng: 71.4491, lat: 51.1694 }),
  question({ id: 301012, category: "capitals", prompt: "Poišči Taškent", hint: "", fact: "Glavno mesto Uzbekistana in največje mesto Srednje Azije; leži ob nekdanji svilni poti.", lng: 69.2401, lat: 41.2995 }),
  question({ id: 301013, category: "capitals", prompt: "Poišči Ulan Bator", hint: "", fact: "Glavno mesto Mongolije, ki velja za najhladnejšo prestolnico na svetu; v njem živi skoraj polovica prebivalcev države.", lng: 106.9057, lat: 47.8864 }),
  question({ id: 301014, category: "capitals", prompt: "Poišči Hanoj", hint: "", fact: "Glavno mesto Vietnama ob Rdeči reki na severu države.", lng: 105.8342, lat: 21.0278 }),
  question({ id: 301015, category: "capitals", prompt: "Poišči Bangkok", hint: "", fact: "Glavno mesto Tajske ob reki Chao Phraya; ker črpajo podtalnico, se tla pod mestom pogrezajo.", lng: 100.5018, lat: 13.7563 }),
  question({ id: 301016, category: "capitals", prompt: "Poišči Džakarto", hint: "", fact: "Glavno mesto Indonezije na otoku Java; ker se pogreza in je prenaseljena, na Borneu gradijo novo prestolnico Nusantara.", lng: 106.8456, lat: -6.2088 }),
  question({ id: 301017, category: "capitals", prompt: "Poišči Manilo", hint: "", fact: "Glavno mesto Filipinov ob Manilskem zalivu na otoku Luzon; eno najgosteje poseljenih mest na svetu.", lng: 120.9842, lat: 14.5995 }),
  question({ id: 301018, category: "capitals", prompt: "Poišči Tbilisi", hint: "", fact: "Glavno mesto Gruzije ob reki Kuri, na južni strani Velikega Kavkaza.", lng: 44.7833, lat: 41.7151 }),

  // Države
  question({ id: 302001, category: "countries", prompt: "Poišči Kitajsko", hint: "", fact: "Država z okoli 1,4 milijarde prebivalcev; leta 2023 jo je po številu prebivalcev prehitela Indija.", lng: 103.0, lat: 34.0, country: "China" }),
  question({ id: 302002, category: "countries", prompt: "Poišči Indijo", hint: "", fact: "Od leta 2023 država z največ prebivalci na svetu in največja demokracija.", lng: 78.5, lat: 22.0, country: "India" }),
  question({ id: 302003, category: "countries", prompt: "Poišči Japonsko", hint: "", fact: "Otoška država na stiku štirih litosferskih plošč, zato so potresi, cunamiji in ognjeniški izbruhi pogosti.", lng: 138.5, lat: 36.2, country: "Japan" }),
  question({ id: 302004, category: "countries", prompt: "Poišči Mongolijo", hint: "", fact: "Najredkeje poseljena samostojna država na svetu; velik del prebivalcev se še vedno ukvarja z nomadsko živinorejo.", lng: 103.0, lat: 46.5, country: "Mongolia" }),
  question({ id: 302005, category: "countries", prompt: "Poišči Kazahstan", hint: "", fact: "Največja država na svetu brez dostopa do oceana; v njem je kozmodrom Bajkonur, s katerega je leta 1961 poletel Jurij Gagarin.", lng: 67.0, lat: 48.0, country: "Kazakhstan" }),
  question({ id: 302006, category: "countries", prompt: "Poišči Iran", hint: "", fact: "Večino države zavzema Iranska planota; ima ene največjih zalog nafte in zemeljskega plina na svetu.", lng: 54.0, lat: 32.5, country: "Iran" }),
  question({ id: 302007, category: "countries", prompt: "Poišči Irak", hint: "", fact: "Na njegovem ozemlju je Mezopotamija med Evfratom in Tigrisom, ena od zibelk civilizacije.", lng: 43.7, lat: 33.0, country: "Iraq" }),
  question({ id: 302008, category: "countries", prompt: "Poišči Savdsko Arabijo", hint: "", fact: "Največja država Arabskega polotoka z enimi največjih zalog nafte na svetu; v njej sta Meka in Medina.", lng: 45.0, lat: 24.0, country: "Saudi Arabia" }),
  question({ id: 302009, category: "countries", prompt: "Poišči Afganistan", hint: "", fact: "Gorata celinska država, ki jo prečka Hindukuš; stoletja je bila križišče poti med Srednjo in Južno Azijo.", lng: 66.0, lat: 34.0, country: "Afghanistan" }),
  question({ id: 302010, category: "countries", prompt: "Poišči Pakistan", hint: "", fact: "Država ob reki Ind, ki je nastala leta 1947 ob razdelitvi Britanske Indije.", lng: 69.5, lat: 29.5, country: "Pakistan" }),
  question({ id: 302011, category: "countries", prompt: "Poišči Tajsko", hint: "", fact: "Edina država jugovzhodne Azije, ki ni bila nikoli evropska kolonija.", lng: 101.0, lat: 15.5, country: "Thailand" }),
  question({ id: 302012, category: "countries", prompt: "Poišči Vietnam", hint: "", fact: "Dolga, ozka država ob Južnokitajskem morju; drugi največji proizvajalec kave na svetu in velik izvoznik riža.", lng: 105.5, lat: 21.5, country: "Vietnam" }),
  question({ id: 302013, category: "countries", prompt: "Poišči Indonezijo", hint: "", fact: "Največja otoška država na svetu z več kot 17 000 otoki in država z največ muslimanskimi prebivalci.", lng: 113.9, lat: -0.5, country: "Indonesia" }),
  question({ id: 302014, category: "countries", prompt: "Poišči Filipine", hint: "", fact: "Otoška država z več kot 7000 otoki; poleg Vzhodnega Timorja edina pretežno katoliška država v Aziji.", lng: 121.0, lat: 16.0, country: "Philippines" }),
  question({ id: 302015, category: "countries", prompt: "Poišči Mjanmar", hint: "", fact: "Nekdanja Burma; osrednji del države namaka reka Iravadi.", lng: 96.0, lat: 21.0, country: "Myanmar" }),
  question({ id: 302016, category: "countries", prompt: "Poišči Nepal", hint: "", fact: "V njem ali na njegovi meji je osem od desetih najvišjih vrhov na svetu, tudi Mount Everest.", lng: 84.0, lat: 28.2, country: "Nepal" }),
  question({ id: 302017, category: "countries", prompt: "Poišči Uzbekistan", hint: "", fact: "Ena od dveh dvojno celinskih držav na svetu (obdajajo jo samo države brez morja); slovi po mestih svilne poti Samarkand in Buhara.", lng: 64.0, lat: 41.5, country: "Uzbekistan" }),
  question({ id: 302018, category: "countries", prompt: "Poišči Gruzijo", hint: "", fact: "Država na južnem pobočju Velikega Kavkaza; vino tu pridelujejo že okoli 8000 let.", lng: 43.5, lat: 42.0, country: "Georgia" }),

  // Mesta
  question({ id: 303001, category: "cities", prompt: "Poišči Šanghaj", hint: "", fact: "Največje mesto Kitajske ob ustju Jangceja; ima najprometnejše kontejnersko pristanišče na svetu.", lng: 121.4737, lat: 31.2304 }),
  question({ id: 303002, category: "cities", prompt: "Poišči Hongkong", hint: "", fact: "Posebno upravno območje Kitajske; do leta 1997 je bil britanska kolonija, danes je eno vodilnih finančnih središč Azije.", lng: 114.1694, lat: 22.3193 }),
  question({ id: 303003, category: "cities", prompt: "Poišči Čongking", hint: "", fact: "Velemesto ob sotočju Jangceja in reke Jialing; po površini največja mestna občina na Kitajskem.", lng: 106.5516, lat: 29.563 }),
  question({ id: 303004, category: "cities", prompt: "Poišči Mumbaj", hint: "", fact: "Največje mesto in finančno središče Indije ob Arabskem morju; tu je središče filmske industrije Bollywood.", lng: 72.8777, lat: 19.076 }),
  question({ id: 303005, category: "cities", prompt: "Poišči Kalkuto", hint: "", fact: "Do leta 1911 prestolnica Britanske Indije, ob reki Hugli v delti Gangesa.", lng: 88.3639, lat: 22.5726 }),
  question({ id: 303006, category: "cities", prompt: "Poišči Karači", hint: "", fact: "Največje mesto in glavno pristanišče Pakistana ob Arabskem morju; do leta 1959 je bil glavno mesto.", lng: 67.0011, lat: 24.8607 }),
  question({ id: 303007, category: "cities", prompt: "Poišči Dubaj", hint: "", fact: "Mesto v Združenih arabskih emiratih, ki je zaslužek od nafte vložilo v trgovino, turizem in letalstvo; v njem stoji Burdž Kalifa (828 m), najvišja stavba na svetu.", lng: 55.2708, lat: 25.2048 }),
  question({ id: 303008, category: "cities", prompt: "Poišči Singapur", hint: "", fact: "Mestna država na jugu Malajskega polotoka ob Malaški ožini z enim najprometnejših pristanišč na svetu.", lng: 103.8198, lat: 1.3521 }),
  question({ id: 303009, category: "cities", prompt: "Poišči Osako", hint: "", fact: "Drugo največje gospodarsko središče Japonske; s Kjotom in Kobejem tvori regijo Kansai.", lng: 135.5023, lat: 34.6937 }),
  question({ id: 303010, category: "cities", prompt: "Poišči Hirošimo", hint: "", fact: "Nanjo so ZDA 6. avgusta 1945 odvrgle prvo atomsko bombo; Spomenik miru je na Unescovem seznamu.", lng: 132.4553, lat: 34.3853 }),
  question({ id: 303011, category: "cities", prompt: "Poišči Samarkand", hint: "", fact: "Eno najstarejših mest Srednje Azije na svilni poti in Timurjeva prestolnica s trgom Registan.", lng: 66.9597, lat: 39.627 }),
  question({ id: 303012, category: "cities", prompt: "Poišči Meko", hint: "", fact: "Najsvetejše mesto islama, kamor vsako leto na hadž romajo milijoni vernikov.", lng: 39.8262, lat: 21.4225 }),
  question({ id: 303013, category: "cities", prompt: "Poišči Ho Ši Minh", hint: "", fact: "Največje mesto Vietnama, nekdanji Saigon, blizu delte Mekonga.", lng: 106.6297, lat: 10.8231 }),
  question({ id: 303014, category: "cities", prompt: "Poišči Vladivostok", hint: "", fact: "Rusko pristanišče ob Japonskem morju in končna postaja transsibirske železnice.", lng: 131.8869, lat: 43.1155 }),

  // Relief
  question({ id: 304001, category: "landforms", prompt: "Poišči Himalajo", hint: "", fact: "Najvišje gorstvo na svetu, ki je nastalo ob trku indijske in evrazijske plošče in se še vedno dviga.", lng: 84.0, lat: 28.6 }),
  question({ id: 304002, category: "landforms", prompt: "Poišči Tibetansko planoto", hint: "", fact: "Najvišja in največja planota na svetu s povprečno višino okoli 4500 m; imenujejo jo tudi »streha sveta«.", lng: 88.0, lat: 33.0 }),
  question({ id: 304003, category: "landforms", prompt: "Poišči puščavo Gobi", hint: "", fact: "Hladna puščava v Mongoliji in na Kitajskem, kjer so temperature pozimi lahko pod −40 °C.", lng: 105.0, lat: 43.0 }),
  question({ id: 304004, category: "landforms", prompt: "Poišči Arabski polotok", hint: "", fact: "Največji polotok na svetu; večino prekrivajo puščave, med njimi Rub al Hali.", lng: 46.0, lat: 22.0 }),
  question({ id: 304005, category: "landforms", prompt: "Poišči Dekansko višavje", hint: "", fact: "Stara planota v osrednji Indiji; na rodovitni črni prsti iz vulkanskih kamnin gojijo bombaž.", lng: 77.5, lat: 17.0 }),
  question({ id: 304006, category: "landforms", prompt: "Poišči Hindukuš", hint: "", fact: "Gorstvo v Afganistanu in Pakistanu z vrhovi nad 7000 m; prek njegovih prelazov so vodile poti v Indijo.", lng: 70.5, lat: 35.5 }),
  question({ id: 304007, category: "landforms", prompt: "Poišči Tienšan", hint: "", fact: "Gorstvo v Srednji Aziji med Kazahstanom, Kirgizistanom in Kitajsko; ime pomeni »nebeške gore«.", lng: 80.0, lat: 42.0 }),
  question({ id: 304008, category: "landforms", prompt: "Poišči Zahodnosibirsko nižavje", hint: "", fact: "Eno največjih nižavij na svetu z obsežnimi močvirji; pod njim so glavna ruska nahajališča nafte in plina.", lng: 75.0, lat: 60.0 }),
  question({ id: 304009, category: "landforms", prompt: "Poišči puščavo Takla Makan", hint: "", fact: "Peščena puščava v Tarimski kotlini na zahodu Kitajske; svilna pot jo je obšla po severnem in južnem robu.", lng: 83.0, lat: 39.0 }),
  question({ id: 304010, category: "landforms", prompt: "Poišči polotok Kamčatka", hint: "", fact: "Ruski polotok z več kot 150 ognjeniki in gejzirji, del pacifiškega ognjenega obroča.", lng: 159.0, lat: 56.0 }),
  question({ id: 304011, category: "landforms", prompt: "Poišči Malajski polotok", hint: "", fact: "Najjužnejši del celinske Azije; na njem ležijo del Tajske, zahodna Malezija in Singapur.", lng: 101.5, lat: 5.0 }),
  question({ id: 304012, category: "landforms", prompt: "Poišči Gangeško nižavje", hint: "", fact: "Rodovitna nižina ob Gangesu, eno najgosteje poseljenih območij na svetu.", lng: 82.0, lat: 26.0 }),
  question({ id: 304013, category: "landforms", prompt: "Poišči Karakorum", hint: "", fact: "Gorstvo z drugim najvišjim vrhom na svetu K2 (8611 m) in največjimi ledeniki zunaj polarnih območij.", lng: 76.5, lat: 35.8 }),
  question({ id: 304014, category: "landforms", prompt: "Poišči Mount Everest", hint: "", fact: "Najvišji vrh na svetu (8849 m) na meji med Nepalom in Kitajsko; prvič sta ga osvojila Edmund Hillary in Tenzing Norgay leta 1953.", lng: 86.925, lat: 27.9881 }),

  // Morja, zalivi in ožine
  question({ id: 305001, category: "seas", prompt: "Poišči Rdeče morje", hint: "", fact: "Ozko morje med Afriko in Arabskim polotokom, ki ga s Sredozemljem povezuje Sueški prekop.", lng: 38.5, lat: 20.5 }),
  question({ id: 305002, category: "seas", prompt: "Poišči Perzijski zaliv", hint: "", fact: "Plitev zaliv, ob katerem so največja nahajališča nafte na svetu; z oceanom ga povezuje Hormuška ožina.", lng: 51.5, lat: 27.0 }),
  question({ id: 305003, category: "seas", prompt: "Poišči Arabsko morje", hint: "", fact: "Severozahodni del Indijskega oceana med Arabskim polotokom in Indijo.", lng: 64.0, lat: 15.0 }),
  question({ id: 305004, category: "seas", prompt: "Poišči Bengalski zaliv", hint: "", fact: "Največji zaliv na svetu; vanj se izlivata Ganges in Brahmaputra, nad njim pa nastajajo močni cikloni.", lng: 88.0, lat: 15.0 }),
  question({ id: 305005, category: "seas", prompt: "Poišči Malaško ožino", hint: "", fact: "Ožina med Malajskim polotokom in Sumatro; skoznjo pluje okoli četrtina svetovne pomorske trgovine.", lng: 99.5, lat: 4.5 }),
  question({ id: 305006, category: "seas", prompt: "Poišči Južnokitajsko morje", hint: "", fact: "Morje, ki si ga po delih lasti več držav; Kitajska na njegovih grebenih gradi umetne otoke.", lng: 114.0, lat: 13.0 }),
  question({ id: 305007, category: "seas", prompt: "Poišči Rumeno morje", hint: "", fact: "Plitvo morje med Kitajsko in Korejskim polotokom; ime je dobilo po rumenem mulju, ki ga prinaša Huang He.", lng: 123.0, lat: 35.5 }),
  question({ id: 305008, category: "seas", prompt: "Poišči Japonsko morje", hint: "", fact: "Morje med Japonsko, Korejskim polotokom in Rusijo; v Koreji ga imenujejo Vzhodno morje.", lng: 134.5, lat: 40.5 }),
  question({ id: 305009, category: "seas", prompt: "Poišči Ohotsko morje", hint: "", fact: "Morje med Kamčatko, Sahalinom in Kurili, ki je pozimi v velikem delu zamrznjeno.", lng: 148.0, lat: 53.0 }),

  // Otoki
  question({ id: 306001, category: "islands", prompt: "Poišči Honšu", hint: "", fact: "Največji japonski otok, na katerem ležijo Tokio, Osaka in Kjoto ter gora Fudži.", lng: 138.0, lat: 36.0 }),
  question({ id: 306002, category: "islands", prompt: "Poišči Hokaido", hint: "", fact: "Najsevernejši veliki japonski otok s hladnimi, snežnimi zimami; v Saporu so bile zimske olimpijske igre leta 1972.", lng: 142.8, lat: 43.4 }),
  question({ id: 306003, category: "islands", prompt: "Poišči Borneo", hint: "", fact: "Tretji največji otok na svetu, ki si ga delijo Indonezija, Malezija in Brunej; njegov deževni gozd krčijo za plantaže oljne palme.", lng: 114.0, lat: 0.5 }),
  question({ id: 306004, category: "islands", prompt: "Poišči Sumatro", hint: "", fact: "Indonezijski otok, ob katerem je potres leta 2004 sprožil cunami, ki je zahteval okoli 230 000 življenj.", lng: 101.5, lat: -0.5 }),
  question({ id: 306005, category: "islands", prompt: "Poišči Javo", hint: "", fact: "Najgosteje poseljen velik otok na svetu; na njem živi več kot polovica prebivalcev Indonezije.", lng: 110.0, lat: -7.4 }),
  question({ id: 306006, category: "islands", prompt: "Poišči Šrilanko", hint: "", fact: "Otoška država južno od Indije, znana po plantažah čaja, ki so jih uvedli Britanci.", lng: 80.7, lat: 7.8 }),
  question({ id: 306007, category: "islands", prompt: "Poišči Tajvan", hint: "", fact: "Otok, na katerem izdelajo večino najnaprednejših polprevodniških čipov na svetu.", lng: 121.0, lat: 23.7 }),

  // Jezera
  question({ id: 307001, category: "lakes", prompt: "Poišči Bajkalsko jezero", hint: "", fact: "Najgloblje (1642 m) in najstarejše jezero na svetu, v katerem je okoli petina nezamrznjene sladke vode na površju Zemlje.", lng: 108.0, lat: 53.5 }),
  question({ id: 307002, category: "lakes", prompt: "Poišči Kaspijsko jezero", hint: "", fact: "Največje jezero na svetu; je slano in nima odtoka, gladina pa je okoli 28 m pod morsko gladino.", lng: 50.5, lat: 42.0 }),
  question({ id: 307003, category: "lakes", prompt: "Poišči Aralsko jezero", hint: "", fact: "Nekoč četrto največje jezero na svetu, ki je skoraj izginilo, ker so vodo Amu Darje in Sir Darje porabili za namakanje bombaža.", lng: 60.0, lat: 45.5 }),
  question({ id: 307004, category: "lakes", prompt: "Poišči jezero Balhaš", hint: "", fact: "Jezero v Kazahstanu, ki ima v zahodnem delu sladko, v vzhodnem pa slano vodo.", lng: 74.8, lat: 46.5 }),
  question({ id: 307005, category: "lakes", prompt: "Poišči Mrtvo morje", hint: "", fact: "Najnižje ležeče jezero na kopnem (okoli 430 m pod morsko gladino), tako slano, da v njem ni rib.", lng: 35.5, lat: 31.5 }),
  question({ id: 307006, category: "lakes", prompt: "Poišči jezero Isik-Kul", hint: "", fact: "Visokogorsko jezero v Kirgizistanu (1607 m), ki kljub mrazu pozimi ne zamrzne, ker je rahlo slano.", lng: 77.3, lat: 42.4 }),

  // Reke
  question({ id: 308001, category: "rivers", prompt: "Poišči Jangce", hint: "", fact: "Najdaljša reka Azije (okoli 6300 km); na njej je jez Treh sotesk.", lng: 112.0, lat: 30.3 }),
  question({ id: 308002, category: "rivers", prompt: "Poišči Rumeno reko (Huang He)", hint: "", fact: "Ime je dobila po rumenem mulju iz puhlice, ki ga nosi; zaradi uničujočih poplav jo imenujejo tudi »žalost Kitajske«.", lng: 110.5, lat: 36.0 }),
  question({ id: 308003, category: "rivers", prompt: "Poišči Ganges", hint: "", fact: "Sveta reka hinduizma; v Varanasiju se verniki v njej obredno umivajo.", lng: 83.0, lat: 25.3 }),
  question({ id: 308004, category: "rivers", prompt: "Poišči Ind", hint: "", fact: "Glavna reka Pakistana; ob njej je nastala ena najstarejših civilizacij (Harapa, Mohendžo Daro).", lng: 68.8, lat: 27.7 }),
  question({ id: 308005, category: "rivers", prompt: "Poišči Brahmaputro", hint: "", fact: "Izvira v Tibetu, teče skozi Indijo in Bangladeš ter se z Gangesom izliva v največjo delto na svetu.", lng: 91.7, lat: 26.2 }),
  question({ id: 308006, category: "rivers", prompt: "Poišči Mekong", hint: "", fact: "Teče skozi šest držav, od Kitajske do Vietnama; v njem je ena najbogatejših rečnih ribjih združb na svetu.", lng: 105.8, lat: 15.1 }),
  question({ id: 308007, category: "rivers", prompt: "Poišči Evfrat", hint: "", fact: "Najdaljša reka zahodne Azije; izvira v Turčiji, s Tigrisom pa oblikuje Mezopotamijo.", lng: 43.3, lat: 33.4 }),
  question({ id: 308008, category: "rivers", prompt: "Poišči Tigris", hint: "", fact: "Reka, ob kateri leži Bagdad; skupaj z Evfratom se izliva v Perzijski zaliv kot Šat al Arab.", lng: 44.4, lat: 33.3 }),
  question({ id: 308009, category: "rivers", prompt: "Poišči Ob", hint: "", fact: "Teče čez Zahodnosibirsko nižavje v Karsko morje; ob njem leži Novosibirsk.", lng: 82.9, lat: 55.0 }),
  question({ id: 308010, category: "rivers", prompt: "Poišči Jenisej", hint: "", fact: "Najbolj vodnata reka, ki se izliva v Arktični ocean; ločuje Zahodnosibirsko nižavje od Srednjesibirskega višavja.", lng: 92.9, lat: 56.0 }),
  question({ id: 308011, category: "rivers", prompt: "Poišči Amur", hint: "", fact: "Tvori velik del meje med Rusijo in Kitajsko ter se izliva v Ohotsko morje.", lng: 135.1, lat: 48.5 }),

  // Regije; hint je država, v maturitetnem načinu je skrit
  question({ id: 311001, category: "regions", prompt: "Poišči naftno polje Ghawar", hint: "Savdska Arabija", fact: "Največje konvencionalno naftno polje na svetu blizu obale Perzijskega zaliva.", lng: 49.2, lat: 25.2 }),
  question({ id: 311002, category: "regions", prompt: "Poišči Sundarbane", hint: "Bangladeš in Indija", fact: "Največji mangrovski gozd na svetu v delti Gangesa in Brahmaputre; dom bengalskega tigra.", lng: 89.2, lat: 21.9 }),
  question({ id: 311003, category: "regions", prompt: "Poišči jez Treh sotesk", hint: "Kitajska", fact: "Največja hidroelektrarna na svetu po moči na Jangceju; zaradi akumulacije so preselili več kot milijon ljudi.", lng: 111.0036, lat: 30.8236 }),
  question({ id: 311004, category: "regions", prompt: "Poišči Šenžen", hint: "Kitajska", fact: "Leta 1980 prva posebna ekonomska cona na Kitajskem; iz ribiškega naselja je zrasel v središče elektronske industrije.", lng: 114.0579, lat: 22.5431 }),
  question({ id: 311005, category: "regions", prompt: "Poišči Bangalore", hint: "Indija", fact: "Bengaluru, »indijska Silicijeva dolina«, je središče informacijske tehnologije in zunanjega izvajanja storitev.", lng: 77.5946, lat: 12.9716 }),
  question({ id: 311006, category: "regions", prompt: "Poišči Kašmirsko dolino", hint: "Indija", fact: "Del Kašmirja, ozemlja, ki je od razdelitve Britanske Indije leta 1947 sporno med Indijo in Pakistanom.", lng: 74.8, lat: 34.1 }),
  question({ id: 311007, category: "regions", prompt: "Poišči delto Mekonga", hint: "Vietnam", fact: "»Rižnica Vietnama«, kjer pridelajo okoli polovico riža v državi; ogroža jo dvig morske gladine.", lng: 105.8, lat: 10.0 }),
  question({ id: 311008, category: "regions", prompt: "Poišči Šindžjang", hint: "Kitajska", fact: "Ujgurska avtonomna regija, največja upravna enota Kitajske, bogata z nafto, plinom in nasadi bombaža.", lng: 85.0, lat: 41.5 }),
  question({ id: 311009, category: "regions", prompt: "Poišči Fergansko dolino", hint: "Uzbekistan, Kirgizistan, Tadžikistan", fact: "Gosto poseljena namakana dolina s pridelavo bombaža, ki si jo z zapletenimi mejami in enklavami delijo tri države.", lng: 71.5, lat: 40.7 }),
  question({ id: 311010, category: "regions", prompt: "Poišči Kuzbas", hint: "Rusija", fact: "Kuzneški bazen v južni Sibiriji, eno največjih nahajališč premoga na svetu.", lng: 86.5, lat: 54.5 }),
];
