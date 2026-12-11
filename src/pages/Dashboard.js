import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PhoneCall, CheckCircle2, Loader2, Gauge, UploadCloud, ArrowRight, TrendingUp, AlertTriangle, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { PageHeader, EmptyState, ErrorState, ConfirmDialog, ScoreBadge, Panel, cx } from '../components/common';
import CallCard, { CallCardSkeleton } from '../components/CallCard';
import { useCalls } from '../lib/useCalls';
import { useCallScores } from '../lib/useCallScores';
import { isProcessing, displayName, timeAgo, TONE_CLASSES, scoreTone } from '../lib/callUtils';

function StatCard({ icon: Icon, label, value, hint, tone = 'indigo', loading }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={cx('grid h-9 w-9 place-items-center rounded-lg', tones[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {loading ? (
        <div className="mt-3 h-8 w-16 animate-pulse rounded bg-slate-100" />
      ) : (
        <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</p>
      )}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function ScoreList({ title, icon: Icon, items, empty }) {
  return (
    <Panel title={title} icon={Icon} bodyClassName="p-2">
      {items.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-slate-400">{empty}</p>
      ) : (
        <ul>
          {items.map(({ call, score }) => (
            <li key={call.id}>
              <Link to={`/call/${call.id}`} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium capitalize text-slate-800">{displayName(call)}</p>
                  <p className="text-xs text-slate-400">{timeAgo(call.created_at)}</p>
                </div>
                <ScoreBadge score={score} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { calls, loading, error, reload, remove, deleting } = useCalls();
  const scores = useCallScores(calls);
  const [toDelete, setToDelete] = useState(null);

  const stats = useMemo(() => {
    const completed = calls.filter((c) => c.status === 'completed');
    const processing = calls.filter((c) => isProcessing(c.status));
    const scored = completed.map((c) => scores[c.id]).filter((s) => typeof s === 'number');
    const avg = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
    return { total: calls.length, completed: completed.length, processing: processing.length, avg, scoredCount: scored.length };
  }, [calls, scores]);

  const ranked = useMemo(() => calls
    .filter((c) => c.status === 'completed' && typeof scores[c.id] === 'number')
    .map((c) => ({ call: c, score: scores[c.id] }))
    .sort((a, b) => b.score - a.score), [calls, scores]);

  const firstName = (user?.name || '').split(' ')[0];
  const avgTone = TONE_CLASSES[scoreTone(stats.avg)];

  return (
    <div className="animate-in fade-in duration-300">
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        description="Here’s how your calls are going."
      />

      {error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={PhoneCall} label="Total calls" value={stats.total} loading={loading} hint="All uploads" />
            <StatCard icon={CheckCircle2} label="Analysed" value={stats.completed} loading={loading} tone="green" hint="Ready to review" />
            <StatCard icon={Loader2} label="Processing" value={stats.processing} loading={loading} tone="amber" hint={stats.processing ? 'Updating live' : 'Nothing in queue'} />
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Average score</p>
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-violet-50 text-violet-600">
                  <Gauge className="h-4 w-4" />
                </div>
              </div>
              {loading ? (
                <div className="mt-3 h-8 w-16 animate-pulse rounded bg-slate-100" />
              ) : (
                <p className={cx('mt-2 text-3xl font-semibold tabular-nums tracking-tight', stats.avg == null ? 'text-slate-300' : avgTone.text)}>
                  {stats.avg == null ? '—' : stats.avg}
                  {stats.avg != null && <span className="ml-1 text-base font-medium text-slate-400">/100</span>}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-400">
                {stats.scoredCount ? `Across ${stats.scoredCount} scored call${stats.scoredCount > 1 ? 's' : ''}` : 'No scored calls yet'}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Recent calls</h2>
                {calls.length > 0 && (
                  <Link to="/calls" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
              {loading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((i) => <CallCardSkeleton key={i} />)}
                </div>
              ) : calls.length === 0 ? (
                <EmptyState
                  icon={UploadCloud}
                  title="Upload your first call"
                  description="Drop in a sales or support call recording. In about a minute you'll get a transcript, a summary and a quality score."
                  action={
                    <Button asChild className="bg-indigo-600 text-white hover:bg-indigo-700">
                      <Link to="/upload"><UploadCloud className="mr-2 h-4 w-4" />Upload a call</Link>
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {calls.slice(0, 6).map((c) => (
                    <CallCard key={c.id} call={c} score={scores[c.id]} onDelete={setToDelete} />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <ScoreList title="Top calls" icon={TrendingUp} items={ranked.slice(0, 3)} empty="Scores will appear once calls are analysed." />
              <ScoreList
                title="Needs attention"
                icon={AlertTriangle}
                items={ranked.filter((r) => r.score < 75).slice(-3).reverse()}
                empty="No weak calls — nice work."
              />
              <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-sm">
                <Sparkles className="h-5 w-5 text-indigo-200" />
                <p className="mt-3 text-sm font-semibold">Tip</p>
                <p className="mt-1 text-sm text-indigo-100">
                  Open any call and use the transcript search to find exactly where a topic — like pricing — came up.
                </p>
              </div>
            </div>
          </div>
        </>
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
