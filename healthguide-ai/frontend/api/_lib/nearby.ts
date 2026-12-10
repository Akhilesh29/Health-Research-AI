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
