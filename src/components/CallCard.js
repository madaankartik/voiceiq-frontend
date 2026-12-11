import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Trash2, ChevronRight, FileAudio } from 'lucide-react';
import { StatusBadge, ScoreBadge, cx } from './common';
import {
  displayName, timeAgo, getSummary, getDurationSec, formatDurationLong, isProcessing, pipelineIndex, PIPELINE_STEPS,
} from '../lib/callUtils';

export default function CallCard({ call, score: rawScore, onDelete }) {
  const score = Number(call.score_count) > 0 ? rawScore : null;
  const summary = getSummary(call);
  const duration = getDurationSec(call);
  const busy = isProcessing(call.status);
  const progress = Math.round((pipelineIndex(call.status) / PIPELINE_STEPS.length) * 100);

  return (
    <div className="group relative rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <Link to={`/call/${call.id}`} className="absolute inset-0 rounded-xl" aria-label={`Open ${displayName(call)}`} />
      <div className="flex items-start gap-3">
        <div className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-lg', busy ? 'bg-amber-50' : 'bg-indigo-50')}>
          <FileAudio className={cx('h-5 w-5', busy ? 'text-amber-600' : 'text-indigo-600')} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="truncate text-sm font-semibold capitalize text-slate-900">{displayName(call)}</h3>
            {call.status === 'completed' ? <ScoreBadge score={score} /> : <StatusBadge status={call.status} />}
          </div>
          <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500">
            {summary?.agenda
              || (busy ? 'AI is listening to this call…' : call.status === 'failed' ? 'Processing failed for this file.' : 'No summary available.')}
          </p>
          {busy && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-700" style={{ width: `${Math.max(progress, 12)}%` }} />
            </div>
          )}
          <div className="mt-3 flex items-center gap-3 pr-12 text-xs text-slate-400">
            <span>{timeAgo(call.created_at)}</span>
            {duration ? (
              <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{formatDurationLong(duration)}</span>
            ) : null}
            {summary?.keyTopics?.[0] && (
              <span className="hidden truncate rounded-full bg-slate-100 px-2 py-0.5 text-slate-500 sm:inline">{summary.keyTopics[0]}</span>
            )}
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1">
        {onDelete && (
          <button
            onClick={(e) => { e.preventDefault(); onDelete(call); }}
            className="pointer-events-auto relative z-10 rounded-md p-1.5 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 group-hover:opacity-100"
            title="Delete call"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
      </div>
    </div>
  );
}

export function CallCardSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4">
      <div className="flex gap-3">
        <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
