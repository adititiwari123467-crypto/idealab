import { Sun, Moon, AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#0F1631] border border-slate-200/90 dark:border-indigo-500/20 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'purple' }) {
  const accentMap = {
    purple: 'from-violet-600/20 to-indigo-600/10 text-violet-500 dark:text-violet-400',
    blue: 'from-blue-500/20 to-cyan-500/10 text-blue-500 dark:text-blue-400',
    emerald: 'from-emerald-500/20 to-teal-500/10 text-emerald-500 dark:text-emerald-400',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-500 dark:text-amber-400'
  };

  return (
    <Card className="p-5 hover:border-violet-500/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl bg-gradient-to-br ${accentMap[accent] || accentMap.purple}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-xs font-medium text-slate-600 dark:text-slate-300">
          {trend}
        </div>
      )}
    </Card>
  );
}

export function Badge({ children, variant = 'default', className = '' }) {
  const styles = {
    default: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    purple: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300 border border-violet-500/30',
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300 border border-blue-500/30',
    success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/30',
    warning: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/30',
    danger: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-500/30'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
        styles[variant] || styles.default
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  ...props
}) {
  const variants = {
    primary:
      'bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#3B82F6] text-white shadow-md hover:opacity-95 disabled:opacity-50',
    secondary:
      'bg-slate-100 dark:bg-[#182147] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-indigo-500/25 hover:bg-slate-200 dark:hover:bg-[#1F2A56]',
    outline:
      'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60',
    danger: 'bg-rose-600 text-white hover:bg-rose-500'
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm'
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all disabled:cursor-not-allowed ${
        variants[variant] || variants.primary
      } ${sizes[size] || sizes.md} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}

export function SkeletonBlock({ className = 'h-24 w-full' }) {
  return (
    <div
      className={`animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/70 ${className}`}
    />
  );
}

export function AlertBanner({ type = 'info', title, children }) {
  const styles = {
    info: {
      box: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-500/30 text-blue-900 dark:text-blue-200',
      Icon: Info
    },
    warning: {
      box: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200',
      Icon: AlertCircle
    },
    error: {
      box: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-500/30 text-rose-900 dark:text-rose-200',
      Icon: AlertCircle
    },
    success: {
      box: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200',
      Icon: CheckCircle2
    }
  };
  const cfg = styles[type] || styles.info;
  const Icon = cfg.Icon;

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${cfg.box}`}>
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="flex-1">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div className="opacity-90 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Sparkles, title, description, action }) {
  return (
    <Card className="p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="p-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#0F1631] text-slate-700 dark:text-slate-200 hover:border-violet-500/40 transition-colors"
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-600" />}
    </button>
  );
}

export function TagInput({ label, tags = [], onChange, placeholder = 'Add item and press Enter' }) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = e.target.value.trim().replace(/,$/, '');
      if (val && !tags.includes(val)) {
        onChange([...tags, val]);
      }
      e.target.value = '';
    }
  };

  return (
    <div>
      {label && (
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
          {label}
        </label>
      )}
      <div className="flex flex-wrap gap-1.5 p-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0B1126] focus-within:ring-2 focus-within:ring-violet-500/50">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-violet-500/15 text-violet-700 dark:text-violet-300"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((t) => t !== tag))}
              className="hover:text-rose-400"
              aria-label={`Remove ${tag}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          type="text"
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 min-w-[140px] bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none px-1 py-0.5"
        />
      </div>
    </div>
  );
}
