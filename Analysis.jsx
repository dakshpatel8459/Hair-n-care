import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, Upload, AlertCircle, ShieldCheck, ArrowRight } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../hooks/useToast';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { analysisApi } from '../services/api';
import { getErrorMessage, resolveAssetUrl } from '../utils/formatters';

const FOCUS_OPTIONS = [
  { value: 'overall', label: 'Overall Hair & Scalp' },
  { value: 'scalp', label: 'Scalp & Parting' },
  { value: 'hairline', label: 'Hairline & Framing' },
  { value: 'ends', label: 'Mid-Lengths & Ends' },
];

export default function Analysis() {
  usePageMetadata(
    'AI Analysis',
    'Run HairVision Custom AI visual analysis on your uploaded hair or scalp photo.'
  );

  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const preloaded = location.state || {};
  const [imageUrl] = useState(preloaded.imageUrl || '');
  const [imagePublicId] = useState(preloaded.imagePublicId || '');
  const [directFile, setDirectFile] = useState(null);
  const [focusArea, setFocusArea] = useState('overall');
  const [consent, setConsent] = useState(Boolean(preloaded.consent));
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const handleRunAnalysis = async () => {
    setError('');

    if (!imageUrl && !directFile) {
      setError('Please upload or select a hair photograph first.');
      return;
    }

    if (!consent) {
      setError('Please confirm consent before running AI analysis.');
      return;
    }

    setAnalyzing(true);
    try {
      let response;
      if (directFile) {
        const formData = new FormData();
        formData.append('image', directFile);
        formData.append('consent', 'true');
        formData.append('focusArea', focusArea);
        response = await analysisApi.analyze(formData);
      } else {
        response = await analysisApi.analyze({
          imageUrl,
          imagePublicId,
          focusArea,
          consent: true,
        });
      }

      showToast(response.message || 'Analysis completed!', 'success');
      navigate(`/reports/${response.analysis._id}`, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'AI analysis failed. Please try again.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <DashboardLayout
      title="AI Hair & Scalp Analysis"
      subtitle="Run HairVision Custom AI visual inspection directly in your browser."
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {analyzing ? (
          <div className="animate-fade-in py-10 text-center">
            <LoadingSpinner label="Analyzing visible hair density, texture, and scalp appearance..." />
            <div className="mx-auto mt-4 h-1.5 w-64 overflow-hidden rounded-full bg-purple-100">
              <div className="animate-scan-sweep h-full w-1/2 rounded-full bg-gradient-to-r from-purple-500 to-blue-500" />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              We examine only visible characteristics and never fabricate measurements.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {imageUrl ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={resolveAssetUrl(imageUrl)}
                  alt="Uploaded hair photo ready for analysis"
                  className="max-h-80 w-full rounded-lg object-contain"
                />
                {preloaded.fileName && (
                  <p className="mt-2 text-center text-xs text-slate-500">
                    Ready: {preloaded.fileName}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm font-medium text-slate-800">
                  No pre-uploaded photograph in this session
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Select an image directly below or go through the guided upload page.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                    <Upload className="h-4 w-4 text-purple-600" />
                    <span>{directFile ? directFile.name : 'Choose Photo'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={(e) => setDirectFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                  <Link
                    to="/upload"
                    className="text-sm font-semibold text-purple-700 hover:underline"
                  >
                    Use Upload Page
                  </Link>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="focus-area"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Observation Focus
              </label>
              <select
                id="focus-area"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
              >
                {FOCUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-purple-600"
              />
              <span>
                Confirm consent to analyze this photograph using HairVision Custom AI Analyst for
                general hair-care observations only (not medical advice).
              </span>
            </label>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="inline-flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <span>100% on-device AI analysis (no external APIs or server)</span>
              </div>

              <button
                type="button"
                onClick={handleRunAnalysis}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              >
                <Sparkles className="h-4 w-4" />
                <span>Run AI Analysis</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
