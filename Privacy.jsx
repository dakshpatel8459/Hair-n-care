import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, LockKeyhole, Stethoscope, Trash2 } from 'lucide-react';
import { usePageMetadata } from '../hooks/usePageMetadata';

const commitments = [
  {
    icon: LockKeyhole,
    title: 'Private report storage',
    body: 'Uploaded photographs and generated reports are linked strictly to your authenticated account and inaccessible to other users.',
  },
  {
    icon: ShieldCheck,
    title: 'Consent comes before processing',
    body: 'No image is analyzed without explicit permission, and uncertain or blurry photos are flagged rather than guessed.',
  },
  {
    icon: Stethoscope,
    title: 'Observations, not medical diagnoses',
    body: 'HairVision AI describes visible hair and scalp characteristics and cannot diagnose medical conditions or replace a dermatologist.',
  },
  {
    icon: Trash2,
    title: 'Delete your data anytime',
    body: 'You can delete individual analysis reports or permanently erase your account, stored images, and chat history from your profile.',
  },
];

export default function Privacy() {
  usePageMetadata(
    'Privacy & Safety',
    'How HairVision AI protects your photographs, prioritizes consent, and communicates non-diagnostic observations safely.'
  );

  return (
    <main className="mx-auto max-w-4xl px-6 py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to home</span>
      </Link>

      <div className="mt-6">
        <div className="text-xs font-semibold uppercase tracking-widest text-purple-600">
          BUILT ON TRUST
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Our approach to privacy &amp; safety
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Your hair and scalp photos are personal. Here is how we handle your data and keep
          observations honest and transparent.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {commitments.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
