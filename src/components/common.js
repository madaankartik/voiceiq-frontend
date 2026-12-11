import React, { useEffect } from 'react';
import { Loader2, AudioLines } from 'lucide-react';
import { STATUS_META, TONE_CLASSES, isProcessing, scoreTone } from '../lib/callUtils';
import { Button } from './ui/button';

export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function Logo({ className = '', light = false }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 grid place-items-center shadow-sm shadow-indigo-500/30">
        <AudioLines className="h-4 w-4 text-white" />
      </div>
      <span className={cx('text-lg font-semibold tracking-tight', light ? 'text-white' : 'text-slate-900')}>
        Voice<span className={light ? 'text-indigo-200' : 'text-indigo-600'}>IQ</span>
      </span>
    </div>
  );
}

export function StatusBadge({ status, className = '' }) {
  const meta = STATUS_META[status] || { label: status || 'Unknown', tone: 'slate' };
  const tone = TONE_CLASSES[meta.tone];
  const busy = isProcessing(status);
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        tone.bg, tone.text, tone.ring, className
      )}
    >
      {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <span className={cx('h-1.5 w-1.5 rounded-full', tone.solid)} />}
      {meta.label}
    </span>
  );
}

export function ScoreBadge({ score, className = '' }) {
  if (score === undefined) {
    return <span className={cx('inline-block h-6 w-11 rounded-md bg-slate-100 animate-pulse', className)} />;
  }
  if (score === null) {
    return <span className={cx('text-xs text-slate-400', className)}>—</span>;
  }
  const tone = TONE_CLASSES[scoreTone(score)];
  return (
    <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-sm font-semibold tabular-nums ring-1 ring-inset', tone.bg, tone.text, tone.ring, className)}>
      {score}
    </span>
  );
}

export function ScoreRing({ score, size = 120, stroke = 10, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score == null ? 0 : score / 100;
  const tone = TONE_CLASSES[scoreTone(score)];
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef0f4" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className={cx('font-bold tabular-nums leading-none', tone.text)} style={{ fontSize: size * 0.28 }}>
            {score == null ? '—' : score}
          </div>
          {label && <div className="mt-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</div>}
        </div>
      </div>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={cx('animate-pulse rounded-md bg-slate-100', className)} />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50">
          <Icon className="h-7 w-7 text-indigo-600" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, icon: Icon, actions, children, className = '', bodyClassName = '' }) {
  return (
    <section className={cx('rounded-2xl border border-slate-200/80 bg-white shadow-sm', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            {Icon && <Icon className="h-4 w-4 text-slate-400" />}
            {title}
          </h2>
          {actions}
        </header>
      )}
      <div className={cx('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

export function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', tone = 'danger', loading, onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onCancel?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] animate-in fade-in" onClick={onCancel} />
      <div role="dialog" aria-modal="true" className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl animate-in fade-in zoom-in-95">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={loading}>Cancel</Button>
          <Button
            onClick={onConfirm}
            disabled={loading}
            className={tone === 'danger' ? 'bg-rose-600 text-white hover:bg-rose-700' : ''}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
      <p className="text-sm font-medium text-rose-700">{message || 'Something went wrong.'}</p>
      <p className="mt-1 text-xs text-rose-600/80">The server may be waking up — this can take up to a minute.</p>
      {onRetry && (
        <Button variant="outline" className="mt-4" onClick={onRetry}>Try again</Button>
      )}
    </div>
  );
}
