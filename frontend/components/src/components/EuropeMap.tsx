import React, { useEffect, useRef, useImperativeHandle } from 'react';
import {
  Map as MapGL,
  NavigationControl,
  Marker,
  Popup,
  LngLatBounds,
  type Point,
  type FilterSpecification,
  type LayerSpecification,
  type LngLat,
  type ExpressionSpecification,
} from 'maplibre-gl';
import styles from './EuropeMap.module.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Feature, FeatureCollection, GeoJsonProperties, Geometry, LineString, Position } from 'geojson';

export type EuropeMapView = {
  center: [number, number];
  zoom: number;
};

// Privzeti pogled je Evropa; aplikacija lahko z lastnostjo view zemljevid premakne na drugo celino
const INITIAL_VIEW: EuropeMapView = {
  center: [4, 52.5],
  zoom: 3.6,
};
const NOTHING_FILTER: FilterSpecification = ['==', ['get', 'country'], ''];

// Pet barv, razporejenih tako, da sosednje države nimajo enake barve (tudi azijske ob Rusiji in Turčiji)
const COUNTRY_COLOR_GROUPS: [string, string[]][] = [
  ['#4bd472', [
    'Albania', 'Cyprus No Mans Area', 'Czechia', 'Finland', 'Iceland', 'Italy', 'Lithuania', 'Netherlands', 'Republic of Serbia', 'Ukraine',
    'Mexico', 'Greenland', 'Nicaragua', 'Haiti', 'Venezuela', 'Chile', 'Paraguay', 'Barbados', 'Saint Lucia', 'Antigua and Barbuda',
    'Aruba', 'Cayman Islands', 'Saint Pierre and Miquelon', 'Bermuda',
    'China', 'Turkmenistan', 'Bangladesh', 'Cambodia', 'Indonesia', 'Georgia', 'Iraq', 'Israel', 'United Arab Emirates',
    'Yemen', 'Maldives',
  ]],
  ['#da0468', [
    'Estonia', 'France', 'Greece', 'Hungary', 'Kosovo', 'Malta', 'Norway', 'Poland', 'Portugal', 'Vatican',
    'Guatemala', 'Costa Rica', 'Cuba', 'Ecuador', 'Bolivia', 'Falkland Islands', 'Turks and Caicos Islands', 'Grenada', 'Montserrat',
    'Sint Maarten', 'Southern Patagonian Ice Field',
    'Mongolia', 'Kazakhstan', 'Baykonur Cosmodrome', 'Tajikistan', 'Pakistan', 'Bhutan', 'Laos', 'Malaysia', 'Taiwan',
    'Hong Kong S.A.R.', 'Macao S.A.R', 'Armenia', 'Lebanon', 'Jordan', 'Bahrain', 'Qatar', 'Sri Lanka',
  ]],
  ['#d22a04', [
    'Austria', 'Belgium', 'Cyprus', 'Denmark', 'Montenegro', 'Romania', 'Russia', 'Spain', 'Sweden', 'United Kingdom',
    'Canada', 'Dominican Republic', 'Trinidad and Tobago', 'Colombia', 'Argentina', 'Guyana', 'Dominica', 'Anguilla',
    'British Virgin Islands', 'Curaçao', 'Brazilian Island',
    'Iran', 'Palestine',
  ]],
  ['#3807dc', [
    'Croatia', 'Latvia', 'Luxembourg', 'Moldova', 'Monaco', 'North Macedonia', 'Northern Cyprus', 'San Marino', 'Switzerland', 'Turkey',
    'United States of America', 'Honduras', 'Puerto Rico', 'Brazil', 'The Bahamas', 'Saint Kitts and Nevis', 'Saint Barthelemy',
    'Saint Martin', 'United States Virgin Islands', 'US Naval Base Guantanamo Bay',
    'Kyrgyzstan', 'Afghanistan', 'Nepal', 'Myanmar', 'Vietnam', 'Brunei', 'Japan', 'South Korea', 'Saudi Arabia',
  ]],
  ['#d89206', [
    'Andorra', 'Belarus', 'Bosnia and Herzegovina', 'Bulgaria', 'Germany', 'Ireland', 'Liechtenstein', 'Slovakia', 'Slovenia',
    'Belize', 'El Salvador', 'Panama', 'Jamaica', 'Peru', 'Uruguay', 'Suriname', 'South Georgia and the Islands',
    'Saint Vincent and the Grenadines',
    'Uzbekistan', 'India', 'Siachen Glacier', 'Thailand', 'East Timor', 'Singapore', 'Philippines', 'North Korea',
    'Azerbaijan', 'Syria', 'Kuwait', 'Oman',
  ]],
];
const DEFAULT_COUNTRY_COLOR = '#daa208';

const COUNTRY_FILL_COLOR = [
  'match',
  ['get', 'country'],
  ...COUNTRY_COLOR_GROUPS.flatMap(([color, countries]) => [countries, color]),
  DEFAULT_COUNTRY_COLOR,
] as unknown as ExpressionSpecification;
const COUNTRY_OUTLINE_COLOR = '#f5f5f5';

const COUNTRY_COLORS: Record<string, string> = Object.fromEntries(
  COUNTRY_COLOR_GROUPS.flatMap(([color, countries]) => countries.map((country) => [country, color])),
);

const getCountryColor = (country: unknown) =>
  typeof country === 'string' ? COUNTRY_COLORS[country] ?? DEFAULT_COUNTRY_COLOR : DEFAULT_COUNTRY_COLOR;

const ANSWER_LINE_SOURCE = 'answer-connector-source';
const ANSWER_LINE_LAYER = 'answer-connector-layer';
const ANSWER_SHAPE_SOURCE = 'answer-shape-source';
const ANSWER_SHAPE_LAYERS = ['answer-shape-fill', 'answer-shape-line'];
// Pravilna oblika (reka, gorstvo, morje) je jantarna, da je vidna na svetlem in temnem zemljevidu
const ANSWER_SHAPE_COLOR = '#f59e0b';
const REVIEW_SOURCE = 'review-answers';
const REVIEW_FILL = 'review-answer-fill';
const REVIEW_LINE = 'review-answer-line';

export type EuropeMapTheme = 'light' | 'dark';

const MAP_STYLES: Record<EuropeMapTheme, { url: string; water: string }> = {
  light: { url: 'https://tiles.openfreemap.org/styles/liberty', water: '#b9ddf0bf' },
  dark: { url: 'https://tiles.openfreemap.org/styles/dark', water: '#0f2740' },
};

const removeAnswerShape = (map: MapGL) => {
  for (const layer of ANSWER_SHAPE_LAYERS) {
    if (map.getLayer(layer)) map.removeLayer(layer);
  }
  if (map.getSource(ANSWER_SHAPE_SOURCE)) map.removeSource(ANSWER_SHAPE_SOURCE);
};

const geometryBounds = (geometry: Geometry): LngLatBounds | null => {
  const bounds = new LngLatBounds();
  const visit = (value: unknown): void => {
    if (Array.isArray(value) && typeof value[0] === 'number') {
      bounds.extend([value[0] as number, value[1] as number]);
    } else if (Array.isArray(value)) {
      value.forEach(visit);
    }
  };
  if ('coordinates' in geometry) visit(geometry.coordinates);
  return bounds.isEmpty() ? null : bounds;
};

type ReviewLocation = Pick<LngLat, 'lng' | 'lat'>;

export type EuropeMapReviewAnswer = {
  number: number;
  name: string;
  guess: ReviewLocation | null;
  correctAnswer: ReviewLocation;
  shape: Geometry | null;
};

const drawReview = (map: MapGL, answers: readonly EuropeMapReviewAnswer[]) => {
  const bounds = new LngLatBounds();
  const features: Feature<Geometry, { shape: boolean }>[] = [];
  const locations = new Map<string, { position: [number, number]; guesses: string[]; targets: string[] }>();

  const collect = ({ lng, lat }: ReviewLocation, kind: 'guesses' | 'targets', answer: EuropeMapReviewAnswer) => {
    const key = `${lng.toFixed(5)},${lat.toFixed(5)}`;
    const entry = locations.get(key) ?? { position: [lng, lat], guesses: [], targets: [] };
    entry[kind].push(`${answer.number}. ${answer.name}`);
    locations.set(key, entry);
    bounds.extend([lng, lat]);
  };

  for (const answer of answers) {
    const { guess, correctAnswer, shape } = answer;
    collect(correctAnswer, 'targets', answer);
    if (guess) collect(guess, 'guesses', answer);

    if (shape) {
      features.push({ type: 'Feature', properties: { shape: true }, geometry: shape });
      const extent = geometryBounds(shape);
      if (extent) bounds.extend(extent);
    } else if (guess) {
      features.push({
        type: 'Feature',
        properties: { shape: false },
        geometry: {
          type: 'LineString',
          coordinates: [[guess.lng, guess.lat], [correctAnswer.lng, correctAnswer.lat]],
        },
      });
    }
  }

  map.addSource(REVIEW_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features } });
  map.addLayer({
    id: REVIEW_FILL,
    type: 'fill',
    source: REVIEW_SOURCE,
    paint: { 'fill-color': ANSWER_SHAPE_COLOR, 'fill-opacity': 0.3 },
  });
  map.addLayer({
    id: REVIEW_LINE,
    type: 'line',
    source: REVIEW_SOURCE,
    paint: {
      'line-color': ['case', ['get', 'shape'], ANSWER_SHAPE_COLOR, '#1d4ed8'],
      'line-width': ['case', ['get', 'shape'], 3, 2],
      'line-opacity': 0.85,
    },
  });

  const markers: Marker[] = [];
  for (const { position, guesses, targets } of locations.values()) {
    const shared = guesses.length > 0 && targets.length > 0;
    const addPin = (labels: string[], isGuess: boolean) => {
      if (!labels.length) return;
      const element = document.createElement('span');
      element.className = `${styles.reviewPin} ${isGuess ? styles.reviewGuess : styles.reviewTarget}`;
      element.textContent = labels.map((label) => label.split('. ', 1)[0]).join('·');
      element.title = `${isGuess ? 'Tvoj klik' : 'Pravilna lokacija'} – ${labels.join(', ')}`;
      element.setAttribute('aria-label', element.title);
      markers.push(new Marker({ element, offset: [shared ? (isGuess ? -12 : 12) : 0, 0] })
        .setLngLat(position)
        .addTo(map));
    };
    addPin(targets, false);
    addPin(guesses, true);
  }

  if (!bounds.isEmpty()) {
    map.fitBounds(bounds, { padding: { top: 100, bottom: 76, left: 36, right: 36 }, maxZoom: 6.5, duration: 0 });
  }

  return () => {
    markers.forEach((marker) => marker.remove());
    map.removeLayer(REVIEW_LINE);
    map.removeLayer(REVIEW_FILL);
    map.removeSource(REVIEW_SOURCE);
  };
};

export interface EuropeMapRefHandle {
  remove: (r: Marker | Popup) => void;
  addMarker: (lngLat: LngLat) => Marker | null;
  addPopup: (lngLat: LngLat, content: string) => Popup | null;
  clear: () => void;
  highlightCountries: (countries: string[] | null) => void;
  showAnswerLocation: (lngLat: LngLat) => void;
  addDottedLine: (start: LngLat, end: LngLat) => void;
  // Nariše pravilno obliko odgovora (črto reke ali območje) in jo prikaže v celoti
  showAnswerShape: (geometry: Geometry) => void;

  addAnswerMarker: (lngLat: LngLat) => Marker | null;
  addAnswerPopup: (
    lngLat: LngLat,
    locationName: string,
    fact: string,
    distance: string,
    distanceTier: 'good' | 'medium' | 'far',
  ) => Popup | null;
}

export type EuropeMapClickEvent = {
  country?: string;
  city?: string;
  point: Point;
  lngLat: LngLat;
};

export type EuropeMapDisplay = {
  country?: boolean;
  city?: boolean;
  navigation?: boolean;
};

type MapProps = {
  display?: EuropeMapDisplay;
  // Začetni pogled in pogled po vsakem čiščenju zemljevida; ob spremembi se zemljevid premakne nanj
  view?: EuropeMapView;
  // Podlaga zemljevida; ob spremembi je treba zemljevid ustvariti znova (key)
  theme?: EuropeMapTheme;
  geojson: FeatureCollection<Geometry, GeoJsonProperties>;

  onLoaded?: () => void;
  reviewAnswers?: readonly EuropeMapReviewAnswer[];
  onClick?: (data: EuropeMapClickEvent) => void;
};

export type EuropeMapProps = MapProps &
  Omit<React.ComponentProps<'div'>, keyof MapProps | 'ref'> & {
    ref?: React.Ref<EuropeMapRefHandle>;
  };

const updateSymbolVisibility = (map: MapGL, layer: LayerSpecification) => {
  const id = layer.id;

  const shouldHide =
    layer.type === 'symbol' ||
    /^(road|tunnel|bridge|building|aeroway)/.test(id) ||
    /park|protected|national/i.test(id) ||
    id === 'boundary_3' ||
    [
      'landcover_grass',
      'landcover_ice',
      'landcover_wetland',
      'landcover_sand',
      'landuse_pitch',
      'landuse_track',
      'landuse_cemetery',
      'landuse_hospital',
      'landuse_school',
    ].includes(id);

  if (shouldHide) {
    map.setLayoutProperty(id, 'visibility', 'none');
  }
};

const ringArea = (ring: Position[]) =>
  Math.abs(
    ring.reduce((sum, [lng, lat], index) => {
      const [nextLng, nextLat] = ring[(index + 1) % ring.length];
      return sum + lng * nextLat - nextLng * lat;
    }, 0),
  ) / 2;

// Samo največji del države, da čezmorska ozemlja (npr. Francije) ne odmaknejo pogleda iz Evrope
const countryBounds = (feature: Feature<Geometry, GeoJsonProperties>): LngLatBounds | null => {
  const { geometry } = feature;
  if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
    return null;
  }

  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const mainland = polygons.reduce((largest, polygon) =>
    ringArea(polygon[0]) > ringArea(largest[0]) ? polygon : largest,
  );

  const bounds = new LngLatBounds();
  for (const [lng, lat] of mainland[0]) {
    bounds.extend([lng, lat]);
  }

  return bounds;
};

const pointInRing = (point: LngLat, ring: Position[]) => {
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];

    if (
      (yi > point.lat) !== (yj > point.lat) &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }

  return inside;
};

const containsPoint = (
  feature: Feature<Geometry, GeoJsonProperties>,
  point: LngLat,
) => {
  const geometry = feature.geometry;

  if (geometry.type === 'Polygon') {
    return (
      pointInRing(point, geometry.coordinates[0]) &&
      !geometry.coordinates.slice(1).some((ring) => pointInRing(point, ring))
    );
  }

  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some(
      (polygon) =>
        pointInRing(point, polygon[0]) &&
        !polygon.slice(1).some((ring) => pointInRing(point, ring)),
    );
  }

  return false;
};

const createMap = (
  container: HTMLDivElement,
  { display, geojson, theme = 'light', view = INITIAL_VIEW }: MapProps,
): MapGL => {
  const mapStyle = MAP_STYLES[theme];
  const map = new MapGL({
    container,
    style: mapStyle.url,
    center: view.center,
    zoom: view.zoom,
    // Manjša povečava, da je na zaslonu cela Severna ali Južna Amerika oziroma Azija
    minZoom: 1.5,
    maxZoom: 10,
    dragPan: true,
    scrollZoom: true,
    boxZoom: false,
    doubleClickZoom: false,
    keyboard: false,
    touchZoomRotate: false,
    dragRotate: false,
  });

  map.once('style.load', () => {
    map.setProjection({ type: 'globe' });
  });

  if (display?.navigation) {
    map.addControl(new NavigationControl(), 'top-right');
  }

  map.once('load', () => {
    map.getStyle().layers.forEach((layer) => {
      if (layer.type === 'symbol') {
        const isCityLayer = layer.id.includes('city');
        const isCountryLayer = layer.id.includes('country');

        if (isCityLayer || isCountryLayer) {
          map.setLayoutProperty(layer.id, 'text-font', ['Open Sans Regular', 'Arial Unicode MS Regular']);
        }
      }

      updateSymbolVisibility(map, layer);
    });

    if (map.getLayer('water')) {
      map.setPaintProperty('water', 'fill-color', mapStyle.water);
    }
    // Države so pod vodo, da se obala lepo vidi; če sloja water v podlagi ni, gredo na vrh
    const beforeWater = map.getLayer('water') ? 'water' : undefined;

    map.addSource('data', {
      type: 'geojson',
      data: geojson,
    });

    map.addLayer({
      id: 'data-layer',
      type: 'fill',
      source: 'data',
      paint: {
        'fill-color': COUNTRY_FILL_COLOR,
        'fill-opacity': theme === 'dark' ? 0.3 : 0.38,
      },
    }, beforeWater);

    map.addLayer({
      id: 'country-outlines',
      type: 'line',
      source: 'data',
      paint: {
        'line-color': theme === 'dark' ? '#0b1120' : COUNTRY_OUTLINE_COLOR,
        'line-width': 1.7,
        'line-opacity': 0.85,
      },
    });

    map.addLayer({
      id: 'highlight-fill',
      type: 'fill',
      source: 'data',
      filter: NOTHING_FILTER,
      paint: {
        'fill-color': COUNTRY_FILL_COLOR,
        'fill-opacity': 0.73,
      },
    });

    map.addLayer({
      id: 'highlight-line',
      type: 'line',
      source: 'data',
      filter: NOTHING_FILTER,
      paint: {
        'line-color': COUNTRY_OUTLINE_COLOR,
        'line-width': 3.7,
        'line-opacity': 0.95,
      },
    });
  });

  return map;
};

const EuropeMap = ({ ref, ...props }: EuropeMapProps) => {
  const { display, geojson, theme, view = INITIAL_VIEW, onClick, onLoaded, reviewAnswers, ...rest } = props;

  const mapContainer = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<MapGL>(null);
  const markers = useRef<Marker[]>([]);
  const popups = useRef<Popup[]>([]);
  const handlersRef = useRef({ onClick, onLoaded });
  const geojsonRef = useRef(geojson);
  const viewRef = useRef(view);
  const answerColorRef = useRef(DEFAULT_COUNTRY_COLOR);

  const getAnswerColor = (lngLat: LngLat) => {
    const feature = geojsonRef.current.features.find((feature) =>
      containsPoint(feature, lngLat),
    );
    const color = getCountryColor(feature?.properties?.country);
    answerColorRef.current = color;
    return color;
  };

  useEffect(() => {
    handlersRef.current.onClick = onClick;
    handlersRef.current.onLoaded = onLoaded;
    geojsonRef.current = geojson;
  }, [onClick, onLoaded, geojson]);

  useEffect(() => {
    if (mapContainer.current && !mapInstance.current) {
      const instance = createMap(mapContainer.current, { display, geojson, theme, view: viewRef.current });

      instance.on('idle', () => handlersRef.current.onLoaded?.());
      instance.on('click', (event) => {
        const features = instance.queryRenderedFeatures(event.point);
        const relevantFeatures = features.filter((feature) => feature.layer.id === 'data-layer');
        const clickedFeature =
          relevantFeatures.find((feature) => 'city' in feature.properties && 'country' in feature.properties) ??
          relevantFeatures.find((feature) => 'city' in feature.properties || 'country' in feature.properties);

        handlersRef.current.onClick?.({
          lngLat: event.lngLat,
          point: event.point,
          city: clickedFeature?.properties.city,
          country: clickedFeature?.properties.country,
        });
      });

      mapInstance.current = instance;
    }

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // Ob menjavi celine se zemljevid premakne nanjo; pri pregledu odgovorov pogled določi pregled
  useEffect(() => {
    if (viewRef.current === view) return;
    viewRef.current = view;
    const map = mapInstance.current;
    if (map && !reviewAnswers?.length) {
      map.easeTo({ center: view.center, zoom: view.zoom, duration: 900 });
    }
  }, [view, reviewAnswers]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !reviewAnswers?.length) return;

    const minZoom = map.getMinZoom();
    map.setMinZoom(0);
    map.cooperativeGestures.enable();
    let removeReview: (() => void) | undefined;
    const show = () => {
      map.resize();
      removeReview = drawReview(map, reviewAnswers);
    };
    if (map.getSource('data')) show();
    else map.once('load', show);

    return () => {
      if (mapInstance.current !== map) return;
      map.off('load', show);
      removeReview?.();
      map.cooperativeGestures.disable();
      map.setMinZoom(minZoom);
    };
  }, [reviewAnswers]);

  useImperativeHandle(
    ref,
    () => ({
      remove: (element) => {
        if (element instanceof Marker) {
          markers.current = markers.current.filter((marker) => marker !== element);
        } else if (element instanceof Popup) {
          popups.current = popups.current.filter((popup) => popup !== element);
        }
        element.remove();
      },
      clear: () => {
        markers.current.forEach((marker) => marker.remove());
        popups.current.forEach((popup) => popup.remove());
        markers.current = [];
        popups.current = [];

        const map = mapInstance.current;

        if (map?.getLayer(ANSWER_LINE_LAYER)) {
          map.removeLayer(ANSWER_LINE_LAYER);
        }
        if (map?.getSource(ANSWER_LINE_SOURCE)) {
          map.removeSource(ANSWER_LINE_SOURCE);
        }
        if (map) {
          removeAnswerShape(map);
        }

        if (map?.getLayer('highlight-fill')) {
          map.setFilter('highlight-fill', NOTHING_FILTER);
          map.setFilter('highlight-line', NOTHING_FILTER);
        }

        map?.easeTo({
          center: viewRef.current.center,
          zoom: viewRef.current.zoom,
          duration: 650,
        });
      },
      showAnswerLocation: (lngLat: LngLat) => {
        const map = mapInstance.current;
        if (!map?.getLayer('highlight-fill')) return;

        const feature = geojsonRef.current.features.find((feature) =>
          containsPoint(feature, lngLat),
        );

        const country = feature?.properties?.country;
        getAnswerColor(lngLat);

        const filter: FilterSpecification =
          typeof country === 'string'
            ? ['==', ['get', 'country'], country]
            : NOTHING_FILTER;

        map.setFilter('highlight-fill', filter);
        map.setFilter('highlight-line', filter);

        map.easeTo({
          center: lngLat,
          zoom: Math.min(map.getZoom() + 0.45, 6),
          duration: 650,
        });
      },
      addDottedLine: (start, end) => {
        const map = mapInstance.current;
        if (!map) return;
        const answerColor = getAnswerColor(end);

        if (map.getLayer(ANSWER_LINE_LAYER)) {
          map.removeLayer(ANSWER_LINE_LAYER);
        }
        if (map.getSource(ANSWER_LINE_SOURCE)) {
          map.removeSource(ANSWER_LINE_SOURCE);
        }

        const route: Feature<LineString, GeoJsonProperties> = {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [start.lng, start.lat],
              [end.lng, end.lat],
            ],
          },
        };

        map.addSource(ANSWER_LINE_SOURCE, {
          type: 'geojson',
          data: route,
        });

        map.addLayer({
          id: ANSWER_LINE_LAYER,
          type: 'line',
          source: ANSWER_LINE_SOURCE,
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
          },
          paint: {
            'line-color': answerColor,
            'line-width': 2.5,
            'line-opacity': 0.95,
            'line-dasharray': [0.1, 1.5],
          },
        });
      },
      showAnswerShape: (geometry) => {
        const map = mapInstance.current;
        if (!map) return;
        removeAnswerShape(map);

        const isArea = geometry.type === 'Polygon' || geometry.type === 'MultiPolygon';
        map.addSource(ANSWER_SHAPE_SOURCE, {
          type: 'geojson',
          data: { type: 'Feature', properties: {}, geometry },
        });
        if (isArea) {
          map.addLayer({
            id: ANSWER_SHAPE_LAYERS[0],
            type: 'fill',
            source: ANSWER_SHAPE_SOURCE,
            paint: { 'fill-color': ANSWER_SHAPE_COLOR, 'fill-opacity': 0.28 },
          });
        }
        map.addLayer({
          id: ANSWER_SHAPE_LAYERS[1],
          type: 'line',
          source: ANSWER_SHAPE_SOURCE,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ANSWER_SHAPE_COLOR,
            'line-width': isArea ? 2 : 4,
            'line-opacity': 0.95,
          },
        });

        const bounds = geometryBounds(geometry);
        if (bounds) {
          map.fitBounds(bounds, { padding: 80, maxZoom: 6.5, duration: 700 });
        }
      },
      addAnswerMarker: (lngLat) => {
        const map = mapInstance.current;
        if (!map) return null;
        const answerColor = getAnswerColor(lngLat);

        const marker = new Marker({ color: answerColor })
          .setLngLat(lngLat)
          .addTo(map);

        markers.current.push(marker);
        return marker;
      },
      addAnswerPopup: (lngLat, locationName, fact, distance, distanceTier) => {
        const map = mapInstance.current;
        if (!map) return null;
        const answerColor = getAnswerColor(lngLat);

        const card = document.createElement('div');
        card.className = styles.answerPopup;

        const header = document.createElement('div');
        header.className = styles.answerPopupHeader;

        const titleGroup = document.createElement('div');
        titleGroup.className = styles.answerPopupTitleGroup;

        const dot = document.createElement('span');
        dot.className = styles.answerPopupDot;
        dot.style.backgroundColor = answerColor;

        const title = document.createElement('strong');
        title.className = styles.answerPopupTitle;
        title.textContent = locationName;

        titleGroup.append(dot, title);

        const distanceLabel = document.createElement('span');
        distanceLabel.className = `${styles.answerPopupDistance} ${styles[`answerPopupDistance_${distanceTier}`]}`;
        distanceLabel.textContent = distance;

        header.append(titleGroup, distanceLabel);

        const eyebrow = document.createElement('div');
        eyebrow.className = styles.answerPopupEyebrow;
        eyebrow.style.color = answerColor;
        eyebrow.textContent = 'ALI VEŠ?';

        const factText = document.createElement('p');
        factText.className = styles.answerPopupFact;
        factText.textContent = fact;

        card.append(header, eyebrow, factText);

        const popup = new Popup({
          closeButton: false,
          closeOnClick: false,
          closeOnMove: false,
          // Na ozkem zaslonu je kartica nad točko, sicer bi segla čez desni rob
          anchor: window.innerWidth < 600 ? 'bottom' : 'left',
          offset: window.innerWidth < 600 ? [0, -14] : [14, 0],
          maxWidth: 'min(340px, calc(100vw - 2rem))',
          className: styles.answerPopupRoot,
        })
          .setLngLat(lngLat)
          .setDOMContent(card)
          .addTo(map);

        popups.current.push(popup);
        return popup;
      },
      highlightCountries: (countries) => {
        const map = mapInstance.current;
        if (!map?.getLayer('highlight-fill')) return;

        const filter: FilterSpecification = countries
          ? ['in', ['get', 'country'], ['literal', countries]]
          : NOTHING_FILTER;

        map.setFilter('highlight-fill', filter);
        map.setFilter('highlight-line', filter);

        if (!countries) {
          return;
        }

        const bounds = new LngLatBounds();

        for (const feature of geojsonRef.current.features) {
          if (countries.includes(feature.properties?.country)) {
            const featureBounds = countryBounds(feature);
            if (featureBounds) bounds.extend(featureBounds);
          }
        }

        if (!bounds.isEmpty()) {
          map.easeTo({
            center: bounds.getCenter(),
            zoom: Math.min(map.getZoom() + 0.65, 6),
            duration: 600,
          });
        }
      },
      addPopup: (lngLat, content) => {
        if (!mapInstance.current) {
          return null;
        }

        const popup = new Popup({ closeButton: false, closeOnClick: false, closeOnMove: false })
          .setLngLat(lngLat)
          .setText(content)
          .addTo(mapInstance.current);
          
        const popupElement = popup.getElement();
        popupElement.addEventListener('mouseenter', () => {
          popupElement.style.zIndex = '10';
        });
        popupElement.addEventListener('mouseleave', () => {
          popupElement.style.zIndex = '';
        });

        popups.current.push(popup);
        return popup;
      },
      addMarker: (lngLat) => {
        if (!mapInstance.current) {
          return null;
        }

        const marker = new Marker().setLngLat(lngLat).addTo(mapInstance.current);
        markers.current.push(marker);
        return marker;
      },
    }),
    [],
  );

  return <div {...rest} ref={mapContainer} />;
};

export default EuropeMap;
