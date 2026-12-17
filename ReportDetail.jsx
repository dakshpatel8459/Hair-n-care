import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Printer,
  Trash2,
  MessageSquare,
  ShieldAlert,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Star,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import ScoreGauge from '../components/ScoreGauge';
import { useToast } from '../hooks/useToast';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { analysisApi, ratingsApi, reportApi } from '../services/api';
import { formatDateTime, getErrorMessage, resolveAssetUrl } from '../utils/formatters';

const VIEW_TABS = [
  { id: 'all', label: 'All Insights' },
  { id: 'observations', label: 'Visual Breakdown' },
  { id: 'care', label: 'Care Checklist' },
];

export default function ReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [report, setReport] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [checkedRecs, setCheckedRecs] = useState({});
  const [ratingValue, setRatingValue] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [savingRating, setSavingRating] = useState(false);
  const [savedRatingExists, setSavedRatingExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  usePageMetadata('Hair Analysis Report', 'Detailed HairVision AI visual hair and scalp report.');

  useEffect(() => {
    let active = true;
    Promise.all([
      analysisApi.getById(id),
      ratingsApi.getForReport(id).catch(() => ({ rating: null })),
    ])
      .then(([reportRes, ratingRes]) => {
        if (!active) return;
        setReport(reportRes.analysis);
        if (ratingRes?.rating) {
          setRatingValue(ratingRes.rating.rating);
          setRatingComment(ratingRes.rating.comment || '');
          setSavedRatingExists(true);
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Unable to load report.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSaveRating = async (e) => {
    e.preventDefault();
    if (!ratingValue) {
      showToast('Please select 1 to 5 stars first.', 'error');
      return;
    }
    setSavingRating(true);
    try {
      await ratingsApi.submit({
        analysisId: id,
        rating: ratingValue,
        comment: ratingComment,
      });
      setSavedRatingExists(true);
      showToast('Your live rating has been saved!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to save rating.'), 'error');
    } finally {
      setSavingRating(false);
    }
  };

  const toggleRecommendation = (rec) => {
    setCheckedRecs((prev) => ({ ...prev, [rec]: !prev[rec] }));
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const blob = await reportApi.downloadPdf(id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hairvision-report-${id.slice(-6)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('PDF report downloaded.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to download PDF report.'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this report and its uploaded photograph permanently?')) {
      return;
    }
    setDeleting(true);
    try {
      await analysisApi.remove(id);
      showToast('Report deleted.', 'info');
      navigate('/history', { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete report.'), 'error');
      setDeleting(false);
    }
  };

  const showObservations = activeTab === 'all' || activeTab === 'observations';
  const showCare = activeTab === 'all' || activeTab === 'care';

  return (
    <DashboardLayout
      title="Detailed Hair Report"
      subtitle={report ? `Generated on ${formatDateTime(report.analysisDate)}` : 'Visual report'}
      actions={
        report && (
          <>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>{downloading ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          </>
        )
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to analysis history</span>
        </Link>

        {report && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {VIEW_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading hair report..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : (
        report && (
          <div className="animate-fade-in space-y-6">
            {report.unclearImage && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">Clearer Photograph Requested</p>
                  <p className="mt-0.5">
                    The AI noted limited visual detail in this photo. Try uploading a brighter,
                    sharper image for a fuller visual assessment.
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <img
                  src={resolveAssetUrl(report.imageUrl)}
                  alt="Analyzed hair and scalp photograph"
                  className="h-56 w-full rounded-xl border border-slate-100 object-cover"
                />

                <div className="mt-5 flex justify-center border-b border-slate-100 pb-5">
                  <ScoreGauge score={report.hairHealthScore} label="Hair Health Visual Score" />
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>Confidence</span>
                    <span className="rounded-full bg-purple-50 px-2.5 py-0.5 font-semibold text-purple-700">
                      {report.confidence}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Model</span>
                    <span className="font-mono text-slate-800">{report.modelName}</span>
                  </div>
                </div>

                <Link
                  to={`/assistant?reportId=${report._id}`}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-sm font-semibold text-purple-700 transition hover:bg-purple-100"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Ask AI About This Report</span>
                </Link>
              </div>

              <div className="space-y-6 lg:col-span-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-bold text-slate-900">AI Summary</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{report.aiSummary}</p>
                </div>

                {showObservations && (
                  <div className="animate-fade-in grid gap-4 sm:grid-cols-2">
                    {[
                      ['Hair Density (Visual Estimate)', report.hairDensity],
                      ['Hair Thickness (Visual Estimate)', report.hairThickness],
                      ['Hair Texture', report.hairTexture],
                      ['Scalp Appearance', report.scalpAppearance],
                      ['Hairline Assessment', report.hairlineAssessment],
                    ].map(([label, val]) => (
                      <div
                        key={label}
                        className="hover-lift rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-purple-600">
                          {label}
                        </p>
                        <p className="mt-1.5 text-sm text-slate-800">{val}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid gap-6 md:grid-cols-2">
                  {showObservations && (
                    <div className="animate-fade-in rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h3 className="text-base font-semibold text-slate-900">
                        Visible Dryness &amp; Damage Indicators
                      </h3>
                      {report.damageIndicators?.length ? (
                        <ul className="mt-3 space-y-2 text-sm text-slate-700">
                          {report.damageIndicators.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-600" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-sm text-slate-500">
                          No notable damage indicators observed.
                        </p>
                      )}
                    </div>
                  )}

                  {showCare && (
                    <div
                      className={`animate-fade-in rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${
                        !showObservations ? 'md:col-span-2' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-semibold text-slate-900">
                          Hair-Care Recommendations
                        </h3>
                        <span className="text-xs font-medium text-slate-400">Tap to check off</span>
                      </div>
                      <ul className="mt-3 space-y-2 text-sm text-slate-700">
                        {report.recommendations?.map((rec) => {
                          const done = Boolean(checkedRecs[rec]);
                          return (
                            <li key={rec}>
                              <button
                                type="button"
                                onClick={() => toggleRecommendation(rec)}
                                className={`flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition ${
                                  done ? 'bg-blue-50/70 text-slate-400 line-through' : 'hover:bg-slate-50'
                                }`}
                              >
                                {done ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                                ) : (
                                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-purple-400" />
                                )}
                                <span>{rec}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-purple-200 bg-purple-50/70 p-4 text-xs leading-relaxed text-slate-700">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-purple-700" />
                  <div>
                    <strong className="font-semibold text-purple-900">Medical Disclaimer:</strong>{' '}
                    HairVision AI provides visual estimates and general hair-care suggestions only.
                    It does not diagnose medical conditions, measure clinical follicle density, or
                    prove hair loss or scalp disease. Consult a dermatologist for medical advice.
                  </div>
                </div>

                {/* Live Verified Report Rating Form */}
                <form
                  onSubmit={handleSaveRating}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Rate This Report&apos;s Accuracy &amp; Helpfulness
                      </h3>
                      <p className="text-xs text-slate-500">
                        Your verified rating is stored locally in your browser and updates live metrics.
                      </p>
                    </div>
                    {savedRatingExists && (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        Saved Live
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const activeStar = star <= (hoverRating || ratingValue);
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRatingValue(star)}
                          aria-label={`Rate ${star} out of 5 stars`}
                          className="rounded-lg p-1 transition hover:scale-110"
                        >
                          <Star
                            className={`h-6 w-6 ${
                              activeStar
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                    <span className="ml-2 text-xs font-medium text-slate-600">
                      {ratingValue ? `${ratingValue} / 5 stars` : 'Select stars'}
                    </span>
                  </div>

                  <textarea
                    rows={2}
                    maxLength={400}
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Optional feedback on how clear and helpful this visual report was..."
                    className="mt-4 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                  />

                  <div className="mt-3 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingRating}
                      className="rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                    >
                      {savingRating
                        ? 'Saving...'
                        : savedRatingExists
                          ? 'Update Live Rating'
                          : 'Submit Live Rating'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )
      )}
    </DashboardLayout>
  );
}
