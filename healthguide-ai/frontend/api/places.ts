export type Likelihood = 'low' | 'medium' | 'high';
export type Urgency = 'low' | 'moderate' | 'high' | 'emergency';

export interface ConditionMatch {
  name: string;
  likelihood: Likelihood;
  why: string;
}

export interface Assessment {
  summary: string;
  urgency: Urgency;
  urgencyNote: string;
  conditions: ConditionMatch[];
  doctorQuery: string;
  hospitalQuery: string;
  pharmacyQuery: string;
  tips: string[];
}

interface ConditionDef {
  name: string;
  keywords: string[];
  why: string;
  doctorQuery: string;
  tips: string[];
  base: Urgency;
  /** Higher wins ties. More specific illnesses should rank above broad ones. */
  priority: number;
}

const CONDITIONS: ConditionDef[] = [
  {
    name: 'Viral fever',
    keywords: ['fever', 'chills', 'body ache', 'muscle aches', 'fatigue', 'headache', 'loss of appetite'],
    why: 'Fever with body ache, chills, or tiredness often fits a short viral illness.',
    doctorQuery: 'general physician',
    tips: ['Rest and drink fluids.', 'Check your temperature a few times a day.', 'Eat light meals if your appetite is low.'],
    base: 'moderate',
    priority: 5,
  },
  {
    name: 'Common cold',
    keywords: ['cough', 'sore throat', 'congestion', 'runny nose', 'sneezing', 'cold', 'mild fever'],
    why: 'A cough with congestion or a sore throat often fits a common cold.',
    doctorQuery: 'general physician',
    tips: ['Rest, warm fluids, and steam can ease a cold.', 'Wash your hands so you do not pass it on.'],
    base: 'low',
    priority: 5,
  },
  {
    name: 'Flu',
    keywords: ['fever', 'chills', 'muscle aches', 'fatigue', 'headache', 'cough', 'sore throat'],
    why: 'Sudden fever, strong body ache, and a cough can fit the flu.',
    doctorQuery: 'general physician',
    tips: ['Stay home and rest.', 'Drink water often.', 'Seek care if breathing gets harder.'],
    base: 'moderate',
    priority: 5,
  },
  {
    name: 'Dengue',
    keywords: ['fever', 'headache', 'joint pain', 'muscle aches', 'rash', 'pain behind eyes', 'nausea'],
    why: 'High fever with headache, joint pain, rash, or pain behind the eyes can fit dengue.',
    doctorQuery: 'general physician dengue',
    tips: ['Do not take aspirin or ibuprofen unless a doctor tells you to.', 'Drink fluids and get a blood test if fever is high.'],
    base: 'high',
    priority: 3,
  },
  {
    name: 'Malaria',
    keywords: ['fever', 'chills', 'sweating', 'headache', 'fatigue', 'nausea'],
    why: 'Fever that comes with chills and sweating can fit malaria, especially after mosquito bites.',
    doctorQuery: 'general physician malaria',
    tips: ['A blood test is the way to confirm malaria.', 'Use a mosquito net and stay hydrated.'],
    base: 'high',
    priority: 3,
  },
  {
    name: 'Typhoid',
    keywords: ['fever', 'headache', 'stomach pain', 'loss of appetite', 'weakness', 'constipation', 'diarrhea'],
    why: 'Ongoing fever with headache, stomach pain, and poor appetite can fit typhoid.',
    doctorQuery: 'general physician',
    tips: ['Drink safe water and eat light food.', 'A doctor can order a test if fever lasts more than a couple of days.'],
    base: 'high',
    priority: 3,
  },
  {
    name: 'Food poisoning',
    keywords: ['vomiting', 'diarrhea', 'stomach pain', 'nausea', 'cramps'],
    why: 'Vomiting or diarrhea that starts after a meal often fits food poisoning.',
    doctorQuery: 'general physician',
    tips: ['Take small sips of oral rehydration solution.', 'Avoid spicy and oily food until it settles.'],
    base: 'moderate',
    priority: 5,
  },
  {
    name: 'Stomach infection',
    keywords: ['nausea', 'vomiting', 'diarrhea', 'stomach pain', 'fever', 'cramps'],
    why: 'Nausea, stomach pain, and loose motions together often fit a stomach infection.',
    doctorQuery: 'gastroenterologist',
    tips: ['Sip fluids slowly.', 'See a doctor if you cannot keep water down or there is blood in the stool.'],
    base: 'moderate',
    priority: 3,
  },
  {
    name: 'Acidity / reflux',
    keywords: ['heartburn', 'acidity', 'chest burning', 'sour taste', 'stomach pain', 'bloating'],
    why: 'Burning in the chest or a sour taste after meals often fits acidity.',
    doctorQuery: 'gastroenterologist',
    tips: ['Eat smaller meals and avoid lying down right after food.', 'Cut back on very spicy, fried, and late-night meals.'],
    base: 'low',
    priority: 4,
  },
  {
    name: 'Migraine',
    keywords: ['headache', 'nausea', 'light sensitivity', 'vomiting', 'dizziness'],
    why: 'A strong one-sided headache with nausea or sensitivity to light often fits a migraine.',
    doctorQuery: 'neurologist',
    tips: ['Rest in a quiet, dark room.', 'Drink water and note what tends to trigger the headache.'],
    base: 'moderate',
    priority: 4,
  },
  {
    name: 'Sinus infection',
    keywords: ['congestion', 'facial pain', 'headache', 'sore throat', 'runny nose'],
    why: 'A blocked nose with facial pressure or headache can fit a sinus infection.',
    doctorQuery: 'ENT doctor',
    tips: ['Steam and saline rinses can ease pressure.', 'See a doctor if pain or fever lasts more than a few days.'],
    base: 'low',
    priority: 4,
  },
  {
    name: 'Allergy',
    keywords: ['sneezing', 'itchy eyes', 'runny nose', 'congestion', 'rash', 'itching'],
    why: 'Sneezing, itching, or a watery nose without a high fever often fits an allergy.',
    doctorQuery: 'allergy doctor',
    tips: ['Stay away from the trigger if you know it.', 'Do not start new medicines without asking a pharmacist or doctor.'],
    base: 'low',
    priority: 3,
  },
  {
    name: 'Asthma flare',
    keywords: ['shortness of breath', 'wheezing', 'cough', 'chest tightness'],
    why: 'Wheezing, chest tightness, and breathlessness can fit an asthma flare.',
    doctorQuery: 'pulmonologist',
    tips: ['Use your prescribed inhaler if you have one.', 'Sit upright and get urgent care if breathing does not ease.'],
    base: 'high',
    priority: 5,
  },
  {
    name: 'Throat infection',
    keywords: ['sore throat', 'fever', 'swollen glands', 'pain swallowing'],
    why: 'A sore throat with fever or swollen glands can fit a throat infection.',
    doctorQuery: 'ENT doctor',
    tips: ['Warm salt-water gargles can soothe the throat.', 'See a doctor if you cannot swallow fluids.'],
    base: 'moderate',
    priority: 4,
  },
  {
    name: 'Urine infection',
    keywords: ['burning urination', 'frequent urination', 'lower abdominal pain', 'urine pain', 'blood in urine'],
    why: 'Burning or frequent urination can fit a urine infection.',
    doctorQuery: 'urologist',
    tips: ['Drink water through the day.', 'Get a urine test rather than guessing an antibiotic.'],
    base: 'moderate',
    priority: 6,
  },
  {
    name: 'Skin infection',
    keywords: ['rash', 'itching', 'redness', 'swelling', 'skin pain', 'pus'],
    why: 'A spreading rash, redness, or pus can fit a skin infection or irritation.',
    doctorQuery: 'dermatologist',
    tips: ['Keep the area clean and dry.', 'See a doctor if the redness spreads or you also have fever.'],
    base: 'moderate',
    priority: 4,
  },
  {
    name: 'Ear infection',
    keywords: ['ear pain', 'fever', 'hearing loss', 'ear discharge'],
    why: 'Ear pain with fever or discharge can fit an ear infection.',
    doctorQuery: 'ENT doctor',
    tips: ['Do not put oil or cotton deep in the ear.', 'An ENT can check the eardrum.'],
    base: 'moderate',
    priority: 6,
  },
  {
    name: 'Eye infection',
    keywords: ['red eye', 'eye discharge', 'itchy eyes', 'watery eyes', 'eye pain'],
    why: 'A red, sticky, or painful eye can fit an eye infection.',
    doctorQuery: 'eye doctor',
    tips: ['Do not share towels or eye drops.', 'Avoid contact lenses until it clears.'],
    base: 'moderate',
    priority: 5,
  },
  {
    name: 'Dental infection',
    keywords: ['toothache', 'gum swelling', 'jaw pain', 'fever'],
    why: 'Tooth pain with swelling can fit a dental infection.',
    doctorQuery: 'dentist',
    tips: ['Rinse with warm salt water.', 'A dentist should see swelling of the face or gum.'],
    base: 'moderate',
    priority: 6,
  },
  {
    name: 'Dehydration',
    keywords: ['dizziness', 'fatigue', 'dry mouth', 'headache', 'dark urine'],
    why: 'Dizziness, a dry mouth, and tiredness can fit dehydration, especially with fever or loose motions.',
    doctorQuery: 'general physician',
    tips: ['Sip oral rehydration solution.', 'Seek care if you feel faint or stop passing urine.'],
    base: 'moderate',
    priority: 2,
  },
  {
    name: 'Back or muscle strain',
    keywords: ['back pain', 'muscle aches', 'neck pain', 'joint pain'],
    why: 'Local back, neck, or muscle pain after strain often fits a muscle strain.',
    doctorQuery: 'orthopedic doctor',
    tips: ['Short rest, then gentle movement.', 'Avoid heavy lifting until the pain eases.'],
    base: 'low',
    priority: 3,
  },
  {
    name: 'Chest / heart concern',
    keywords: ['chest pain', 'shortness of breath', 'sweating', 'arm pain', 'jaw pain', 'palpitations'],
    why: 'Chest pain with sweating, arm or jaw pain, or breathlessness needs to be treated as urgent.',
    doctorQuery: 'cardiologist',
    tips: ['Do not wait this out at home if the pain is new or severe.', 'Go to the nearest hospital emergency.'],
    base: 'emergency',
    priority: 8,
  },
];

const EMERGENCY_TERMS = [
  'chest pain',
  'shortness of breath',
  'difficulty breathing',
  'fainting',
  'fainted',
  'severe bleeding',
  'stroke',
  'seizure',
  'unconscious',
  'slurred speech',
  'face droop',
  "can't breathe",
  'cannot breathe',
];

function norm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function symptomHits(symptom: string, keyword: string): boolean {
  const s = norm(symptom);
  const k = norm(keyword);
  if (!s || !k) return false;
  if (s === k || s.includes(k)) return true;
  return s.length >= 4 && k.includes(s);
}

function rankOf(urgency: Urgency): number {
  return ['low', 'moderate', 'high', 'emergency'].indexOf(urgency);
}

function fromRank(rank: number): Urgency {
  const levels: Urgency[] = ['low', 'moderate', 'high', 'emergency'];
  return levels[Math.max(0, Math.min(levels.length - 1, rank))] ?? 'moderate';
}

function urgencyFor(symptoms: string[], base: Urgency): Urgency {
  const text = norm(symptoms.join(' '));
  const hits = EMERGENCY_TERMS.filter((term) => text.includes(norm(term)));
  if (hits.length >= 2 || (text.includes('chest pain') && (text.includes('breath') || text.includes('sweating')))) {
    return 'emergency';
  }
  if (hits.length === 1) return fromRank(Math.max(rankOf(base), rankOf('high')));
  if (/\bsevere\b/.test(text)) return fromRank(rankOf(base) + 1);
  return base;
}

const URGENCY_NOTE: Record<Urgency, string> = {
  low: 'This can usually be watched at home if it stays mild.',
  moderate: 'See a doctor in the next day or two if this is not settling.',
  high: 'See a doctor today. Do not wait if it gets worse.',
  emergency: 'This can be an emergency. Go to the nearest hospital now.',
};

export function assessSymptoms(rawSymptoms: string[]): Assessment {
  const symptoms = rawSymptoms.map((s) => s.trim()).filter(Boolean).slice(0, 12);
  const pharmacyQuery = 'medical store pharmacy';

  const ranked = CONDITIONS.map((condition) => {
    const matched = symptoms.filter((symptom) =>
      condition.keywords.some((keyword) => symptomHits(symptom, keyword))
    );
    return { condition, score: matched.length };
  })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || b.condition.priority - a.condition.priority);

  const topScore = ranked[0]?.score ?? 0;
  const picked = ranked.filter((row) => row.score === topScore || row.score >= 2).slice(0, 4);
  const lead = picked[0]?.condition;

  const conditions: ConditionMatch[] = picked.map((row) => ({
    name: row.condition.name,
    likelihood: row.score >= 3 ? 'high' : row.score === 2 ? 'medium' : 'low',
    why: row.condition.why,
  }));

  const urgency = urgencyFor(symptoms, lead?.base ?? 'moderate');
  const hospitalQuery = urgency === 'emergency' || urgency === 'high' ? 'emergency hospital' : 'hospital';

  if (!lead) {
    return {
      summary: 'These symptoms do not point to one clear illness. A nearby doctor can narrow it down.',
      urgency: urgencyFor(symptoms, 'moderate'),
      urgencyNote: URGENCY_NOTE[urgencyFor(symptoms, 'moderate')],
      conditions: [],
      doctorQuery: 'general physician',
      hospitalQuery,
      pharmacyQuery,
      tips: ['Write down when it started and what makes it worse.', 'Rest and drink fluids while you get checked.'],
    };
  }

  const sameScore = picked.filter((row) => row.score === topScore).length;
  const summary =
    topScore === 1 && sameScore > 1
      ? `${lead.name} is one possibility, but a single symptom can fit several illnesses. The list below is a starting point, not a diagnosis.`
      : `${lead.name} is the closest match for what you entered. Similar illnesses are listed under it. This is a possibility, not a diagnosis.`;

  return {
    summary,
    urgency,
    urgencyNote: URGENCY_NOTE[urgency],
    conditions,
    doctorQuery: lead.doctorQuery,
    hospitalQuery,
    pharmacyQuery,
    tips: lead.tips,
  };
}

export type PlaceKind = 'doctor' | 'hospital' | 'pharmacy';

export interface CarePlace {
  name: string;
  kind: PlaceKind;
  latitude: number;
  longitude: number;
  distanceKm: number;
  address?: string;
  phone?: string;
  website?: string;
  rating?: number;
  mapsUrl: string;
}

export interface NearbyQuery {
  lat: number;
  lng: number;
  doctorQuery: string;
  hospitalQuery: string;
  pharmacyQuery: string;
}

export interface NearbyBundle {
  source: 'google' | 'map';
  doctors: CarePlace[];
  hospitals: CarePlace[];
  pharmacies: CarePlace[];
  search: {
    doctors: string;
    hospitals: string;
    pharmacies: string;
  };
}

function googleKey(): string | undefined {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const key = env?.GOOGLE_MAPS_API_KEY || env?.GOOGLE_PLACES_API_KEY;
  if (!key || key.length < 10 || key.includes('your_')) return undefined;
  return key;
}

function mapsSearch(query: string, lat: number, lng: number): string {
  return `https://www.google.com/maps/search/${encodeURIComponent(query)}/@${lat},${lng},14z`;
}

function mapsPoint(name: string, lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${lat},${lng}`)}`;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const earth = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface NominatimPlace {
  name?: string;
  display_name?: string;
  lat?: string;
  lon?: string;
  type?: string;
  class?: string;
  address?: Record<string, string | undefined>;
  extratags?: Record<string, string | undefined>;
}

const ACCEPT: Record<PlaceKind, string[]> = {
  doctor: ['clinic', 'doctors', 'doctor', 'dentist'],
  hospital: ['hospital'],
  pharmacy: ['pharmacy', 'chemist'],
};

function addressLine(place: NominatimPlace): string | undefined {
  const address = place.address ?? {};
  const line = [address.road, address.suburb, address.neighbourhood, address.city || address.town || address.state]
    .filter(Boolean)
    .filter((part, index, all) => all.indexOf(part) === index)
    .slice(0, 3)
    .join(', ');
  return line || undefined;
}

async function nominatim(query: string, lat: number, lng: number, kind: PlaceKind): Promise<CarePlace[]> {
  const km = 8;
  const dLat = km / 111;
  const dLng = km / (111 * Math.cos(toRad(lat)));
  const viewbox = `${lng - dLng},${lat + dLat},${lng + dLng},${lat - dLat}`;
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '8');
  url.searchParams.set('q', query);
  url.searchParams.set('viewbox', viewbox);
  url.searchParams.set('bounded', '1');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('extratags', '1');

  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'HealthResearchAI/1.0 (symptom-checker)',
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);

  const rows = (await res.json()) as NominatimPlace[];
  return rows
    .map<CarePlace | null>((row) => {
      const latitude = Number(row.lat);
      const longitude = Number(row.lon);
      const type = (row.type || '').toLowerCase();
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
      if (type && !ACCEPT[kind].includes(type)) return null;
      const kmAway = distanceKm(lat, lng, latitude, longitude);
      if (kmAway > 12) return null;
      const name = row.name || row.display_name?.split(',')[0] || 'Care place';
      const tags = row.extratags ?? {};
      return {
        name,
        kind,
        latitude,
        longitude,
        distanceKm: Number(kmAway.toFixed(1)),
        address: addressLine(row),
        phone: tags.phone || tags['contact:phone'],
        website: tags.website || tags['contact:website'],
        mapsUrl: mapsPoint(name, latitude, longitude),
      };
    })
    .filter((place): place is CarePlace => Boolean(place));
}

function unique(places: CarePlace[], limit = 6): CarePlace[] {
  const seen = new Set<string>();
  return places
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .filter((place) => {
      const key = place.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

async function searchKind(queries: string[], lat: number, lng: number, kind: PlaceKind): Promise<CarePlace[]> {
  const found: CarePlace[] = [];
  for (let i = 0; i < queries.length; i += 1) {
    if (i > 0) await sleep(1100);
    try {
      found.push(...(await nominatim(queries[i], lat, lng, kind)));
    } catch {
      // Keep whatever already came back and still offer the Google Maps link.
    }
    if (unique(found).length >= 4) break;
  }
  return unique(found);
}

interface GooglePlace {
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  rating?: number;
}

async function googleTextSearch(query: string, lat: number, lng: number, kind: PlaceKind, key: string): Promise<CarePlace[]> {
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask':
        'places.displayName,places.formattedAddress,places.location,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating',
    },
    body: JSON.stringify({
      textQuery: `${query} near me`,
      pageSize: 6,
      locationBias: {
        circle: {
          center: { latitude: lat, longitude: lng },
          radius: 8000,
        },
      },
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Google Places failed (${res.status})`);

  const json = (await res.json()) as { places?: GooglePlace[] };
  return (json.places ?? [])
    .map<CarePlace | null>((place) => {
      const latitude = place.location?.latitude;
      const longitude = place.location?.longitude;
      const name = place.displayName?.text;
      if (latitude == null || longitude == null || !name) return null;
      return {
        name,
        kind,
        latitude,
        longitude,
        distanceKm: Number(distanceKm(lat, lng, latitude, longitude).toFixed(1)),
        address: place.formattedAddress,
        phone: place.nationalPhoneNumber || place.internationalPhoneNumber,
        website: place.websiteUri,
        rating: place.rating,
        mapsUrl: place.googleMapsUri || mapsPoint(name, latitude, longitude),
      };
    })
    .filter((place): place is CarePlace => Boolean(place));
}

function doctorQueries(query: string): string[] {
  const normalized = query.toLowerCase();
  if (normalized.includes('general physician') || normalized === 'doctor') return ['clinic'];
  return [query, 'clinic'];
}

export async function findNearby(input: NearbyQuery): Promise<NearbyBundle> {
  const lat = Number(input.lat);
  const lng = Number(input.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error('Location is missing');
  }

  const doctorQuery = input.doctorQuery?.trim() || 'general physician';
  const hospitalQuery = input.hospitalQuery?.trim() || 'hospital';
  const pharmacyQuery = input.pharmacyQuery?.trim() || 'medical store pharmacy';
  const search = {
    doctors: mapsSearch(doctorQuery, lat, lng),
    hospitals: mapsSearch(hospitalQuery, lat, lng),
    pharmacies: mapsSearch('medical store pharmacy', lat, lng),
  };

  const key = googleKey();
  if (key) {
    try {
      const [doctors, hospitals, pharmacies] = await Promise.all([
        googleTextSearch(doctorQuery, lat, lng, 'doctor', key),
        googleTextSearch(hospitalQuery, lat, lng, 'hospital', key),
        googleTextSearch(pharmacyQuery, lat, lng, 'pharmacy', key),
      ]);
      return { source: 'google', doctors, hospitals, pharmacies, search };
    } catch {
      // A missing or restricted key should still return nearby places.
    }
  }

  const doctors = await searchKind(doctorQueries(doctorQuery), lat, lng, 'doctor');
  await sleep(1100);
  const hospitals = await searchKind(
    hospitalQuery.includes('emergency') ? ['emergency hospital', 'hospital'] : ['hospital'],
    lat,
    lng,
    'hospital'
  );
  await sleep(1100);
  const pharmacies = await searchKind(['pharmacy', 'medical store'], lat, lng, 'pharmacy');

  return { source: 'map', doctors, hospitals, pharmacies, search };
}

type Req = {
  method?: string;
  body?: NearbyQuery | string;
};

type Res = {
  status: (code: number) => Res;
  json: (body: unknown) => void;
};

export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? (JSON.parse(req.body) as NearbyQuery) : req.body;
    if (!body) {
      res.status(400).json({ error: 'Missing location' });
      return;
    }
    const result = await findNearby(body);
    res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not find nearby care';
    res.status(500).json({ error: message });
  }
}
