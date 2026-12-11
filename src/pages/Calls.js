import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UploadCloud, SearchX } from 'lucide-react';
import { Button } from '../components/ui/button';
import { PageHeader, EmptyState, ErrorState, ConfirmDialog, cx } from '../components/common';
import CallCard, { CallCardSkeleton } from '../components/CallCard';
import { useCalls } from '../lib/useCalls';
import { useCallScores } from '../lib/useCallScores';
import { displayName, getSummary, isProcessing } from '../lib/callUtils';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'completed', label: 'Analysed' },
  { key: 'processing', label: 'Processing' },
  { key: 'failed', label: 'Failed' },
];

const SORTS = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'high', label: 'Highest score' },
  { key: 'low', label: 'Lowest score' },
];

export default function Calls() {
  const { calls, loading, error, reload, remove, deleting } = useCalls();
  const scores = useCallScores(calls, 50);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [toDelete, setToDelete] = useState(null);

  const counts = useMemo(() => ({
    all: calls.length,
    completed: calls.filter((c) => c.status === 'completed').length,
    processing: calls.filter((c) => isProcessing(c.status)).length,
    failed: calls.filter((c) => c.status === 'failed').length,
  }), [calls]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = calls.filter((c) => {
      if (filter === 'completed' && c.status !== 'completed') return false;
      if (filter === 'processing' && !isProcessing(c.status)) return false;
      if (filter === 'failed' && c.status !== 'failed') return false;
      if (!q) return true;
      const s = getSummary(c);
      const hay = [displayName(c), s?.agenda, ...(s?.keyTopics || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });
    const time = (c) => new Date(c.created_at).getTime();
    const sc = (c) => (typeof scores[c.id] === 'number' ? scores[c.id] : -1);
    list = [...list].sort((a, b) => {
      if (sort === 'oldest') return time(a) - time(b);
      if (sort === 'high') return sc(b) - sc(a);
      if (sort === 'low') {
        const av = sc(a) < 0 ? 999 : sc(a);
        const bv = sc(b) < 0 ? 999 : sc(b);
        return av - bv;
      }
      return time(b) - time(a);
    });
    return list;
  }, [calls, query, filter, sort, scores]);

  return (
    <div className="animate-in fade-in duration-300">
      <PageHeader
        title="Calls"
        description="Every call you've uploaded, with its score and summary."
        actions={
          <Button asChild variant="outline">
            <Link to="/upload"><UploadCloud className="mr-2 h-4 w-4" />Upload</Link>
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, purpose or topic…"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cx(
                'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                filter === f.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
              )}
            >
              {f.label}
              <span className={cx('ml-1.5 tabular-nums', filter === f.key ? 'text-slate-300' : 'text-slate-400')}>{counts[f.key]}</span>
            </button>
          ))}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300"
            aria-label="Sort calls"
          >
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => <CallCardSkeleton key={i} />)}
        </div>
      ) : calls.length === 0 ? (
        <EmptyState
          icon={UploadCloud}
          title="No calls yet"
          description="Upload a recording and VoiceIQ will transcribe, summarise and score it for you."
          action={<Button asChild className="bg-indigo-600 text-white hover:bg-indigo-700"><Link to="/upload">Upload a call</Link></Button>}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No matching calls"
          description="Try a different search or filter."
          action={<Button variant="outline" onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => <CallCard key={c.id} call={c} score={scores[c.id]} onDelete={setToDelete} />)}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this call?"
        description={toDelete ? `“${displayName(toDelete)}” and its transcript, summary and scores will be permanently removed.` : ''}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={async () => { if (await remove(toDelete)) setToDelete(null); }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
