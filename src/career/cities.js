import { CITIES, EMPLOYERS } from './data.js';

// Identité de chaque ville : pays, plan d'eau, ambiance du quartier, marchés
// et noms locaux des quatre employeurs.
export const CITY_INFO = {
  kinshasa: {
    country: 'République démocratique du Congo',
    title: 'Ambassadeur du Congo',
    water: 'fleuve',
    waterName: 'Fleuve Congo',
    fog: '#eda373',
    sun: '#ffb877',
    sky: '#eda373',
    hemi: '#ffd2a6',
    waterColor: '#8a6a4a',
    markets: ['Mines et énergie', 'Finance inclusive', 'Logistique fluviale'],
    themes: ['électrification', 'cuivre et cobalt', 'finance mobile'],
  },
  abidjan: {
    country: 'Côte d’Ivoire',
    title: 'Ambassadeur de Côte d’Ivoire',
    water: 'lagune',
    waterName: 'Lagune Ébrié',
    fog: '#e7b98f',
    sun: '#ffcf9a',
    sky: '#f0c49a',
    hemi: '#ffe0bd',
    waterColor: '#5f8d84',
    markets: ['Cacao et agro-industrie', 'Banque', 'Télécoms'],
    themes: ['transformation du cacao', 'inclusion financière', 'énergie'],
  },
  dakar: {
    country: 'Sénégal',
    title: 'Ambassadeur du Sénégal',
    water: 'ocean',
    waterName: 'Océan Atlantique',
    fog: '#c9c2c6',
    sun: '#ffd6b0',
    sky: '#d8c8c0',
    hemi: '#e8dfe4',
    waterColor: '#3f6f8f',
    markets: ['Ports et logistique', 'Énergie', 'Services numériques'],
    themes: ['hub logistique', 'énergies renouvelables', 'souveraineté numérique'],
  },
  nairobi: {
    country: 'Kenya',
    title: 'Ambassadeur du Kenya',
    water: 'riviere',
    waterName: 'Nairobi River',
    fog: '#cfc7bd',
    sun: '#ffe0bb',
    sky: '#dccfc0',
    hemi: '#ece3d6',
    waterColor: '#6b7f74',
    markets: ['Fintech', 'Agritech', 'Conseil'],
    themes: ['paiement mobile', 'agriculture connectée', 'innovation ouverte'],
  },
  johannesburg: {
    country: 'Afrique du Sud',
    title: 'Ambassadeur d’Afrique du Sud',
    water: 'riviere',
    waterName: 'Vaal',
    fog: '#c2bcc4',
    sun: '#ffd9b6',
    sky: '#cfc8d2',
    hemi: '#e2dce6',
    waterColor: '#5a6b7a',
    markets: ['Mines', 'Banque', 'Industrie'],
    themes: ['transition énergétique', 'mines responsables', 'finance de marché'],
  },
  casablanca: {
    country: 'Maroc',
    title: 'Ambassadeur du Maroc',
    water: 'ocean',
    waterName: 'Océan Atlantique',
    fog: '#d9cfc2',
    sun: '#ffe2bd',
    sky: '#e4d6c6',
    hemi: '#f0e6d8',
    waterColor: '#3d6f92',
    markets: ['Finance', 'Offshoring', 'Énergie'],
    themes: ['place financière', 'industrie automobile', 'solaire'],
  },
};

const EMPLOYER_NAMES = {
  kinshasa: { 'cabinet-intl': 'Sterling & Partners', panafricain: 'Baobab Advisory', scaleup: 'Kora Labs', institution: 'Banque du Fleuve' },
  abidjan: { 'cabinet-intl': 'Lagune Capital', panafricain: 'Ivoire Conseil', scaleup: 'Abidjan Digital', institution: 'Banque de la Lagune' },
  dakar: { 'cabinet-intl': 'Atlantique Partners', panafricain: 'Teranga Advisory', scaleup: 'Dakar Cloud', institution: 'Banque du Sénégal' },
  nairobi: { 'cabinet-intl': 'Savannah Partners', panafricain: 'East Africa Desk', scaleup: 'Nairobi Labs', institution: 'Banque de l’Est' },
  johannesburg: { 'cabinet-intl': 'Gauteng Capital', panafricain: 'Ubuntu Advisory', scaleup: 'Jozi Tech', institution: 'Banque du Sud' },
  casablanca: { 'cabinet-intl': 'Anfa Partners', panafricain: 'Atlas Conseil', scaleup: 'Casa Digital', institution: 'Banque de l’Atlas' },
};

export function cityInfo(id) {
  return CITY_INFO[id] || CITY_INFO.kinshasa;
}

export function cityName(id) {
  const c = CITIES.find((x) => x.id === id);
  return c ? c.name : 'Kinshasa';
}

// Les quatre employeurs, nommés pour la ville demandée.
export function cityEmployers(id) {
  const names = EMPLOYER_NAMES[id] || EMPLOYER_NAMES.kinshasa;
  return EMPLOYERS.map((e) => ({ ...e, name: names[e.id] || e.name }));
}

export function cityEmployer(id, empId) {
  return cityEmployers(id).find((e) => e.id === empId) || cityEmployers(id)[0];
}

// Ambassadeurs : les trois Boss les mieux classés de la ville.
export function ambassadors(rows) {
  return (rows || []).filter((p) => p && p.isBoss).slice(0, 3).map((p) => p.uid);
}

export function isAmbassador(uid, rows) {
  return !!uid && ambassadors(rows).indexOf(uid) >= 0;
}