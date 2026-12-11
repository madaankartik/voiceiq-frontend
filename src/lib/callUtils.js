import { formatDistanceToNow, format } from 'date-fns';
import api from '../services/api';

export const PROCESSING_STATUSES = ['uploaded', 'transcribing', 'transcribed', 'processing'];

export const isProcessing = (status) => PROCESSING_STATUSES.includes(status);

export const STATUS_META = {
  uploaded: { label: 'Queued', tone: 'blue' },
  transcribing: { label: 'Transcribing', tone: 'amber' },
  transcribed: { label: 'Analysing', tone: 'amber' },
  processing: { label: 'Scoring', tone: 'amber' },
  completed: { label: 'Completed', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
};

export const PIPELINE_STEPS = [
  { key: 'uploaded', label: 'Uploaded' },
  { key: 'transcribing', label: 'Transcribing audio' },
  { key: 'processing', label: 'Summarising & scoring' },
  { key: 'completed', label: 'Ready' },
];

export function pipelineIndex(status) {
  switch (status) {
    case 'uploaded': return 1;
    case 'transcribing': return 1;
    case 'transcribed': return 2;
    case 'processing': return 2;
    case 'completed': return 4;
    default: return 0;
  }
}

export function parseJson(value) {
  if (!value) return null;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function getSummary(call) {
  const s = parseJson(call?.summary);
  if (!s || typeof s !== 'object') return null;
  return {
    agenda: s.agenda || '',
    keyTopics: Array.isArray(s.keyTopics) ? s.keyTopics : [],
    actionItems: Array.isArray(s.actionItems) ? s.actionItems : [],
    nextSteps: Array.isArray(s.nextSteps) ? s.nextSteps : [],
  };
}

export function getTranscript(call) {
  if (!call?.transcript) return null;
  if (typeof call.transcript === 'string') {
    const parsed = parseJson(call.transcript);
    if (parsed && typeof parsed === 'object') return parsed;
    return { text: call.transcript, segments: [] };
  }
  return call.transcript;
}

export function getSegments(call) {
  const t = getTranscript(call);
  return Array.isArray(t?.segments) ? t.segments : [];
}

export function getDurationSec(call) {
  const segs = getSegments(call);
  if (!segs.length) return null;
  return Math.max(...segs.map((s) => Number(s.end) || 0));
}

export function formatClock(sec) {
  if (sec == null || Number.isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDurationLong(sec) {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m ? `${m}m ${s}s` : `${s}s`;
}

export function formatFileSize(bytes) {
  if (!bytes) return '—';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

export function timeAgo(date) {
  if (!date) return '';
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return '';
  }
}

export function fullDate(date) {
  if (!date) return '';
  try {
    return format(new Date(date), "d MMM yyyy, h:mm a");
  } catch {
    return '';
  }
}

export function displayName(call) {
  const name = call?.original_filename || call?.filename || 'Untitled call';
  return name.replace(/\.(mp3|wav|m4a|mp4|webm|ogg)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Untitled call';
}

export function languageName(code) {
  if (!code) return null;
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'language' });
    return dn.of(code.split('_')[0]) || code;
  } catch {
    return code;
  }
}

/** Turn one score_value ("Yes", "No", "4", 4, ...) into 0..100, or null if it can't be scored. */
export function scoreToPercent(value) {
  if (value == null) return null;
  const v = String(value).trim().toLowerCase();
  if (v === 'yes' || v === 'true' || v === 'pass') return 100;
  if (v === 'no' || v === 'false' || v === 'fail') return 0;
  const n = parseFloat(v);
  if (!Number.isNaN(n)) {
    if (n <= 5) return Math.max(0, Math.min(100, (n / 5) * 100));
    if (n <= 10) return (n / 10) * 100;
    if (n <= 100) return n;
  }
  return null;
}

export function overallScore(scores) {
  const vals = (scores || []).map((s) => scoreToPercent(s.score_value)).filter((v) => v != null);
  if (!vals.length) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export function scoreTone(score) {
  if (score == null) return 'slate';
  if (score >= 75) return 'green';
  if (score >= 50) return 'amber';
  return 'red';
}

export function scoreLabel(score) {
  if (score == null) return 'Not scored';
  if (score >= 75) return 'Strong call';
  if (score >= 50) return 'Needs work';
  return 'Poor call';
}

export const TONE_CLASSES = {
  green: { text: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-200', solid: 'bg-emerald-500', stroke: '#10b981' },
  amber: { text: 'text-amber-600', bg: 'bg-amber-50', ring: 'ring-amber-200', solid: 'bg-amber-500', stroke: '#f59e0b' },
  red: { text: 'text-rose-600', bg: 'bg-rose-50', ring: 'ring-rose-200', solid: 'bg-rose-500', stroke: '#f43f5e' },
  blue: { text: 'text-sky-600', bg: 'bg-sky-50', ring: 'ring-sky-200', solid: 'bg-sky-500', stroke: '#0ea5e9' },
  slate: { text: 'text-slate-500', bg: 'bg-slate-100', ring: 'ring-slate-200', solid: 'bg-slate-400', stroke: '#94a3b8' },
};

/** Talk time per speaker in seconds, from segment timestamps. */
export function talkStats(call) {
  const segs = getSegments(call);
  const totals = {};
  segs.forEach((s) => {
    const d = Math.max(0, (Number(s.end) || 0) - (Number(s.start) || 0));
    const key = s.speaker || 'Unknown';
    totals[key] = (totals[key] || 0) + d;
  });
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  return Object.entries(totals)
    .map(([speaker, sec]) => ({ speaker, sec, pct: sum ? Math.round((sec / sum) * 100) : 0 }))
    .sort((a, b) => b.sec - a.sec);
}

export function audioUrl(call) {
  if (!call?.filename) return null;
  const base = (api.defaults.baseURL || '').replace(/\/$/, '');
  return `${base}/uploads/${encodeURIComponent(call.filename)}`;
}

export function summaryAsText(call, summary) {
  if (!summary) return '';
  const lines = [`${displayName(call)} — call summary`, ''];
  if (summary.agenda) lines.push(`Purpose: ${summary.agenda}`, '');
  const block = (title, items) => {
    if (!items.length) return;
    lines.push(`${title}:`);
    items.forEach((i) => lines.push(`- ${i}`));
    lines.push('');
  };
  block('Key topics', summary.keyTopics);
  block('Action items', summary.actionItems);
  block('Next steps', summary.nextSteps);
  return lines.join('\n').trim();
}

export function transcriptAsText(call) {
  const segs = getSegments(call);
  if (!segs.length) return getTranscript(call)?.text || '';
  return segs.map((s) => `[${formatClock(s.start)}] ${s.speaker}: ${s.text}`).join('\n');
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}
