import { readFileSync } from "node:fs";
import type { LngLat } from "./scoring.js";

// Oblike rek, gorstev, morij, jezer in otokov iz Natural Earth (javna domena).
// Datoteko ustvari scripts/build_feature_shapes.py.
type Position = number[];
export type ShapeGeometry =
  | { type: "LineString"; coordinates: Position[] }
  | { type: "MultiLineString"; coordinates: Position[][] }
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] };

interface ShapeData {
  features: { properties: { questionId: number; kind: "line" | "area" }; geometry: ShapeGeometry }[];
}

const shapeData: ShapeData = JSON.parse(
  readFileSync(new URL("./data/featureShapes.geo.json", import.meta.url), "utf8"),
);

const shapes = new Map(shapeData.features.map(({ properties, geometry }) => [properties.questionId, geometry]));

export const shapeForQuestion = (questionId: number): ShapeGeometry | null => shapes.get(questionId) ?? null;

const KM_PER_DEGREE_LAT = 110.57;
const KM_PER_DEGREE_LNG = 111.32;

// Na razdaljah do nekaj sto kilometrov je ravninska projekcija okoli klika dovolj natančna
const distanceToSegmentKm = (point: LngLat, [lngA, latA]: Position, [lngB, latB]: Position) => {
  const scaleX = KM_PER_DEGREE_LNG * Math.cos((point.lat * Math.PI) / 180);
  const ax = (lngA - point.lng) * scaleX;
  const ay = (latA - point.lat) * KM_PER_DEGREE_LAT;
  const bx = (lngB - point.lng) * scaleX;
  const by = (latB - point.lat) * KM_PER_DEGREE_LAT;
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));
  return Math.hypot(ax + t * dx, ay + t * dy);
};

const distanceToLineKm = (point: LngLat, line: Position[]) => {
  let nearest = Infinity;
  for (let i = 1; i < line.length; i++) {
    nearest = Math.min(nearest, distanceToSegmentKm(point, line[i - 1], line[i]));
  }
  return nearest;
};

const isInsideRing = ({ lng, lat }: LngLat, ring: Position[]) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [lngA, latA] = ring[i];
    const [lngB, latB] = ring[j];
    if (latA > lat !== latB > lat && lng < ((lngB - lngA) * (lat - latA)) / (latB - latA) + lngA) {
      inside = !inside;
    }
  }
  return inside;
};

const distanceToPolygonKm = (point: LngLat, [outer, ...holes]: Position[][]) => {
  if (isInsideRing(point, outer) && !holes.some((hole) => isInsideRing(point, hole))) {
    return 0;
  }
  return Math.min(...[outer, ...holes].map((ring) => distanceToLineKm(point, ring)));
};

// 0 pomeni, da je klik na črti ali znotraj območja
export const distanceToShapeKm = (point: LngLat, geometry: ShapeGeometry): number => {
  switch (geometry.type) {
    case "LineString":
      return distanceToLineKm(point, geometry.coordinates);
    case "MultiLineString":
      return Math.min(...geometry.coordinates.map((line) => distanceToLineKm(point, line)));
    case "Polygon":
      return distanceToPolygonKm(point, geometry.coordinates);
    case "MultiPolygon":
      return Math.min(...geometry.coordinates.map((polygon) => distanceToPolygonKm(point, polygon)));
  }
};
