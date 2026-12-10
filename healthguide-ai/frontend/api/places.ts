import { findNearby, NearbyQuery } from './_lib/nearby';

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
