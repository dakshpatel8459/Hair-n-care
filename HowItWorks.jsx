import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { features, steps } from './Home';
import { usePageMetadata } from '../hooks/usePageMetadata';

export default function HowItWorks() {
  usePageMetadata(
    'How it works',
    'See how HairVision AI turns a clear hair or scalp photo into practical, non-diagnostic insights.'
  );

  return (
    <main className="mx-auto max-w-5xl px-6 py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to home</span>
      </Link>

      <div className="mt-6 max-w-2xl">
        <div className="text-xs font-semibold uppercase tracking-widest text-purple-600">
          STEP-BY-STEP PROCESS
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          How HairVision AI works
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          From capturing a clear photograph to reviewing easy-to-understand hair and scalp
          observations, every step keeps consent and transparency first.
        </p>
      </div>

      <section className="mt-12 grid gap-6 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-xs font-semibold text-blue-600">Step {index + 1}</span>
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-14 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900">What your insights cover</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="h-5 w-5 text-blue-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6">
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
          >
            <span>Try uploading a photo</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
