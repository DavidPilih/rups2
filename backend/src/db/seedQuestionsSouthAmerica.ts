import type { NewQuestion } from "./schema.js";

// Južna Amerika. Številke so 200000 + kategorija × 1000 + zaporedna številka (kategorije kot pri Evropi).
const question = (q: Omit<NewQuestion, "continent" | "answer"> & { country?: string | null }): NewQuestion => ({
  ...q,
  continent: "south_america",
  answer: null,
  country: q.country ?? null,
});

export const seedQuestionsSouthAmerica: NewQuestion[] = [
  // Glavna mesta
  question({ id: 201001, category: "capitals", prompt: "Poišči Brasílio", hint: "", fact: "Načrtno zgrajeno glavno mesto Brazilije (1960), katerega tloris spominja na letalo; z njim so želeli razviti notranjost države.", lng: -47.8825, lat: -15.7942 }),
  question({ id: 201002, category: "capitals", prompt: "Poišči Buenos Aires", hint: "", fact: "Glavno mesto Argentine ob estuariju Río de la Plata; velja za zibelko tanga.", lng: -58.3816, lat: -34.6037 }),
  question({ id: 201003, category: "capitals", prompt: "Poišči Santiago de Chile", hint: "", fact: "Glavno mesto Čila; leži v dolini med Andi in Obalnim gorovjem.", lng: -70.6693, lat: -33.4489 }),
  question({ id: 201004, category: "capitals", prompt: "Poišči Limo", hint: "", fact: "Glavno mesto Peruja, ki ga je leta 1535 ustanovil Francisco Pizarro; leži v puščavi in skoraj nikoli ne dežuje.", lng: -77.0428, lat: -12.0464 }),
  question({ id: 201005, category: "capitals", prompt: "Poišči Bogoto", hint: "", fact: "Glavno mesto Kolumbije na planoti v Andih, na okoli 2640 m nadmorske višine.", lng: -74.0721, lat: 4.711 }),
  question({ id: 201006, category: "capitals", prompt: "Poišči Caracas", hint: "", fact: "Glavno mesto Venezuele; tu se je rodil osvoboditelj Južne Amerike Simón Bolívar.", lng: -66.9036, lat: 10.4806 }),
  question({ id: 201007, category: "capitals", prompt: "Poišči Quito", hint: "", fact: "Glavno mesto Ekvadorja skoraj na ekvatorju (okoli 2850 m); leta 1978 je bilo med prvimi na Unescovem seznamu.", lng: -78.4678, lat: -0.1807 }),
  question({ id: 201008, category: "capitals", prompt: "Poišči La Paz", hint: "", fact: "Sedež vlade Bolivije na okoli 3600 m, najvišje ležeča prestolnica na svetu; ustavno glavno mesto je Sucre.", lng: -68.1193, lat: -16.4897 }),
  question({ id: 201009, category: "capitals", prompt: "Poišči Sucre", hint: "", fact: "Ustavno glavno mesto Bolivije in sedež vrhovnega sodišča; kolonialno jedro je na Unescovem seznamu.", lng: -65.2627, lat: -19.0196 }),
  question({ id: 201010, category: "capitals", prompt: "Poišči Asunción", hint: "", fact: "Glavno mesto Paragvaja ob reki Paragvaj; eno najstarejših mest Južne Amerike (1537).", lng: -57.5759, lat: -25.2637 }),
  question({ id: 201011, category: "capitals", prompt: "Poišči Montevideo", hint: "", fact: "Glavno mesto Urugvaja ob Río de la Plata; v njem živi skoraj polovica prebivalcev države.", lng: -56.1645, lat: -34.9011 }),
  question({ id: 201012, category: "capitals", prompt: "Poišči Georgetown", hint: "", fact: "Glavno mesto Gvajane, edine južnoameriške države z angleščino kot uradnim jezikom.", lng: -58.1551, lat: 6.8013 }),
  question({ id: 201013, category: "capitals", prompt: "Poišči Paramaribo", hint: "", fact: "Glavno mesto Surinama, kjer je uradni jezik nizozemščina; leseno kolonialno jedro je na Unescovem seznamu.", lng: -55.2038, lat: 5.852 }),

  // Države
  question({ id: 202001, category: "countries", prompt: "Poišči Brazilijo", hint: "", fact: "Največja država Južne Amerike, ki zavzema skoraj polovico celine; edina z uradno portugalščino.", lng: -51.9, lat: -10.0, country: "Brazil" }),
  question({ id: 202002, category: "countries", prompt: "Poišči Argentino", hint: "", fact: "Druga največja država Južne Amerike; v njej je Aconcagua (6961 m), najvišji vrh Amerike.", lng: -64.0, lat: -34.0, country: "Argentina" }),
  question({ id: 202003, category: "countries", prompt: "Poišči Čile", hint: "", fact: "Dolg je več kot 4000 km, širok pa v povprečju le okoli 180 km.", lng: -70.9, lat: -30.5, country: "Chile" }),
  question({ id: 202004, category: "countries", prompt: "Poišči Peru", hint: "", fact: "Središče nekdanjega inkovskega cesarstva; v Andih leži Machu Picchu.", lng: -75.0, lat: -9.2, country: "Peru" }),
  question({ id: 202005, category: "countries", prompt: "Poišči Kolumbijo", hint: "", fact: "Edina južnoameriška država z obalo ob Tihem oceanu in Karibskem morju.", lng: -73.0, lat: 4.0, country: "Colombia" }),
  question({ id: 202006, category: "countries", prompt: "Poišči Venezuelo", hint: "", fact: "Ima največje dokazane zaloge nafte na svetu; slap Angel (979 m) je najvišji slap na svetu.", lng: -66.0, lat: 7.0, country: "Venezuela" }),
  question({ id: 202007, category: "countries", prompt: "Poišči Ekvador", hint: "", fact: "Ime je dobil po ekvatorju, ki ga prečka; vanj spadajo Galapaški otoki.", lng: -78.2, lat: -1.5, country: "Ecuador" }),
  question({ id: 202008, category: "countries", prompt: "Poišči Bolivijo", hint: "", fact: "Ena od dveh celinskih držav Južne Amerike; v njej je Salar de Uyuni, največja solna ravnica na svetu.", lng: -64.7, lat: -16.7, country: "Bolivia" }),
  question({ id: 202009, category: "countries", prompt: "Poišči Paragvaj", hint: "", fact: "Celinska država z dvema uradnima jezikoma, španščino in gvaranijem; z Brazilijo si deli hidroelektrarno Itaipú.", lng: -58.4, lat: -23.4, country: "Paraguay" }),
  question({ id: 202010, category: "countries", prompt: "Poišči Urugvaj", hint: "", fact: "Gostitelj in zmagovalec prvega svetovnega prvenstva v nogometu leta 1930.", lng: -56.0, lat: -32.8, country: "Uruguay" }),
  question({ id: 202011, category: "countries", prompt: "Poišči Gvajano", hint: "", fact: "Edina južnoameriška država z angleščino kot uradnim jezikom; večino ozemlja prekriva deževni gozd.", lng: -58.9, lat: 4.9, country: "Guyana" }),
  question({ id: 202012, category: "countries", prompt: "Poišči Surinam", hint: "", fact: "Najmanjša samostojna država Južne Amerike; nekdanja nizozemska kolonija.", lng: -55.9, lat: 4.0, country: "Suriname" }),

  // Mesta
  question({ id: 203001, category: "cities", prompt: "Poišči São Paulo", hint: "", fact: "Največje mesto Južne Amerike in gospodarsko središče Brazilije.", lng: -46.6333, lat: -23.5505 }),
  question({ id: 203002, category: "cities", prompt: "Poišči Rio de Janeiro", hint: "", fact: "Do leta 1960 glavno mesto Brazilije; nad njim stoji kip Kristusa Odrešenika na hribu Corcovado.", lng: -43.1729, lat: -22.9068 }),
  question({ id: 203003, category: "cities", prompt: "Poišči Salvador", hint: "", fact: "Prvo glavno mesto Brazilije (1549–1763) in središče afro-brazilske kulture.", lng: -38.5014, lat: -12.9714 }),
  question({ id: 203004, category: "cities", prompt: "Poišči Manaus", hint: "", fact: "Mesto sredi amazonskega gozda blizu sotočja Rio Negra in Solimõesa; zraslo je v času kavčukove mrzlice.", lng: -60.0217, lat: -3.119 }),
  question({ id: 203005, category: "cities", prompt: "Poišči Belém", hint: "", fact: "Pristanišče blizu ustja Amazonke, imenovano tudi »vrata v Amazonijo«.", lng: -48.5044, lat: -1.4558 }),
  question({ id: 203006, category: "cities", prompt: "Poišči Medellín", hint: "", fact: "Drugo največje mesto Kolumbije; leži v andski dolini Aburrá.", lng: -75.5636, lat: 6.2442 }),
  question({ id: 203007, category: "cities", prompt: "Poišči Cartageno", hint: "", fact: "Kolonialno pristanišče ob Karibskem morju z mogočnimi trdnjavami; na Unescovem seznamu.", lng: -75.4794, lat: 10.391 }),
  question({ id: 203008, category: "cities", prompt: "Poišči Guayaquil", hint: "", fact: "Največje mesto in glavno pristanišče Ekvadorja.", lng: -79.8862, lat: -2.171 }),
  question({ id: 203009, category: "cities", prompt: "Poišči Cusco", hint: "", fact: "Nekdanja prestolnica inkovskega cesarstva in izhodišče za Machu Picchu.", lng: -71.9675, lat: -13.532 }),
  question({ id: 203010, category: "cities", prompt: "Poišči Iquitos", hint: "", fact: "Največje mesto na svetu, do katerega ni mogoče priti po cesti; leži ob Amazonki v Peruju.", lng: -73.2472, lat: -3.7437 }),
  question({ id: 203011, category: "cities", prompt: "Poišči Valparaíso", hint: "", fact: "Glavno čilsko pristanišče in sedež čilskega kongresa; zgodovinsko jedro na gričih je na Unescovem seznamu.", lng: -71.6127, lat: -33.0472 }),
  question({ id: 203012, category: "cities", prompt: "Poišči Punta Arenas", hint: "", fact: "Čilsko pristanišče ob Magellanovi ožini, eno najjužnejših večjih mest na svetu.", lng: -70.9171, lat: -53.1638 }),
  question({ id: 203013, category: "cities", prompt: "Poišči Córdobo v Argentini", hint: "", fact: "Drugo največje mesto Argentine z najstarejšo univerzo v državi (1613).", lng: -64.1888, lat: -31.4201 }),
  question({ id: 203014, category: "cities", prompt: "Poišči Mendozo", hint: "", fact: "Središče argentinskega vinogradništva ob vznožju Andov, blizu Aconcague.", lng: -68.8458, lat: -32.8895 }),
  question({ id: 203015, category: "cities", prompt: "Poišči Ushuaio", hint: "", fact: "Mesto na Ognjeni zemlji, ki velja za najjužnejše mesto na svetu; izhodišče za odprave na Antarktiko.", lng: -68.303, lat: -54.8019 }),
  question({ id: 203016, category: "cities", prompt: "Poišči Santa Cruz de la Sierra", hint: "", fact: "Največje mesto Bolivije v nižinskem delu države.", lng: -63.1812, lat: -17.7863 }),
  question({ id: 203017, category: "cities", prompt: "Poišči Maracaibo", hint: "", fact: "Drugo največje mesto Venezuele in središče naftne industrije ob jezeru Maracaibo.", lng: -71.6125, lat: 10.6427 }),
  question({ id: 203018, category: "cities", prompt: "Poišči Cayenne", hint: "", fact: "Glavno mesto Francoske Gvajane, ki je francoski čezmorski departma in del EU; blizu je vesoljsko izstrelišče Kourou.", lng: -52.3135, lat: 4.9224 }),

  // Relief
  question({ id: 204001, category: "landforms", prompt: "Poišči Ande", hint: "", fact: "Najdaljše gorovje na svetu (okoli 7000 km); najvišji vrh je Aconcagua (6961 m).", lng: -70.0, lat: -20.0 }),
  question({ id: 204002, category: "landforms", prompt: "Poišči Gvajansko višavje", hint: "", fact: "Znano je po tepuijih, planotah s strmimi stenami; z ene od njih pada slap Angel.", lng: -63.0, lat: 5.0 }),
  question({ id: 204003, category: "landforms", prompt: "Poišči Brazilsko višavje", hint: "", fact: "Staro višavje iz kristalinskih kamnin, ki zajema večino vzhodne Brazilije.", lng: -46.0, lat: -16.0 }),
  question({ id: 204004, category: "landforms", prompt: "Poišči Amazonsko nižavje", hint: "", fact: "Največje nižavje na svetu, prekrito z največjim tropskim deževnim gozdom.", lng: -62.0, lat: -4.0 }),
  question({ id: 204005, category: "landforms", prompt: "Poišči Gran Chaco", hint: "", fact: "Vroča, suha ravnina s trnastim grmičevjem med Andi in reko Paragvaj.", lng: -61.0, lat: -23.0 }),
  question({ id: 204006, category: "landforms", prompt: "Poišči Pampo", hint: "", fact: "Rodovitna travnata ravnina; žitnica Argentine in središče govedoreje.", lng: -62.0, lat: -35.0 }),
  question({ id: 204007, category: "landforms", prompt: "Poišči Patagonijo", hint: "", fact: "Suha in vetrovna planota na jugu Argentine, kjer prevladuje ovčereja.", lng: -69.0, lat: -45.0 }),
  question({ id: 204008, category: "landforms", prompt: "Poišči puščavo Atacama", hint: "", fact: "Najbolj suha nepolarna puščava na svetu; bogata z bakrom in solitrom.", lng: -69.5, lat: -23.5 }),
  question({ id: 204009, category: "landforms", prompt: "Poišči Altiplano", hint: "", fact: "Visoka planota v Andih na okoli 3700 m; na njej ležita jezero Titicaca in Salar de Uyuni.", lng: -67.5, lat: -18.0 }),
  question({ id: 204010, category: "landforms", prompt: "Poišči Llanos", hint: "", fact: "Tropske savane ob reki Orinoko, ki jih v deževni dobi poplavi.", lng: -68.0, lat: 7.0 }),
  question({ id: 204011, category: "landforms", prompt: "Poišči Pantanal", hint: "", fact: "Največje tropsko mokrišče na svetu; leži večinoma v Braziliji.", lng: -57.0, lat: -18.0 }),
  question({ id: 204012, category: "landforms", prompt: "Poišči Salar de Uyuni", hint: "", fact: "Največja solna ravnica na svetu (okoli 10 000 km²) z velikimi zalogami litija.", lng: -67.5, lat: -20.2 }),
  question({ id: 204013, category: "landforms", prompt: "Poišči polotok Valdés", hint: "", fact: "Zavarovano območje na obali Patagonije, kamor prihajajo južni gladki kiti in morski sloni.", lng: -64.0, lat: -42.5 }),
  question({ id: 204014, category: "landforms", prompt: "Poišči planoto Mato Grosso", hint: "", fact: "Planota s savano cerrado, ki so jo v velikem delu spremenili v polja soje.", lng: -55.0, lat: -13.0 }),
  question({ id: 204015, category: "landforms", prompt: "Poišči Caatingo", hint: "", fact: "Polsuha pokrajina s trnastim grmičevjem na severovzhodu Brazilije, kjer so pogoste suše.", lng: -40.0, lat: -8.0 }),

  // Morja, zalivi in ožine
  question({ id: 205001, category: "seas", prompt: "Poišči Río de la Plata", hint: "", fact: "Estuarij rek Parana in Urugvaj, ob katerem ležita Buenos Aires in Montevideo.", lng: -57.5, lat: -35.0 }),
  question({ id: 205002, category: "seas", prompt: "Poišči Drakov preliv", hint: "", fact: "Ločuje Južno Ameriko in Antarktiko; velja za eno najbolj viharnih morij na svetu.", lng: -65.0, lat: -58.0 }),
  question({ id: 205003, category: "seas", prompt: "Poišči Magellanovo ožino", hint: "", fact: "Ferdinand Magellan jo je preplul leta 1520 med prvo plovbo okoli sveta.", lng: -71.0, lat: -53.5 }),
  question({ id: 205004, category: "seas", prompt: "Poišči Guayaquilski zaliv", hint: "", fact: "Največji zaliv na pacifiški obali Južne Amerike.", lng: -80.5, lat: -3.0 }),
  question({ id: 205005, category: "seas", prompt: "Poišči zaliv San Jorge", hint: "", fact: "Zaliv v Patagoniji, ob katerem so najstarejša argentinska naftna polja.", lng: -66.5, lat: -46.0 }),

  // Otoki
  question({ id: 206001, category: "islands", prompt: "Poišči Ognjeno zemljo", hint: "", fact: "Otok si delita Čile in Argentina; ime so mu dali Magellanovi mornarji po ognjih domorodcev.", lng: -68.5, lat: -54.0 }),
  question({ id: 206002, category: "islands", prompt: "Poišči Falklandske otoke", hint: "", fact: "Britansko čezmorsko ozemlje, ki ga zahteva tudi Argentina; leta 1982 je zaradi njih izbruhnila vojna.", lng: -59.5, lat: -51.75 }),
  question({ id: 206003, category: "islands", prompt: "Poišči Galapaške otoke", hint: "", fact: "Ognjeniški otoki Ekvadorja; Darwin je tu leta 1835 opazoval vrste, ki so ga vodile do teorije evolucije.", lng: -90.5, lat: -0.6 }),
  question({ id: 206004, category: "islands", prompt: "Poišči otok Chiloé", hint: "", fact: "Čilski otok z lesenimi cerkvami, ki so na Unescovem seznamu svetovne dediščine.", lng: -73.9, lat: -42.6 }),
  question({ id: 206005, category: "islands", prompt: "Poišči otok Marajó", hint: "", fact: "Največji otok v rečni delti na svetu, na ustju Amazonke.", lng: -49.5, lat: -1.0 }),
  question({ id: 206006, category: "islands", prompt: "Poišči Velikonočni otok", hint: "", fact: "Oddaljeni otok v Tihem oceanu, ki pripada Čilu; slovi po kamnitih kipih moai.", lng: -109.35, lat: -27.12 }),
  question({ id: 206007, category: "islands", prompt: "Poišči Južno Georgijo", hint: "", fact: "Britanski otok v južnem Atlantiku; v Grytvikenu je pokopan raziskovalec Ernest Shackleton.", lng: -36.6, lat: -54.4 }),

  // Jezera
  question({ id: 207001, category: "lakes", prompt: "Poišči jezero Titicaca", hint: "", fact: "Najvišje ležeče plovno jezero na svetu (3812 m) na meji med Perujem in Bolivijo.", lng: -69.4, lat: -15.8 }),
  question({ id: 207002, category: "lakes", prompt: "Poišči jezero Maracaibo", hint: "", fact: "Največje jezero Južne Amerike, z morjem povezano z ožino; pod njim so velika nahajališča nafte.", lng: -71.6, lat: 9.8 }),
  question({ id: 207003, category: "lakes", prompt: "Poišči laguno Patos", hint: "", fact: "Največja obalna laguna v Južni Ameriki, na jugu Brazilije.", lng: -51.2, lat: -31.0 }),
  question({ id: 207004, category: "lakes", prompt: "Poišči jezero General Carrera", hint: "", fact: "Jezero si delita Čile in Argentina (Lago Buenos Aires); ob njem so Marmorne katedrale.", lng: -72.0, lat: -46.5 }),
  question({ id: 207005, category: "lakes", prompt: "Poišči Lago Argentino", hint: "", fact: "Največje jezero Argentine; vanj se spušča ledenik Perito Moreno.", lng: -72.8, lat: -50.3 }),

  // Reke
  question({ id: 208001, category: "rivers", prompt: "Poišči Amazonko", hint: "", fact: "Najbolj vodnata reka na svetu; v ocean odnese okoli petino vse rečne vode na Zemlji.", lng: -62.0, lat: -3.2 }),
  question({ id: 208002, category: "rivers", prompt: "Poišči Parano", hint: "", fact: "Druga najdaljša reka Južne Amerike; na njej je hidroelektrarna Itaipú.", lng: -56.0, lat: -27.3 }),
  question({ id: 208003, category: "rivers", prompt: "Poišči Orinoko", hint: "", fact: "Teče v loku skozi Venezuelo in se z veliko delto izliva v Atlantik.", lng: -65.0, lat: 7.8 }),
  question({ id: 208004, category: "rivers", prompt: "Poišči reko Urugvaj", hint: "", fact: "Tvori mejo Argentine z Brazilijo in Urugvajem; s Parano oblikuje Río de la Plata.", lng: -55.0, lat: -28.0 }),
  question({ id: 208005, category: "rivers", prompt: "Poišči reko Madeiro", hint: "", fact: "Najdaljši pritok Amazonke.", lng: -62.0, lat: -7.0 }),
  question({ id: 208006, category: "rivers", prompt: "Poišči Rio Negro", hint: "", fact: "Največji levi pritok Amazonke s temno vodo; pri Manausu se ne meša takoj s svetlejšim Solimõesom.", lng: -64.0, lat: -1.0 }),
  question({ id: 208007, category: "rivers", prompt: "Poišči reko São Francisco", hint: "", fact: "Najdaljša reka, ki v celoti teče po Braziliji; imenujejo jo »reka narodne enotnosti«.", lng: -42.0, lat: -12.0 }),
  question({ id: 208008, category: "rivers", prompt: "Poišči reko Magdaleno", hint: "", fact: "Glavna reka Kolumbije, ki teče med andskimi verigami proti Karibskemu morju.", lng: -74.8, lat: 7.0 }),
  question({ id: 208009, category: "rivers", prompt: "Poišči reko Tocantins", hint: "", fact: "Teče proti severu do ustja Amazonke pri Belému; na njej je hidroelektrarna Tucuruí.", lng: -48.5, lat: -8.0 }),
  question({ id: 208010, category: "rivers", prompt: "Poišči reko Xingu", hint: "", fact: "Pritok Amazonke; ob njem so domorodni park Xingu in sporna hidroelektrarna Belo Monte.", lng: -52.5, lat: -6.5 }),

  // Regije; hint je država, v maturitetnem načinu je skrit
  question({ id: 211001, category: "regions", prompt: "Poišči lok krčenja amazonskega gozda", hint: "Brazilija", fact: "Južni in vzhodni rob Amazonije, kjer gozd krčijo za pašnike in polja soje.", lng: -55.0, lat: -10.0 }),
  question({ id: 211002, category: "regions", prompt: "Poišči rudnik bakra Chuquicamata", hint: "Čile", fact: "Eden največjih dnevnih kopov bakra na svetu; Čile je največji proizvajalec bakra.", lng: -68.9, lat: -22.3 }),
  question({ id: 211003, category: "regions", prompt: "Poišči litijev trikotnik", hint: "Argentina, Bolivija, Čile", fact: "Območje solnih ravnic v Andih z več kot polovico znanih svetovnih zalog litija.", lng: -67.5, lat: -22.5 }),
  question({ id: 211004, category: "regions", prompt: "Poišči Machu Picchu", hint: "Peru", fact: "Inkovsko mesto iz 15. stoletja na grebenu nad dolino reke Urubamba.", lng: -72.545, lat: -13.163 }),
  question({ id: 211005, category: "regions", prompt: "Poišči naftni pas Orinoka", hint: "Venezuela", fact: "Največje nahajališče težke nafte na svetu ob severnem bregu Orinoka.", lng: -64.5, lat: 8.5 }),
  question({ id: 211006, category: "regions", prompt: "Poišči hidroelektrarno Itaipú", hint: "Brazilija in Paragvaj", fact: "Ena največjih hidroelektrarn na svetu na reki Parani; večino potreb Paragvaja po elektriki pokrije sama.", lng: -54.59, lat: -25.41 }),
  question({ id: 211007, category: "regions", prompt: "Poišči cerrado", hint: "Brazilija", fact: "Tropska savana v osrednji Braziliji, ki je postala eno največjih območij pridelave soje na svetu.", lng: -48.0, lat: -14.0 }),
  question({ id: 211008, category: "regions", prompt: "Poišči kolumbijski kavni trikotnik", hint: "Kolumbija", fact: "Andsko območje gojenja kave; kulturna krajina je na Unescovem seznamu.", lng: -75.7, lat: 4.8 }),
  question({ id: 211009, category: "regions", prompt: "Poišči nahajališče Vaca Muerta", hint: "Argentina", fact: "Eno največjih nahajališč skrilavčne nafte in plina na svetu, v severni Patagoniji.", lng: -69.0, lat: -38.5 }),
  question({ id: 211010, category: "regions", prompt: "Poišči rudnik železove rude Carajás", hint: "Brazilija", fact: "Največji rudnik železove rude na svetu, sredi Amazonije.", lng: -50.3, lat: -6.0 }),
];
