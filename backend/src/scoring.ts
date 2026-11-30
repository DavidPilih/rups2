import { isInsideCountry, nearestCountryBoundaryDistance } from "./countryShapes.js";
import { distanceToShapeKm, type ShapeGeometry } from "./featureShapes.js";

export interface LngLat {
  lng: number;
  lat: number;
}

export type Correctness = "yes" | "partially" | "no";
export type ScoringLevel = "standard" | "matura";
export const MAX_POINTS = 1000;

interface ScoringRules {
  // Do te razdalje polno število točk
  fullPointsKm: number;
  // Hitrost upadanja točk z razdaljo
  decayKm: number;
  correctKm: number;
  partiallyCorrectKm: number;
}

// Maturitetni način je strožji: manj tolerance in hitrejše upadanje točk
const RULES: Record<ScoringLevel, ScoringRules> = {
  standard: { fullPointsKm: 25, decayKm: 600, correctKm: 50, partiallyCorrectKm: 250 },
  matura: { fullPointsKm: 10, decayKm: 300, correctKm: 25, partiallyCorrectKm: 100 },
};

const distanceInKilometers = (first: LngLat, second: LngLat) => {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(second.lat - first.lat);
  const longitudeDifference = radians(second.lng - first.lng);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(first.lat)) *
      Math.cos(radians(second.lat)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

export const pointsForDistance = (distanceKm: number, level: ScoringLevel = "standard") => {
  const { fullPointsKm, decayKm } = RULES[level];
  return distanceKm <= fullPointsKm
    ? MAX_POINTS
    : Math.round(MAX_POINTS * Math.exp(-(distanceKm - fullPointsKm) / decayKm));
};

const correctnessForDistance = (distanceKm: number, level: ScoringLevel): Correctness => {
  const { correctKm, partiallyCorrectKm } = RULES[level];
  return distanceKm <= correctKm ? "yes" : distanceKm <= partiallyCorrectKm ? "partially" : "no";
};

const resultForDistance = (distanceKm: number, level: ScoringLevel = "standard") => ({
  distanceKm,
  correctness: correctnessForDistance(distanceKm, level),
  points: pointsForDistance(distanceKm, level),
});

export const scoreAnswer = (answer: LngLat, correctAnswer: LngLat, level: ScoringLevel = "standard") =>
  resultForDistance(distanceInKilometers(answer, correctAnswer), level);

export const scoreCountryAnswer = (
  answer: LngLat,
  _correctAnswer: LngLat,
  country: string,
  level: ScoringLevel = "standard",
) => {
  if (isInsideCountry(answer, country)) {
    return { distanceKm: 0, correctness: "yes" as const, points: MAX_POINTS };
  }

  return resultForDistance(nearestCountryBoundaryDistance(answer, country), level);
};

// Reke, gorstva, morja ...: razdalja do prave oblike, ne do ene točke sredi nje
export const scoreShapeAnswer = (answer: LngLat, geometry: ShapeGeometry, level: ScoringLevel = "standard") =>
  resultForDistance(distanceToShapeKm(answer, geometry), level);
