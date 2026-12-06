import type { EuropeMapView } from '@meridiani/components';
import type { Continent } from '@/api/types';

export const CONTINENTS: Continent[] = ['europe', 'north_america', 'south_america', 'asia'];
export const DEFAULT_CONTINENT: Continent = 'europe';

// Pogled zemljevida za vsako celino; Evropa ima enak pogled kot pred razširitvijo
export const CONTINENT_VIEWS: Record<Continent, EuropeMapView> = {
  europe: { center: [4, 52.5], zoom: 3.6 },
  north_america: { center: [-96, 42], zoom: 2.35 },
  south_america: { center: [-60, -22], zoom: 2.65 },
  // Od Arabskega polotoka do Japonske in od Indonezije do Sibirije
  asia: { center: [92, 32], zoom: 2.3 },
};

const STORAGE_KEY = 'meridiani-continent';

export const isContinent = (value: unknown): value is Continent =>
  typeof value === 'string' && (CONTINENTS as string[]).includes(value);

// Izbrana celina ostane tudi po osvežitvi strani
export const storedContinent = (): Continent => {
  if (typeof window === 'undefined') return DEFAULT_CONTINENT;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isContinent(value) ? value : DEFAULT_CONTINENT;
  } catch {
    return DEFAULT_CONTINENT;
  }
};

export const storeContinent = (continent: Continent) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, continent);
  } catch {
    // Brez shrambe (zasebni način) izbira velja samo do osvežitve
  }
};
