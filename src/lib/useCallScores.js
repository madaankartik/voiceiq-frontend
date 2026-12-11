import { useEffect, useState } from 'react';
import { getCall } from '../services/api';
import { overallScore } from './callUtils';

// Scores never change once a call is completed, so cache them for the session.
const cache = new Map(); // callId -> score (number|null)
const inflight = new Map();

function fetchScore(id) {
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  if (inflight.has(id)) return inflight.get(id);
  const p = getCall(id)
    .then((data) => {
      const score = overallScore(data.scores || []);
      cache.set(id, score);
      return score;
    })
    .catch(() => null)
    .finally(() => inflight.delete(id));
  inflight.set(id, p);
  return p;
}

export function rememberScore(id, score) {
  cache.set(id, score);
}

/** Returns { [callId]: score } for completed calls, loading at most `limit` of them. */
export function useCallScores(calls, limit = 24) {
  const [scores, setScores] = useState(() => {
    const init = {};
    cache.forEach((v, k) => { init[k] = v; });
    return init;
  });

  const ids = (calls || [])
    .filter((c) => c.status === 'completed' && Number(c.score_count) > 0)
    .slice(0, limit)
    .map((c) => c.id);
  const key = ids.join(',');

  useEffect(() => {
    let cancelled = false;
    const todo = ids.filter((id) => !cache.has(id));
    if (!todo.length) {
      const next = {};
      ids.forEach((id) => { next[id] = cache.get(id); });
      setScores((prev) => ({ ...prev, ...next }));
      return undefined;
    }
    (async () => {
      // small batches so we don't hammer the free-tier backend
      for (let i = 0; i < todo.length; i += 4) {
        const batch = todo.slice(i, i + 4);
        const results = await Promise.all(batch.map(fetchScore));
        if (cancelled) return;
        setScores((prev) => {
          const next = { ...prev };
          batch.forEach((id, j) => { next[id] = results[j]; });
          return next;
        });
      }
    })();
    return () => { cancelled = true; };
  }, [key]);

  return scores;
}
