interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  color?: 'sky' | 'amber' | 'rose' | 'emerald';
  icon: React.ReactNode;
}

const colorMap = {
  sky:     'from-sky-600/20 to-sky-600/5 border-sky-500/30 text-sky-400',
  amber:   'from-amber-600/20 to-amber-600/5 border-amber-500/30 text-amber-400',
  rose:    'from-rose-600/20 to-rose-600/5 border-rose-500/30 text-rose-400',
  emerald: 'from-emerald-600/20 to-emerald-600/5 border-emerald-500/30 text-emerald-400',
};

export default function StatCard({ title, value, subtitle, color = 'sky', icon }: StatCardProps) {
  const cls = colorMap[color];
  return (
    <div className={`relative rounded-2xl border bg-gradient-to-br p-5 ${cls}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-bold text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="opacity-80">{icon}</div>
      </div>
    </div>
  );
}
