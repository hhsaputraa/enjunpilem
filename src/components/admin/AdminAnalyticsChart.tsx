import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Film, Home, Tv } from 'lucide-react';
import { AdminChartPoint } from '@/services/cms';
import { PageKey, PageSection } from '@/types/cms';
import { cn } from '@/lib/utils';

interface AdminAnalyticsChartProps {
  series: AdminChartPoint[];
  allSections: PageSection[];
  isLoading?: boolean;
  onSelectPage: (page: PageKey) => void;
}

type MetricKey = 'sections' | 'users' | 'watches';

const METRICS: Array<{ key: MetricKey; label: string; unit: string }> = [
  { key: 'sections', label: 'Pembaruan CMS', unit: 'pembaruan' },
  { key: 'users', label: 'Pengguna Baru', unit: 'pengguna' },
  { key: 'watches', label: 'Aktivitas Tontonan', unit: 'riwayat' },
];

export const AdminAnalyticsChart: React.FC<AdminAnalyticsChartProps> = ({
  series,
  allSections,
  isLoading = false,
  onSelectPage,
}) => {
  const [activeMetric, setActiveMetric] = useState<MetricKey>('sections');
  const currentMetricMeta = METRICS.find((m) => m.key === activeMetric) || METRICS[0];

  const pageSummaries: Array<{
    key: PageKey;
    label: string;
    path: string;
    icon: typeof Home;
    total: number;
    active: number;
  }> = [
    {
      key: 'home',
      label: 'Beranda',
      path: '/',
      icon: Home,
      total: allSections.filter((s) => s.page_key === 'home').length,
      active: allSections.filter((s) => s.page_key === 'home' && s.is_active).length,
    },
    {
      key: 'movies',
      label: 'Movies',
      path: '/navmovies',
      icon: Film,
      total: allSections.filter((s) => s.page_key === 'movies').length,
      active: allSections.filter((s) => s.page_key === 'movies' && s.is_active).length,
    },
    {
      key: 'tv',
      label: 'TV Shows',
      path: '/navtvshows',
      icon: Tv,
      total: allSections.filter((s) => s.page_key === 'tv').length,
      active: allSections.filter((s) => s.page_key === 'tv' && s.is_active).length,
    },
  ];

  const maxTotal = Math.max(1, ...pageSummaries.map((p) => p.total));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Main Analytics Line Chart Card (8 cols) */}
      <div className="xl:col-span-8 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
              Analitik Aktivitas (14 Hari Terakhir)
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Pantau tren pembaruan katalog, pertumbuhan pengguna, dan interaksi tontonan.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-zinc-800/80 self-start">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setActiveMetric(m.key)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap',
                  activeMetric === m.key
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[240px] w-full">
          {isLoading ? (
            <div className="w-full h-full rounded-xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="royalBlueArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-zinc-800"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'currentColor' }}
                  className="text-slate-400 dark:text-zinc-500"
                  dy={8}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'currentColor' }}
                  className="text-slate-400 dark:text-zinc-500"
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    const value = payload[0]?.value ?? 0;
                    return (
                      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 px-3.5 py-2.5 shadow-lg text-xs">
                        <p className="font-medium text-slate-500 dark:text-zinc-400">{label}</p>
                        <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                          {String(value)}{' '}
                          <span className="font-normal text-slate-500 dark:text-zinc-400">
                            {currentMetricMeta.unit}
                          </span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={activeMetric}
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#royalBlueArea)"
                  activeDot={{ r: 5, fill: '#2563EB', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Page Coverage & Distribution Card (4 cols) */}
      <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
            Distribusi Halaman
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Jumlah section tayang per halaman utama.
          </p>

          <div className="space-y-4 mt-6">
            {pageSummaries.map((page) => {
              const Icon = page.icon;
              const widthPct = Math.round((page.active / maxTotal) * 100);
              return (
                <button
                  key={page.key}
                  type="button"
                  onClick={() => onSelectPage(page.key)}
                  className="group w-full text-left p-3 rounded-xl border border-slate-200/70 dark:border-zinc-800 hover:border-blue-500/40 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-8 w-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100 leading-none">
                          {page.label}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 mt-1">
                          {page.path}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-xs font-semibold tabular-nums text-slate-700 dark:text-zinc-300">
                      <span>
                        {page.active}/{page.total}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-500"
                      style={{ width: `${Math.max(8, widthPct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-5 pt-4 border-t border-slate-100 dark:border-zinc-800">
          Klik salah satu halaman di atas untuk mengatur urutan drag-and-drop.
        </p>
      </div>
    </div>
  );
};
