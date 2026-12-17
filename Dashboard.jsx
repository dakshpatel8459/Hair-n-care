import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Upload, MessageSquare, FileText, TrendingUp, ArrowRight, RefreshCw } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import ScoreBadge from '../components/ScoreBadge';
import ScoreGauge from '../components/ScoreGauge';
import { useAuth } from '../hooks/useAuth';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { analysisApi } from '../services/api';
import { formatDateTime, formatShortDate, getErrorMessage, resolveAssetUrl } from '../utils/formatters';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  usePageMetadata('Dashboard', 'Your HairVision AI overview, recent reports, and visual score trends.');
  const { user } = useAuth();

  const [data, setData] = useState({
    count: 0,
    averageScore: null,
    latestScore: null,
    analyses: [],
  });
  const [rangeLimit, setRangeLimit] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await analysisApi.getHistory();
      setData(res);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHistory(false);
    const interval = setInterval(() => loadHistory(false), 30000);
    return () => clearInterval(interval);
  }, [loadHistory]);

  const allScored = [...data.analyses]
    .filter((item) => typeof item.hairHealthScore === 'number')
    .reverse()
    .map((item) => ({
      date: formatShortDate(item.analysisDate),
      score: item.hairHealthScore,
    }));

  const chartData =
    rangeLimit === '5'
      ? allScored.slice(-5)
      : rangeLimit === '10'
        ? allScored.slice(-10)
        : allScored;

  return (
    <DashboardLayout
      title={`${getGreeting()}, ${user?.name?.split(' ')[0] || 'there'}`}
      subtitle="Track your visual hair and scalp observations, reports, and AI insights."
      actions={
        <>
          <button
            type="button"
            onClick={() => loadHistory(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-purple-200 hover:text-purple-700"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Live Sync</span>
          </button>
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-purple-200 hover:bg-purple-50/40"
          >
            <MessageSquare className="h-4 w-4 text-purple-600" />
            <span>Ask AI Assistant</span>
          </Link>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <Upload className="h-4 w-4" />
            <span>New Hair Analysis</span>
          </Link>
        </>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading your HairVision dashboard..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                <span>Total Analyses</span>
                <FileText className="h-4 w-4 text-purple-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">{data.count}</p>
              <p className="mt-1 text-xs text-slate-500">Stored privately in your history</p>
            </div>

            <div className="hover-lift flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <p className="text-sm font-medium text-slate-500">Latest Visual Score</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {data.latestScore !== null ? `${data.latestScore}/100` : '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Visual estimate, non-diagnostic</p>
              </div>
              <ScoreGauge score={data.latestScore} size={76} label="" />
            </div>

            <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                <span>Average Score</span>
                <TrendingUp className="h-4 w-4 text-purple-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {data.averageScore !== null ? `${data.averageScore}/100` : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across scored visual reports</p>
            </div>
          </div>

          {/* Trend Chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Visual Hair Health Trend
                </h2>
                <p className="text-xs text-slate-500">
                  Score progression across your saved photo analyses
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  {[
                    ['all', 'All'],
                    ['10', 'Last 10'],
                    ['5', 'Last 5'],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRangeLimit(val)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        rangeLimit === val
                          ? 'bg-white text-purple-700 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <Link
                  to="/progress"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:underline"
                >
                  <span>Full progress</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {chartData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#7c3aed"
                      strokeWidth={2.5}
                      fill="url(#scoreFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
                <p className="text-sm font-medium text-slate-700">No scored reports yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload your first clear hair or scalp photo to start tracking trends.
                </p>
                <Link
                  to="/upload"
                  className="mt-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
                >
                  Upload Photo
                </Link>
              </div>
            )}
          </div>

          {/* Recent Reports */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Recent Analyses</h2>
              <Link to="/history" className="text-xs font-semibold text-blue-600 hover:underline">
                View all
              </Link>
            </div>

            {data.analyses.length === 0 ? (
              <p className="text-sm text-slate-500">
                You have not completed any analyses yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.analyses.slice(0, 5).map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col justify-between gap-4 rounded-xl px-2 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={resolveAssetUrl(item.imageUrl)}
                        alt="Hair analysis thumbnail"
                        className="h-14 w-14 rounded-xl border border-slate-200 object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {item.hairTexture} • {item.confidence} confidence
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDateTime(item.analysisDate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <ScoreBadge score={item.hairHealthScore} />
                      <Link
                        to={`/reports/${item._id}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-purple-200 hover:text-purple-700"
                      >
                        View Report
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
