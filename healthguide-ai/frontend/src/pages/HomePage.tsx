import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MapPin, Navigation, Plus, X } from 'lucide-react';
import { assessSymptoms, Assessment, Likelihood, CarePlace, NearbyBundle, findNearby } from '../../api/places';

const COMMON_SYMPTOMS = [
  'Fever',
  'Headache',
  'Cough',
  'Sore throat',
  'Body ache',
  'Fatigue',
  'Nausea',
  'Vomiting',
  'Diarrhea',
  'Stomach pain',
  'Cold',
  'Congestion',
  'Rash',
  'Dizziness',
  'Chest pain',
  'Shortness of breath',
  'Joint pain',
  'Burning urination',
];

const LIKELIHOOD_LABEL: Record<Likelihood, string> = {
  high: 'Closer match',
  medium: 'Possible',
  low: 'Less specific',
};

type Coords = { lat: number; lng: number };

async function loadPlaces(input: {
  lat: number;
  lng: number;
  doctorQuery: string;
  hospitalQuery: string;
  pharmacyQuery: string;
}): Promise<NearbyBundle> {
  try {
    const res = await fetch('/api/places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const type = res.headers.get('content-type') ?? '';
    if (res.ok && type.includes('application/json')) {
      return (await res.json()) as NearbyBundle;
    }
  } catch {
    // The dev server or a blocked function falls through to the same search.
  }
  return findNearby(input);
}

async function geocode(query: string): Promise<Coords | null> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ lat: string; lon: string }>;
  const first = rows[0];
  if (!first) return null;
  return { lat: Number(first.lat), lng: Number(first.lon) };
}

function PlaceCard({ place }: { place: CarePlace }) {
  return (
    <a
      href={place.mapsUrl}
      target="_blank"
      rel="noreferrer"
      className="group block rounded-2xl border border-neutral-200 bg-white px-4 py-3 transition hover:border-neutral-400"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-neutral-950">{place.name}</p>
          <p className="mt-0.5 truncate text-xs text-neutral-500">
            {place.address ? `${place.address} · ` : ''}
            {place.distanceKm} km
            {place.rating ? ` · ${place.rating.toFixed(1)}` : ''}
          </p>
        </div>
        <span className="shrink-0 text-xs font-medium text-neutral-950 underline-offset-4 group-hover:underline">
          Map
        </span>
      </div>
      {place.phone && (
        <p className="mt-2 text-xs text-neutral-600">{place.phone}</p>
      )}
    </a>
  );
}

function PlaceGroup({
  title,
  note,
  places,
  searchUrl,
  loading,
}: {
  title: string;
  note: string;
  places: CarePlace[];
  searchUrl: string;
  loading: boolean;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-neutral-950">{title}</h3>
          <p className="text-xs text-neutral-500">{note}</p>
        </div>
        <a href={searchUrl} target="_blank" rel="noreferrer" className="shrink-0 text-xs font-medium underline underline-offset-4">
          Google Maps
        </a>
      </div>
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 size={14} className="animate-spin" />
          Looking nearby…
        </div>
      ) : places.length ? (
        <div className="grid gap-2">
          {places.map((place) => (
            <PlaceCard key={`${place.kind}-${place.name}-${place.latitude}`} place={place} />
          ))}
        </div>
      ) : (
        <a
          href={searchUrl}
          target="_blank"
          rel="noreferrer"
          className="block rounded-2xl border border-dashed border-neutral-300 px-4 py-3 text-sm text-neutral-600 transition hover:border-neutral-500"
        >
          Open Google Maps for {title.toLowerCase()} near you.
        </a>
      )}
    </section>
  );
}

export default function HomePage() {
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locationState, setLocationState] = useState<'pending' | 'ready' | 'denied'>('pending');
  const [locationError, setLocationError] = useState('');
  const [city, setCity] = useState('');
  const [cityLoading, setCityLoading] = useState(false);
  const [places, setPlaces] = useState<NearbyBundle | null>(null);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState('');
  const resultRef = useRef<HTMLDivElement>(null);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationState('denied');
      setLocationError('This browser cannot share location. Enter your city instead.');
      return;
    }
    setLocationState('pending');
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationState('ready');
      },
      () => {
        setLocationState('denied');
        setLocationError('Location is off. Enter your city to see nearby care.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    requestLocation();
  }, []);

  useEffect(() => {
    if (!assessment || !coords) return;
    let cancelled = false;
    setPlacesLoading(true);
    setPlacesError('');
    loadPlaces({
      lat: coords.lat,
      lng: coords.lng,
      doctorQuery: assessment.doctorQuery,
      hospitalQuery: assessment.hospitalQuery,
      pharmacyQuery: assessment.pharmacyQuery,
    })
      .then((bundle) => {
        if (!cancelled) setPlaces(bundle);
      })
      .catch(() => {
        if (!cancelled) setPlacesError('Nearby places did not load. Use the Google Maps links.');
      })
      .finally(() => {
        if (!cancelled) setPlacesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [assessment, coords]);

  const locationLabel = useMemo(() => {
    if (locationState === 'ready') return 'Location on';
    if (locationState === 'pending') return 'Finding you';
    return 'Location off';
  }, [locationState]);

  const addSymptom = (value: string) => {
    const next = value.trim().replace(/,$/, '');
    if (!next || symptoms.some((item) => item.toLowerCase() === next.toLowerCase()) || symptoms.length >= 12) {
      setDraft('');
      return;
    }
    setSymptoms((current) => [...current, next]);
    setDraft('');
  };

  const onCheck = (event: React.FormEvent) => {
    event.preventDefault();
    const pending = draft.trim();
    const nextSymptoms = pending && !symptoms.some((item) => item.toLowerCase() === pending.toLowerCase())
      ? [...symptoms, pending]
      : symptoms;
    if (!nextSymptoms.length) return;
    setSymptoms(nextSymptoms);
    setDraft('');
    setAssessment(assessSymptoms(nextSymptoms));
    setPlaces(null);
    requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const useCity = async () => {
    const query = city.trim();
    if (!query) return;
    setCityLoading(true);
    setLocationError('');
    try {
      const found = await geocode(query);
      if (!found) {
        setLocationError('That place was not found. Try a city or area name.');
        return;
      }
      setCoords(found);
      setLocationState('ready');
    } catch {
      setLocationError('Could not look up that place.');
    } finally {
      setCityLoading(false);
    }
  };

  const reset = () => {
    setAssessment(null);
    setSymptoms([]);
    setDraft('');
    setPlaces(null);
    setPlacesError('');
  };

  const search = places?.search;

  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                <rect x="10.25" y="3" width="3.5" height="18" rx="1.2" />
                <rect x="3" y="10.25" width="18" height="3.5" rx="1.2" />
              </svg>
            </span>
            <p className="text-sm font-semibold tracking-tight">Health Research AI</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <a
              href="https://buymeacoffee.com/akhilesh29"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-neutral-950 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-700"
            >
              Buy me a coffee
            </a>
            <p className="hidden items-center gap-1.5 text-xs text-neutral-500 sm:flex">
              <MapPin size={13} />
              {locationLabel}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 pb-20 pt-10">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-400">Symptom check</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-neutral-950">What are you feeling?</h1>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-neutral-600">
          Add your symptoms. You’ll see which illness fits best, then nearby doctors, hospitals, and medical stores from your location.
        </p>

        <form onSubmit={onCheck} className="mt-8 space-y-5">
          <div className="rounded-3xl border border-neutral-200 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <label htmlFor="symptom" className="text-sm font-medium text-neutral-800">
              Symptoms
            </label>
            <div className="mt-3 flex min-h-12 flex-wrap gap-2 rounded-2xl bg-neutral-50 px-3 py-2">
              {symptoms.map((symptom) => (
                <span key={symptom} className="inline-flex items-center gap-1 rounded-full bg-neutral-950 px-3 py-1 text-xs font-medium text-white">
                  {symptom}
                  <button type="button" aria-label={`Remove ${symptom}`} onClick={() => setSymptoms((current) => current.filter((item) => item !== symptom))} className="text-white/70 hover:text-white">
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                id="symptom"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ',') {
                    event.preventDefault();
                    addSymptom(draft);
                  }
                }}
                onBlur={() => {
                  if (draft.trim()) addSymptom(draft);
                }}
                placeholder={symptoms.length ? 'Add another' : 'Fever, headache, cough'}
                className="min-w-[140px] flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-neutral-400"
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {COMMON_SYMPTOMS.filter((item) => !symptoms.includes(item)).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => addSymptom(item)}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-700 transition hover:border-neutral-950 hover:text-neutral-950"
                >
                  <Plus size={11} />
                  {item}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!symptoms.length && !draft.trim()}
            className="inline-flex w-full items-center justify-center rounded-full bg-neutral-950 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            See possible illness
          </button>
          <p className="text-center text-xs leading-relaxed text-neutral-400">
            General information only. Not a diagnosis and not a substitute for a doctor.
          </p>
        </form>

        {assessment && (
          <div ref={resultRef} className="mt-12 space-y-8 scroll-mt-20">
            <div className={assessment.urgency === 'emergency' ? 'rounded-3xl bg-neutral-950 px-5 py-5 text-white' : 'rounded-3xl border border-neutral-200 px-5 py-5'}>
              <p className={`text-xs font-medium uppercase tracking-[0.16em] ${assessment.urgency === 'emergency' ? 'text-white/60' : 'text-neutral-400'}`}>
                {assessment.urgency === 'emergency' ? 'Urgent' : 'How urgent'}
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight">{assessment.urgencyNote}</p>
              <p className={`mt-2 text-sm leading-relaxed ${assessment.urgency === 'emergency' ? 'text-white/80' : 'text-neutral-600'}`}>
                {assessment.summary}
              </p>
            </div>

            <section>
              <h2 className="text-xl font-semibold tracking-tight">Possible illness</h2>
              {assessment.conditions.length ? (
                <ol className="mt-4 space-y-3">
                  {assessment.conditions.map((condition, index) => (
                    <li key={condition.name} className="rounded-3xl border border-neutral-200 px-5 py-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-base font-semibold">
                          <span className="mr-2 text-neutral-400">{index + 1}</span>
                          {condition.name}
                        </p>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                          {LIKELIHOOD_LABEL[condition.likelihood]}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-neutral-600">{condition.why}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-sm text-neutral-600">No single illness stood out. Use the nearby doctors below.</p>
              )}
            </section>

            {assessment.tips.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold">While you decide</h2>
                <ul className="mt-3 space-y-2">
                  {assessment.tips.map((tip) => (
                    <li key={tip} className="text-sm leading-relaxed text-neutral-600">
                      {tip}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="space-y-6 rounded-3xl bg-neutral-50 px-4 py-5 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">Nearby for this</h2>
                  <p className="mt-1 text-sm text-neutral-500">
                    Doctors, hospitals, and medical stores around you. Each one opens in Google Maps.
                  </p>
                </div>
                <Navigation size={16} className="mt-1 text-neutral-400" />
              </div>

              {coords && (
                <iframe
                  title="Your location"
                  src={`https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=14&output=embed`}
                  className="h-48 w-full rounded-2xl border border-neutral-200 grayscale"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              )}

              {locationState !== 'ready' && (
                <div className="space-y-2">
                  <p className="text-sm text-neutral-600">{locationError || 'Allow location to list places around you.'}</p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="City or area"
                      className="w-full rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-neutral-950"
                    />
                    <button
                      type="button"
                      onClick={useCity}
                      disabled={cityLoading || !city.trim()}
                      className="rounded-full bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white disabled:bg-neutral-300"
                    >
                      {cityLoading ? 'Searching' : 'Use this place'}
                    </button>
                  </div>
                  <button type="button" onClick={requestLocation} className="text-xs font-medium underline underline-offset-4">
                    Try location again
                  </button>
                </div>
              )}

              {placesError && <p className="text-sm text-neutral-600">{placesError}</p>}

              <PlaceGroup
                title="Doctors"
                note={`Matched to ${assessment.doctorQuery}`}
                places={places?.doctors ?? []}
                searchUrl={search?.doctors ?? `https://www.google.com/maps/search/${encodeURIComponent(assessment.doctorQuery)}`}
                loading={placesLoading || (!coords && locationState === 'pending')}
              />
              <PlaceGroup
                title="Hospitals"
                note={assessment.urgency === 'emergency' ? 'Emergency care first' : 'If you need to be seen in person'}
                places={places?.hospitals ?? []}
                searchUrl={search?.hospitals ?? `https://www.google.com/maps/search/${encodeURIComponent(assessment.hospitalQuery)}`}
                loading={placesLoading || (!coords && locationState === 'pending')}
              />
              <PlaceGroup
                title="Medical stores"
                note="Pharmacies near you"
                places={places?.pharmacies ?? []}
                searchUrl={search?.pharmacies ?? 'https://www.google.com/maps/search/medical%20store'}
                loading={placesLoading || (!coords && locationState === 'pending')}
              />
            </section>

            <button type="button" onClick={reset} className="text-sm font-medium underline underline-offset-4">
              Check different symptoms
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
