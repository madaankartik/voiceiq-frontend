import React from 'react';
import { Link } from 'react-router-dom';

const CONTACT_EMAIL = 'kartikmadaan098@gmail.com';
const LAST_UPDATED = 'December 11, 2026';

function LegalLayout({ title, children }) {
  return (
    <div className="max-w-3xl mx-auto py-8 space-y-6 text-foreground">
      <Link to="/login" className="text-primary font-semibold hover:underline">← Back to VoiceIQ</Link>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-sm text-muted-foreground">Last updated: {LAST_UPDATED}</p>
      <div className="space-y-5 leading-relaxed">{children}</div>
    </div>
  );
}

function Section({ heading, children }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-semibold">{heading}</h2>
      {children}
    </section>
  );
}

export function PrivacyPolicy() {
  return (
    <LegalLayout title="Privacy Policy">
      <p>VoiceIQ is a call-quality analysis tool built by Kartik Madaan. This page explains what data VoiceIQ collects and how it is used.</p>
      <Section heading="What we collect">
        <ul className="list-disc pl-6 space-y-1">
          <li>Account details: your name and email address. If you sign in with Google, we receive your name, email address and Google account ID from Google. We never receive your Google password.</li>
          <li>If you sign up with email, your password is stored only as a secure hash.</li>
          <li>Call recordings you upload, and the transcripts, scores and summaries generated from them.</li>
        </ul>
      </Section>
      <Section heading="How we use it">
        <p>Your data is used only to provide VoiceIQ: to sign you in, analyse the recordings you upload and show you the results. We do not sell your data or use it for advertising.</p>
      </Section>
      <Section heading="Third-party services">
        <p>Uploaded audio is sent to AssemblyAI for transcription and transcripts are sent to Groq for scoring and summaries. The app is hosted on Vercel and Render, and data is stored in a Neon Postgres database.</p>
      </Section>
      <Section heading="Deleting your data">
        <p>You can delete any call from your dashboard. To delete your account and all associated data, email <a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
      </Section>
      <Section heading="Contact">
        <p>Questions about this policy: <a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
      </Section>
    </LegalLayout>
  );
}

export function TermsOfService() {
  return (
    <LegalLayout title="Terms of Service">
      <p>By using VoiceIQ you agree to these terms.</p>
      <Section heading="The service">
        <p>VoiceIQ is a personal project offered free of charge, as is, without warranties of any kind. Features may change or be discontinued at any time.</p>
      </Section>
      <Section heading="Your content">
        <p>Only upload recordings you have the right to share, including any consent required from the people on the call. You remain the owner of your recordings and results.</p>
      </Section>
      <Section heading="Acceptable use">
        <p>Do not use VoiceIQ for anything unlawful, or try to disrupt or gain unauthorised access to the service.</p>
      </Section>
      <Section heading="Liability">
        <p>To the extent permitted by law, VoiceIQ and its developer are not liable for any loss arising from use of the service. AI-generated scores and summaries may contain errors.</p>
      </Section>
      <Section heading="Contact">
        <p><a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
      </Section>
    </LegalLayout>
  );
}
