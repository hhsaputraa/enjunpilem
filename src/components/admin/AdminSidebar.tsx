import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Film,
  Home,
  LayoutDashboard,
  LayoutGrid,
  Tv,
  Wrench,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogoImage } from '@/components/LogoImage';
import { cn } from '@/lib/utils';

export type AdminNavView = 'overview' | 'home' | 'movies' | 'tv' | 'tools';

interface AdminSidebarProps {
  activeView: AdminNavView;
  onSelectView: (view: AdminNavView) => void;
  onOpenTemplates: () => void;
  counts: {
    all: number;
    home: number;
    movies: number;
    tv: number;
  };
  dbConnected: boolean;
  canMutate: boolean;
  userEmail?: string;
  userAvatar?: string;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeView,
  onSelectView,
  onOpenTemplates,
  counts,
  dbConnected,
  canMutate,
  userEmail,
  userAvatar,
}) => {
  const navGroups = [
    {
      label: 'Utama',
      items: [
        {
          key: 'overview' as AdminNavView,
          label: 'Overview',
          icon: LayoutDashboard,
          count: counts.all,
        },
      ],
    },
    {
      label: 'Halaman Publik',
      items: [
        { key: 'home' as AdminNavView, label: 'Beranda', icon: Home, count: counts.home },
        { key: 'movies' as AdminNavView, label: 'Movies', icon: Film, count: counts.movies },
        { key: 'tv' as AdminNavView, label: 'TV Shows', icon: Tv, count: counts.tv },
      ],
    },
    {
      label: 'Alat',
      items: [
        { key: 'tools' as AdminNavView, label: 'Tools & Import', icon: Wrench, count: undefined },
      ],
    },
  ];

  const initials = (userEmail?.charAt(0) || 'A').toUpperCase();

  return (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 border-r border-slate-200/80 dark:border-zinc-800 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 shrink-0">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 ring-1 ring-slate-200 dark:ring-zinc-700">
            <LogoImage size={32} className="w-full h-full object-cover" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
              Enjun<span className="text-blue-600 dark:text-blue-400">CMS</span>
            </p>
            <p className="text-[10px] font-medium text-slate-400 dark:text-zinc-500">
              Admin Dashboard
            </p>
          </div>
        </Link>

        <span
          title={dbConnected ? 'Database Supabase aktif' : 'Mode fallback lokal'}
          className={cn(
            'h-2.5 w-2.5 rounded-full shrink-0',
            dbConnected ? 'bg-emerald-500' : 'bg-amber-400'
          )}
        />
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1.5">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectView(item.key)}
                  className={cn(
                    'w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:text-slate-900 dark:hover:text-zinc-100'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-zinc-500'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={cn(
                        'text-[11px] tabular-nums px-2 py-0.5 rounded-full',
                        isActive
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400'
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}

        {/* Quick Template Action */}
        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-1">
          <button
            type="button"
            disabled={!canMutate}
            onClick={onOpenTemplates}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:text-slate-900 dark:hover:text-zinc-100 disabled:opacity-40 transition-colors"
          >
            <LayoutGrid className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
            <span>Template Library</span>
          </button>
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
            <span>Kembali ke Situs</span>
          </Link>
        </div>
      </nav>

      {/* Admin Profile Footer */}
      <div className="p-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-zinc-800/60">
          <Avatar className="h-8 w-8">
            <AvatarImage src={userAvatar} />
            <AvatarFallback className="bg-blue-600 text-white text-xs font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
              {userEmail?.split('@')[0] || 'Admin'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
              {userEmail || 'Administrator'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
