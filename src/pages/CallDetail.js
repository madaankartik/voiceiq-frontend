import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Clock, Calendar, Languages, Copy, Trash2, Search, Headphones, User, CheckCircle2, XCircle,
  ChevronDown, ListChecks, Target, Tags, Footprints, FileText, Loader2, AlertTriangle, Sparkles, MessageSquareText, Play, Pause,
} from 'lucide-react';
import { getCall, deleteCall } from '../services/api';
import { Button } from '../components/ui/button';
import { StatusBadge, ScoreRing, Panel, Skeleton, ConfirmDialog, ErrorState, cx } from '../components/common';
import {
  displayName, fullDate, getSummary, getSegments, getTranscript, getDurationSec, formatClock, formatDurationLong,
  overallScore, scoreLabel, scoreToPercent, scoreTone, TONE_CLASSES, talkStats, languageName, isProcessing,
  pipelineIndex, PIPELINE_STEPS, audioUrl, copyText, summaryAsText, transcriptAsText,
} from '../lib/callUtils';
import { rememberScore } from '../lib/useCallScores';

const SPEAKER_STYLE = {
  Agent: { icon: Headphones, bubble: 'bg-indigo-50 ring-indigo-100', name: 'text-indigo-700', avatar: 'bg-indigo-600', bar: 'bg-indigo-500' },
  Customer: { icon: User, bubble: 'bg-emerald-50 ring-emerald-100', name: 'text-emerald-700', avatar: 'bg-emerald-600', bar: 'bg-emerald-500' },
};
const FALLBACK_STYLE = { icon: User, bubble: 'bg-slate-50 ring-slate-100', name: 'text-slate-700', avatar: 'bg-slate-500', bar: 'bg-slate-400' };
const styleFor = (speaker) => SPEAKER_STYLE[speaker] || FALLBACK_STYLE;

function Highlight({ text, query }) {
  if (!query) return text;
  const q = query.toLowerCase();
  const parts = [];
  let i = 0;
  const lower = text.toLowerCase();
  while (i < text.length) {
    const hit = lower.indexOf(q, i);
    if (hit === -1) { parts.push(text.slice(i)); break; }
    if (hit > i) parts.push(text.slice(i, hit));
    parts.push(<mark key={hit} className="rounded bg-amber-200/80 px-0.5 text-slate-900">{text.slice(hit, hit + q.length)}</mark>);
    i = hit + q.length;
  }
  return parts;
}

/* ---------------- Processing view ---------------- */
function ProcessingSteps({ status }) {
  const current = pipelineIndex(status);
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50">
        <Sparkles className="h-7 w-7 animate-pulse text-indigo-600" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">Analysing your call</h2>
      <p className="mt-1 text-sm text-slate-500">This usually takes about a minute. The page updates by itself.</p>
      <ol className="mx-auto mt-8 max-w-md space-y-3 text-left">
        {PIPELINE_STEPS.map((step, idx) => {
          const done = idx < current;
          const active = idx === current;
          return (
            <li key={step.key} className={cx('flex items-center gap-3 rounded-xl px-4 py-3 ring-1 ring-inset transition', active ? 'bg-indigo-50 ring-indigo-100' : 'ring-slate-100')}>
              <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold',
                done ? 'bg-emerald-500 text-white' : active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400')}
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : active ? <Loader2 className="h-4 w-4 animate-spin" /> : idx + 1}
              </span>
              <span className={cx('text-sm font-medium', done ? 'text-slate-500 line-through decoration-slate-300' : active ? 'text-indigo-700' : 'text-slate-400')}>
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------------- Audio player ---------------- */
function AudioBar({ audioRef, src, duration, segments, onUnavailable }) {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [len, setLen] = useState(duration || 0);
  const [rate, setRate] = useState(1);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return undefined;
    const onTime = () => setTime(a.currentTime);
    const onMeta = () => setLen(a.duration && Number.isFinite(a.duration) ? a.duration : duration || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
    };
  }, [audioRef, duration]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => toast.error('Could not play audio'));
    else a.pause();
  };
  const seek = (e) => {
    const a = audioRef.current;
    if (!a || !len) return;
    const rect = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - rect.left) / rect.width) * len;
  };
  const cycleRate = () => {
    const next = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1;
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const total = len || duration || 1;
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <audio ref={audioRef} src={src} preload="metadata" onError={onUnavailable} />
      <button
        onClick={toggle}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-indigo-600 text-white shadow-md shadow-indigo-500/30 transition hover:bg-indigo-700 active:scale-95"
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="relative h-8 cursor-pointer" onClick={seek} role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(time)} tabIndex={0}>
          {/* speaker timeline */}
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-slate-100">
            {segments.map((s, i) => (
              <div
                key={i}
                className={cx('absolute top-0 h-full opacity-60', styleFor(s.speaker).bar)}
                style={{ left: `${(s.start / total) * 100}%`, width: `${Math.max(((s.end - s.start) / total) * 100, 0.3)}%` }}
              />
            ))}
          </div>
          <div className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-slate-900/20" style={{ width: `${(time / total) * 100}%` }} />
          <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-600 shadow" style={{ left: `${(time / total) * 100}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-xs tabular-nums text-slate-400">
          <span>{formatClock(time)}</span>
          <span className="hidden items-center gap-3 sm:flex">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-500" />Agent</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" />Customer</span>
          </span>
          <span>{formatClock(total)}</span>
        </div>
      </div>
      <button onClick={cycleRate} className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold tabular-nums text-slate-500 ring-1 ring-inset ring-slate-200 hover:bg-slate-50">
        {rate}×
      </button>
    </div>
  );
}

/* ---------------- Transcript ---------------- */
function Transcript({ call, segments, activeIdx, canSeek, onSeek }) {
  const [query, setQuery] = useState('');
  const [follow, setFollow] = useState(true);
  const listRef = useRef(null);
  const q = query.trim();
  const matches = useMemo(() => (q ? segments.filter((s) => (s.text || '').toLowerCase().includes(q.toLowerCase())).length : 0), [segments, q]);
  const plainText = getTranscript(call)?.text;

  useEffect(() => {
    if (!follow || activeIdx < 0 || q) return;
    const el = listRef.current?.querySelector(`[data-idx="${activeIdx}"]`);
    if (el && listRef.current) {
      const box = listRef.current;
      const top = el.offsetTop - box.clientHeight / 3;
      box.scrollTo({ top, behavior: 'smooth' });
    }
  }, [activeIdx, follow, q]);

  const copy = async () => {
    if (await copyText(transcriptAsText(call))) toast.success('Transcript copied');
  };

  return (
    <Panel
      title="Transcript"
      icon={MessageSquareText}
      bodyClassName="p-0"
      actions={
        <div className="flex items-center gap-1">
          {canSeek && (
            <button
              onClick={() => setFollow((f) => !f)}
              className={cx('rounded-md px-2 py-1 text-xs font-medium', follow ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-100')}
              title="Auto-scroll with audio"
            >
              Follow audio
            </button>
          )}
          <button onClick={copy} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Copy transcript">
            <Copy className="h-4 w-4" />
          </button>
        </div>
      }
    >
      {segments.length > 0 && (
        <div className="border-b border-slate-100 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search in transcript…"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-9 pr-20 text-sm outline-none transition focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
            {q && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                {matches} match{matches === 1 ? '' : 'es'}
              </span>
            )}
          </div>
        </div>
      )}
      <div ref={listRef} className="relative max-h-[640px] space-y-4 overflow-y-auto px-5 py-5">
        {segments.length === 0 ? (
          plainText ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{plainText}</p>
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">Transcript not available.</p>
          )
        ) : (
          segments.map((s, idx) => {
            const st = styleFor(s.speaker);
            const Icon = st.icon;
            const isCustomer = s.speaker === 'Customer';
            const dimmed = q && !(s.text || '').toLowerCase().includes(q.toLowerCase());
            const active = idx === activeIdx;
            return (
              <div
                key={idx}
                data-idx={idx}
                className={cx('flex gap-3 transition-opacity', isCustomer && 'flex-row-reverse', dimmed && 'opacity-30')}
              >
                <div className={cx('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-white', st.avatar)}>
                  <Icon className="h-4 w-4" />
                </div>
                <button
                  type="button"
                  onClick={() => canSeek && onSeek(s.start)}
                  className={cx(
                    'max-w-[85%] rounded-2xl px-4 py-2.5 text-left ring-1 ring-inset transition',
                    st.bubble,
                    isCustomer ? 'rounded-tr-sm' : 'rounded-tl-sm',
                    canSeek ? 'cursor-pointer hover:shadow-sm' : 'cursor-default',
                    active && 'ring-2 ring-indigo-400 shadow-md'
                  )}
                >
                  <div className={cx('mb-0.5 flex items-center gap-2 text-xs', isCustomer && 'flex-row-reverse')}>
                    <span className={cx('font-semibold', st.name)}>{s.speaker}</span>
                    <span className="tabular-nums text-slate-400">{formatClock(s.start)}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700"><Highlight text={s.text || ''} query={q} /></p>
                </button>
              </div>
            );
          })
        )}
      </div>
    </Panel>
  );
}

/* ---------------- Summary ---------------- */
function SummaryTab({ call, summary }) {
  const [checked, setChecked] = useState({});
  if (!summary) {
    return <p className="py-10 text-center text-sm text-slate-400">No summary for this call.</p>;
  }
  const copy = async () => {
    if (await copyText(summaryAsText(call, summary))) toast.success('Summary copied — ready to paste in an email');
  };
  return (
    <div className="space-y-5">
      {summary.agenda && (
        <div className="rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 p-4 ring-1 ring-inset ring-indigo-100">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-600"><Target className="h-3.5 w-3.5" />Purpose</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{summary.agenda}</p>
        </div>
      )}
      {summary.keyTopics.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><Tags className="h-3.5 w-3.5" />Key topics</p>
          <div className="flex flex-wrap gap-2">
            {summary.keyTopics.map((t, i) => (
              <span key={i} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{t}</span>
            ))}
          </div>
        </div>
      )}
      {summary.actionItems.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><ListChecks className="h-3.5 w-3.5" />Action items</p>
          <ul className="space-y-1.5">
            {summary.actionItems.map((a, i) => (
              <li key={i}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={!!checked[i]}
                    onChange={() => setChecked((c) => ({ ...c, [i]: !c[i] }))}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600"
                  />
                  <span className={cx('text-sm text-slate-700', checked[i] && 'text-slate-400 line-through')}>{a}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      {summary.nextSteps.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><Footprints className="h-3.5 w-3.5" />Next steps</p>
          <ol className="space-y-2">
            {summary.nextSteps.map((n, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">{i + 1}</span>
                <span className="text-sm text-slate-700">{n}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <Button variant="outline" className="w-full" onClick={copy}>
        <Copy className="mr-2 h-4 w-4" />Copy summary
      </Button>
    </div>
  );
}

/* ---------------- Scorecard ---------------- */
function ScoreRow({ score }) {
  const [open, setOpen] = useState(false);
  const raw = String(score.score_value ?? '').trim();
  const lower = raw.toLowerCase();
  const pct = scoreToPercent(raw);
  const isYes = lower === 'yes';
  const isNo = lower === 'no';
  const num = !isYes && !isNo && pct != null ? parseFloat(raw) : null;
  const tone = TONE_CLASSES[scoreTone(pct)];

  return (
    <div className="rounded-xl ring-1 ring-inset ring-slate-100 transition hover:ring-slate-200">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <span className="mt-0.5">
          {isYes ? <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            : isNo ? <XCircle className="h-5 w-5 text-rose-500" />
              : <span className={cx('grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold text-white', tone.solid)}>{num ?? '?'}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-slate-800">{score.question_text}</span>
          {score.category && <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400">{score.category}</span>}
          {num != null && num <= 5 && (
            <span className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={cx('h-1.5 w-6 rounded-full', n <= num ? tone.solid : 'bg-slate-100')} />
              ))}
            </span>
          )}
        </span>
        <span className="flex items-center gap-2">
          <span className={cx('rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', tone.bg, tone.text, tone.ring)}>
            {num != null ? `${raw}/5` : raw || '—'}
          </span>
          {score.reason && <ChevronDown className={cx('h-4 w-4 text-slate-400 transition-transform', open && 'rotate-180')} />}
        </span>
      </button>
      {open && score.reason && (
        <div className="animate-in fade-in slide-in-from-top-1 border-t border-slate-100 px-4 py-3 pl-12 text-sm leading-relaxed text-slate-600">
          {score.reason}
        </div>
      )}
    </div>
  );
}

function ScorecardTab({ scores }) {
  if (!scores.length) {
    return <p className="py-10 text-center text-sm text-slate-400">This call hasn't been scored.</p>;
  }
  const passed = scores.filter((s) => (scoreToPercent(s.score_value) ?? 0) >= 60).length;
  return (
    <div>
      <p className="mb-3 text-xs text-slate-500">
        <span className="font-semibold text-slate-800">{passed} of {scores.length}</span> criteria met · click a row to see why
      </p>
      <div className="space-y-2">
        {scores.map((s) => <ScoreRow key={s.id} score={s} />)}
      </div>
    </div>
  );
}

/* ---------------- Page ---------------- */
export default function CallDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [call, setCall] = useState(null);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('summary');
  const [audioOk, setAudioOk] = useState(true);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const audioRef = useRef(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await getCall(id);
      setCall(data.call);
      setScores(data.scores || []);
      setError(null);
      if (data.call?.status === 'completed') rememberScore(data.call.id, overallScore(data.scores || []));
    } catch (err) {
      setError(err.response?.status === 404 ? 'This call does not exist or was deleted.' : 'Could not load this call.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const busy = call && isProcessing(call.status);
  useEffect(() => {
    if (!busy) return undefined;
    const t = setInterval(() => load(true), 4000);
    return () => clearInterval(t);
  }, [busy, load]);

  const segments = useMemo(() => (call ? getSegments(call) : []), [call]);

  // Sync transcript highlight with audio time
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !segments.length) return undefined;
    const onTime = () => {
      const t = a.currentTime;
      let idx = -1;
      for (let i = 0; i < segments.length; i += 1) {
        if (t >= segments[i].start && t < (segments[i].end || segments[i].start + 1)) { idx = i; break; }
        if (segments[i].start > t) break;
      }
      setActiveIdx(idx);
    };
    a.addEventListener('timeupdate', onTime);
    return () => a.removeEventListener('timeupdate', onTime);
  }, [segments, audioOk, call?.id]);

  const seek = (sec) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, sec);
    a.play().catch(() => {});
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      await deleteCall(id);
      toast.success('Call deleted');
      navigate('/calls');
    } catch {
      toast.error('Could not delete the call');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-9 w-2/3" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" />
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <Skeleton className="h-96 lg:col-span-3" /><Skeleton className="h-96 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (error || !call) {
    return (
      <div className="space-y-4">
        <Link to="/calls" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />All calls</Link>
        <ErrorState message={error || 'Call not found.'} onRetry={() => load()} />
      </div>
    );
  }

  const summary = getSummary(call);
  const score = overallScore(scores);
  const duration = getDurationSec(call);
  const lang = languageName(getTranscript(call)?.language);
  const talk = talkStats(call);
  const src = audioUrl(call);
  const canSeek = audioOk && !!src && segments.length > 0;

  return (
    <div className="animate-in fade-in duration-300">
      {/* Header */}
      <Link to="/calls" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" />All calls
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="truncate text-2xl font-semibold capitalize tracking-tight text-slate-900">{displayName(call)}</h1>
            <StatusBadge status={call.status} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-slate-400" />{fullDate(call.created_at)}</span>
            {duration ? <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" />{formatDurationLong(duration)}</span> : null}
            {lang && <span className="inline-flex items-center gap-1.5"><Languages className="h-4 w-4 text-slate-400" />{lang}</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {segments.length > 0 && (
            <Button variant="outline" size="sm" onClick={async () => { if (await copyText(transcriptAsText(call))) toast.success('Transcript copied'); }}>
              <FileText className="mr-1.5 h-4 w-4" />Copy transcript
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setConfirmDelete(true)} className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {busy ? (
        <ProcessingSteps status={call.status} />
      ) : call.status === 'failed' ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-rose-500" />
          <h2 className="mt-3 text-base font-semibold text-rose-800">We couldn't analyse this call</h2>
          <p className="mt-1 text-sm text-rose-700/80">The audio may be too short, silent or in an unsupported format. Try uploading it again.</p>
          <Button asChild className="mt-5 bg-rose-600 text-white hover:bg-rose-700"><Link to="/upload">Upload again</Link></Button>
        </div>
      ) : (
        <>
          {/* Overview row */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <ScoreRing score={score} size={108} stroke={9} label="score" />
              <div>
                <p className={cx('text-base font-semibold', TONE_CLASSES[scoreTone(score)].text)}>{scoreLabel(score)}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {scores.length ? `Based on ${scores.length} quality checks` : 'No quality checks ran'}
                </p>
                {scores.length > 0 && (
                  <button onClick={() => setTab('scores')} className="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-700">See breakdown →</button>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Talk ratio</p>
              {talk.length ? (
                <>
                  <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-100">
                    {talk.map((t) => (
                      <div key={t.speaker} className={styleFor(t.speaker).bar} style={{ width: `${t.pct}%` }} title={`${t.speaker} ${t.pct}%`} />
                    ))}
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {talk.map((t) => (
                      <div key={t.speaker} className="flex items-center justify-between text-sm">
                        <span className="inline-flex items-center gap-2 text-slate-600"><span className={cx('h-2.5 w-2.5 rounded-full', styleFor(t.speaker).bar)} />{t.speaker}</span>
                        <span className="tabular-nums text-slate-500"><span className="font-semibold text-slate-800">{t.pct}%</span> · {formatDurationLong(t.sec)}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : <p className="mt-4 text-sm text-slate-400">Not enough speaker data.</p>}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">At a glance</p>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                {[
                  ['Duration', duration ? formatClock(duration) : '—'],
                  ['Exchanges', segments.length || '—'],
                  ['Action items', summary?.actionItems.length ?? '—'],
                  ['Topics', summary?.keyTopics.length ?? '—'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-slate-50 px-3 py-2.5">
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{k}</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-800">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Audio */}
          {src && audioOk && (
            <div className="mt-4">
              <AudioBar audioRef={audioRef} src={src} duration={duration} segments={segments} onUnavailable={() => setAudioOk(false)} />
            </div>
          )}

          {/* Main */}
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Transcript call={call} segments={segments} activeIdx={activeIdx} canSeek={canSeek} onSeek={seek} />
            </div>
            <div className="lg:col-span-2">
              <section className="sticky top-20 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex gap-1 border-b border-slate-100 p-1.5">
                  {[['summary', 'Summary'], ['scores', `Scorecard${scores.length ? ` (${scores.length})` : ''}`]].map(([k, label]) => (
                    <button
                      key={k}
                      onClick={() => setTab(k)}
                      className={cx('flex-1 rounded-lg px-3 py-2 text-sm font-medium transition', tab === k ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800')}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="max-h-[calc(100vh-10rem)] overflow-y-auto p-5">
                  {tab === 'summary' ? <SummaryTab call={call} summary={summary} /> : <ScorecardTab scores={scores} />}
                </div>
              </section>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this call?"
        description="The recording, transcript, summary and scores will be permanently removed."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
