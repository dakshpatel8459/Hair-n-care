import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp, Upload } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { analysisApi } from '../services/api';
import { formatShortDate, getErrorMessage } from '../utils/formatters';

export default function Progress() {
  usePageMetadata('Hair Progress', 'Visualize how your hair health visual scores change over time.');

  const [analyses, setAnalyses] = useState([]);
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
        if (active) setError(getErrorMessage(err, 'Failed to load progress metrics.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const scored = [...analyses]
    .filter((item) => typeof item.hairHealthScore === 'number')
    .reverse();

  const timelineData = scored.map((item) => ({
    date: formatShortDate(item.analysisDate),
    score: item.hairHealthScore,
  }));

  const confidenceCounts = ['High', 'Medium', 'Low'].map((level) => ({
    confidence: level,
    count: analyses.filter((item) => item.confidence === level).length,
  }));

  const firstScore = scored[0]?.hairHealthScore ?? null;
  const latestScore = scored[scored.length - 1]?.hairHealthScore ?? null;
  const delta =
    firstScore !== null && latestScore !== null ? latestScore - firstScore : null;

  return (
    <DashboardLayout
      title="Hair Progress"
      subtitle="Track visual score trends and consistency across your saved check-ins."
      actions={
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Upload className="h-4 w-4" />
          <span>Add Check-In</span>
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner label="Building progress charts..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : scored.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <TrendingUp className="mx-auto h-10 w-10 text-purple-600" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            Start tracking your hair progress
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Complete at least one scored photo analysis to visualize your trend over time.
          </p>
          <Link
            to="/upload"
            className="mt-4 inline-flex rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-500"
          >
            Upload Photo
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">First Recorded Score</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{firstScore} / 100</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Latest Score</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{latestScore} / 100</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Overall Change</p>
              <p
                className={`mt-2 text-2xl font-bold ${
                  delta > 0 ? 'text-blue-600' : delta < 0 ? 'text-amber-600' : 'text-slate-900'
                }`}
              >
                {delta > 0 ? `+${delta}` : delta} pts
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Visual Score Timeline
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#7c3aed"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#2563eb' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Report Confidence Distribution
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={confidenceCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="confidence" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
