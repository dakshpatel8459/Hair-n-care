import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, Trash2, Eye, Upload } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import ScoreBadge from '../components/ScoreBadge';
import { useToast } from '../hooks/useToast';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { analysisApi, reportApi } from '../services/api';
import { formatDateTime, getErrorMessage, resolveAssetUrl } from '../utils/formatters';

export default function History() {
  usePageMetadata('Analysis History', 'Browse, download, or manage your saved HairVision AI reports.');
  const { showToast } = useToast();

  const [analyses, setAnalyses] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    analysisApi
      .getHistory()
      .then((res) => {
        if (active) setAnalyses(res.analyses || []);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load analysis history.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDownload = async (id) => {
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
    } catch (err) {
      showToast(getErrorMessage(err, 'PDF download failed.'), 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this analysis report and photograph?')) return;
    try {
      await analysisApi.remove(id);
      setAnalyses((prev) => prev.filter((item) => item._id !== id));
      showToast('Analysis deleted.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete analysis.'), 'error');
    }
  };

  const filtered = analyses.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.hairTexture?.toLowerCase().includes(q) ||
      item.aiSummary?.toLowerCase().includes(q) ||
      item.scalpAppearance?.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      title="Analysis History"
      subtitle="Review all saved visual hair and scalp reports."
      actions={
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Upload className="h-4 w-4" />
          <span>New Analysis</span>
        </Link>
      }
    >
      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by texture, scalp observation, or summary..."
          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading analysis history..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-900">No reports found</p>
          <p className="mt-1 text-sm text-slate-500">
            {analyses.length === 0
              ? 'Upload your first photograph to create a visual report.'
              : 'Try adjusting your search filter.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item._id}
              className="hover-lift flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex gap-4">
                <img
                  src={resolveAssetUrl(item.imageUrl)}
                  alt="Saved hair report"
                  className="h-24 w-24 shrink-0 rounded-xl border border-slate-200 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ScoreBadge score={item.hairHealthScore} />
                    <span className="text-xs text-slate-500">
                      {formatDateTime(item.analysisDate)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {item.hairTexture} • {item.confidence} confidence
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {item.aiSummary}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`/reports/${item._id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleDownload(item._id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item._id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
