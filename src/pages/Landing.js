import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Mic2, Sparkles, ListChecks, MessageSquareText, Gauge, Search, Headphones, User, CheckCircle2, XCircle, Clock,
} from 'lucide-react';
import { Logo, ScoreRing } from '../components/common';

const FEATURES = [
  { icon: Mic2, title: 'Accurate transcripts', text: 'Every call transcribed with speakers separated into Agent and Customer, in many languages.' },
  { icon: Sparkles, title: 'Instant summaries', text: 'The purpose of the call, key topics, action items and next steps — ready to paste into an email.' },
  { icon: ListChecks, title: 'Quality scorecards', text: 'Each call is checked against quality criteria, with the reason behind every result.' },
  { icon: Gauge, title: 'One score per call', text: 'A clear 0–100 score so you can spot strong and weak calls at a glance.' },
  { icon: MessageSquareText, title: 'Talk-time insights', text: 'See who did the talking — a quick signal of how well the agent listened.' },
  { icon: Search, title: 'Search everything', text: 'Find any call by name, purpose or topic, and search inside transcripts.' },
];

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr from-indigo-200/60 via-violet-200/40 to-emerald-100/60 blur-2xl" />
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-indigo-900/10">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">Renewal call — Acme Corp</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400"><Clock className="h-3 w-3" />6m 42s · English</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-600 ring-1 ring-inset ring-emerald-200">Completed</span>
        </div>
        <div className="mt-5 grid grid-cols-5 gap-4">
          <div className="col-span-2 flex flex-col items-center justify-center rounded-xl bg-slate-50 p-3">
            <ScoreRing score={82} size={96} stroke={8} label="score" />
            <p className="mt-2 text-xs font-semibold text-emerald-600">Strong call</p>
          </div>
          <div className="col-span-3 space-y-2">
            {[
              ['Greeted the customer', true],
              ['Understood the need', true],
              ['Handled the price objection', true],
              ['Agreed a next step', false],
            ].map(([t, ok]) => (
              <div key={t} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-700 ring-1 ring-inset ring-slate-100">
                {ok ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-rose-500" />}
                {t}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 space-y-2.5">
          <div className="flex gap-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-600"><Headphones className="h-3 w-3 text-white" /></span>
            <p className="rounded-2xl rounded-tl-sm bg-indigo-50 px-3 py-2 text-xs text-slate-700 ring-1 ring-inset ring-indigo-100">Thanks for joining! How has the team found the dashboard so far?</p>
          </div>
          <div className="flex flex-row-reverse gap-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-600"><User className="h-3 w-3 text-white" /></span>
            <p className="rounded-2xl rounded-tr-sm bg-emerald-50 px-3 py-2 text-xs text-slate-700 ring-1 ring-inset ring-emerald-100">Honestly great — but the price increase is a concern for us.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Sign in</Link>
            <Link to="/signup" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800">Get started</Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_60%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2 lg:pt-24">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100">
              <Sparkles className="h-3.5 w-3.5" />AI call quality analysis
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Know how every call went —{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">without listening to it.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-500">
              Upload a sales or support call. VoiceIQ transcribes it, summarises it and scores its quality in about a minute.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700">
                Analyse your first call <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50">
                Sign in
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400">Free to try · Sign in with Google in one click</p>
          </div>
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">
            <ProductPreview />
          </div>
        </div>
      </section>

      <section className="border-y border-slate-100 bg-slate-50/60 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-center text-sm font-semibold uppercase tracking-wider text-indigo-600">How it works</p>
          <h2 className="mt-2 text-center text-3xl font-semibold tracking-tight">From recording to insights in three steps</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              ['Upload', 'Drag in an MP3, WAV, M4A or video file of any call.'],
              ['AI analyses', 'Transcription, summary and quality scoring run automatically.'],
              ['Review & act', 'See the score, read the highlights and share the summary.'],
            ].map(([t, d], i) => (
              <div key={t} className="relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white">{i + 1}</span>
                <h3 className="mt-4 text-base font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-slate-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Everything you need to review calls faster</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="group rounded-2xl border border-slate-200/80 p-6 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 transition group-hover:bg-indigo-600">
                  <Icon className="h-5 w-5 text-indigo-600 transition group-hover:text-white" />
                </span>
                <h3 className="mt-4 text-base font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 px-8 py-14 text-center text-white shadow-xl">
          <h2 className="text-3xl font-semibold tracking-tight">Stop listening to every call.</h2>
          <p className="mx-auto mt-3 max-w-xl text-indigo-100">Let VoiceIQ do the first pass so you can focus on coaching.</p>
          <Link to="/signup" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50">
            Get started free <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-400 sm:flex-row sm:px-6">
          <Logo />
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-slate-700">Privacy</Link>
            <Link to="/terms" className="hover:text-slate-700">Terms</Link>
          </div>
          <p>© {new Date().getFullYear()} VoiceIQ</p>
        </div>
      </footer>
    </div>
  );
}
