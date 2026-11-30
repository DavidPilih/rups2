"""
Iz podatkov Natural Earth (javna domena, https://www.naturalearthdata.com) izvleče obliko
rek, gorstev, nižin, polotokov, morij, jezer in otokov za vprašanja iz seedQuestions.ts.

Rezultat je src/data/featureShapes.geo.json, ki ga uporablja točkovanje na strežniku in
prikaz pravilnega odgovora na zemljevidu. Skripto je treba pognati samo, ko se spremeni
seznam vprašanj; rezultat je shranjen v repozitoriju.

Uporaba:
  pip install shapely
  python scripts/build_feature_shapes.py <mapa z ne_10m_*.geojson>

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
EUROPE = box(-45, 27, 70, 82)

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
    text = (ROOT / "src" / "db" / "seedQuestions.ts").read_text(encoding="utf-8")
    pattern = re.compile(r"id: (\d+),.*?lng: (-?[\d.]+), lat: (-?[\d.]+)")
    return {int(m[1]): Point(float(m[2]), float(m[3])) for m in pattern.finditer(text)}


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

        geometry = geometry.intersection(EUROPE).simplify(TOLERANCE[kind], preserve_topology=True)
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
