// Velike črke, strešice in odvečni presledki ne štejejo kot napaka
const normalizeName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export const isAcceptedCountryName = (answer: string, acceptedNames: string[]) =>
  acceptedNames.some((name) => normalizeName(name) === normalizeName(answer));

// 100 točk za vsako državo in bonus za hitrost (do 300 točk), sorazmeren deležu prepoznanih držav
export const SPEED_BONUS_SECONDS = 300;
export const countryGuessScore = (hits: number, total: number, elapsedMs: number) =>
  hits * 100 + (total === 0 ? 0 : Math.round((hits / total) * Math.max(0, SPEED_BONUS_SECONDS - Math.floor(elapsedMs / 1000))));
