import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import { Users, FileText, Sparkles, MessageSquare, RefreshCw } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { adminApi } from '../services/api';
import { formatDateTime, getErrorMessage } from '../utils/formatters';

export default function AdminDashboard() {
  usePageMetadata('Admin Console', 'Platform analytics and user overview for HairVision AI.');

  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [dashRes, usersRes, analyticsRes] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.getUsers(),
        adminApi.getAnalytics(),
      ]);
      setDashboard(dashRes);
      setUsers(usersRes.users || []);
      setAnalytics(analyticsRes);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin console.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData(false);
    const interval = setInterval(() => loadAdminData(false), 30000);
    return () => clearInterval(interval);
  }, [loadAdminData]);

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Platform usage metrics, score distributions, and registered users."
      actions={
        <button
          type="button"
          onClick={() => loadAdminData(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-purple-200 hover:text-purple-700"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Live Sync</span>
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading admin metrics..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Users', value: dashboard?.stats?.totalUsers ?? 0, icon: Users },
              {
                label: 'Total Analyses',
                value: dashboard?.stats?.totalAnalyses ?? 0,
                icon: FileText,
              },
              {
                label: 'Average Visual Score',
                value:
                  dashboard?.stats?.averageScore !== null
                    ? `${dashboard.stats.averageScore}/100`
                    : '—',
                icon: Sparkles,
              },
              {
                label: 'Chat Threads',
                value: dashboard?.stats?.totalChats ?? 0,
                icon: MessageSquare,
              },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>{label}</span>
                  <Icon className="h-4 w-4 text-purple-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Daily Analysis Volume</h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics?.dailyVolume || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="analyses" stroke="#7c3aed" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Score Distribution</h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.scoreDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">Registered Users</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">Email</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Analyses</th>
                    <th className="px-6 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-6 py-3.5 font-medium text-slate-900">{u.name}</td>
                      <td className="px-6 py-3.5 text-slate-600">{u.email}</td>
                      <td className="px-6 py-3.5 capitalize text-purple-700">{u.role}</td>
                      <td className="px-6 py-3.5 text-slate-700">{u.analysisCount}</td>
                      <td className="px-6 py-3.5 text-slate-500">{formatDateTime(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
