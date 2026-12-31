import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PageKey } from '@/types/cms';
import { cn } from '@/lib/utils';

interface MobileCategorySwitcherProps {
  active: PageKey;
}

const tabs: Array<{ key: PageKey; label: string; path: string }> = [
  { key: 'home', label: 'Semua', path: '/' },
  { key: 'movies', label: 'Film', path: '/navmovies' },
  { key: 'tv', label: 'Serial TV', path: '/navtvshows' },
];

export const MobileCategorySwitcher: React.FC<MobileCategorySwitcherProps> = ({ active }) => {
  const navigate = useNavigate();

  return (
    <div className="px-4 pt-2">
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-muted/60">
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                if (!isActive) navigate(tab.path);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex items-center justify-center min-h-[38px] rounded-lg text-xs font-medium transition-all',
                isActive
                  ? 'bg-background text-foreground shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
