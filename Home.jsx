import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  LockKeyhole,
  ScanLine,
  FileText,
  Check,
  Stethoscope,
  Eye,
  Leaf,
  CircleCheck,
  ChevronRight,
  ChevronDown,
  Star,
  RefreshCw,
  Activity,
} from 'lucide-react';
import ScoreGauge from '../components/ScoreGauge';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { useAuth } from '../hooks/useAuth';
import { analysisApi, ratingsApi } from '../services/api';
import { formatDateTime } from '../utils/formatters';

const DEFAULT_HERO_IMAGE = '/images/haircare-hero.svg';

export const steps = [
  {
    icon: Upload,
    title: 'Upload your photo',
    text: 'Share a clear photo of your hair or scalp. A little natural light goes a long way.',
  },
  {
    icon: ScanLine,
    title: 'Let AI take a closer look',
    text: 'Our AI examines visible hair and scalp characteristics, with your consent.',
  },
  {
    icon: FileText,
    title: 'Get your personal insights',
    text: 'Receive easy-to-understand observations and practical hair-care recommendations.',
  },
];

export const features = [
  {
    icon: ScanLine,
    title: 'A closer look at your scalp',
    text: 'Understand visible flakes, redness, and scalp appearance in your photograph.',
  },
  {
    icon: Leaf,
    title: 'Hair insights that make sense',
    text: 'Explore apparent thinning, breakage, and dry-looking hair without the guesswork.',
  },
  {
    icon: FileText,
    title: 'Your report, your next steps',
    text: 'Keep your insights together, download a report, and know when to seek professional care.',
  },
];

const trustItems = [
  { icon: LockKeyhole, label: 'Your photos stay private' },
  { icon: Eye, label: 'Clear, honest observations' },
  { icon: Stethoscope, label: 'Care with safety in mind' },
  { icon: CircleCheck, label: 'Consent comes first' },
];

const faqs = [
  [
    'Can HairVision AI diagnose a hair or scalp condition?',
    'No. HairVision AI describes visible characteristics in your photograph. It cannot diagnose medical conditions, determine their cause, or replace an examination by a dermatologist.',
  ],
  [
    'What kind of photo should I upload?',
    'Use a clear, well-lit photo of your hairline, hair, or scalp. Avoid filters and blurry images. JPG, PNG, and WEBP files up to 5 MB are accepted.',
  ],
  [
    'Will my photographs be stored?',
    'Only when you save an analysis to your private dashboard. You control your reports and can delete any analysis or your entire account at any time.',
  ],
  [
    'What if my photograph is not clear enough?',
    'The report explains uncertainty and requests another photograph if there is not enough visible detail. We never fill in missing details with a made-up analysis.',
  ],
];

export default function Home({ heroImageUrl = DEFAULT_HERO_IMAGE }) {
  const { isAuthenticated } = useAuth();
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  const [liveData, setLiveData] = useState(null);
  const [userLatestReport, setUserLatestReport] = useState(null);
  const [liveLoading, setLiveLoading] = useState(true);
  const [liveError, setLiveError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  usePageMetadata(
    'Understand your hair health',
    'Explore visible hair and scalp characteristics with private, consent-based HairVision AI photo analysis. Clear observations, thoughtful care, no medical diagnoses.'
  );

  const fetchLiveMetrics = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      try {
        const metrics = await ratingsApi.getLive();
        setLiveData(metrics);
        setLiveError('');

        if (isAuthenticated) {
          const history = await analysisApi.getHistory();
          setUserLatestReport(history.analyses?.[0] || null);
        } else {
          setUserLatestReport(null);
        }
      } catch {
        setLiveError('Live metrics are currently offline.');
      } finally {
        setLiveLoading(false);
        setRefreshing(false);
      }
    },
    [isAuthenticated]
  );

  useEffect(() => {
    fetchLiveMetrics(false);
    const interval = setInterval(() => fetchLiveMetrics(false), 30000);
    return () => clearInterval(interval);
  }, [fetchLiveMetrics]);

  const totalAnalyses = liveData?.reports?.totalAnalyses ?? 0;
  const averageScore = liveData?.reports?.averageVisualScore ?? null;
  const averageRating = liveData?.ratings?.averageRating ?? null;
  const totalRatings = liveData?.ratings?.totalRatings ?? 0;
  const recentReviews = liveData?.ratings?.recentReviews || [];
  const isDbConnected = liveData?.connected !== false;

  const displayedScore =
    userLatestReport?.hairHealthScore !== undefined && userLatestReport?.hairHealthScore !== null
      ? userLatestReport.hairHealthScore
      : averageScore;

  const scoreLabel = userLatestReport
    ? 'Your Latest Report'
    : 'Live Platform Avg';

  return (
    <main className="bg-white text-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-purple-100/80 bg-gradient-to-br from-white via-purple-50/50 to-blue-50/70 text-slate-900">
        <img
          src={heroImageUrl}
          alt="Soft ambient backdrop for HairVision AI"
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-purple-200/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-blue-200/35 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 sm:py-24 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-purple-700 shadow-sm">
              <Sparkles size={13} className="text-purple-600" />
              <span>A smarter start to your hair-care journey</span>
            </div>

            <h1 className="animate-fade-in-up delay-100 mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Understand Your
              <br />
              <span className="animate-gradient bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 bg-clip-text text-transparent">
                Hair Health
              </span>{' '}
              with AI
            </h1>

            <p className="animate-fade-in-up delay-200 mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Your hair has a story. Get a clearer picture with AI-powered hair and scalp
              insights, track your progress over time, and download detailed PDF reports.
            </p>

            <div className="animate-fade-in-up delay-300 mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={isAuthenticated ? '/upload' : '/register'}
                className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-purple-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-500/25"
              >
                <Upload className="h-4 w-4" />
                <span>{isAuthenticated ? 'Upload your hair photo' : 'Start Free Analysis'}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>

              <Link
                to={isAuthenticated ? '/dashboard' : '/how-it-works'}
                className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-purple-200 hover:bg-white hover:text-purple-700"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'See how it works'}</span>
                <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="animate-fade-in-up delay-300 mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-purple-600" />
                Private &amp; secure
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-blue-600" />
                No medical diagnosis
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-purple-600" />
                Custom On-Device AI
              </span>
            </div>
          </div>

          {/* Live Local Reports & Ratings Card */}
          <div className="animate-fade-in-up delay-200 lg:col-span-5">
            <div className="glass-light rounded-3xl p-6 shadow-xl shadow-purple-900/5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-purple-600">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isDbConnected ? 'animate-pulse bg-emerald-500' : 'bg-amber-400'
                      }`}
                    />
                    {isDbConnected ? 'Live Browser Metrics' : 'Browser Storage Ready'}
                  </span>
                  <h2 className="text-base font-bold text-slate-900">
                    Real Reports &amp; Ratings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => fetchLiveMetrics(true)}
                  disabled={refreshing}
                  title="Refresh live metrics"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-purple-200 hover:text-purple-700"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Live</span>
                </button>
              </div>

              {liveLoading ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Loading live metrics...
                </div>
              ) : liveError ? (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-900">
                  {liveError}
                </div>
              ) : (
                <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
                  <ScoreGauge score={displayedScore} size={112} label={scoreLabel} />
                  <div className="w-full flex-1 space-y-2.5">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-purple-600">
                        Verified Reports
                      </div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        <Activity className="h-3.5 w-3.5 text-blue-600" />
                        <span>{totalAnalyses} HairVision AI analyses</span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-purple-600">
                        Live User Rating
                      </div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        <span>
                          {averageRating !== null
                            ? `${averageRating} / 5 (${totalRatings} ${
                                totalRatings === 1 ? 'rating' : 'ratings'
                              })`
                            : 'No ratings yet'}
                        </span>
                      </div>
                    </div>

                    {userLatestReport && (
                      <Link
                        to={`/reports/${userLatestReport._id}`}
                        className="block rounded-xl border border-purple-200 bg-purple-50/70 px-3.5 py-2 text-xs font-semibold text-purple-700 transition hover:bg-purple-100"
                      >
                        View your latest report ({userLatestReport.hairTexture}) →
                      </Link>
                    )}
                  </div>
                </div>
              )}

              <div className="animate-float-slow mt-5 flex items-center gap-3 rounded-2xl border border-purple-100 bg-gradient-to-r from-purple-50/70 to-blue-50/70 px-4 py-2.5">
                <ShieldCheck size={18} className="shrink-0 text-purple-600" />
                <div className="text-xs text-slate-600">
                  <strong className="font-semibold text-slate-900">Your hair. Your privacy.</strong>{' '}
                  Always in your control.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-6 py-5 sm:grid-cols-4">
          {trustItems.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
              <Icon className="h-4 w-4 shrink-0 text-purple-600" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Steps Section */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-widest text-purple-600">
            SIMPLE STEPS. MEANINGFUL INSIGHTS.
          </div>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            A little photo. A clearer picture.
          </h2>
          <p className="mt-3 text-base text-slate-600">
            From your first upload to your next step, we keep it simple.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, index) => {
            const isSelected = activeStep === index;
            return (
              <button
                key={title}
                type="button"
                onClick={() => setActiveStep(index)}
                onMouseEnter={() => setActiveStep(index)}
                className={`hover-lift rounded-2xl border p-6 text-left shadow-sm transition-all duration-300 ${
                  isSelected
                    ? 'border-purple-300 bg-gradient-to-br from-purple-50/50 via-white to-blue-50/40 ring-2 ring-purple-100'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="relative inline-flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Icon className="h-5 w-5" />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-r from-purple-600 to-blue-600 text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Verified Report Ratings Section */}
      <section className="bg-slate-50/80 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                VERIFIED LIVE FEEDBACK
              </div>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Live Report Ratings
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Real ratings submitted by users after viewing their HairVision AI reports.
              </p>
            </div>
            {averageRating !== null && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-purple-200 bg-white px-4 py-2.5 shadow-sm">
                <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                <span className="text-lg font-bold text-slate-900">{averageRating}</span>
                <span className="text-xs text-slate-500">
                  ({totalRatings} {totalRatings === 1 ? 'verified rating' : 'verified ratings'})
                </span>
              </div>
            )}
          </div>

          {recentReviews.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No verified user ratings submitted yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                We only display real ratings submitted on completed reports—never placeholder
                reviews.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {recentReviews.map((review) => (
                <article
                  key={review.id}
                  className="hover-lift rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    {review.visualScore !== null && (
                      <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                        Score: {review.visualScore}/100
                      </span>
                    )}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-700">
                    {review.comment || 'Verified report rating submitted.'}
                  </p>
                  <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <strong className="font-semibold text-slate-800">{review.author}</strong>
                    {review.hairTexture ? ` • ${review.hairTexture}` : ''} •{' '}
                    {formatDateTime(review.createdAt)}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Features Band */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              THOUGHTFUL TECHNOLOGY. PERSONAL CARE.
            </div>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              More insight. Less uncertainty.
            </h2>
            <p className="mt-3 text-base text-slate-600">
              A better understanding of what you can see, and what to do next.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="hover-lift rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Safety Band */}
      <section className="mx-auto max-w-5xl px-6 pb-16 sm:pb-20">
        <div className="hover-lift flex flex-col items-start gap-6 rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50 via-white to-blue-50 p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 text-white shadow-sm">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-purple-700">
              BUILT ON TRUST
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Your well-being comes first.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-base">
              Your photos are personal. We process them only with your consent, keep saved
              photographs private, and let you delete your data. Our insights are
              observations—not medical advice.
            </p>
            <Link
              to="/privacy"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 transition hover:text-blue-700 hover:underline"
            >
              <span>Our approach to privacy &amp; safety</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Accordion FAQ Section */}
      <section className="bg-slate-50/80 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-6">
          <div className="text-center">
            <div className="text-xs font-semibold uppercase tracking-widest text-purple-600">
              A FEW THINGS YOU MIGHT BE WONDERING
            </div>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Good questions. Clear answers.
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map(([question, answer], idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={question}
                  className={`rounded-2xl border bg-white transition-all duration-200 ${
                    isOpen
                      ? 'border-purple-200 shadow-md shadow-purple-900/5'
                      : 'border-slate-200 shadow-sm hover:border-purple-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left"
                  >
                    <span className="text-base font-semibold text-slate-900">{question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-purple-600 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="animate-fade-in px-5 pb-5 text-sm leading-relaxed text-slate-600">
                      {answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
