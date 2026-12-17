import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  TrendingUp,
  FileSearch,
  Compass,
  Map,
  MessageSquareCode,
  UserCircle,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Sparkles,
  Cpu
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ThemeToggle, Badge } from '../ui/Primitives.jsx';

const NAV_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Admission Assistant', to: '/dashboard/admission-assistant', icon: GraduationCap },
  { label: 'Student Management', to: '/dashboard/student-management', icon: Users },
  { label: 'Performance Prediction', to: '/dashboard/performance-prediction', icon: TrendingUp },
  { label: 'Resume Analyzer', to: '/dashboard/resume-analyzer', icon: FileSearch },
  { label: 'Career Recommendations', to: '/dashboard/career-recommendations', icon: Compass },
  { label: 'Learning Roadmap', to: '/dashboard/learning-roadmap', icon: Map },
  { label: 'Interview Preparation', to: '/dashboard/interview-preparation', icon: MessageSquareCode },
  { label: 'My Profile', to: '/dashboard/profile', icon: UserCircle },
  { label: 'Settings', to: '/dashboard/settings', icon: Settings }
];

export default function DashboardLayout() {
  const { user, aiConfig, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-[#0B1126] border-r border-slate-200 dark:border-indigo-500/20">
      <div className="p-5 flex items-center justify-between border-b border-slate-200/80 dark:border-indigo-500/15">
        <NavLink to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center text-white shadow-glow">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-none">
              CareerIntel
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              AI Academic & Career OS
            </p>
          </div>
        </NavLink>
        <button
          type="button"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/15 to-blue-500/10 text-violet-700 dark:text-white border border-violet-500/30 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all mt-2"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      <div className="p-4 border-t border-slate-200/80 dark:border-indigo-500/15">
        <div className="rounded-xl p-3 bg-slate-50 dark:bg-[#121A38] border border-slate-200/80 dark:border-indigo-500/20">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
              {user?.name}
            </span>
            <Badge variant="purple" className="capitalize">
              {user?.role}
            </Badge>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {user?.email}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070B19]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 flex items-center justify-between gap-4 bg-white/80 dark:bg-[#070B19]/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-indigo-500/15">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Cpu className="w-4 h-4 text-violet-500" />
              <span>Model:</span>
              <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                {user?.preferredAiModel || aiConfig.defaultModel}
              </span>
              <Badge variant={aiConfig.configured ? 'success' : 'warning'}>
                {aiConfig.configured ? 'Gemini Live' : 'Key Not Set'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/dashboard/student-management')}
              className="p-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#0F1631] text-slate-700 dark:text-slate-200 hover:border-violet-500/40"
              title="Academic Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
