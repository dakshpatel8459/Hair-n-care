import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  Sparkles,
  History,
  TrendingUp,
  MessageSquare,
  User,
  Shield,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { isAdmin } = useAuth();

  const sidebarItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/upload', label: 'Upload Photo', icon: Upload },
    { to: '/analysis', label: 'AI Analysis', icon: Sparkles },
    { to: '/history', label: 'History', icon: History },
    { to: '/progress', label: 'Hair Progress', icon: TrendingUp },
    { to: '/assistant', label: 'AI Assistant', icon: MessageSquare },
    { to: '/profile', label: 'Profile', icon: User },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin Console', icon: Shield }] : []),
  ];

  return (
    <div className="min-h-[calc(100vh-130px)] bg-gradient-to-b from-slate-50/70 to-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-60">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
            <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </div>
            <nav className="mt-1 flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {sidebarItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-purple-50 to-blue-50 text-purple-700 shadow-sm'
                        : 'text-slate-600 hover:translate-x-0.5 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

        <section className="animate-fade-in min-w-0 flex-1">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>

          {children}
        </section>
      </div>
    </div>
  );
}
