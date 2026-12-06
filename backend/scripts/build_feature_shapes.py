"""
Iz podatkov Natural Earth (javna domena, https://www.naturalearthdata.com) izvleče obliko
rek, gorstev, nižin, polotokov, morij, jezer in otokov za vprašanja iz seedQuestions.ts,
seedQuestionsNorthAmerica.ts, seedQuestionsSouthAmerica.ts in seedQuestionsAsia.ts.

Rezultat je src/data/featureShapes.geo.json, ki ga uporablja točkovanje na strežniku in
prikaz pravilnega odgovora na zemljevidu. Skripto je treba pognati samo, ko se spremeni
seznam vprašanj; rezultat je shranjen v repozitoriju.

Uporaba:
  pip install shapely
  python scripts/build_feature_shapes.py <mapa z ne_10m_*.geojson>

Brez lokalnega Pythona (v korenu backend):
  docker run --rm -v "$PWD:/app" -v "<mapa z ne_10m_*.geojson>:/ne" -w /app python:3.12-slim \
    sh -c "pip install -q shapely && python scripts/build_feature_shapes.py /ne"

Potrebne datoteke (github.com/nvkelso/natural-earth-vector, mapa geojson):
  ne_10m_rivers_lake_centerlines, ne_10m_geography_regions_polys,
  ne_10m_geography_marine_polys, ne_10m_lakes, ne_10m_land, ne_10m_minor_islands
"""
import json
import re
import sys
from pathlib import Path

from shapely.geometry import Point, box, mapping, shape
from shapely.ops import unary_union

SOURCE = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "src" / "data" / "featureShapes.geo.json"
# Območje, na katerega se oblika obreže, po celini (številke vprašanj: < 100000 Evropa,
# 1xxxxx Severna Amerika, 2xxxxx Južna Amerika, 3xxxxx Azija)
EUROPE = box(-45, 27, 70, 82)
NORTH_AMERICA = box(-180, 0, -10, 85)
SOUTH_AMERICA = box(-112, -66, -25, 15)
# Zahodna meja 25° zajame Rdeče morje, vzhodna 180° Kamčatko in Ohotsko morje
ASIA = box(25, -12, 180, 82)
SEED_FILES = ["seedQuestions.ts", "seedQuestionsNorthAmerica.ts", "seedQuestionsSouthAmerica.ts", "seedQuestionsAsia.ts"]


def clip_area(question_id):
    if question_id >= 300000:
        return ASIA
    if question_id >= 200000:
        return SOUTH_AMERICA
    if question_id >= 100000:
        return NORTH_AMERICA
    return EUROPE


# id vprašanja -> (vir, imena v Natural Earth); "land" pomeni otok, na katerem leži točka iz seeda
SOURCES = {
    # Gorstva, nižine in polotoki
    4001: ("regions", ["ALPS"]),
    4003: ("regions", ["PYRENEES"]),
    4004: ("regions", ["APPENNINI"]),
    4005: ("regions", ["CARPATHIAN MOUNTAINS", "Transylvanian Alps"]),
    4006: ("regions", ["Tatra Mts."]),
    4007: ("regions", ["Dinaric Alps"]),
    4008: ("regions", ["KJØLEN MOUNTAINS"]),
    4009: ("regions", ["URAL MOUNTAINS"]),
    4010: ("regions", ["CAUCASUS MTS."]),
    4011: ("regions", ["Balkan Mts."]),
    4012: ("regions", ["S. Nevada"]),
    4013: ("regions", ["Cord. Cantábrica"]),
    4014: ("regions", ["Grampian Mts."]),
    4015: ("regions", ["Massif Central"]),
    4018: ("regions", ["Alföld"]),
    4021: ("regions", ["NORTHERN EUROPEAN PLAIN"]),
    4023: ("regions", ["SCANDINAVIA"]),
    4024: ("regions", ["PENÍNSULA IBÉRICA"]),
    4026: ("regions", ["BALKAN PEN."]),
    4028: ("regions", ["JUTLAND"]),
    4029: ("regions", ["Pelopónnisos"]),
    # Morja, zalivi in ožine
    5001: ("marine", ["Mediterranean Sea", "Adriatic Sea", "Aegean Sea", "Alboran Sea", "Balearic Sea",
                      "Ionian Sea", "Ligurian Sea", "Tyrrhenian Sea", "Sea of Crete", "Golfe du Lion"]),
    5002: ("marine", ["Adriatic Sea"]),
    5003: ("marine", ["Ionian Sea"]),
    5004: ("marine", ["Aegean Sea", "Sea of Crete"]),
    5005: ("marine", ["Tyrrhenian Sea"]),
    5006: ("marine", ["Black Sea"]),
    5007: ("marine", ["Sea of Azov"]),
    5008: ("marine", ["Baltic Sea", "Gulf of Bothnia", "Gulf of Finland", "Gulf of Riga"]),
    5009: ("marine", ["North Sea"]),
    5010: ("marine", ["Norwegian Sea"]),
    5011: ("marine", ["Barents Sea"]),
    5012: ("marine", ["Irish Sea"]),
    5013: ("marine", ["Bay of Biscay"]),
    5014: ("marine", ["North Atlantic Ocean", "Bay of Biscay"]),
    5015: ("marine", ["English Channel"]),
    5016: ("marine", ["Strait of Gibraltar"]),
    5017: ("marine", ["Bosporus"]),
    # Otoki
    **{question_id: ("land", []) for question_id in range(6001, 6015)},
    # Jezera
    7001: ("lakes", ["Lake Ladoga"]),
    7002: ("lakes", ["Lake Onega"]),
    7003: ("lakes", ["Vänern"]),
    7004: ("lakes", ["Lake Balaton"]),
    7005: ("lakes", ["Bodensee"]),
    7006: ("lakes", ["Lake Geneva"]),
    7007: ("lakes", ["Lago di Garda"]),
    7008: ("lakes", ["Lake Skadar"]),
    # Reke
    8001: ("rivers", ["Danube", "Donau"]),
    8002: ("rivers", ["Volga"]),
    8003: ("rivers", ["Rhine", "Rhein", "Rhin", "Nederrijn"]),
    8004: ("rivers", ["Loire"]),
    8005: ("rivers", ["Po"]),
    8006: ("rivers", ["Sava"]),
    8007: ("rivers", ["Drau"]),
    8008: ("rivers", ["Mur"]),
    8011: ("rivers", ["Dnipro", "Dnepre"]),
    8012: ("rivers", ["Don"]),
    8013: ("rivers", ["Dniester"]),
    8014: ("rivers", ["Oder"]),
    8015: ("rivers", ["Vistula"]),
    8016: ("rivers", ["Elbe"]),
    8017: ("rivers", ["Rhône", "Rhne"]),
    8018: ("rivers", ["Seine"]),
    8019: ("rivers", ["Ebro"]),
    8020: ("rivers", ["Tajo", "Tejo"]),
    8021: ("rivers", ["Thames"]),

    # Severna Amerika: relief
    104001: ("regions", ["ROCKY MOUNTAINS"]),
    104002: ("regions", ["APPALACHIAN MTS."]),
    104003: ("regions", ["CASCADE RANGE"]),
    104004: ("regions", ["SIERRA NEVADA"]),
    104005: ("regions", ["ALASKA RANGE"]),
    104006: ("regions", ["GREAT PLAINS"]),
    104007: ("regions", ["CENTRAL LOWLAND"]),
    104008: ("regions", ["CANADIAN SHIELD"]),
    104009: ("regions", ["GREAT BASIN"]),
    104010: ("regions", ["COLORADO PLATEAU"]),
    104011: ("regions", ["SIERRA MADRE OCCIDENTAL"]),
    104012: ("regions", ["SIERRA MADRE ORIENTAL"]),
    104013: ("regions", ["ALTI-PLANICIE MEXICANA"]),
    104014: ("regions", ["FLORIDA"]),
    104015: ("regions", ["PEN. DE YUCATÁN"]),
    104016: ("regions", ["BAJA CALIFORNIA"]),
    104017: ("regions", ["LABRADOR", "PÉNINSULE D’UNGAVA"]),
    104018: ("regions", ["ALASKA PENINSULA"]),
    104019: ("regions", ["Is. de Panamá"]),
    104020: ("regions", ["BROOKS RANGE"]),
    104021: ("regions", ["SONORAN DESERT"]),
    104022: ("regions", ["COASTAL PLAIN"]),
    # Severna Amerika: morja, zalivi in ožine
    105001: ("marine", ["Gulf of Mexico", "Bahía de Campeche"]),
    105002: ("marine", ["Caribbean Sea", "Gulf of Honduras"]),
    105003: ("marine", ["Hudson Bay", "James Bay"]),
    105004: ("marine", ["Golfo de California"]),
    105005: ("marine", ["Gulf of Alaska"]),
    105006: ("marine", ["Bering Sea", "Bristol Bay", "Norton Sound"]),
    105007: ("marine", ["Labrador Sea"]),
    105008: ("marine", ["Baffin Bay", "Melville Bay"]),
    105009: ("marine", ["Gulf of Saint Lawrence"]),
    105010: ("marine", ["Beaufort Sea"]),
    105011: ("marine", ["Straits of Florida"]),
    105012: ("marine", ["Sargasso Sea"]),
    105013: ("marine", ["Bay of Fundy"]),
    # Severna Amerika: otoki
    **{question_id: ("land", []) for question_id in range(106001, 106013)},
    # Severna Amerika: jezera
    107001: ("lakes", ["Lake Superior", "Whitefish Bay"]),
    107002: ("lakes", ["Lake Michigan"]),
    107003: ("lakes", ["Lake Huron", "Georgian Bay", "North Channel", "Saginaw Bay"]),
    107004: ("lakes", ["Lake Erie"]),
    107005: ("lakes", ["Lake Ontario"]),
    107006: ("lakes", ["Great Bear Lake"]),
    107007: ("lakes", ["Great Slave Lake", "McLeod Bay"]),
    107008: ("lakes", ["Lake Winnipeg"]),
    107009: ("lakes", ["Great Salt Lake"]),
    107010: ("lakes", ["Lago de Nicaragua"]),
    107011: ("lakes", ["Lake Mead"]),
    # Severna Amerika: reke; reka svetega Lovrenca je v podatkih kot široko ustje (morski poligon)
    108001: ("rivers", ["Mississippi"]),
    108002: ("rivers", ["Missouri"]),
    108003: ("rivers", ["Ohio"]),
    108004: ("rivers", ["Colorado"]),
    108005: ("rivers", ["Rio Grande"]),
    108006: ("rivers", ["Columbia"]),
    108007: ("rivers", ["Yukon"]),
    108008: ("rivers", ["Mackenzie"]),
    108009: ("marine", ["Saint Lawrence River"]),
    108010: ("rivers", ["Hudson"]),
    108011: ("rivers", ["Nelson"]),
    # Severna Amerika: regije z obliko
    111005: ("regions", ["Central Valley"]),

    # Južna Amerika: relief
    204001: ("regions", ["ANDES"]),
    204002: ("regions", ["GUIANA HIGHLANDS"]),
    204003: ("regions", ["BRAZILIAN HIGHLANDS"]),
    204004: ("regions", ["AMAZON BASIN"]),
    204005: ("regions", ["GRAN CHACO"]),
    204006: ("regions", ["PAMPAS"]),
    204007: ("regions", ["PATAGONIA"]),
    204008: ("regions", ["DESIERTO DE ATACAMA"]),
    204009: ("regions", ["ALTIPLANO"]),
    204010: ("regions", ["LLANOS"]),
    204011: ("regions", ["PANTANAL"]),
    204012: ("regions", ["Salar de Uyuni"]),
    204013: ("regions", ["Península Valdés"]),
    204014: ("regions", ["PLANALTO DO MATO GROSSO"]),
    204015: ("regions", ["CAATINGAS"]),
    # Južna Amerika: morja, zalivi in ožine
    205001: ("marine", ["Río de la Plata"]),
    205002: ("marine", ["Drake Passage"]),
    205003: ("marine", ["Estrecho de Magellanes"]),
    205004: ("marine", ["Golfo de Guayaquil"]),
    205005: ("marine", ["Golfo San Jorge"]),
    # Južna Amerika: otoki; otočja so v podatkih regije
    206001: ("land", []),
    206002: ("regions", ["FALKLAND IS."]),
    206003: ("regions", ["ARCHIPIÉLAGO DE COLÓN"]),
    206004: ("land", []),
    206005: ("regions", ["Ilha de Marajó"]),
    206006: ("land", []),
    206007: ("land", []),
    # Južna Amerika: jezera; Maracaibo in Patos sta v podatkih laguni (morski poligon)
    207001: ("lakes", ["Lago Titicaca"]),
    207002: ("marine", ["Lago de Maracaibo"]),
    207003: ("marine", ["Lagoa dos Patos"]),
    207004: ("lakes", ["Lago Buenos Aires"]),
    207005: ("lakes", ["Lago Argentino"]),
    # Južna Amerika: reke
    208001: ("rivers", ["Amazonas"]),
    208002: ("rivers", ["Paraná"]),
    208003: ("rivers", ["Orinoco"]),
    208004: ("rivers", ["Uruguay"]),
    208005: ("rivers", ["Madeira"]),
    208006: ("rivers", ["Negro"]),
    208007: ("rivers", ["São  Francisco"]),
    208008: ("rivers", ["Magdalena"]),
    208009: ("rivers", ["Tocantins"]),
    208010: ("rivers", ["Xingu"]),

    # Azija: relief; Mount Everest (304014) je vrh, zato ostane točkovanje do točke
    304001: ("regions", ["HIMALAYAS"]),
    304002: ("regions", ["PLATEAU OF TIBET"]),
    304003: ("regions", ["GOBI DESERT"]),
    304004: ("regions", ["ARABIAN PENINSULA"]),
    304005: ("regions", ["DECCAN PLATEAU"]),
    304006: ("regions", ["HINDU KUSH"]),
    304007: ("regions", ["TIAN SHAN"]),
    304008: ("regions", ["WESTERN SIBERIAN PLAIN"]),
    304009: ("regions", ["TAKLIMAKAN DESERT"]),
    304010: ("regions", ["KAMCHATKA PENINSULA"]),
    304011: ("regions", ["MALAY PENINSULA"]),
    304012: ("regions", ["GANGES PLAIN"]),
    304013: ("regions", ["KARAKORAM RA."]),
    # Azija: morja, zalivi in ožine
    305001: ("marine", ["Red Sea"]),
    305002: ("marine", ["Persian Gulf"]),
    305003: ("marine", ["Arabian Sea"]),
    305004: ("marine", ["Bay of Bengal"]),
    305005: ("marine", ["Strait of Malacca"]),
    305006: ("marine", ["South China Sea"]),
    305007: ("marine", ["Yellow Sea"]),
    305008: ("marine", ["Sea of Japan"]),
    305009: ("marine", ["Sea of Okhotsk"]),
    # Azija: otoki
    **{question_id: ("land", []) for question_id in range(306001, 306008)},
    # Azija: jezera; Kaspijsko jezero je v podatkih morski poligon, Aralsko jezero sta danes dve jezeri
    307001: ("lakes", ["Lake Baikal"]),
    307002: ("marine", ["Caspian Sea"]),
    307003: ("lakes", ["North Aral Sea", "South Aral Sea"]),
    307004: ("lakes", ["Lake Balkhash"]),
    307005: ("lakes", ["Dead Sea"]),
    307006: ("lakes", ["Issyk-Kul"]),
    # Azija: reke; Jangce je v podatkih razdeljen na dve imeni
    308001: ("rivers", ["Chang Jiang", "Yangtze"]),
    308002: ("rivers", ["Huang"]),
    308003: ("rivers", ["Ganges"]),
    308004: ("rivers", ["Indus"]),
    308005: ("rivers", ["Brahmaputra"]),
    308006: ("rivers", ["Mekong"]),
    308007: ("rivers", ["Euphrates"]),
    308008: ("rivers", ["Tigris"]),
    308009: ("rivers", ["Ob"]),
    308010: ("rivers", ["Yenisey"]),
    308011: ("rivers", ["Amur"]),
    # Azija: regije z obliko
    311002: ("regions", ["Sundarbans"]),
    311006: ("regions", ["Vale of Kashmir"]),
    311007: ("regions", ["Mekong Delta"]),
    311009: ("regions", ["Fergana Valley"]),
}

FILES = {
    "regions": ("ne_10m_geography_regions_polys", "NAME"),
    "marine": ("ne_10m_geography_marine_polys", "name"),
    "lakes": ("ne_10m_lakes", "name"),
    "rivers": ("ne_10m_rivers_lake_centerlines", "name"),
}
# Poenostavitev v stopinjah, da datoteka ostane majhna; ~1 km je pod natančnostjo klika
TOLERANCE = {"regions": 0.02, "marine": 0.03, "lakes": 0.005, "rivers": 0.01, "land": 0.01}
# Del oblike mora biti tako blizu točke iz seeda, sicer gre za drug objekt z istim imenom
MAX_DISTANCE_DEGREES = 12


def load(name):
    with open(SOURCE / f"{name}.geojson", encoding="utf-8") as file:
        return [feature for feature in json.load(file)["features"] if feature["geometry"]]


def seed_points():
    pattern = re.compile(r"id: (\d+),.*?lng: (-?[\d.]+), lat: (-?[\d.]+)")
    points = {}
    for name in SEED_FILES:
        text = (ROOT / "src" / "db" / name).read_text(encoding="utf-8")
        points.update({int(m[1]): Point(float(m[2]), float(m[3])) for m in pattern.finditer(text)})
    return points


def main():
    points = seed_points()
    data = {kind: load(file) for kind, (file, _) in FILES.items()}
    islands = [shape(f["geometry"]) for f in load("ne_10m_land") + load("ne_10m_minor_islands")]
    island_parts = [part for geometry in islands for part in getattr(geometry, "geoms", [geometry])]

    features = []
    for question_id, (kind, names) in SOURCES.items():
        point = points[question_id]
        if kind == "land":
            candidates = sorted(island_parts, key=lambda part: part.distance(point))
            geometry = candidates[0] if candidates and candidates[0].distance(point) < 0.2 else None
        else:
            _, key = FILES[kind]
            parts = [
                shape(f["geometry"])
                for f in data[kind]
                if f["properties"].get(key) in names
            ]
            parts = [part for part in parts if part.distance(point) < MAX_DISTANCE_DEGREES]
            geometry = unary_union(parts) if parts else None

        if geometry is None or geometry.is_empty:
            print(f"! {question_id}: ni oblike, ostane točkovanje do točke")
            continue

        geometry = geometry.intersection(clip_area(question_id)).simplify(TOLERANCE[kind], preserve_topology=True)
        features.append({
            "type": "Feature",
            "properties": {"questionId": question_id, "kind": "line" if kind == "rivers" else "area"},
            "geometry": json.loads(json.dumps(mapping(geometry), default=list)),
        })

    # Koordinate na 3 decimalke (~100 m)
    def round_coordinates(value):
        if isinstance(value, float):
            return round(value, 3)
        if isinstance(value, (list, tuple)):
            return [round_coordinates(item) for item in value]
        return value

    for feature in features:
        feature["geometry"]["coordinates"] = round_coordinates(feature["geometry"]["coordinates"])

    OUTPUT.write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False,
                                 separators=(",", ":")), encoding="utf-8")
    print(f"Zapisano {len(features)} oblik v {OUTPUT} ({OUTPUT.stat().st_size // 1024} kB)")


main()
